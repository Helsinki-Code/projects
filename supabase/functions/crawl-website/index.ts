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

interface UrlDepthPair {
  url: string;
  depth: number;
}

async function deepCrawl(
  startUrl: string, 
  supabase: any, 
  sourceId: string, 
  initialStats: CrawlStats
): Promise<{ content: string, stats: CrawlStats, title: string }> {
  const visited = new Set<string>();
  const toVisit: UrlDepthPair[] = [{ url: startUrl, depth: 0 }];
  const baseUrl = new URL(startUrl);
  const baseDomain = baseUrl.hostname;
  
  const contentMap = new Map<string, string>();
  let mainTitle = '';
  const stats = { ...initialStats };
  const maxPages = 200; // Professional crawling limit
  const maxDepth = 5; // Deeper crawling

  while (toVisit.length > 0 && visited.size < maxPages) {
    const current = toVisit.shift()!;
    const currentUrl = current.url;
    const currentDepth = current.depth;
    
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

      console.log(`Crawling page ${visited.size}/${maxPages} (depth ${currentDepth}/${maxDepth}): ${currentUrl}`);

      const response = await fetch(currentUrl, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
          'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8',
          'Accept-Language': 'en-US,en;q=0.5',
          'Connection': 'keep-alive',
        },
        signal: AbortSignal.timeout(15000) // 15 second timeout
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

      // Extract and accumulate content with deduplication
      const pageContent = extractTextFromHTML(html, currentUrl);
      if (pageContent.length > 100) { // Only store substantial content
        contentMap.set(currentUrl, pageContent);
        stats.characters_extracted += pageContent.length;
      }

      // Extract links for further crawling (only if depth < maxDepth)
      if (currentDepth < maxDepth) {
        const links = extractInternalLinks(html, currentUrl, baseDomain);
        stats.links_found += links.length;
        
        for (const link of links) {
          if (!visited.has(link) && !toVisit.some(item => item.url === link)) {
            toVisit.push({ url: link, depth: currentDepth + 1 });
          }
        }
      }

      // Small delay to be respectful
      await new Promise(resolve => setTimeout(resolve, 100));

    } catch (error) {
      const errorMsg = `Error crawling ${currentUrl}: ${error instanceof Error ? error.message : 'Unknown error'}`;
      console.error(errorMsg);
      stats.errors.push(errorMsg);
    }
  }

  // Combine all content
  let allContent = '';
  for (const [url, content] of contentMap.entries()) {
    allContent += `\n\n=== PAGE: ${url} ===\n\n${content}`;
  }

  return {
    content: allContent.trim(),
    stats,
    title: mainTitle
  };
}

