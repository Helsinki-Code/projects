/**
 * ENHANCED CHAT FUNCTION WITH INTEGRATED AGENT SYSTEM
 * All-in-one file - no external imports needed
 */

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { GoogleGenAI } from 'https://esm.sh/@google/genai@0.15.0';

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS, GET",
};

Deno.serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }
  
  try {

    const { messages, chatbotId, conversationId, sessionId } = await req.json();

    const GEMINI_API_KEY = Deno.env.get("GEMINI_API_KEY");
    if (!GEMINI_API_KEY) {
      throw new Error("GEMINI_API_KEY is not configured");
    }

    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    const { data: chatbot, error: chatbotError } = await supabase
      .from('chatbots')
      .select('system_prompt, model, user_id, name')
      .eq('id', chatbotId)
      .single();

    if (chatbotError || !chatbot) {
      console.error('Failed to fetch chatbot:', chatbotError);
      throw new Error('Chatbot not found');
    }

    const latestUserMessage = messages.filter((m: any) => m.role === 'user').pop();
    const userQuery = latestUserMessage?.content || '';

    console.log(`\n🎯 ===== NEW CHAT REQUEST =====`);
    console.log(`📝 User Query: "${userQuery}"`);

    // EXTRACT CUSTOMER INFO
    const customerInfo = extractCustomerInfo(messages);
    console.log(`👤 Customer Info:`, customerInfo);

    // ========================================
    // HANDLE ACTION BUTTONS (Priority handling)
    // ========================================

    // ACTION: Create Live Chat Session
    if (userQuery === '__ACTION__:LIVE_CHAT' || userQuery === '__ACTION__:TALK_TO_HUMAN') {
      console.log(`🔴 ACTION: User clicked LIVE CHAT button`);

      // Create live chat session IMMEDIATELY - NO INFO REQUIRED!
      const liveChatSession = await initiateLiveChatHandoff(
        supabase,
        chatbotId,
        conversationId,
        null, // No ticket ID needed
        customerInfo, // Can be empty
        messages // Pass the full message history!
      );

      if (liveChatSession) {
        // Send email notification to owner
        await sendLiveChatNotificationEmail(supabase, chatbot, liveChatSession);

        const msg = `🔴 **LIVE CHAT READY!**\n\nYou're now connected to our live chat system. A human agent will join shortly and continue helping you right here in this chat window.\n\n_Waiting for agent to join..._`;
        return streamResponse(msg);
      }

      return streamResponse("I'm having trouble connecting you to a human agent right now. Please try again in a moment.");
    }

    // ACTION: Create Support Ticket
    if (userQuery === '__ACTION__:CREATE_TICKET') {
      console.log(`🎫 ACTION: User clicked CREATE TICKET button`);

      if (!customerInfo.name || !customerInfo.email) {
        return streamResponse("To create a ticket, I'll need your name and email first. Could you please provide those?");
      }

      const ticketResult = await createSupportTicket(supabase, chatbotId, conversationId, customerInfo, 'User requested support via ticket button', messages, chatbot);

      if (ticketResult.success) {
        return streamResponse(ticketResult.message + `\n\n_We'll reach out to ${customerInfo.email} within 24 hours._`);
      }

      return streamResponse("I encountered an issue creating your ticket. Please email us directly and we'll help you right away.");
    }

    // ACTION: Book Appointment
    if (userQuery === '__ACTION__:BOOK_APPOINTMENT') {
      console.log(`📅 ACTION: User clicked BOOK APPOINTMENT button`);

      if (!customerInfo.name || !customerInfo.email) {
        return streamResponse("To book an appointment, I'll need your name and email first. Could you please provide those?");
      }

      if (!chatbot.calendar_integration?.access_token) {
        return streamResponse("Appointment booking is not available at the moment. Would you like to create a support ticket instead?");
      }

      // Start appointment flow
      return streamResponse("Great! Let me check available appointment slots for you. What day would you prefer? (e.g., tomorrow, next Monday, etc.)");
    }

    // CHECK IF CUSTOMER WANTS HUMAN SUPPORT
    const wantsHuman = detectHumanRequest(userQuery);
    const wantsUrgentChat = detectUrgentChatRequest(userQuery);

    // Check if there's a pending live chat request
    let hasPendingLiveChat = false;

    if (conversationId) {
      const { data: conversation, error: convError } = await supabase
        .from('conversations')
        .select('metadata')
        .eq('id', conversationId)
        .single();

      console.log('🔍 Conversation check:', { conversationId, found: !!conversation, metadata: conversation?.metadata });

      if (!convError && conversation?.metadata?.pendingLiveChat === true) {
        hasPendingLiveChat = true;
        console.log('✅ PENDING LIVE CHAT FOUND!');
      }
    }

    if (wantsHuman || wantsUrgentChat || hasPendingLiveChat) {
      console.log(`🚨 CUSTOMER WANTS HUMAN - Creating live chat session directly`);
      console.log(`   wantsHuman: ${wantsHuman}, wantsUrgentChat: ${wantsUrgentChat}, hasPendingLiveChat: ${hasPendingLiveChat}`);

      // Create live chat session IMMEDIATELY - NO INFO REQUIRED!
      console.log(`   Customer Info:`, customerInfo);

      const liveChatSession = await initiateLiveChatHandoff(
        supabase,
        chatbotId,
        conversationId,
        null, // No ticket ID needed
        customerInfo, // Can be empty
        messages // Pass the full message history!
      );

      if (liveChatSession) {
        console.log(`✅ Live chat session created: ${liveChatSession.id}`);

        // Send email notification to owner
        await sendLiveChatNotificationEmail(supabase, chatbot, liveChatSession);

        const responseMessage = `🔴 **LIVE CHAT READY!**\n\nYou're now connected to our live chat system. A human agent will join shortly and continue helping you right here in this chat window.\n\n_Waiting for agent to join..._`;

        return streamResponse(responseMessage);
      } else {
        console.error('❌ Failed to create live chat session');
        return streamResponse("I'm having trouble connecting you to a human agent right now. Please try again in a moment, or contact us directly.");
      }
    }

    // CHECK IF USER IS SELECTING AN APPOINTMENT SLOT
    const slotSelectionMatch = userQuery.match(/^(\d+)$/);
    if (slotSelectionMatch) {
      // User might be selecting a slot from previous appointment options
      const slotNumber = parseInt(slotSelectionMatch[1]);
      if (slotNumber >= 1 && slotNumber <= 10) {
        // Check conversation metadata for pending appointment slots
        const { data: conversation } = await supabase
          .from('conversations')
          .select('metadata')
          .eq('id', conversationId)
          .single();

        if (conversation?.metadata?.pendingAppointmentSlots) {
          const selectedSlot = conversation.metadata.pendingAppointmentSlots[slotNumber - 1];
          if (selectedSlot) {
            const bookingResult = await bookSelectedAppointment(supabase, chatbotId, conversationId, customerInfo, selectedSlot);

            // Clear pending slots after booking
            await supabase.from('conversations').update({
              metadata: { ...conversation.metadata, pendingAppointmentSlots: null }
            }).eq('id', conversationId);

            return streamResponse(bookingResult.message);
          }
        }
      }
    }

    // CHECK IF CUSTOMER WANTS TO BOOK APPOINTMENT
    const wantsAppointment = detectAppointmentRequest(userQuery);

    if (wantsAppointment && chatbot.calendar_integration?.access_token) {
      console.log(`📅 CUSTOMER WANTS APPOINTMENT`);

      const appointmentResponse = await handleAppointmentBooking(supabase, chatbotId, conversationId, customerInfo, userQuery, messages);

      if (appointmentResponse.success && appointmentResponse.pendingSlots) {
        // Store pending slots in conversation metadata
        await supabase.from('conversations').update({
          metadata: { pendingAppointmentSlots: appointmentResponse.pendingSlots }
        }).eq('id', conversationId);
      }

      if (appointmentResponse.success) {
        return streamResponse(appointmentResponse.message);
      }
    }

    // Continue with normal AI processing + knowledge base
    let systemPrompt = chatbot.system_prompt;

    // Get knowledge sources
    const queryEmbedding = await generateQueryEmbedding(userQuery);
    const knowledgeSources = await getKnowledgeSources(supabase, chatbotId, queryEmbedding);

    if (knowledgeSources.length > 0) {
      const knowledgeContext = formatKnowledgeContext(knowledgeSources);
      systemPrompt += knowledgeContext;
      console.log(`📚 Added ${knowledgeSources.length} knowledge sources`);
    }

    // Convert to Gemini format
    const contents = [];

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

    for (const message of messages) {
      contents.push({
        role: message.role === "assistant" ? "model" : "user",
        parts: [{ text: message.content }]
      });
    }

    const ai = new GoogleGenAI({ apiKey: GEMINI_API_KEY });

    const response = await ai.models.generateContentStream({
      model: 'gemini-flash-latest',
      config: {
        thinkingConfig: { thinkingBudget: -1 },
        tools: [{ googleSearch: {} }],
      },
      contents,
    });

    const readable = new ReadableStream({
      async start(controller) {
        try {
          for await (const chunk of response) {
            if (chunk.text) {
              const openAIFormat = {
                choices: [{ delta: { content: chunk.text } }]
              };
              controller.enqueue(new TextEncoder().encode(`data: ${JSON.stringify(openAIFormat)}\n\n`));
            }
          }
          controller.enqueue(new TextEncoder().encode("data: [DONE]\n\n"));
          controller.close();
        } catch (error) {
          console.error("Stream error:", error);
          controller.error(error);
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
    console.error("❌ CHAT ERROR:", e);
    console.error("Error details:", e instanceof Error ? e.message : String(e));
    return new Response(
      JSON.stringify({
        error: e instanceof Error ? e.message : "Unknown error",
        stack: e instanceof Error ? e.stack : undefined
      }),
      {
        status: 500,
        headers: {
          ...corsHeaders,
          "Content-Type": "application/json"
        }
      }
    );
  }
});

// ===== HELPER FUNCTIONS =====

function streamResponse(text: string): Response {
  const readable = new ReadableStream({
    start(controller) {
      const chunk = { choices: [{ delta: { content: text } }] };
      controller.enqueue(new TextEncoder().encode(`data: ${JSON.stringify(chunk)}\n\n`));
      controller.enqueue(new TextEncoder().encode("data: [DONE]\n\n"));
      controller.close();
    }
  });
  return new Response(readable, {
    headers: { ...corsHeaders, "Content-Type": "text/event-stream", "Cache-Control": "no-cache", "Connection": "keep-alive" },
  });
}

function detectHumanRequest(query: string): boolean {
  const lower = query.toLowerCase();
  return [
    'talk to human', 'speak to human', 'human agent', 'talk to a human',
    'speak to a human', 'connect to a human', 'transfer to human',
    'i want to talk to human', 'need to speak to someone', 'talk to someone',
    'speak to someone', 'connect me to', 'escalate', 'manager',
    'representative', 'live chat', 'customer service', 'support agent',
    'real person', 'actual person', 'human help', 'human support'
  ].some(trigger => lower.includes(trigger));
}

function detectUrgentChatRequest(query: string): boolean {
  const lower = query.toLowerCase();
  return [
    'talk now', 'chat now', 'speak now', 'right now', 'immediately',
    'urgent', 'emergency', 'asap', 'need help now', 'need help right now',
    'talk to someone now', 'speak to someone now', 'live chat',
    'chat with agent', 'chat with human', 'start chat', 'begin chat',
    'connect me now', 'i need help now', 'immediate help', 'help me now'
  ].some(trigger => lower.includes(trigger));
}

function extractCustomerInfo(messages: any[]): any {
  const info: any = {};
  for (const msg of messages) {
    if (msg.role === 'user') {
      const content = msg.content;
      if (!info.name) {
        const nameMatch = content.match(/(?:i'm|i am|my name is|call me)\s+([a-zA-Z]+(?:\s+[a-zA-Z]+)?)/i);
        if (nameMatch) info.name = nameMatch[1];
      }
      if (!info.email) {
        const emailMatch = content.match(/\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b/);
        if (emailMatch) info.email = emailMatch[0];
      }
      if (!info.phone) {
        const phoneMatch = content.match(/\b\d{3}[-.]?\d{3}[-.]?\d{4}\b/);
        if (phoneMatch) info.phone = phoneMatch[0];
      }
    }
  }
  return info;
}

async function createSupportTicket(supabase: any, chatbotId: string, conversationId: string, customerInfo: any, query: string, messages: any[], chatbot: any) {
  try {
    console.log('🎫 Creating support ticket...');

    // Ask for info if missing
    if (!customerInfo.name || !customerInfo.email) {
      return {
        success: false,
        ticketId: null,
        message: "I'd be happy to connect you with our support team! To create your support ticket, I'll need your name and email address. Could you please provide those?"
      };
    }

    // Get owner email
    const { data: ownerData } = await supabase.auth.admin.getUserById(chatbot.user_id);
    const ownerEmail = ownerData?.user?.email || ownerData?.email;

    if (!ownerEmail) {
      console.error('Owner email not found');
      return { success: false, ticketId: null, message: "I encountered an error. Please try contacting support directly." };
    }

    // Classify ticket
    const classification = classifyTicket(query);

    // Generate summary
    const aiSummary = generateSummary(messages, query);

    // Insert ticket
    const { data: ticket, error } = await supabase
      .from('tickets')
      .insert({
        chatbot_id: chatbotId,
        conversation_id: conversationId,
        customer_name: customerInfo.name,
        customer_email: customerInfo.email,
        customer_phone: customerInfo.phone,
        subject: `${classification.category}: ${query.substring(0, 60)}...`,
        description: query,
        category: classification.category,
        priority: classification.priority,
        ai_summary: aiSummary,
        ai_sentiment: classification.sentiment,
        escalation_reason: classification.escalationReason,
        message_history: messages.slice(-10),
        status: 'open',
        tags: classification.tags,
      })
      .select()
      .single();

    if (error) {
      console.error('Ticket creation error:', error);
      throw error;
    }

    console.log(`✅ Ticket created: ${ticket.ticket_number}`);

    // Send email notification
    await sendTicketEmail(ownerEmail, ticket, customerInfo, chatbot.name);

    const responseMsg = classification.priority === 'urgent' || classification.priority === 'critical'
      ? `🚨 I've created an urgent support ticket (#${ticket.ticket_number}) and notified our team immediately.\n\nOur team will reach out to you shortly at ${customerInfo.email}.\n\nYou'll also receive a confirmation email with your ticket details.`
      : `✅ I've created a support ticket (#${ticket.ticket_number}) for you.\n\nOur team will review your request and reach out to ${customerInfo.email} within 24 hours.\n\nYou'll receive a confirmation email shortly.`;

    return { success: true, ticketId: ticket.id, message: responseMsg };

  } catch (error: any) {
    console.error('Ticket creation failed:', error);
    return { success: false, ticketId: null, message: "I encountered an issue creating your ticket. Please contact us directly and we'll help you right away." };
  }
}

function classifyTicket(query: string) {
  const lower = query.toLowerCase();
  let category = 'general', priority = 'medium', sentiment = 'neutral';
  const tags: string[] = [];

  if (/\b(buy|purchase|price|pricing|payment|billing|invoice|refund)\b/i.test(query)) {
    category = 'billing'; tags.push('financial');
  } else if (/\b(bug|error|broken|not working|crash|issue)\b/i.test(query)) {
    category = 'technical'; tags.push('technical-issue');
  } else if (/\b(demo|trial|sales|quote)\b/i.test(query)) {
    category = 'sales'; tags.push('potential-customer');
  }

  if (/\b(urgent|asap|immediately|emergency|critical)\b/i.test(query)) {
    priority = 'urgent'; tags.push('urgent');
  } else if (/\b(important|soon|high priority)\b/i.test(query)) {
    priority = 'high';
  }

  if (/\b(angry|frustrated|terrible|awful|horrible)\b/i.test(query)) {
    sentiment = 'negative'; tags.push('unhappy-customer');
  }

  return {
    category,
    priority,
    sentiment,
    escalationReason: 'Customer requested human assistance',
    tags
  };
}

function generateSummary(messages: any[], query: string): string {
  const recent = messages.slice(-5);
  let summary = `Current request: ${query}\n\nRecent context:\n`;
  recent.forEach((msg, i) => {
    const role = msg.role === 'user' ? 'Customer' : 'AI';
    summary += `${i + 1}. ${role}: ${msg.content.substring(0, 100)}...\n`;
  });
  return summary;
}

async function sendTicketEmail(ownerEmail: string, ticket: any, customerInfo: any, botName: string) {
  try {
    const resendKey = Deno.env.get('RESEND_API_KEY');
    if (!resendKey) {
      console.warn('No Resend API key');
      return;
    }

    const priorityEmojis: Record<string, string> = { low: '🟢', medium: '🟡', high: '🟠', urgent: '🔴', critical: '🚨' };

    const html = `
      <!DOCTYPE html>
      <html><head><meta charset="utf-8"></head>
      <body style="margin:0;padding:0;font-family:Arial,sans-serif;background:#f5f5f5;">
        <div style="max-width:600px;margin:0 auto;background:white;">
          <div style="background:linear-gradient(135deg,#667eea 0%,#764ba2 100%);padding:30px;color:white;text-align:center;">
            <h1 style="margin:0;font-size:24px;">🎫 New Support Ticket</h1>
            <p style="margin:10px 0 0 0;opacity:0.9;">${botName}</p>
          </div>
          <div style="padding:30px;">
            <div style="text-align:center;margin-bottom:20px;">
              <span style="background:#dc3545;color:white;padding:8px 20px;border-radius:20px;font-size:14px;font-weight:bold;">
                ${priorityEmojis[ticket.priority]} ${ticket.priority.toUpperCase()} PRIORITY
              </span>
            </div>
            <div style="background:#f8f9fa;padding:20px;border-radius:8px;margin:20px 0;">
              <p style="color:#999;font-size:12px;margin:0 0 5px 0;">TICKET NUMBER</p>
              <p style="color:#333;font-size:20px;font-weight:bold;margin:0;font-family:monospace;">${ticket.ticket_number}</p>
            </div>
            <h2 style="color:#333;">Customer Information:</h2>
            <p><strong>Name:</strong> ${customerInfo.name || 'Not provided'}</p>
            <p><strong>Email:</strong> ${customerInfo.email || 'Not provided'}</p>
            <h2 style="color:#333;">Issue:</h2>
            <div style="background:#fff3cd;border-left:4px solid #ffc107;padding:15px;border-radius:0 8px 8px 0;">
              <p style="margin:0;"><strong>Subject:</strong> ${ticket.subject}</p>
            </div>
            <div style="background:#f8f9fa;padding:15px;border-radius:8px;margin:15px 0;">
              <p style="margin:0;">${ticket.description}</p>
            </div>
            ${ticket.ai_summary ? `<div style="background:#e3f2fd;padding:15px;border-radius:8px;"><p style="color:#1976d2;margin:0;font-size:13px;">${ticket.ai_summary}</p></div>` : ''}
          </div>
          <div style="background:#f8f9fa;padding:20px;text-align:center;font-size:12px;color:#999;">
            AmroBot AI • Reply to respond to customer
          </div>
        </div>
      </body></html>
    `;

    const emailRes = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${resendKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: 'AmroBot AI <alerts@agentic-ai.ltd>',
        to: [ownerEmail],
        reply_to: customerInfo.email,
        subject: `${priorityEmojis[ticket.priority]} New Ticket #${ticket.ticket_number}: ${ticket.subject}`,
        html,
        tags: [
          { name: 'type', value: 'ticket-notification' },
          { name: 'ticket_id', value: ticket.id }
        ]
      })
    });

    if (emailRes.ok) {
      const result = await emailRes.json();
      console.log(`✅ Email sent: ${result.id}`);
    }
  } catch (error) {
    console.error('Email send failed:', error);
  }
}

async function sendLiveChatNotificationEmail(supabase: any, chatbot: any, session: any) {
  try {
    console.log('📧 Sending live chat notification email...');

    // Get owner email
    const { data: ownerData } = await supabase.auth.admin.getUserById(chatbot.user_id);
    const ownerEmail = ownerData?.user?.email || ownerData?.email;

    if (!ownerEmail) {
      console.error('Owner email not found');
      return;
    }

    const resendKey = Deno.env.get('RESEND_API_KEY');
    if (!resendKey) {
      console.warn('No Resend API key');
      return;
    }

    // Use the stored live_chat_url from the database if available, otherwise build it
    const liveChatUrl = session.live_chat_url || 
      `${Deno.env.get('FRONTEND_URL') || 'https://test.amrobotai.com'}/live-chat/${session.id}`;

    const html = `
      <!DOCTYPE html>
      <html><head><meta charset="utf-8"></head>
      <body style="margin:0;padding:0;font-family:Arial,sans-serif;background:#f5f5f5;">
        <div style="max-width:600px;margin:0 auto;background:white;">
          <div style="background:linear-gradient(135deg,#dc2626 0%,#991b1b 100%);padding:30px;color:white;text-align:center;">
            <h1 style="margin:0;font-size:28px;">🔴 LIVE CHAT REQUEST</h1>
            <p style="margin:10px 0 0 0;opacity:0.9;font-size:18px;">Customer wants to chat NOW!</p>
          </div>
          <div style="padding:40px;text-align:center;">
            <div style="background:#fef2f2;border-left:4px solid #dc2626;padding:20px;border-radius:8px;margin:20px 0;">
              <p style="margin:0;font-size:16px;color:#991b1b;"><strong>A customer is waiting to chat with you in real-time!</strong></p>
            </div>

            <div style="background:#f8f9fa;padding:20px;border-radius:8px;margin:30px 0;">
              <p style="color:#666;font-size:14px;margin:0 0 10px 0;">Customer Information</p>
              <p style="margin:5px 0;"><strong>Name:</strong> ${session.customer_name || 'Unknown'}</p>
              <p style="margin:5px 0;"><strong>Email:</strong> ${session.customer_email || 'Not provided'}</p>
              <p style="margin:5px 0;"><strong>Session ID:</strong> ${session.id.substring(0, 8)}...</p>
            </div>

            <a href="${liveChatUrl}" style="display:inline-block;background:linear-gradient(135deg,#dc2626 0%,#991b1b 100%);color:white;padding:16px 40px;text-decoration:none;border-radius:8px;font-size:18px;font-weight:bold;margin:20px 0;box-shadow:0 4px 12px rgba(220,38,38,0.3);">
              🚀 JOIN LIVE CHAT NOW
            </a>

            <p style="color:#666;font-size:14px;margin:30px 0 10px 0;">Or copy this link:</p>
            <p style="background:#f8f9fa;padding:12px;border-radius:6px;font-family:monospace;font-size:12px;color:#333;word-break:break-all;">${liveChatUrl}</p>
          </div>
          <div style="background:#f8f9fa;padding:20px;text-align:center;font-size:12px;color:#999;">
            AmroBot AI • Respond quickly to keep your customers happy!
          </div>
        </div>
      </body></html>
    `;

    const emailRes = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${resendKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: 'AmroBot AI <alerts@agentic-ai.ltd>',
        to: [ownerEmail],
        subject: `🔴 LIVE CHAT REQUEST - Customer Waiting!`,
        html,
        tags: [
          { name: 'type', value: 'live-chat-notification' },
          { name: 'session_id', value: session.id }
        ]
      })
    });

    if (emailRes.ok) {
      const result = await emailRes.json();
      console.log(`✅ Live chat notification email sent: ${result.id}`);
    } else {
      const error = await emailRes.text();
      console.error('❌ Email send failed:', error);
    }
  } catch (error) {
    console.error('❌ Live chat notification email failed:', error);
  }
}

