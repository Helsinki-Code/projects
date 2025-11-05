import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

interface HandoffTrigger {
  chatbotId: string;
  conversationId: string;
  customerName?: string;
  customerEmail?: string;
  escalationReason: string;
  aiSummary: string;
  messageHistory: any[];
  isVIP: boolean;
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    console.log('🔄 Live chat handoff trigger received');

    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    const { action, ...data } = await req.json();

    switch (action) {
      case 'trigger-handoff':
        return await triggerLiveChatHandoff(supabase, data as HandoffTrigger);

      case 'owner-join':
        return await handleOwnerJoin(supabase, data);

      case 'end-session':
        return await endLiveChatSession(supabase, data);

      case 'get-active-sessions':
        return await getActiveSessions(supabase, data);

      default:
        throw new Error(`Unknown action: ${action}`);
    }

  } catch (error) {
    console.error('❌ Live chat handoff error:', error);
    return new Response(
      JSON.stringify({
        error: error instanceof Error ? error.message : 'Unknown error',
        success: false
      }),
      {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    );
  }
});

// Main function to trigger live chat handoff
async function triggerLiveChatHandoff(supabase: any, trigger: HandoffTrigger) {
  console.log(`🚨 Triggering handoff for chatbot: ${trigger.chatbotId}`);

  try {
    // Generate unique live chat URL
    const sessionId = crypto.randomUUID();
    const liveUrl = `${Deno.env.get('FRONTEND_URL') || 'https://test.amrobotai.com'}/live-chat/${sessionId}`;

    // Create live chat session
    const { data: session, error: sessionError } = await supabase
      .from('live_chat_sessions')
      .insert({
        id: sessionId,
        chatbot_id: trigger.chatbotId,
        conversation_id: trigger.conversationId,
        customer_name: trigger.customerName,
        customer_email: trigger.customerEmail,
        is_vip: trigger.isVIP,
        escalation_reason: trigger.escalationReason,
        ai_summary: trigger.aiSummary,
        live_chat_url: liveUrl,
        session_status: 'waiting'
      })
      .select()
      .single();

    if (sessionError) {
      console.error('Failed to create session:', sessionError);
      throw sessionError;
    }

    console.log(`✅ Created live chat session: ${sessionId}`);

    // ALWAYS get owner email from chatbot to send notification
    const { data: chatbot, error: chatbotError } = await supabase
      .from('chatbots')
      .select('user_id, owner_email')
      .eq('id', trigger.chatbotId)
      .single();

    if (chatbotError || !chatbot) {
      console.error('Failed to get chatbot info:', chatbotError);
      throw new Error('Chatbot not found');
    }

    // Get owner email from auth.users if not in chatbot table
    let ownerEmail = chatbot.owner_email;

    if (!ownerEmail && chatbot.user_id) {
      const { data: userData } = await supabase.auth.admin.getUserById(chatbot.user_id);
      ownerEmail = userData?.user?.email;
    }

    if (!ownerEmail) {
      console.error('❌ Could not find owner email!');
      // Still return success but log the error
    } else {
      console.log(`📧 Found owner email: ${ownerEmail}`);

      // Send email notification directly
      try {
        await sendEmailNotification(ownerEmail, session, trigger, trigger.isVIP ? '🔴 VIP CUSTOMER' : '🟡 CUSTOMER NEEDS HELP');
        console.log('✅ Email notification sent successfully!');
      } catch (emailError) {
        console.error('❌ Failed to send email:', emailError);
        // Don't fail the whole request if email fails
      }
    }

    // Get notification settings for SMS/WhatsApp/Voice (optional)
    const { data: settings } = await supabase
      .from('notification_settings')
      .select('*')
      .eq('chatbot_id', trigger.chatbotId)
      .single();

    const { data: credentials } = await supabase
      .from('twilio_credentials')
      .select('*')
      .eq('chatbot_id', trigger.chatbotId)
      .single();

    // Send additional notifications if configured
    if (settings && credentials) {
      try {
        await sendNotifications(supabase, session, settings, credentials, trigger);
      } catch (notifError) {
        console.warn('Additional notifications failed:', notifError);
      }
    }

    return new Response(
      JSON.stringify({
        success: true,
        sessionId,
        liveUrl,
        message: 'Live chat handoff triggered successfully'
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('Handoff trigger failed:', error);
    throw error;
  }
}

// Send notifications through configured channels
async function sendNotifications(
  supabase: any,
  session: any,
  settings: any,
  credentials: any,
  trigger: HandoffTrigger
) {
  console.log(`📱 Sending notifications for session: ${session.id}`);

  const notificationChannels = [];

  // Build notification channels by priority
  if (settings.whatsapp_enabled && settings.whatsapp_number) {
    notificationChannels.push({
      type: 'whatsapp',
      priority: settings.whatsapp_priority || 1,
      recipient: settings.whatsapp_number
    });
  }

  if (settings.sms_enabled && settings.sms_number) {
    notificationChannels.push({
      type: 'sms',
      priority: settings.sms_priority || 2,
      recipient: settings.sms_number
    });
  }

  if (settings.email_enabled && settings.email_address) {
    notificationChannels.push({
      type: 'email',
      priority: settings.email_priority || 3,
      recipient: settings.email_address
    });
  }

  // Add voice for VIP customers
  if (trigger.isVIP && settings.voice_enabled && settings.voice_number) {
    notificationChannels.push({
      type: 'voice',
      priority: settings.voice_priority || 4,
      recipient: settings.voice_number
    });
  }

  // Sort by priority and send notifications
  notificationChannels.sort((a, b) => a.priority - b.priority);

  for (const channel of notificationChannels) {
    try {
      await sendNotification(supabase, session, channel, credentials, trigger);

      // Log successful notification
      await logNotification(supabase, session.id, channel, 'sent');

      // For primary channel, set timeout for fallback
      if (channel.priority === 1) {
        setTimeout(async () => {
          const { data: updatedSession } = await supabase
            .from('live_chat_sessions')
            .select('human_joined')
            .eq('id', session.id)
            .single();

          if (!updatedSession?.human_joined) {
            console.log(`⏰ No response after ${settings.response_timeout_minutes}min, trying fallback`);
            await tryFallbackNotifications(supabase, session, notificationChannels.slice(1), credentials, trigger);
          }
        }, (settings.response_timeout_minutes || 5) * 60 * 1000);
      }

    } catch (error) {
      console.error(`Failed to send ${channel.type} notification:`, error);
      await logNotification(supabase, session.id, channel, 'failed', error.message);
    }
  }
}

// Send individual notification
async function sendNotification(
  supabase: any,
  session: any,
  channel: any,
  credentials: any,
  trigger: HandoffTrigger
) {
  const urgencyPrefix = trigger.isVIP ? '🔴 VIP CUSTOMER' : '🟡 CUSTOMER NEEDS HELP';

  switch (channel.type) {
    case 'whatsapp':
      await sendWhatsAppNotification(
        credentials,
        channel.recipient,
        session,
        trigger,
        urgencyPrefix
      );
      break;

    case 'sms':
      await sendSMSNotification(
        credentials,
        channel.recipient,
        session,
        trigger,
        urgencyPrefix
      );
      break;

    case 'email':
      await sendEmailNotification(
        channel.recipient,
        session,
        trigger,
        urgencyPrefix
      );
      break;

    case 'voice':
      await sendVoiceNotification(
        credentials,
        channel.recipient,
        session,
        trigger
      );
      break;
  }
}

// WhatsApp notification
async function sendWhatsAppNotification(
  credentials: any,
  recipient: string,
  session: any,
  trigger: HandoffTrigger,
  urgencyPrefix: string
) {
  const message = `${urgencyPrefix}\n\n` +
    `Customer: ${trigger.customerName || 'Unknown'}\n` +
    `Issue: ${trigger.escalationReason}\n\n` +
    `AI Summary: ${trigger.aiSummary}\n\n` +
    `💬 Join Chat: ${session.live_chat_url}\n\n` +
    `Reply "JOIN" to connect immediately\n` +
    `Reply "BUSY" if unavailable\n\n` +
    `AmroBot AI Live Chat`;

  // Decrypt auth token (simplified - in production use proper decryption)
  const authToken = credentials.auth_token_encrypted; // Would be decrypted

  const response = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${credentials.account_sid}/Messages.json`, {
    method: 'POST',
    headers: {
      'Authorization': `Basic ${btoa(`${credentials.account_sid}:${authToken}`)}`,
      'Content-Type': 'application/x-www-form-urlencoded'
    },
    body: new URLSearchParams({
      From: `whatsapp:${credentials.whatsapp_number}`,
      To: `whatsapp:${recipient}`,
      Body: message
    })
  });

  if (!response.ok) {
    const error = await response.text();
    throw new Error(`WhatsApp notification failed: ${error}`);
  }

  const result = await response.json();
  console.log(`📱 WhatsApp sent, SID: ${result.sid}`);

  return result.sid;
}

// SMS notification
async function sendSMSNotification(
  credentials: any,
  recipient: string,
  session: any,
  trigger: HandoffTrigger,
  urgencyPrefix: string
) {
  const message = `${urgencyPrefix}\n` +
    `Customer: ${trigger.customerName || 'Unknown'}\n` +
    `Issue: ${trigger.escalationReason}\n` +
    `Join: ${session.live_chat_url}\n` +
    `Reply JOIN to connect - AmroBot AI`;

  const authToken = credentials.auth_token_encrypted; // Would be decrypted

  const response = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${credentials.account_sid}/Messages.json`, {
    method: 'POST',
    headers: {
      'Authorization': `Basic ${btoa(`${credentials.account_sid}:${authToken}`)}`,
      'Content-Type': 'application/x-www-form-urlencoded'
    },
    body: new URLSearchParams({
      From: credentials.sms_number,
      To: recipient,
      Body: message
    })
  });

  if (!response.ok) {
    const error = await response.text();
    throw new Error(`SMS notification failed: ${error}`);
  }

  const result = await response.json();
  console.log(`📱 SMS sent, SID: ${result.sid}`);

  return result.sid;
}

// Email notification using Resend API
async function sendEmailNotification(
  recipient: string,
  session: any,
  trigger: HandoffTrigger,
  urgencyPrefix: string
) {
  console.log(`📧 Sending email to: ${recipient}`);

  const RESEND_API_KEY = Deno.env.get('RESEND_API_KEY');

  if (!RESEND_API_KEY) {
    console.warn('⚠️ RESEND_API_KEY not configured - email will not be sent');
    console.log('📧 Email would have been sent to:', recipient);
    console.log('📧 Live Chat URL:', session.live_chat_url);
    return;
  }

  const emailHtml = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>Customer Needs Human Assistance</title>
    </head>
    <body style="margin: 0; padding: 0; font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; background-color: #f5f5f5;">
      <div style="max-width: 600px; margin: 0 auto; background-color: white;">
        <!-- Header -->
        <div style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); padding: 30px; text-align: center;">
          <h1 style="color: white; margin: 0; font-size: 24px; font-weight: bold;">${urgencyPrefix}</h1>
          <p style="color: #f0f0f0; margin: 15px 0 0 0; font-size: 16px;">AmroBot AI • Live Chat Alert</p>
        </div>

        <!-- Main Content -->
        <div style="padding: 30px;">
          <p style="color: #666; font-size: 16px; line-height: 1.6; margin-bottom: 25px;">
            A customer needs your immediate attention!
          </p>

          <!-- Customer Details -->
          <div style="background: #f8f9fa; border-left: 4px solid #667eea; padding: 20px; margin: 25px 0; border-radius: 0 8px 8px 0;">
            <h3 style="color: #333; margin-top: 0; font-size: 18px;">Customer Request:</h3>
            <p style="color: #666; font-style: italic; font-size: 16px; margin: 10px 0;">
              "${trigger.escalationReason}"
            </p>
            ${trigger.customerName ? `<p style="color: #888; font-size: 14px; margin: 15px 0 0 0;"><strong>Customer Name:</strong> ${trigger.customerName}</p>` : ''}
            ${trigger.customerEmail ? `<p style="color: #888; font-size: 14px; margin: 5px 0 0 0;"><strong>Customer Email:</strong> ${trigger.customerEmail}</p>` : ''}
            <p style="color: #888; font-size: 14px; margin: 10px 0 0 0;"><strong>AI Summary:</strong><br>${trigger.aiSummary}</p>
          </div>

          <!-- Action Button -->
          <div style="background: linear-gradient(135deg, #e3f2fd 0%, #f3e5f5 100%); padding: 30px; border-radius: 12px; margin: 25px 0; text-align: center;">
            <h3 style="color: #1976d2; margin-top: 0; font-size: 20px; margin-bottom: 20px;">🚀 Connect with Your Customer</h3>
            <div style="margin: 20px 0;">
              <a href="${session.live_chat_url}"
                 style="display: inline-block; background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
                        color: white; padding: 18px 40px; text-decoration: none; border-radius: 12px;
                        font-weight: bold; font-size: 18px; box-shadow: 0 4px 15px rgba(102, 126, 234, 0.4);">
                💬 Join Live Chat Now
              </a>
            </div>
            <p style="color: #666; font-size: 14px; margin-top: 25px;">
              <strong>💡 One-Click Connection:</strong> Instantly join the conversation!<br>
              <small style="color: #999;">You can also invite team members to join this chat.</small>
            </p>
          </div>

          <!-- Urgency Notice -->
          <div style="background: #fff3cd; border: 1px solid #ffeaa7; border-radius: 8px; padding: 15px; margin: 25px 0;">
            <p style="color: #856404; margin: 0; font-size: 14px; text-align: center;">
              ⏰ <strong>Time Sensitive:</strong> Customer is waiting for your response
            </p>
          </div>
        </div>

        <!-- Footer -->
        <div style="background: #f8f9fa; padding: 20px; text-align: center; border-top: 1px solid #eee;">
          <p style="color: #999; font-size: 14px; margin: 0;">
            <strong style="color: #667eea;">AmroBot AI</strong> • Live Chat System
          </p>
          <p style="color: #ccc; font-size: 12px; margin: 10px 0 0 0;">
            Session ID: ${session.id}
          </p>
        </div>
      </div>
    </body>
    </html>
  `;

  try {
    console.log('📧 Sending email via Resend API...');

    const emailResponse = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${RESEND_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: 'AmroBot AI <alerts@agentic-ai.ltd>',
        to: [recipient],
        subject: `${urgencyPrefix} - Customer Waiting for Live Chat`,
        html: emailHtml,
        tags: [
          { name: 'type', value: 'live-chat-alert' },
          { name: 'chatbot', value: trigger.chatbotId },
          { name: 'urgent', value: trigger.isVIP ? 'vip' : 'standard' }
        ]
      })
    });

    if (!emailResponse.ok) {
      const errorText = await emailResponse.text();
      console.error('❌ Resend API error:', errorText);
      throw new Error(`Failed to send email: ${errorText}`);
    }

    const emailResult = await emailResponse.json();
    console.log('✅ Email sent successfully via Resend:', emailResult.id);
    return emailResult;

  } catch (error) {
    console.error('❌ Failed to send email:', error);
    throw error;
  }
}

// Voice notification (emergency calls for VIP)
async function sendVoiceNotification(
  credentials: any,
  recipient: string,
  session: any,
  trigger: HandoffTrigger
) {
  console.log(`📞 Initiating voice call for VIP customer`);

  const authToken = credentials.auth_token_encrypted; // Would be decrypted

  const response = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${credentials.account_sid}/Calls.json`, {
    method: 'POST',
    headers: {
      'Authorization': `Basic ${btoa(`${credentials.account_sid}:${authToken}`)}`,
      'Content-Type': 'application/x-www-form-urlencoded'
    },
    body: new URLSearchParams({
      From: credentials.sms_number,
      To: recipient,
      Url: `${Deno.env.get('SUPABASE_URL')}/functions/v1/voice-alert?session=${session.id}`
    })
  });

  if (!response.ok) {
    const error = await response.text();
    throw new Error(`Voice call failed: ${error}`);
  }

  const result = await response.json();
  console.log(`📞 Voice call initiated, SID: ${result.sid}`);

  return result.sid;
}

