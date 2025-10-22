import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { GoogleGenAI } from 'https://esm.sh/@google/genai@0.15.0';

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
    
    const GEMINI_API_KEY = Deno.env.get("GEMINI_API_KEY");
    if (!GEMINI_API_KEY) {
      throw new Error("GEMINI_API_KEY is not configured");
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

    // Function to generate query embedding using Jina AI
    const generateQueryEmbedding = async (query: string): Promise<number[] | null> => {
      const jinaApiKey = Deno.env.get('JINA_API_KEY');
      if (!jinaApiKey) {
        console.warn('No Jina API key available - using basic text search instead of semantic search');
        return null;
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
            input: [query],
          }),
        });

        if (!response.ok) {
          console.warn(`Query embedding generation failed: ${response.status}`);
          return null;
        }

        const data = await response.json();
        return data.data?.[0]?.embedding || null;
      } catch (error) {
        console.warn('Failed to generate query embedding:', error);
        return null;
      }
    };

    // Get the user's latest message for semantic search
    const latestUserMessage = messages.filter(m => m.role === 'user').pop();
    const userQuery = latestUserMessage?.content || '';

    // Check if customer explicitly requests human assistance
    let customerRequestsHuman = false;
    const lowerUserQuery = userQuery.toLowerCase();
    console.log(`🔍 Checking user query for human request: "${userQuery}" (lowercase: "${lowerUserQuery}")`);

    if (lowerUserQuery.includes('talk to human') ||
        lowerUserQuery.includes('speak to human') ||
        lowerUserQuery.includes('human agent') ||
        lowerUserQuery.includes('talk to a human') ||
        lowerUserQuery.includes('speak to a human') ||
        lowerUserQuery.includes('connect to a human') ||
        lowerUserQuery.includes('transfer to human') ||
        lowerUserQuery.includes('connect to human') ||
        lowerUserQuery.includes('i want to talk to human') ||
        lowerUserQuery.includes('i want to talk to a human') ||
        lowerUserQuery.includes('need to speak to someone') ||
        lowerUserQuery.includes('talk to someone') ||
        lowerUserQuery.includes('speak to someone') ||
        lowerUserQuery.includes('connect me to') ||
        lowerUserQuery.includes('escalate') ||
        lowerUserQuery.includes('manager') ||
        lowerUserQuery.includes('representative') ||
        lowerUserQuery.includes('live chat') ||
        lowerUserQuery.includes('customer service') ||
        lowerUserQuery.includes('support agent')) {
      customerRequestsHuman = true;
      console.log('🚨 Customer explicitly requested human assistance');
    }

    // Try semantic search first, fallback to basic retrieval
    let knowledgeSources = null;
    let searchMethod = 'basic';

    if (userQuery) {
      const queryEmbedding = await generateQueryEmbedding(userQuery);

      // Skip semantic search for now - migration not applied yet
      console.log('Semantic search skipped - using basic text matching for now');
      // TODO: Enable semantic search after migration is applied
    }

    // Get all knowledge sources for this chatbot
    console.log(`🔍 Searching for knowledge sources for chatbot: ${chatbotId}`);

    const { data: basicResults, error: fetchError } = await supabase
      .from('knowledge_sources')
      .select('content, source_type, source_url, metadata, crawl_stats, created_at')
      .eq('chatbot_id', chatbotId)
      .eq('status', 'completed')
      .order('created_at', { ascending: false })
      .limit(10);

    if (fetchError) {
      console.error('❌ Error fetching knowledge sources:', fetchError);
    }

    knowledgeSources = basicResults || [];
    searchMethod = 'basic';

    console.log(`📚 Found ${knowledgeSources.length} completed knowledge sources`);

    if (knowledgeSources.length > 0) {
      console.log('📄 Knowledge sources summary:');
      knowledgeSources.forEach((ks, index) => {
        console.log(`  ${index + 1}. ${ks.source_type} - ${ks.source_url || 'Internal'} - Content: ${ks.content?.length || 0} chars`);
      });
    } else {
      console.log('⚠️  NO knowledge sources found for this chatbot. User will get generic responses.');
    }

    let contextInfo = '';
    if (knowledgeSources && knowledgeSources.length > 0) {
      console.log('🏗️  Building knowledge base context...');
      contextInfo = '\n\n=== KNOWLEDGE BASE ===\n\n';
      contextInfo += `You have access to the following information sources (Retrieved using: ${searchMethod.toUpperCase()} SEARCH). Use them to provide accurate, detailed answers:\n\n`;

      for (let i = 0; i < knowledgeSources.length; i++) {
        const ks = knowledgeSources[i];
        if (ks.content) {
          const sourceType = ks.source_type.toUpperCase();
          const sourceUrl = ks.source_url || 'Internal';
          const stats = (ks as any).crawl_stats || {};
          const crawlMethod = ks.metadata?.crawl_method || 'standard';
          const similarity = (ks as any).similarity;

          contextInfo += `--- SOURCE ${i + 1}: ${sourceType}`;
          if (crawlMethod === 'jina-ai') {
            contextInfo += ` (Jina AI Enhanced Crawl)`;
          } else if (crawlMethod === 'firecrawl') {
            contextInfo += ` (AI-Powered Crawl)`;
          }

          if (similarity && searchMethod === 'semantic') {
            contextInfo += ` | Relevance: ${Math.round(similarity * 100)}%`;
          }
          contextInfo += ` ---\n`;

          if (sourceUrl !== 'Internal') {
            contextInfo += `URL: ${sourceUrl}\n`;
          }

          if (stats.pages_crawled) {
            contextInfo += `Pages: ${stats.pages_crawled}`;
          }

          if (stats.images_found) {
            contextInfo += `, Images: ${stats.images_found}`;
          }

          if (stats.links_processed) {
            contextInfo += `, Links: ${stats.links_processed}`;
          }

          if (stats.total_characters) {
            contextInfo += `\nContent Size: ${Math.round(stats.total_characters / 1000)}K characters`;
          }

          contextInfo += `\n\n${ks.content}\n\n`;
          contextInfo += `--- END OF SOURCE ${i + 1} ---\n\n`;
        }
      }

      contextInfo += '\n=== END OF KNOWLEDGE BASE ===\n\n';
      contextInfo += 'IMPORTANT INSTRUCTIONS:\n';
      contextInfo += '- Always cite the source when using information from the knowledge base\n';
      contextInfo += '- The content includes markdown formatting - use it to understand structure\n';

      if (searchMethod === 'semantic') {
        contextInfo += '- Sources are ranked by semantic relevance to your query - prioritize higher relevance sources\n';
        contextInfo += '- The semantic search found the most contextually relevant information for your question\n';
      }

      contextInfo += '- If the user asks something covered in the knowledge base, provide detailed information from it\n';
      contextInfo += '- If information is not in the knowledge base, clearly state that\n';
      contextInfo += '- Use specific details, numbers, and facts from the knowledge base when relevant\n';
      contextInfo += '- For website sources, you can reference images and visual elements that were detected during crawling\n';
      contextInfo += '- Organize information logically and comprehensively\n\n';

      console.log(`✅ Knowledge base context built: ${contextInfo.length} characters`);
      console.log(`📋 Context preview: ${contextInfo.substring(0, 500)}...`);
    } else {
      console.log('⚠️  NO context info built - chatbot will use generic system prompt only');
    }

    const systemPrompt = chatbot.system_prompt + contextInfo;
    console.log(`🤖 Final system prompt length: ${systemPrompt.length} characters`);

    // If customer requested human assistance immediately, trigger email notification
    if (customerRequestsHuman) {
      try {
        console.log('🚨 Customer requested human - triggering email notification');

        // Call the dedicated email notification function
        const emailResponse = await supabase.functions.invoke('send-agent-notification', {
          body: {
            chatbotId: chatbotId,
            conversationId: conversationId || 'unknown',
            customerMessage: userQuery,
            customerName: extractCustomerName(messages),
            customerEmail: extractCustomerEmail(messages)
          }
        });

        let emailSent = false;
        if (emailResponse.data && emailResponse.data.success) {
          emailSent = true;
          console.log(`📧 Email notification sent successfully: ${emailResponse.data.emailId}`);
        } else {
          console.error('Failed to send email notification:', emailResponse.error);
        }

        // Return appropriate response (keep it simple and engaging)
        const immediateResponse = emailSent
          ? `🔄 Connecting you to a human agent now...\n\nI've notified our team and someone will join this conversation shortly. Please hold on while I get you connected! ⏳`
          : "🔄 Connecting you to a human agent...\n\nI'm working on getting someone to help you. Please hold on for just a moment! ⏳";

        const readable = new ReadableStream({
          start(controller) {
            const responseChunk = {
              choices: [{
                delta: {
                  content: immediateResponse
                }
              }]
            };

            const sseData = `data: ${JSON.stringify(responseChunk)}\n\n`;
            controller.enqueue(new TextEncoder().encode(sseData));
            controller.enqueue(new TextEncoder().encode("data: [DONE]\n\n"));
            controller.close();
          }
        });

        return new Response(readable, {
          headers: {
            ...corsHeaders,
            "Content-Type": "text/event-stream",
            "Cache-Control": "no-cache",
            "Connection": "keep-alive"
          },
        });

      } catch (error) {
        console.error('Error handling human request:', error);

        const errorResponse = "I understand you'd like to speak with a human agent. There was an issue sending the notification, but I've logged your request. Please try contacting the business directly for immediate assistance.";

        const readable = new ReadableStream({
          start(controller) {
            const responseChunk = {
              choices: [{
                delta: {
                  content: errorResponse
                }
              }]
            };

            const sseData = `data: ${JSON.stringify(responseChunk)}\n\n`;
            controller.enqueue(new TextEncoder().encode(sseData));
            controller.enqueue(new TextEncoder().encode("data: [DONE]\n\n"));
            controller.close();
          }
        });

        return new Response(readable, {
          headers: {
            ...corsHeaders,
            "Content-Type": "text/event-stream",
            "Cache-Control": "no-cache",
            "Connection": "keep-alive"
          },
        });
      }
    }

    // Convert OpenAI-style messages to Gemini contents format
    const contents = [];

    // Add system prompt as first user message if provided
    if (systemPrompt) {
      contents.push({
        role: "user",
        parts: [{ text: systemPrompt }]
      });
      contents.push({
        role: "model",
        parts: [{ text: "I understand. I'll follow these instructions and use the knowledge base information to provide helpful responses." }]
      });
    }

    // Convert conversation messages to Gemini format
    for (const message of messages) {
      contents.push({
        role: message.role === "assistant" ? "model" : "user",
        parts: [{ text: message.content }]
      });
    }

    // Initialize Google GenAI with latest model and thinking capabilities
    console.log('🚀 Initializing Google GenAI with latest model...');

    const ai = new GoogleGenAI({
      apiKey: GEMINI_API_KEY,
    });

    const tools = [
      {
        googleSearch: {}
      },
    ];

    const config = {
      thinkingConfig: {
        thinkingBudget: -1, // Unlimited thinking budget
      },
      tools,
    };

    const modelName = 'gemini-flash-latest'; // Use the latest model as specified
    console.log(`🧠 Using model: ${modelName} with thinking capabilities enabled`);

    // Generate streaming response
    const response = await ai.models.generateContentStream({
      model: modelName,
      config,
      contents,
    });

    // Convert Google GenAI streaming response to OpenAI-style streaming format
    console.log('📡 Processing streaming response...');

    const readable = new ReadableStream({
      async start(controller) {
        try {
          console.log('🔄 Starting to process stream chunks...');

          let fullResponse = '';
          let shouldTriggerHandoff = false;
          let handoffReason = '';

          for await (const chunk of response) {
            if (chunk.text) {
              console.log('📝 Received chunk:', chunk.text.substring(0, 100) + '...');

              fullResponse += chunk.text;

              // Check if AI is indicating need for human handoff
              const lowerChunk = chunk.text.toLowerCase();
              if (lowerChunk.includes('contact support') ||
                  lowerChunk.includes('speak to human') ||
                  lowerChunk.includes('escalate') ||
                  lowerChunk.includes('complex issue') ||
                  lowerChunk.includes('need assistance')) {
                shouldTriggerHandoff = true;
                handoffReason = 'AI suggested human assistance';
              }

              // Convert to OpenAI-style format
              const openAIFormat = {
                choices: [{
                  delta: {
                    content: chunk.text
                  }
                }]
              };

              const sseData = `data: ${JSON.stringify(openAIFormat)}\n\n`;
              controller.enqueue(new TextEncoder().encode(sseData));
            }
          }

          // After AI response is complete, check for handoff triggers
          if (shouldTriggerHandoff || customerRequestsHuman) {
            const handoffReason = customerRequestsHuman
              ? 'Customer explicitly requested human assistance'
              : 'AI suggested human assistance needed';

            await triggerLiveChatHandoff(
              chatbotId,
              conversationId || 'unknown',
              userQuery,
              fullResponse,
              messages
            );
          }

          // Send completion signal
          console.log('✅ Stream completed successfully');
          controller.enqueue(new TextEncoder().encode("data: [DONE]\n\n"));
          controller.close();

        } catch (error) {
          console.error("❌ Error processing Google GenAI stream:", error);

          // Send error response in OpenAI format
          const errorResponse = {
            choices: [{
              delta: {
                content: "I apologize, but I encountered an error while processing your request. Please try again."
              }
            }]
          };

          const sseData = `data: ${JSON.stringify(errorResponse)}\n\n`;
          controller.enqueue(new TextEncoder().encode(sseData));
          controller.enqueue(new TextEncoder().encode("data: [DONE]\n\n"));
          controller.close();
        }
      }
    });

    return new Response(readable, {
      headers: {
        ...corsHeaders,
        "Content-Type": "text/event-stream",
        "Cache-Control": "no-cache",
        "Connection": "keep-alive"
      },
    });
  } catch (e) {
    console.error("chat error:", e);
    return new Response(
      JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});

