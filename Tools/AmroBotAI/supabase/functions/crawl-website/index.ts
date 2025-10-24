import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.75.0";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface CrawlStats {
  pages_crawled: number;
  total_characters: number;
  images_found: number;
  links_processed: number;
  last_error?: string;
}

interface JinaReaderResponse {
  data?: {
    title?: string;
    content?: string;
    url: string;
    images?: string[];
    links?: string[];
  };
  error?: string;
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { url, sourceId, frequency } = await req.json();
    console.log(`Starting Jina AI crawl for URL: ${url} with frequency: ${frequency}`);

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseServiceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const jinaApiKey = Deno.env.get('JINA_API_KEY');

    const supabase = createClient(supabaseUrl, supabaseServiceRoleKey);

    // Update status to crawling
    const initialStats: CrawlStats = {
      pages_crawled: 0,
      total_characters: 0,
      images_found: 0,
      links_processed: 0,
    };

    await supabase
      .from('knowledge_sources')
      .update({
        status: 'crawling',
        crawl_stats: initialStats,
        last_crawled_at: new Date().toISOString(),
      })
      .eq('id', sourceId);

    // Function to crawl a single URL with Jina AI Reader
    const crawlWithJina = async (targetUrl: string): Promise<JinaReaderResponse> => {
      try {
        console.log(`Crawling URL with Jina Reader: ${targetUrl}`);

        // Use Jina Reader API - no API key needed for basic usage
        const readerUrl = `https://r.jina.ai/${encodeURIComponent(targetUrl)}`;

        const headers: Record<string, string> = {
          'Accept': 'application/json',
          'User-Agent': 'AmroBot-AI/1.0'
        };

        // Add API key if available for higher rate limits
        if (jinaApiKey) {
          headers['Authorization'] = `Bearer ${jinaApiKey}`;
        }

        const response = await fetch(readerUrl, {
          method: 'GET',
          headers,
        });

        if (!response.ok) {
          throw new Error(`Jina Reader API failed: ${response.status} - ${response.statusText}`);
        }

        const content = await response.text();

        // Extract images and links from the content
        const imageRegex = /!\[.*?\]\((.*?)\)/g;
        const linkRegex = /\[.*?\]\((https?:\/\/[^\s)]+)\)/g;

        const images: string[] = [];
        const links: string[] = [];

        let match;
        while ((match = imageRegex.exec(content)) !== null) {
          images.push(match[1]);
        }

        while ((match = linkRegex.exec(content)) !== null) {
          links.push(match[1]);
        }

        // Extract title from content (first h1 or title)
        const titleMatch = content.match(/^#\s(.+)$/m) || content.match(/Title:\s*(.+)$/m);
        const title = titleMatch ? titleMatch[1] : new URL(targetUrl).hostname;

        return {
          data: {
            title,
            content,
            url: targetUrl,
            images,
            links
          }
        };
      } catch (error) {
        console.error(`Failed to crawl ${targetUrl}:`, error);
        return {
          error: error instanceof Error ? error.message : 'Unknown error'
        };
      }
    };