// Try fallback notifications if primary fails or no response
async function tryFallbackNotifications(
  supabase: any,
  session: any,
  fallbackChannels: any[],
  credentials: any,
  trigger: HandoffTrigger
) {
  console.log(`🔄 Trying fallback notifications for session: ${session.id}`);

  for (const channel of fallbackChannels) {
    try {
      await sendNotification(supabase, session, channel, credentials, trigger);
      await logNotification(supabase, session.id, channel, 'sent');
      break; // Stop after first successful fallback
    } catch (error) {
      await logNotification(supabase, session.id, channel, 'failed', error.message);
      continue;
    }
  }
}

// Log notification attempts
async function logNotification(
  supabase: any,
  sessionId: string,
  channel: any,
  status: string,
  errorMessage?: string
) {
  await supabase
    .from('notification_logs')
    .insert({
      live_chat_session_id: sessionId,
      notification_type: channel.type,
      recipient: channel.recipient,
      delivery_status: status,
      error_message: errorMessage
    });
}

// Handle when owner joins the chat
async function handleOwnerJoin(supabase: any, data: any) {
  const { sessionId } = data;

  console.log(`👤 Owner joining session: ${sessionId}`);

  const { error } = await supabase
    .from('live_chat_sessions')
    .update({
      human_joined: true,
      human_joined_at: new Date().toISOString(),
      session_status: 'active'
    })
    .eq('id', sessionId);

  if (error) throw error;

  return new Response(
    JSON.stringify({ success: true, message: 'Owner joined successfully' }),
    { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
  );
}

// End live chat session
async function endLiveChatSession(supabase: any, data: any) {
  const { sessionId, customerSatisfaction } = data;

  console.log(`🏁 Ending session: ${sessionId}`);

  const { error } = await supabase
    .from('live_chat_sessions')
    .update({
      session_status: 'ended',
      session_ended_at: new Date().toISOString(),
      customer_satisfaction: customerSatisfaction
    })
    .eq('id', sessionId);

  if (error) throw error;

  return new Response(
    JSON.stringify({ success: true, message: 'Session ended successfully' }),
    { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
  );
}

// Get active sessions for a chatbot
async function getActiveSessions(supabase: any, data: any) {
  const { chatbotId } = data;

  const { data: sessions, error } = await supabase
    .from('live_chat_sessions')
    .select('*')
    .eq('chatbot_id', chatbotId)
    .in('session_status', ['waiting', 'active'])
    .order('created_at', { ascending: false });

  if (error) throw error;

  return new Response(
    JSON.stringify({ success: true, sessions }),
    { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
  );
}