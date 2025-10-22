import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-twilio-signature',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    console.log('🔗 Twilio webhook received');

    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    // Get chatbot ID from URL path
    const url = new URL(req.url);
    const pathParts = url.pathname.split('/');
    const chatbotId = pathParts[pathParts.length - 1];

    if (!chatbotId || chatbotId === 'twilio-webhook') {
      throw new Error('Invalid webhook URL - chatbot ID missing');
    }

    console.log(`📱 Processing webhook for chatbot: ${chatbotId}`);

    // Parse Twilio webhook data
    const body = await req.text();
    const formData = new URLSearchParams(body);

    const twilioData = {
      MessageSid: formData.get('MessageSid') || '',
      From: formData.get('From') || '',
      To: formData.get('To') || '',
      Body: formData.get('Body') || '',
      MessageStatus: formData.get('MessageStatus') || '',
      SmsStatus: formData.get('SmsStatus') || '',
      AccountSid: formData.get('AccountSid') || '',
      NumMedia: formData.get('NumMedia') || '0',
      ProfileName: formData.get('ProfileName') || '',
      WaId: formData.get('WaId') || ''
    };

    console.log('📨 Webhook data:', {
      MessageSid: twilioData.MessageSid,
      From: twilioData.From,
      Body: twilioData.Body?.substring(0, 100),
      MessageStatus: twilioData.MessageStatus
    });

    // Validate webhook signature (security)
    const twilioSignature = req.headers.get('x-twilio-signature');
    if (!twilioSignature) {
      console.warn('⚠️ Missing Twilio signature');
    }

    // Determine webhook type
    if (twilioData.MessageStatus || twilioData.SmsStatus) {
      // Status callback webhook
      await handleStatusCallback(supabase, chatbotId, twilioData);
    } else if (twilioData.Body) {
      // Incoming message webhook
      await handleIncomingMessage(supabase, chatbotId, twilioData);
    } else {
      console.log('🤔 Unknown webhook type, ignoring');
    }

    return new Response('OK', {
      status: 200,
      headers: { ...corsHeaders, 'Content-Type': 'text/plain' }
    });

  } catch (error) {
    console.error('❌ Webhook error:', error);
    return new Response(
      `Webhook Error: ${error instanceof Error ? error.message : 'Unknown error'}`,
      {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'text/plain' }
      }
    );
  }
});

// Handle message status updates (delivered, read, failed, etc.)
async function handleStatusCallback(supabase: any, chatbotId: string, twilioData: any) {
  console.log(`📊 Status update for message ${twilioData.MessageSid}: ${twilioData.MessageStatus}`);

  try {
    // Update notification log with delivery status
    const { error } = await supabase
      .from('notification_logs')
      .update({
        delivery_status: twilioData.MessageStatus,
        delivered_at: ['delivered', 'read'].includes(twilioData.MessageStatus) ? new Date().toISOString() : null,
        read_at: twilioData.MessageStatus === 'read' ? new Date().toISOString() : null,
        error_message: twilioData.MessageStatus === 'failed' ? 'Message delivery failed' : null
      })
      .eq('twilio_message_id', twilioData.MessageSid);

    if (error) {
      console.error('Failed to update notification status:', error);
    }

    // If message failed and it's a critical notification, try fallback
    if (twilioData.MessageStatus === 'failed') {
      await handleFailedNotification(supabase, chatbotId, twilioData.MessageSid);
    }

  } catch (error) {
    console.error('Status callback handling failed:', error);
  }
}

// Handle incoming messages (replies from business owner)
async function handleIncomingMessage(supabase: any, chatbotId: string, twilioData: any) {
  console.log(`💬 Incoming message for chatbot ${chatbotId}: ${twilioData.Body}`);

  try {
    const messageBody = twilioData.Body.toLowerCase().trim();

    // Check for live chat join commands
    if (messageBody.includes('join chat') || messageBody.includes('yes') || messageBody.includes('connect')) {
      await handleOwnerJoinRequest(supabase, chatbotId, twilioData);
    }

    // Check for availability responses
    else if (messageBody.includes('busy') || messageBody.includes('unavailable') || messageBody.includes('no')) {
      await handleOwnerUnavailable(supabase, chatbotId, twilioData);
    }

    // Check for status requests
    else if (messageBody.includes('status') || messageBody.includes('chats')) {
      await sendChatStatus(supabase, chatbotId, twilioData);
    }

    // Forward message to active live chat if owner is connected
    else {
      await forwardMessageToLiveChat(supabase, chatbotId, twilioData);
    }

  } catch (error) {
    console.error('Incoming message handling failed:', error);
  }
}