    // Generate embeddings for content
    const generateEmbeddings = async (text: string): Promise<number[]> => {
      if (!jinaApiKey) {
        console.warn('No Jina API key provided - skipping embeddings generation');
        return [];
      }

      try {
        const response = await fetch('https://api.jina.ai/v1/embeddings', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${jinaApiKey}`,
          },
          body: JSON.stringify({
            model: 'jina-embeddings-v4',
            input: [text.substring(0, 8000)], // Limit to 8K characters
            late_chunking: true
          }),
        });

        if (!response.ok) {
          console.warn(`Embeddings generation failed: ${response.status}`);
          return [];
        }

        const data = await response.json();
        return data.data?.[0]?.embedding || [];
      } catch (error) {
        console.warn('Failed to generate embeddings:', error);
        return [];
      }
    };

    // Start crawling with the main URL
    console.log('Initiating Jina AI crawl...');
    const mainPageResult = await crawlWithJina(url);

    if (mainPageResult.error) {
      throw new Error(`Jina AI crawl failed: ${mainPageResult.error}`);
    }

    let allPages: JinaReaderResponse[] = [mainPageResult];
    let crawledUrls = new Set([url]);

    // Crawl additional pages from links (limited to 50 for performance)
    if (mainPageResult.data?.links && mainPageResult.data.links.length > 0) {
      const additionalLinks = mainPageResult.data.links
        .filter(link => {
          try {
            const linkUrl = new URL(link);
            const mainUrl = new URL(url);
            return linkUrl.hostname === mainUrl.hostname && !crawledUrls.has(link);
          } catch {
            return false;
          }
        })
        .slice(0, 49); // Limit to 49 additional pages (50 total)

      console.log(`Found ${additionalLinks.length} same-domain links to crawl...`);

      // Process additional links in batches to avoid overwhelming the API
      const batchSize = 5;
      for (let i = 0; i < additionalLinks.length; i += batchSize) {
        const batch = additionalLinks.slice(i, i + batchSize);

        const batchResults = await Promise.allSettled(
          batch.map(async (link) => {
            if (crawledUrls.has(link)) return null;
            crawledUrls.add(link);

            // Add delay to respect rate limits
            await new Promise(resolve => setTimeout(resolve, 200));
            return await crawlWithJina(link);
          })
        );

        for (const result of batchResults) {
          if (result.status === 'fulfilled' && result.value && !result.value.error) {
            allPages.push(result.value);
          }
        }

        // Update progress
        const currentStats: CrawlStats = {
          pages_crawled: allPages.length,
          total_characters: allPages.reduce((sum, page) => sum + (page.data?.content?.length || 0), 0),
          images_found: allPages.reduce((sum, page) => sum + (page.data?.images?.length || 0), 0),
          links_processed: allPages.reduce((sum, page) => sum + (page.data?.links?.length || 0), 0),
        };

        await supabase
          .from('knowledge_sources')
          .update({ crawl_stats: currentStats })
          .eq('id', sourceId);
      }
    }

    console.log(`Jina AI completed successfully. Processing ${allPages.length} pages...`);

    // Process all crawled pages
    let combinedContent = '';
    let totalChars = 0;
    let totalImages = 0;
    let totalLinks = 0;

    for (const pageResult of allPages) {
      if (pageResult.data?.content) {
        const pageContent = `\n\n=== ${pageResult.data.title || pageResult.data.url || 'Page'} ===\nURL: ${pageResult.data.url}\n\n${pageResult.data.content}\n`;
        combinedContent += pageContent;
        totalChars += pageResult.data.content.length;
        totalImages += pageResult.data.images?.length || 0;
        totalLinks += pageResult.data.links?.length || 0;
      }
    }

    // Generate embeddings for the combined content
    const embeddings = await generateEmbeddings(combinedContent);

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
      pages_crawled: allPages.length,
      total_characters: totalChars,
      images_found: totalImages,
      links_processed: totalLinks,
    };

    // Prepare update data - using only basic columns that exist
    const updateData: any = {
      content: combinedContent,
      status: 'completed',
      crawl_stats: finalStats,
      next_crawl_at: nextCrawlAt?.toISOString(),
      metadata: {
        crawl_method: 'jina-ai',
        pages_found: allPages.length,
        total_size: totalChars,
        images_found: totalImages,
        links_processed: totalLinks,
        crawled_at: new Date().toISOString(),
        has_embeddings: embeddings.length > 0,
        // Store embeddings in metadata for now until migration is applied
        embeddings_preview: embeddings.length > 0 ? embeddings.slice(0, 10) : null,
      },
    };

    // Skip embeddings column for now - store in metadata instead
    console.log(`Storing content with ${embeddings.length > 0 ? 'embeddings in metadata' : 'no embeddings'}`);


    // Update source with results
    console.log(`💾 Storing scraped content in database for source ID: ${sourceId}`);
    console.log(`📊 Update data summary:`, {
      contentLength: combinedContent.length,
      status: updateData.status,
      method: updateData.metadata.crawl_method,
      pages: updateData.metadata.pages_found
    });

    const { error: updateError } = await supabase
      .from('knowledge_sources')
      .update(updateData)
      .eq('id', sourceId);

    if (updateError) {
      console.error('❌ Error updating source:', updateError);
      throw updateError;
    }

    console.log(`✅ Successfully stored scraped content in database!`);
    console.log(`📈 Crawl complete: ${url} - ${allPages.length} pages, ${totalChars} characters, ${totalImages} images, ${totalLinks} links`);

    return new Response(
      JSON.stringify({
        success: true,
        stats: finalStats,
        pages: allPages.length,
        method: 'jina-ai',
        embeddings_generated: embeddings.length > 0,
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
              images_found: 0,
              links_processed: 0,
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
