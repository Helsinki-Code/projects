import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    console.log('Running scheduled crawl check...');

    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    // Find all website sources that need re-crawling
    const now = new Date().toISOString();
    const { data: sourcesToCrawl, error: fetchError } = await supabase
      .from('knowledge_sources')
      .select('id, source_url, crawl_frequency')
      .eq('source_type', 'website')
      .neq('crawl_frequency', 'once')
      .lte('next_crawl_at', now)
      .eq('status', 'completed'); // Only re-crawl completed sources

    if (fetchError) {
      console.error('Error fetching sources to crawl:', fetchError);
      throw fetchError;
    }

    console.log(`Found ${sourcesToCrawl?.length || 0} sources to re-crawl`);

    if (!sourcesToCrawl || sourcesToCrawl.length === 0) {
      return new Response(
        JSON.stringify({ 
          success: true, 
          message: 'No sources need re-crawling at this time',
          sources_checked: 0
        }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Trigger crawl for each source
    const crawlResults = await Promise.allSettled(
      sourcesToCrawl.map(async (source: any) => {
        console.log(`Triggering re-crawl for source ${source.id}: ${source.source_url}`);
        
        // Call crawl-website function
        const { error: invokeError } = await supabase.functions.invoke('crawl-website', {
          body: {
            url: source.source_url,
            sourceId: source.id,
            frequency: source.crawl_frequency
          }
        });

        if (invokeError) {
          console.error(`Error invoking crawl for ${source.id}:`, invokeError);
          throw invokeError;
        }

        return { sourceId: source.id, success: true };
      })
    );

    const successful = crawlResults.filter((r: any) => r.status === 'fulfilled').length;
    const failed = crawlResults.filter((r: any) => r.status === 'rejected').length;

    console.log(`Re-crawl completed: ${successful} successful, ${failed} failed`);

    return new Response(
      JSON.stringify({ 
        success: true,
        sources_triggered: sourcesToCrawl.length,
        successful,
        failed,
        results: crawlResults
      }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );

  } catch (e) {
    console.error("schedule-crawls error:", e);
    return new Response(
      JSON.stringify({ 
        error: e instanceof Error ? e.message : "Unknown error",
        details: e instanceof Error ? e.stack : undefined
      }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
