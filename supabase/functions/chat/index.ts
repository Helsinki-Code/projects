import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { messages, chatbotId, conversationId } = await req.json();
    
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) {
      throw new Error("LOVABLE_API_KEY is not configured");
    }

    // Get chatbot configuration
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    const { data: chatbot, error: chatbotError } = await supabase
      .from('chatbots')
      .select('system_prompt, model')
      .eq('id', chatbotId)
      .single();

    if (chatbotError || !chatbot) {
      console.error('Failed to fetch chatbot:', chatbotError);
      throw new Error('Chatbot not found');
    }

    // Get knowledge sources for context with crawl stats
    const { data: knowledgeSources } = await supabase
      .from('knowledge_sources')
      .select('content, source_type, source_url, metadata, crawl_stats')
      .eq('chatbot_id', chatbotId)
      .eq('status', 'completed');

    let contextInfo = '';
    if (knowledgeSources && knowledgeSources.length > 0) {
      contextInfo = '\n\n=== KNOWLEDGE BASE ===\n\n';
      contextInfo += 'You have access to the following information sources. Use them to provide accurate, detailed answers:\n\n';
      
      for (const ks of knowledgeSources) {
        if (ks.content) {
          const sourceType = ks.source_type.toUpperCase();
          const sourceUrl = ks.source_url || 'Internal';
          const stats = (ks as any).crawl_stats || {};
          const crawlMethod = ks.metadata?.crawl_method || 'standard';
          
          contextInfo += `--- SOURCE: ${sourceType}`;
          if (crawlMethod === 'firecrawl') {
            contextInfo += ` (AI-Powered Crawl)`;
          }
          contextInfo += ` ---\n`;
          
          if (sourceUrl !== 'Internal') {
            contextInfo += `URL: ${sourceUrl}\n`;
          }
          
          if (stats.pages_crawled) {
            contextInfo += `Pages: ${stats.pages_crawled}\n`;
          }
          
          if (stats.total_characters) {
            contextInfo += `Content Size: ${Math.round(stats.total_characters / 1000)}K characters\n`;
          }
          
          contextInfo += `\n${ks.content}\n\n`;
          contextInfo += `--- END OF SOURCE ---\n\n`;
        }
      }
      
      contextInfo += '\n=== END OF KNOWLEDGE BASE ===\n\n';
      contextInfo += 'IMPORTANT INSTRUCTIONS:\n';
      contextInfo += '- Always cite the source when using information from the knowledge base\n';
      contextInfo += '- The content includes markdown formatting - use it to understand structure\n';
      contextInfo += '- If the user asks something covered in the knowledge base, provide detailed information from it\n';
      contextInfo += '- If information is not in the knowledge base, clearly state that\n';
      contextInfo += '- Use specific details, numbers, and facts from the knowledge base when relevant\n';
      contextInfo += '- Organize information logically and comprehensively\n\n';
    }

    const systemPrompt = chatbot.system_prompt + contextInfo;

    // Call Lovable AI
    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: chatbot.model || "google/gemini-2.5-flash",
        messages: [
          { role: "system", content: systemPrompt },
          ...messages,
        ],
        stream: true,
      }),
    });

    if (!response.ok) {
      if (response.status === 429) {
        return new Response(
          JSON.stringify({ error: "Rate limits exceeded, please try again later." }),
          { status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      if (response.status === 402) {
        return new Response(
          JSON.stringify({ error: "Payment required, please add funds to your workspace." }),
          { status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      const errorText = await response.text();
      console.error("AI gateway error:", response.status, errorText);
      return new Response(
        JSON.stringify({ error: "AI gateway error" }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    return new Response(response.body, {
      headers: { ...corsHeaders, "Content-Type": "text/event-stream" },
    });
  } catch (e) {
    console.error("chat error:", e);
    return new Response(
      JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});