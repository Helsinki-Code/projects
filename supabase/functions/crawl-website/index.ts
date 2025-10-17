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
    const { url, sourceId } = await req.json();

    if (!url || !sourceId) {
      return new Response(
        JSON.stringify({ error: "Missing url or sourceId" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    console.log(`Starting crawl for URL: ${url}`);

    // Fetch the webpage
    const response = await fetch(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (compatible; AmroBOT/1.0; +https://amrobot.com)',
      },
    });

    if (!response.ok) {
      throw new Error(`Failed to fetch URL: ${response.status} ${response.statusText}`);
    }

    const html = await response.text();
    
    // Extract text content from HTML
    const content = extractTextFromHTML(html, url);

    // Update the knowledge source with the extracted content
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    const { error: updateError } = await supabase
      .from('knowledge_sources')
      .update({
        content: content,
        status: 'completed',
        metadata: {
          title: extractTitle(html),
          word_count: content.split(/\s+/).length,
          crawled_at: new Date().toISOString(),
        }
      })
      .eq('id', sourceId);

    if (updateError) {
      console.error("Error updating source:", updateError);
      throw updateError;
    }

    console.log(`Successfully crawled ${url} - extracted ${content.length} characters`);

    return new Response(
      JSON.stringify({ 
        success: true, 
        content: content.substring(0, 200) + "...",
        length: content.length 
      }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (e) {
    console.error("crawl-website error:", e);
    return new Response(
      JSON.stringify({ 
        error: e instanceof Error ? e.message : "Unknown error",
        details: e instanceof Error ? e.stack : undefined
      }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});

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
