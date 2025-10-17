import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface CrawlStats {
  pages_crawled: number;
  total_pages: number;
  current_page: string;
  characters_extracted: number;
  links_found: number;
  crawl_started_at: string;
  errors: string[];
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { url, sourceId, frequency = 'once' } = await req.json();

    if (!url || !sourceId) {
      return new Response(
        JSON.stringify({ error: "Missing url or sourceId" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    console.log(`Starting deep crawl for URL: ${url} with frequency: ${frequency}`);

    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    // Initialize crawl stats
    const crawlStartTime = new Date().toISOString();
    const crawlStats: CrawlStats = {
      pages_crawled: 0,
      total_pages: 0,
      current_page: url,
      characters_extracted: 0,
      links_found: 0,
      crawl_started_at: crawlStartTime,
      errors: []
    };

    // Update status to crawling with initial stats
    await supabase
      .from('knowledge_sources')
      .update({
        status: 'crawling',
        crawl_stats: crawlStats
      })
      .eq('id', sourceId);

    // Perform deep crawl
    const { content, stats, title } = await deepCrawl(url, supabase, sourceId, crawlStats);

    // Calculate next crawl time based on frequency
    const now = new Date();
    let nextCrawlAt = null;
    if (frequency !== 'once') {
      switch (frequency) {
        case 'hourly':
          nextCrawlAt = new Date(now.getTime() + 60 * 60 * 1000).toISOString();
          break;
        case 'daily':
          nextCrawlAt = new Date(now.getTime() + 24 * 60 * 60 * 1000).toISOString();
          break;
        case 'weekly':
          nextCrawlAt = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000).toISOString();
          break;
        case 'monthly':
          nextCrawlAt = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000).toISOString();
          break;
      }
    }

    // Update the knowledge source with final results
    const { error: updateError } = await supabase
      .from('knowledge_sources')
      .update({
        content: content,
        status: 'completed',
        crawl_frequency: frequency,
        last_crawled_at: now.toISOString(),
        next_crawl_at: nextCrawlAt,
        crawl_stats: stats,
        metadata: {
          title: title,
          word_count: content.split(/\s+/).length,
          pages_crawled: stats.pages_crawled,
          crawled_at: now.toISOString(),
        }
      })
      .eq('id', sourceId);

    if (updateError) {
      console.error("Error updating source:", updateError);
      throw updateError;
    }

    console.log(`Successfully crawled ${url} - ${stats.pages_crawled} pages, ${content.length} characters`);

    return new Response(
      JSON.stringify({ 
        success: true, 
        stats: stats,
        content_preview: content.substring(0, 200) + "...",
        next_crawl_at: nextCrawlAt
      }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (e) {
    console.error("crawl-website error:", e);
    
    // Update source with error status
    const { sourceId } = await req.json().catch(() => ({}));
    if (sourceId) {
      const supabase = createClient(
        Deno.env.get('SUPABASE_URL') ?? '',
        Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
      );
      await supabase
        .from('knowledge_sources')
        .update({
          status: 'failed',
          crawl_stats: {
            errors: [e instanceof Error ? e.message : "Unknown error"]
          }
        })
        .eq('id', sourceId);
    }
    
    return new Response(
      JSON.stringify({ 
        error: e instanceof Error ? e.message : "Unknown error",
        details: e instanceof Error ? e.stack : undefined
      }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});

async function deepCrawl(
  startUrl: string, 
  supabase: any, 
  sourceId: string, 
  initialStats: CrawlStats
): Promise<{ content: string, stats: CrawlStats, title: string }> {
  const visited = new Set<string>();
  const toVisit: string[] = [startUrl];
  const baseUrl = new URL(startUrl);
  const baseDomain = baseUrl.hostname;
  
  let allContent = '';
  let mainTitle = '';
  const stats = { ...initialStats };
  const maxPages = 50; // Limit to prevent excessive crawling
  const maxDepth = 3;

  while (toVisit.length > 0 && visited.size < maxPages) {
    const currentUrl = toVisit.shift()!;
    
    if (visited.has(currentUrl)) continue;
    visited.add(currentUrl);

    try {
      stats.current_page = currentUrl;
      stats.pages_crawled = visited.size;
      stats.total_pages = Math.max(stats.total_pages, visited.size + toVisit.length);

      // Update progress in real-time
      await supabase
        .from('knowledge_sources')
        .update({ crawl_stats: stats })
        .eq('id', sourceId);

      console.log(`Crawling page ${visited.size}/${maxPages}: ${currentUrl}`);

      const response = await fetch(currentUrl, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (compatible; AmroBOT/1.0; +https://amrobot.com)',
        },
        signal: AbortSignal.timeout(10000) // 10 second timeout
      });

      if (!response.ok) {
        stats.errors.push(`Failed to fetch ${currentUrl}: ${response.status}`);
        continue;
      }

      const html = await response.text();
      
      // Extract title from first page
      if (!mainTitle) {
        mainTitle = extractTitle(html);
      }

      // Extract and accumulate content
      const pageContent = extractTextFromHTML(html, currentUrl);
      allContent += `\n\n=== ${currentUrl} ===\n\n${pageContent}`;
      stats.characters_extracted = allContent.length;

      // Extract links for further crawling (only if depth < maxDepth)
      if (visited.size < maxDepth) {
        const links = extractInternalLinks(html, currentUrl, baseDomain);
        stats.links_found += links.length;
        
        for (const link of links) {
          if (!visited.has(link) && !toVisit.includes(link)) {
            toVisit.push(link);
          }
        }
      }

      // Small delay to be respectful
      await new Promise(resolve => setTimeout(resolve, 200));

    } catch (error) {
      const errorMsg = `Error crawling ${currentUrl}: ${error instanceof Error ? error.message : 'Unknown error'}`;
      console.error(errorMsg);
      stats.errors.push(errorMsg);
    }
  }

  return {
    content: allContent.trim(),
    stats,
    title: mainTitle
  };
}

function extractInternalLinks(html: string, currentUrl: string, baseDomain: string): string[] {
  const links: string[] = [];
  const linkRegex = /<a[^>]+href=["']([^"']+)["']/gi;
  let match;

  while ((match = linkRegex.exec(html)) !== null) {
    try {
      const href = match[1];
      
      // Skip anchors, javascript, mailto, tel
      if (href.startsWith('#') || href.startsWith('javascript:') || 
          href.startsWith('mailto:') || href.startsWith('tel:')) {
        continue;
      }

      // Convert relative URLs to absolute
      const absoluteUrl = new URL(href, currentUrl).href;
      const linkUrl = new URL(absoluteUrl);

      // Only include links from the same domain
      if (linkUrl.hostname === baseDomain) {
        // Remove hash fragments
        linkUrl.hash = '';
        const cleanUrl = linkUrl.href;
        
        if (!links.includes(cleanUrl)) {
          links.push(cleanUrl);
        }
      }
    } catch (e) {
      // Invalid URL, skip
    }
  }

  return links;
}

function extractTitle(html: string): string {
  const titleMatch = html.match(/<title[^>]*>([^<]+)<\/title>/i);
  if (titleMatch) return titleMatch[1].trim();
  
  const h1Match = html.match(/<h1[^>]*>([^<]+)<\/h1>/i);
  if (h1Match) return h1Match[1].trim();
  
  return "Untitled";
}

function extractTextFromHTML(html: string, url: string): string {
  // Remove script and style tags
  let text = html.replace(/<script[^>]*>[\s\S]*?<\/script>/gi, '');
  text = text.replace(/<style[^>]*>[\s\S]*?<\/style>/gi, '');
  text = text.replace(/<noscript[^>]*>[\s\S]*?<\/noscript>/gi, '');
  
  // Extract meta description
  const metaDescMatch = html.match(/<meta[^>]*name=["']description["'][^>]*content=["']([^"']+)["']/i);
  let content = '';
  
  if (metaDescMatch) {
    content += `Description: ${metaDescMatch[1]}\n\n`;
  }
  
  // Extract title
  const title = extractTitle(html);
  content += `Title: ${title}\n\n`;
  content += `Source: ${url}\n\n`;
  
  // Extract main content
  // Look for common content containers
  const mainContentMatch = html.match(/<main[^>]*>([\s\S]*?)<\/main>/i) ||
                          html.match(/<article[^>]*>([\s\S]*?)<\/article>/i) ||
                          html.match(/<div[^>]*class=["'][^"']*content[^"']*["'][^>]*>([\s\S]*?)<\/div>/i) ||
                          html.match(/<body[^>]*>([\s\S]*?)<\/body>/i);
  
  if (mainContentMatch) {
    let mainText = mainContentMatch[1];
    
    // Extract headings (h1-h6) with their content
    const headings = mainText.match(/<h[1-6][^>]*>[\s\S]*?<\/h[1-6]>/gi) || [];
    headings.forEach(heading => {
      const textContent = heading.replace(/<[^>]+>/g, '').trim();
      if (textContent) content += `\n${textContent}\n`;
    });
    
    // Extract paragraphs
    const paragraphs = mainText.match(/<p[^>]*>[\s\S]*?<\/p>/gi) || [];
    paragraphs.forEach(para => {
      const textContent = para.replace(/<[^>]+>/g, '').trim();
      if (textContent && textContent.length > 20) {
        content += `${textContent}\n\n`;
      }
    });
    
    // Extract list items
    const listItems = mainText.match(/<li[^>]*>[\s\S]*?<\/li>/gi) || [];
    listItems.forEach(item => {
      const textContent = item.replace(/<[^>]+>/g, '').trim();
      if (textContent) content += `• ${textContent}\n`;
    });
  } else {
    // Fallback: just remove all HTML tags
    content += text.replace(/<[^>]+>/g, ' ');
  }
  
  // Clean up whitespace
  content = content
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\s+/g, ' ')
    .replace(/\n\s*\n\s*\n/g, '\n\n')
    .trim();
  
  return content;
}