function extractInternalLinks(html: string, currentUrl: string, baseDomain: string): string[] {
  const links: string[] = [];
  const seenUrls = new Set<string>();
  
  // Match all possible href patterns (single quotes, double quotes, no quotes)
  const linkPatterns = [
    /<a[^>]+href=["']([^"']+)["']/gi,
    /<a[^>]+href=([^\s>]+)/gi,
  ];

  for (const linkRegex of linkPatterns) {
    let match;
    while ((match = linkRegex.exec(html)) !== null) {
      try {
        let href = match[1].trim();
        
        // Skip empty, anchors, javascript, mailto, tel, data URIs
        if (!href || 
            href.startsWith('#') || 
            href.startsWith('javascript:') || 
            href.startsWith('mailto:') || 
            href.startsWith('tel:') ||
            href.startsWith('data:')) {
          continue;
        }
        
        // Remove quotes if present
        href = href.replace(/["']/g, '');

        // Convert relative URLs to absolute
        const absoluteUrl = new URL(href, currentUrl).href;
        const linkUrl = new URL(absoluteUrl);

        // Only include links from the same domain (including subdomains)
        const linkDomain = linkUrl.hostname;
        const isSameDomain = linkDomain === baseDomain || linkDomain.endsWith('.' + baseDomain);
        
        if (isSameDomain) {
          // Remove hash fragments and trailing slashes for consistency
          linkUrl.hash = '';
          let cleanUrl = linkUrl.href.replace(/\/$/, '');
          
          // Avoid duplicates
          if (!seenUrls.has(cleanUrl)) {
            seenUrls.add(cleanUrl);
            links.push(cleanUrl);
          }
        }
      } catch (e) {
        // Invalid URL, skip silently
      }
    }
  }

  console.log(`Found ${links.length} internal links on ${currentUrl}`);
  if (links.length > 0) {
    console.log(`First few links: ${links.slice(0, 5).join(', ')}`);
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
  console.log(`Extracting text from ${url}, HTML length: ${html.length}`);
  
  // AGGRESSIVE cleaning - remove all noise
  let cleanHtml = html;
  
  // Remove scripts, styles, and other non-content tags
  cleanHtml = cleanHtml.replace(/<script[^>]*>[\s\S]*?<\/script>/gi, '');
  cleanHtml = cleanHtml.replace(/<style[^>]*>[\s\S]*?<\/style>/gi, '');
  cleanHtml = cleanHtml.replace(/<noscript[^>]*>[\s\S]*?<\/noscript>/gi, '');
  cleanHtml = cleanHtml.replace(/<svg[^>]*>[\s\S]*?<\/svg>/gi, '');
  cleanHtml = cleanHtml.replace(/<!--[\s\S]*?-->/g, '');
  
  let content = '';
  
  // Extract title
  const title = extractTitle(html);
  content += `# ${title}\n\nURL: ${url}\n\n`;
  
  // Extract meta tags
  const metaDescMatch = html.match(/<meta[^>]*name=["']description["'][^>]*content=["']([^"']+)["']/i);
  if (metaDescMatch) {
    content += `Description: ${metaDescMatch[1]}\n\n`;
  }
  
  // SIMPLE BUT EFFECTIVE: Extract ALL visible text from body
  const bodyMatch = cleanHtml.match(/<body[^>]*>([\s\S]*?)<\/body>/i);
  if (bodyMatch) {
    let bodyContent = bodyMatch[1];
    
    // Remove navigation, headers, footers (but don't be too aggressive)
    bodyContent = bodyContent.replace(/<nav[^>]*>[\s\S]*?<\/nav>/gi, '');
    bodyContent = bodyContent.replace(/<footer[^>]*>[\s\S]*?<\/footer>/gi, '');
    
    // Extract ALL text by removing HTML tags
    let allText = bodyContent.replace(/<[^>]+>/g, ' ');
    
    // Decode HTML entities
    allText = allText
      .replace(/&nbsp;/g, ' ')
      .replace(/&amp;/g, '&')
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .replace(/&quot;/g, '"')
      .replace(/&#39;/g, "'")
      .replace(/&#x27;/g, "'")
      .replace(/&mdash;/g, '—')
      .replace(/&ndash;/g, '–')
      .replace(/&hellip;/g, '...')
      .replace(/&lsquo;/g, "'")
      .replace(/&rsquo;/g, "'")
      .replace(/&ldquo;/g, '"')
      .replace(/&rdquo;/g, '"');
    
    // Clean up whitespace but preserve some structure
    allText = allText
      .replace(/\r\n/g, '\n')
      .replace(/\r/g, '\n')
      .replace(/\t/g, ' ')
      .replace(/ {2,}/g, ' ')
      .replace(/\n{3,}/g, '\n\n')
      .split('\n')
      .map(line => line.trim())
      .filter(line => line.length > 0)
      .join('\n');
    
    content += allText;
  } else {
    // Ultimate fallback - just strip all tags from entire HTML
    let allText = cleanHtml.replace(/<[^>]+>/g, ' ');
    allText = allText
      .replace(/&nbsp;/g, ' ')
      .replace(/&amp;/g, '&')
      .replace(/\s+/g, ' ')
      .trim();
    content += allText;
  }
  
  const finalLength = content.length;
  console.log(`Extracted ${finalLength} characters from ${url}`);
  
  if (finalLength < 100) {
    console.warn(`WARNING: Only extracted ${finalLength} characters from ${url} - this might be an error!`);
  }
  
  return content.trim();
}
