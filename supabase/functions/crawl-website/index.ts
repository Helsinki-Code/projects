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
  // Remove script, style, nav, footer, header tags
  let text = html.replace(/<script[^>]*>[\s\S]*?<\/script>/gi, '');
  text = text.replace(/<style[^>]*>[\s\S]*?<\/style>/gi, '');
  text = text.replace(/<noscript[^>]*>[\s\S]*?<\/noscript>/gi, '');
  text = text.replace(/<nav[^>]*>[\s\S]*?<\/nav>/gi, '');
  text = text.replace(/<footer[^>]*>[\s\S]*?<\/footer>/gi, '');
  text = text.replace(/<header[^>]*class=["'][^"']*nav[^"']*["'][^>]*>[\s\S]*?<\/header>/gi, '');
  
  let content = '';
  
  // Extract title
  const title = extractTitle(html);
  content += `# ${title}\n\n`;
  
  // Extract meta description
  const metaDescMatch = html.match(/<meta[^>]*name=["']description["'][^>]*content=["']([^"']+)["']/i);
  if (metaDescMatch) {
    content += `${metaDescMatch[1]}\n\n`;
  }
  
  // Extract keywords
  const keywordsMatch = html.match(/<meta[^>]*name=["']keywords["'][^>]*content=["']([^"']+)["']/i);
  if (keywordsMatch) {
    content += `Keywords: ${keywordsMatch[1]}\n\n`;
  }
  
  // Look for main content containers
  const mainContentMatch = html.match(/<main[^>]*>([\s\S]*?)<\/main>/i) ||
                          html.match(/<article[^>]*>([\s\S]*?)<\/article>/i) ||
                          html.match(/<div[^>]*id=["']content["'][^>]*>([\s\S]*?)<\/div>/i) ||
                          html.match(/<div[^>]*class=["'][^"']*main-content[^"']*["'][^>]*>([\s\S]*?)<\/div>/i) ||
                          html.match(/<div[^>]*class=["'][^"']*content[^"']*["'][^>]*>([\s\S]*?)<\/div>/i) ||
                          html.match(/<body[^>]*>([\s\S]*?)<\/body>/i);
  
  if (mainContentMatch) {
    let mainText = mainContentMatch[1];
    
    // Extract all headings with hierarchy
    const headings = mainText.match(/<h[1-6][^>]*>[\s\S]*?<\/h[1-6]>/gi) || [];
    const paragraphs = mainText.match(/<p[^>]*>[\s\S]*?<\/p>/gi) || [];
    const lists = mainText.match(/<[ou]l[^>]*>[\s\S]*?<\/[ou]l>/gi) || [];
    const tables = mainText.match(/<table[^>]*>[\s\S]*?<\/table>/gi) || [];
    const divs = mainText.match(/<div[^>]*class=["'][^"']*section[^"']*["'][^>]*>[\s\S]*?<\/div>/gi) || [];
    
    // Process headings
    headings.forEach(heading => {
      const level = heading.match(/<h([1-6])/i)?.[1] || '1';
      const textContent = heading.replace(/<[^>]+>/g, '').trim();
      if (textContent) {
        const prefix = '#'.repeat(parseInt(level));
        content += `\n${prefix} ${textContent}\n\n`;
      }
    });
    
    // Process paragraphs
    paragraphs.forEach(para => {
      const textContent = para.replace(/<[^>]+>/g, '').trim();
      if (textContent && textContent.length > 15) {
        content += `${textContent}\n\n`;
      }
    });
    
    // Process lists
    lists.forEach(list => {
      const listItems = list.match(/<li[^>]*>[\s\S]*?<\/li>/gi) || [];
      listItems.forEach(item => {
        const textContent = item.replace(/<[^>]+>/g, '').trim();
        if (textContent) content += `• ${textContent}\n`;
      });
      content += '\n';
    });
    
    // Process tables
    tables.forEach(table => {
      content += '\n[TABLE DATA]\n';
      const rows = table.match(/<tr[^>]*>[\s\S]*?<\/tr>/gi) || [];
      rows.forEach(row => {
        const cells = row.match(/<t[hd][^>]*>[\s\S]*?<\/t[hd]>/gi) || [];
        const rowData = cells.map(cell => cell.replace(/<[^>]+>/g, '').trim()).join(' | ');
        if (rowData) content += `${rowData}\n`;
      });
      content += '\n';
    });
    
    // Process divs with sections
    divs.forEach(div => {
      const textContent = div.replace(/<[^>]+>/g, ' ').trim();
      if (textContent && textContent.length > 30) {
        content += `${textContent}\n\n`;
      }
    });
    
    // Fallback: extract all remaining text
    const remainingText = mainText
      .replace(/<[^>]+>/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
    
    if (remainingText.length > 100 && !content.includes(remainingText.substring(0, 50))) {
      content += remainingText + '\n\n';
    }
  } else {
    // Complete fallback
    content += text.replace(/<[^>]+>/g, ' ');
  }
  
  // Clean up HTML entities and whitespace
  content = content
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&mdash;/g, '—')
    .replace(/&ndash;/g, '–')
    .replace(/&hellip;/g, '...')
    .replace(/\s+/g, ' ')
    .replace(/ \n/g, '\n')
    .replace(/\n\s*\n\s*\n+/g, '\n\n')
    .trim();
  
  // Remove duplicate consecutive lines
  const lines = content.split('\n');
  const uniqueLines: string[] = [];
  let prevLine = '';
  
  for (const line of lines) {
    if (line.trim() !== prevLine.trim() || line.trim() === '') {
      uniqueLines.push(line);
      prevLine = line;
    }
  }
  
  return uniqueLines.join('\n');
}