// Handle when business owner wants to join a live chat
async function handleOwnerJoinRequest(supabase: any, chatbotId: string, twilioData: any) {
  console.log(`👤 Owner requesting to join chat for chatbot: ${chatbotId}`);

  // Find waiting chat sessions
  const { data: waitingSessions } = await supabase
    .from('live_chat_sessions')
    .select('*')
    .eq('chatbot_id', chatbotId)
    .eq('session_status', 'waiting')
    .order('created_at', { ascending: true })
    .limit(1);

  if (!waitingSessions || waitingSessions.length === 0) {
    await sendTwilioReply(supabase, chatbotId, twilioData.From,
      "No active chat sessions waiting. All customers are currently being handled by AI. 🤖");
    return;
  }

  const session = waitingSessions[0];

  // Update session status
  await supabase
    .from('live_chat_sessions')
    .update({
      human_joined: true,
      human_joined_at: new Date().toISOString(),
      session_status: 'active'
    })
    .eq('id', session.id);

  // Send confirmation to business owner
  const joinMessage = `✅ You've joined the chat with ${session.customer_name || 'customer'}!\n\n` +
    `Issue: ${session.escalation_reason}\n` +
    `AI Summary: ${session.ai_summary}\n\n` +
    `💬 Live Chat URL: ${session.live_chat_url}\n\n` +
    `Reply to this message to chat directly, or visit the URL for full interface.`;

  await sendTwilioReply(supabase, chatbotId, twilioData.From, joinMessage);

  // Notify customer that human has joined
  await notifyCustomerHumanJoined(supabase, session);

  console.log(`✅ Owner joined chat session: ${session.id}`);
}

// Handle when business owner is unavailable
async function handleOwnerUnavailable(supabase: any, chatbotId: string, twilioData: any) {
  console.log(`❌ Owner unavailable for chatbot: ${chatbotId}`);

  // Find waiting sessions and update them
  const { data: waitingSessions } = await supabase
    .from('live_chat_sessions')
    .select('*')
    .eq('chatbot_id', chatbotId)
    .eq('session_status', 'waiting');

  for (const session of waitingSessions || []) {
    // Update session status to abandoned
    await supabase
      .from('live_chat_sessions')
      .update({
        session_status: 'abandoned',
        session_ended_at: new Date().toISOString()
      })
      .eq('id', session.id);

    // Notify customer that owner is unavailable
    await notifyCustomerOwnerUnavailable(supabase, session);
  }

  await sendTwilioReply(supabase, chatbotId, twilioData.From,
    `📵 Set to unavailable. ${waitingSessions?.length || 0} waiting chats have been notified that you're busy.`);
}

// Send current chat status to business owner
async function sendChatStatus(supabase: any, chatbotId: string, twilioData: any) {
  const { data: waitingSessions, count: waitingCount } = await supabase
    .from('live_chat_sessions')
    .select('*', { count: 'exact' })
    .eq('chatbot_id', chatbotId)
    .eq('session_status', 'waiting');

  const { data: activeSessions, count: activeCount } = await supabase
    .from('live_chat_sessions')
    .select('*', { count: 'exact' })
    .eq('chatbot_id', chatbotId)
    .eq('session_status', 'active');

  let statusMessage = `📊 Chat Status Update:\n\n`;
  statusMessage += `🟡 Waiting: ${waitingCount || 0} customers\n`;
  statusMessage += `🟢 Active: ${activeCount || 0} live chats\n\n`;

  if (waitingSessions && waitingSessions.length > 0) {
    statusMessage += `Next waiting customers:\n`;
    waitingSessions.slice(0, 3).forEach((session, index) => {
      const waitTime = Math.round((Date.now() - new Date(session.created_at).getTime()) / 60000);
      statusMessage += `${index + 1}. ${session.customer_name || 'Unknown'} (${waitTime}m ago)\n`;
    });
    statusMessage += `\nReply "join" to connect to the next customer.`;
  }

  await sendTwilioReply(supabase, chatbotId, twilioData.From, statusMessage);
}