// Function to trigger live chat handoff
async function triggerLiveChatHandoff(
  chatbotId: string,
  conversationId: string,
  userQuery: string,
  aiResponse: string,
  messages: any[]
) {
  try {
    console.log(`🚨 Triggering live chat handoff for chatbot: ${chatbotId}`);

    // Extract customer information from conversation
    const customerName = extractCustomerName(messages);
    const customerEmail = extractCustomerEmail(messages);
    const isVIP = checkIfVIP(customerEmail);

    // Create AI summary of the conversation
    const aiSummary = `Customer Query: ${userQuery.substring(0, 200)}...\n\nAI attempted to help but suggested human assistance. Last AI response: ${aiResponse.substring(0, 300)}...`;

    // Call live chat handoff service
    const response = await fetch(`${Deno.env.get('SUPABASE_URL')}/functions/v1/live-chat-handoff`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')}`
      },
      body: JSON.stringify({
        action: 'trigger-handoff',
        chatbotId,
        conversationId,
        customerName,
        customerEmail,
        escalationReason: 'AI suggested human assistance needed',
        aiSummary,
        messageHistory: messages.slice(-10), // Last 10 messages for context
        isVIP
      })
    });

    const result = await response.json();
    if (result.success) {
      console.log(`✅ Live chat handoff triggered successfully: ${result.sessionId}`);
    } else {
      console.error(`❌ Failed to trigger handoff: ${result.message}`);
    }

  } catch (error) {
    console.error('Live chat handoff trigger failed:', error);
  }
}

// Helper functions to extract customer information
function extractCustomerName(messages: any[]): string | undefined {
  for (const message of messages) {
    if (message.role === 'user') {
      // Look for patterns like "I'm John" or "My name is Sarah"
      const nameMatch = message.content.match(/(?:i'm|i am|my name is|call me)\s+([a-zA-Z]+)/i);
      if (nameMatch) {
        return nameMatch[1];
      }
    }
  }
  return undefined;
}

function extractCustomerEmail(messages: any[]): string | undefined {
  for (const message of messages) {
    if (message.role === 'user') {
      // Look for email patterns
      const emailMatch = message.content.match(/([a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})/);
      if (emailMatch) {
        return emailMatch[1];
      }
    }
  }
  return undefined;
}

function checkIfVIP(email?: string): boolean {
  if (!email) return false;

  // Basic VIP detection - in production this would check against configured patterns
  const vipDomains = ['enterprise.com', 'corporation.com', 'bigcorp.com'];
  const domain = email.split('@')[1]?.toLowerCase();

  return vipDomains.some(vipDomain => domain?.includes(vipDomain));
}