import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.75.0";
import FirecrawlApp from "https://esm.sh/@mendable/firecrawl-js@1.11.0";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface CrawlStats {
  pages_crawled: number;
  total_characters: number;
  last_error?: string;
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { url, sourceId, frequency } = await req.json();
    console.log(`Starting Firecrawl crawl for URL: ${url} with frequency: ${frequency}`);

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseServiceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const firecrawlApiKey = Deno.env.get('FIRECRAWL_API_KEY');

    if (!firecrawlApiKey) {
      throw new Error('FIRECRAWL_API_KEY is not configured. Please add it in your secrets.');
    }

    const supabase = createClient(supabaseUrl, supabaseServiceRoleKey);

    // Update status to crawling
    const initialStats: CrawlStats = {
      pages_crawled: 0,
      total_characters: 0,
    };

    await supabase
      .from('knowledge_sources')
      .update({
        status: 'crawling',
        crawl_stats: initialStats,
        last_crawled_at: new Date().toISOString(),
      })
      .eq('id', sourceId);

    // Initialize Firecrawl
    const firecrawl = new FirecrawlApp({ apiKey: firecrawlApiKey });

    // Start crawl with Firecrawl API
    console.log('Initiating Firecrawl crawl...');
    const crawlResult = await firecrawl.crawlUrl(url, {
      limit: 200, // Maximum pages to crawl
      scrapeOptions: {
        formats: ['markdown', 'html'],
        onlyMainContent: true,
        includeTags: ['article', 'main', 'section', 'div', 'p', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6'],
        excludeTags: ['nav', 'footer', 'header', 'aside', 'script', 'style'],
      },
      maxDepth: 5, // How deep to follow links
    });

    if (!crawlResult.success) {
      throw new Error(`Firecrawl crawl failed: ${crawlResult.error || 'Unknown error'}`);
    }

    console.log(`Firecrawl completed successfully. Processing ${crawlResult.data?.length || 0} pages...`);

    // Process crawled pages
    const pages = crawlResult.data || [];
    let combinedContent = '';
    let totalChars = 0;

    for (const page of pages) {
      if (page.markdown) {
        const pageContent = `\n\n=== ${page.metadata?.title || page.url || 'Page'} ===\nURL: ${page.url}\n\n${page.markdown}\n`;
        combinedContent += pageContent;
        totalChars += page.markdown.length;
      }
    }

    // Calculate next crawl time
    let nextCrawlAt = null;
    if (frequency !== 'once') {
      const now = new Date();
      switch (frequency) {
        case 'hourly':
          nextCrawlAt = new Date(now.getTime() + 60 * 60 * 1000);
          break;
        case 'daily':
          nextCrawlAt = new Date(now.getTime() + 24 * 60 * 60 * 1000);
          break;
        case 'weekly':
          nextCrawlAt = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
          break;
        case 'monthly':
          nextCrawlAt = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);
          break;
      }
    }

    const finalStats: CrawlStats = {
      pages_crawled: pages.length,
      total_characters: totalChars,
    };

    // Update source with results
    const { error: updateError } = await supabase
      .from('knowledge_sources')
      .update({
        content: combinedContent,
        status: 'completed',
        crawl_stats: finalStats,
        next_crawl_at: nextCrawlAt?.toISOString(),
        metadata: {
          crawl_method: 'firecrawl',
          pages_found: pages.length,
          total_size: totalChars,
          crawled_at: new Date().toISOString(),
        },
      })
      .eq('id', sourceId);

    if (updateError) {
      console.error('Error updating source:', updateError);
      throw updateError;
    }

    console.log(`Successfully crawled ${url} - ${pages.length} pages, ${totalChars} characters`);

    return new Response(
      JSON.stringify({
        success: true,
        stats: finalStats,
        pages: pages.length,
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 200,
      }
    );

  } catch (error) {
    console.error('crawl-website error:', error);

    // Try to update the source status to failed if we have the sourceId
    try {
      const { sourceId } = await req.json();
      if (sourceId) {
        const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
        const supabaseServiceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
        const supabase = createClient(supabaseUrl, supabaseServiceRoleKey);

        await supabase
          .from('knowledge_sources')
          .update({
            status: 'failed',
            crawl_stats: {
              pages_crawled: 0,
              total_characters: 0,
              last_error: error instanceof Error ? error.message : String(error),
            },
          })
          .eq('id', sourceId);
      }
    } catch (updateError) {
      console.error('Error updating source on failure:', updateError);
    }

    return new Response(
      JSON.stringify({
        error: error instanceof Error ? error.message : 'Unknown error',
        details: error instanceof Error ? error.toString() : String(error),
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 500,
      }
    );
  }
});