async function generateQueryEmbedding(query: string): Promise<number[] | null> {
  const jinaKey = Deno.env.get('JINA_API_KEY');
  if (!jinaKey) return null;
  try {
    const res = await fetch('https://api.jina.ai/v1/embeddings', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${jinaKey}` },
      body: JSON.stringify({ model: 'jina-embeddings-v4', input: [query] }),
    });
    if (!res.ok) return null;
    const data = await res.json();
    return data.data?.[0]?.embedding || null;
  } catch { return null; }
}

async function getKnowledgeSources(supabase: any, chatbotId: string, embedding: number[] | null): Promise<any[]> {
  if (embedding) {
    const { data } = await supabase.rpc('match_knowledge_sources', {
      query_embedding: embedding,
      match_threshold: 0.5,
      match_count: 5,
      p_chatbot_id: chatbotId
    });
    if (data && data.length > 0) return data;
  }

  const { data } = await supabase
    .from('knowledge_sources')
    .select('content, source_type, source_url, metadata, crawl_stats')
    .eq('chatbot_id', chatbotId)
    .eq('status', 'completed')
    .order('created_at', { ascending: false })
    .limit(5);

  return data || [];
}

function formatKnowledgeContext(sources: any[]): string {
  let context = '\n\n=== KNOWLEDGE BASE ===\n\n';
  sources.forEach((ks, i) => {
    if (ks.content) {
      context += `--- SOURCE ${i + 1}: ${ks.source_type?.toUpperCase() || 'SOURCE'} ---\n`;
      if (ks.source_url) context += `URL: ${ks.source_url}\n`;
      context += `\n${ks.content}\n\n`;
    }
  });
  context += '=== END OF KNOWLEDGE BASE ===\n\n';
  return context;
}

async function initiateLiveChatHandoff(
  supabase: any,
  chatbotId: string,
  conversationId: string,
  ticketId: string | null,
  customerInfo: any,
  messages: any[] = [] // Accept message history
): Promise<any | null> {
  try {
    console.log('🔴 Creating live chat session for human handoff...');
    console.log('🔴 Data:', { chatbotId, conversationId, ticketId, customerInfo });

    // Get chatbot owner
    const { data: chatbot } = await supabase
      .from('chatbots')
      .select('user_id')
      .eq('id', chatbotId)
      .single();

    if (!chatbot) {
      console.error('❌ Chatbot not found');
      return null;
    }

    const ownerId = chatbot.user_id;

    // Generate conversation_id if not provided (empty string becomes null, violates NOT NULL constraint)
    const finalConversationId = conversationId && conversationId.trim() !== ''
      ? conversationId
      : `live-chat-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;

    console.log('🔍 CONVERSATION ID CHECK:', {
      received: conversationId,
      final: finalConversationId,
      isEmpty: !conversationId || conversationId.trim() === ''
    });

    // Generate the live chat URL with correct domain
    const sessionId = crypto.randomUUID();
    const liveChatUrl = `${Deno.env.get('FRONTEND_URL') || 'https://test.amrobotai.com'}/live-chat/${sessionId}`;

    // Build AI summary from conversation history
    const conversationSummary = messages.slice(-10).map((msg: any) => {
      const role = msg.role === 'user' ? 'Customer' : 'Bot';
      return `${role}: ${msg.content}`;
    }).join('\n');

    const aiSummary = conversationSummary || 'Customer requested live chat support.';
    const escalationReason = 'Customer requested to speak with a human agent';

    const insertData = {
      id: sessionId,
      chatbot_id: chatbotId,
      conversation_id: finalConversationId,
      customer_name: customerInfo.name || 'Unknown',
      customer_email: customerInfo.email || 'unknown@email.com',
      session_status: 'waiting',
      live_chat_url: liveChatUrl,
      ai_summary: aiSummary,
      escalation_reason: escalationReason,
      owner_id: ownerId // ADD OWNER ID!
    };

    console.log('🔴 Inserting:', insertData);

    const { data: session, error } = await supabase
      .from('live_chat_sessions')
      .insert(insertData)
      .select()
      .single();

    if (error) {
      console.error('❌ Live chat session creation error:', JSON.stringify(error));
      console.error('❌ Error details:', error.message, error.code, error.details);
      return null;
    }

    if (!session) {
      console.error('❌ No session returned from insert');
      return null;
    }

    // Now save all previous chat messages to live_chat_messages table
    if (messages && messages.length > 0) {
      console.log(`📝 Saving ${messages.length} previous messages to live chat...`);

      const messagesToInsert = messages.map((msg: any) => ({
        session_id: sessionId,
        content: msg.content,
        sender_type: msg.role === 'user' ? 'customer' : 'system',
        sender_name: msg.role === 'user' ? (customerInfo.name || 'Customer') : 'AI Bot',
        created_at: new Date().toISOString()
      }));

      const { error: messagesError } = await supabase
        .from('live_chat_messages')
        .insert(messagesToInsert);

      if (messagesError) {
        console.error('❌ Failed to save chat history:', messagesError);
      } else {
        console.log(`✅ Saved ${messagesToInsert.length} previous messages`);
      }
    }

    console.log(`✅ Live chat session created successfully: ${session.id}`);
    return session;
  } catch (error: any) {
    console.error('❌ Failed to create live chat session (catch):', error.message);
    console.error('❌ Stack:', error.stack);
    return null;
  }
}

function detectAppointmentRequest(query: string): boolean {
  const lower = query.toLowerCase();
  return [
    'book appointment', 'schedule appointment', 'schedule meeting',
    'book meeting', 'book a time', 'schedule time', 'set up meeting',
    'arrange meeting', 'calendar', 'available time', 'availability',
    'when can i meet', 'when are you available', 'can we meet',
    'set up call', 'schedule call', 'book call', 'schedule demo',
    'book demo', 'consultation', 'appointment'
  ].some(trigger => lower.includes(trigger));
}

async function handleAppointmentBooking(
  supabase: any,
  chatbotId: string,
  conversationId: string,
  customerInfo: any,
  query: string,
  messages: any[]
): Promise<{ success: boolean; message: string; pendingSlots?: any }> {
  try {
    console.log('📅 Handling appointment booking request...');

    // Check if customer info is complete
    if (!customerInfo.name || !customerInfo.email) {
      return {
        success: false,
        message: "I'd be happy to help you schedule an appointment! To book a time, I'll need your name and email address. Could you please provide those?"
      };
    }

    // Extract date preference from query (simple pattern matching)
    const dateMatch = query.match(/\b(today|tomorrow|next week|this week|monday|tuesday|wednesday|thursday|friday)\b/i);

    let suggestedDate = '';
    if (dateMatch) {
      const dayText = dateMatch[1].toLowerCase();
      const today = new Date();

      if (dayText === 'today') {
        suggestedDate = today.toISOString().split('T')[0];
      } else if (dayText === 'tomorrow') {
        const tomorrow = new Date(today);
        tomorrow.setDate(tomorrow.getDate() + 1);
        suggestedDate = tomorrow.toISOString().split('T')[0];
      } else if (dayText === 'next week') {
        const nextWeek = new Date(today);
        nextWeek.setDate(nextWeek.getDate() + 7);
        suggestedDate = nextWeek.toISOString().split('T')[0];
      } else {
        // For day names, find next occurrence
        const daysOfWeek = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
        const targetDay = daysOfWeek.indexOf(dayText);
        if (targetDay !== -1) {
          const currentDay = today.getDay();
          const daysUntilTarget = (targetDay - currentDay + 7) % 7 || 7;
          const targetDate = new Date(today);
          targetDate.setDate(targetDate.getDate() + daysUntilTarget);
          suggestedDate = targetDate.toISOString().split('T')[0];
        }
      }
    }

    // If no date specified, suggest tomorrow
    if (!suggestedDate) {
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 1);
      suggestedDate = tomorrow.toISOString().split('T')[0];
    }

    // Call calendar-booking function to get availability
    const availabilityResponse = await supabase.functions.invoke('calendar-booking', {
      body: {
        action: 'check_availability',
        chatbotId,
        appointmentData: {
          date: suggestedDate,
          timezone: 'America/New_York', // Default, should be detected or asked
        },
      },
    });

    if (availabilityResponse.error || !availabilityResponse.data?.availability) {
      console.error('Availability error:', availabilityResponse.error);
      return {
        success: false,
        message: "I'm having trouble accessing the calendar right now. Let me create a support ticket so our team can help you schedule an appointment manually."
      };
    }

    const availableSlots = availabilityResponse.data.availability.slice(0, 5); // Show first 5 slots

    if (availableSlots.length === 0) {
      return {
        success: true,
        message: `I don't see any available slots for ${suggestedDate}. Would you like to try a different date? Or I can have our team reach out to you directly to schedule a convenient time.`
      };
    }

    // Format available slots for display
    const slotsFormatted = availableSlots.map((slot: string, index: number) => {
      const slotTime = new Date(slot);
      const timeStr = slotTime.toLocaleTimeString('en-US', {
        hour: 'numeric',
        minute: '2-digit',
        hour12: true
      });
      return `${index + 1}. ${timeStr}`;
    }).join('\n');

    const dateFormatted = new Date(suggestedDate).toLocaleDateString('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });

    return {
      success: true,
      message: `Great! I found available appointment slots for **${dateFormatted}**:\n\n${slotsFormatted}\n\nPlease reply with the number of your preferred time slot, and I'll book it for you!\n\n📧 **${customerInfo.name}** (${customerInfo.email})`,
      pendingSlots: availableSlots // Store for next message
    };

  } catch (error: any) {
    console.error('Appointment booking error:', error);
    return {
      success: false,
      message: "I encountered an issue while checking availability. Let me connect you with our team to schedule your appointment."
    };
  }
}

async function bookSelectedAppointment(
  supabase: any,
  chatbotId: string,
  conversationId: string,
  customerInfo: any,
  selectedSlot: string
): Promise<{ success: boolean; message: string }> {
  try {
    console.log('📅 Booking appointment for slot:', selectedSlot);

    const startTime = new Date(selectedSlot);
    const endTime = new Date(startTime);
    endTime.setMinutes(endTime.getMinutes() + 30); // Default 30 min duration

    const bookingResponse = await supabase.functions.invoke('calendar-booking', {
      body: {
        action: 'book_appointment',
        chatbotId,
        appointmentData: {
          conversationId,
          customerName: customerInfo.name,
          customerEmail: customerInfo.email,
          customerPhone: customerInfo.phone || '',
          startTime: startTime.toISOString(),
          endTime: endTime.toISOString(),
          timezone: 'America/New_York',
          title: `Meeting with ${customerInfo.name}`,
          description: `Appointment booked via AI chatbot`,
        },
      },
    });

    if (bookingResponse.error || !bookingResponse.data?.success) {
      console.error('Booking error:', bookingResponse.error);
      return {
        success: false,
        message: "I encountered an issue while booking your appointment. Let me connect you with our team to complete the booking."
      };
    }

    const appointment = bookingResponse.data.appointment;
    const timeFormatted = startTime.toLocaleTimeString('en-US', {
      hour: 'numeric',
      minute: '2-digit',
      hour12: true
    });
    const dateFormatted = startTime.toLocaleDateString('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });

    let message = `✅ **Appointment Confirmed!**\n\n`;
    message += `📅 **Date:** ${dateFormatted}\n`;
    message += `⏰ **Time:** ${timeFormatted}\n`;
    message += `📧 **Confirmation sent to:** ${customerInfo.email}\n`;

    if (appointment.meeting_link) {
      message += `\n🔗 **Meeting Link:** ${appointment.meeting_link}\n`;
      message += `\n*Please join using the Google Meet link in your calendar invite or the confirmation email.*`;
    }

    message += `\n\nLooking forward to speaking with you!`;

    return {
      success: true,
      message
    };

  } catch (error: any) {
    console.error('Appointment booking failed:', error);
    return {
      success: false,
      message: "I encountered an issue while booking your appointment. Let me connect you with our team to complete the booking."
    };
  }
}