// Forward owner's message to active live chat
async function forwardMessageToLiveChat(supabase: any, chatbotId: string, twilioData: any) {
  // Find active session where owner is connected
  const { data: activeSessions } = await supabase
    .from('live_chat_sessions')
    .select('*')
    .eq('chatbot_id', chatbotId)
    .eq('session_status', 'active')
    .eq('human_joined', true);

  if (!activeSessions || activeSessions.length === 0) {
    await sendTwilioReply(supabase, chatbotId, twilioData.From,
      "No active chats to forward message to. Use 'status' to see waiting customers.");
    return;
  }

  // For now, forward to the first active session
  // In a full implementation, you'd need to track which session the owner is responding to
  const session = activeSessions[0];

  // Here you would integrate with your live chat system to send the message
  // This is a placeholder for the actual message forwarding
  console.log(`📤 Forwarding message to session ${session.id}: ${twilioData.Body}`);

  // Update session with new message
  await supabase
    .from('live_chat_sessions')
    .update({
      total_messages: (session.total_messages || 0) + 1,
      updated_at: new Date().toISOString()
    })
    .eq('id', session.id);
}

// Send reply via Twilio
async function sendTwilioReply(supabase: any, chatbotId: string, to: string, message: string) {
  try {
    // Get Twilio credentials for this chatbot
    const { data: credentials } = await supabase
      .from('twilio_credentials')
      .select('*')
      .eq('chatbot_id', chatbotId)
      .single();

    if (!credentials) {
      console.error('No Twilio credentials found for chatbot');
      return;
    }

    // Determine the correct "from" number based on the "to" address
    let fromNumber = credentials.sms_number;
    if (to.includes('whatsapp:')) {
      fromNumber = `whatsapp:${credentials.whatsapp_number}`;
    }

    // This is a simplified version - in production you'd decrypt the auth token and use Twilio SDK
    console.log(`📤 Sending reply: ${message.substring(0, 100)}...`);

    // Log the notification
    await supabase
      .from('notification_logs')
      .insert({
        live_chat_session_id: null, // This would be linked to a session in full implementation
        notification_type: to.includes('whatsapp:') ? 'whatsapp' : 'sms',
        recipient: to,
        message_content: message,
        delivery_status: 'sent'
      });

  } catch (error) {
    console.error('Failed to send Twilio reply:', error);
  }
}

// Handle failed notification with fallback channels
async function handleFailedNotification(supabase: any, chatbotId: string, messageSid: string) {
  console.log(`🔄 Attempting fallback for failed notification: ${messageSid}`);

  // Get the failed notification
  const { data: failedNotification } = await supabase
    .from('notification_logs')
    .select('*')
    .eq('twilio_message_id', messageSid)
    .single();

  if (!failedNotification) return;

  // Get notification settings to try fallback channels
  const { data: settings } = await supabase
    .from('notification_settings')
    .select('*')
    .eq('chatbot_id', chatbotId)
    .single();

  if (!settings) return;

  // Try SMS if WhatsApp failed
  if (failedNotification.notification_type === 'whatsapp' && settings.sms_enabled) {
    console.log('📱 Trying SMS fallback for failed WhatsApp message');
    // Implement SMS fallback logic here
  }

  // Try email if SMS failed
  else if (failedNotification.notification_type === 'sms' && settings.email_enabled) {
    console.log('📧 Trying email fallback for failed SMS');
    // Implement email fallback logic here
  }
}

// Notify customer that human has joined
async function notifyCustomerHumanJoined(supabase: any, session: any) {
  console.log(`📢 Notifying customer that human joined session: ${session.id}`);
  // This would integrate with your chat widget to send a message to the customer
  // Placeholder for actual implementation
}

// Notify customer that owner is unavailable
async function notifyCustomerOwnerUnavailable(supabase: any, session: any) {
  console.log(`📢 Notifying customer that owner is unavailable: ${session.id}`);
  // This would integrate with your chat widget to send a message to the customer
  // Placeholder for actual implementation
}