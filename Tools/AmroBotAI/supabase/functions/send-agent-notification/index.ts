import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

interface NotificationRequest {
  chatbotId: string;
  conversationId: string;
  customerMessage: string;
  customerName?: string;
  customerEmail?: string;
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    console.log('📧 Agent notification request received');

    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    const { chatbotId, conversationId, customerMessage, customerName, customerEmail }: NotificationRequest = await req.json();

    if (!chatbotId || !customerMessage) {
      throw new Error('Missing required fields: chatbotId and customerMessage');
    }

    // Get the chatbot details first
    const { data: chatbot, error: chatbotError } = await supabase
      .from('chatbots')
      .select('name, user_id')
      .eq('id', chatbotId)
      .single();

    if (chatbotError || !chatbot) {
      console.error('Failed to fetch chatbot:', chatbotError);
      throw new Error('Chatbot not found');
    }

    // Get the owner details using the user_id from auth.users
    const { data: ownerData, error: ownerError } = await supabase.auth.admin
      .getUserById(chatbot.user_id);

    if (ownerError || !ownerData) {
      console.error('Failed to fetch chatbot owner:', ownerError);
      throw new Error('Chatbot owner not found');
    }

    // Debug: Log the entire ownerData structure
    console.log('🔍 Owner data structure:', JSON.stringify(ownerData, null, 2));

    const ownerEmail = ownerData.user?.email || ownerData.email;
    const ownerName = ownerData.user?.raw_user_meta_data?.full_name ||
                     ownerData.user?.raw_user_meta_data?.name ||
                     ownerData.raw_user_meta_data?.full_name ||
                     ownerData.raw_user_meta_data?.name ||
                     'Business Owner';
    const botName = chatbot.name;
    const ownerId = chatbot.user_id;

    console.log(`📧 Sending notification to: ${ownerEmail} for bot: ${botName}`);

    // Validate email before proceeding
    if (!ownerEmail) {
      console.error('❌ Owner email is undefined or null');
      throw new Error('Owner email not found - cannot send notification');
    }

    // Create a live chat session ID for tracking
    const sessionId = crypto.randomUUID();
    const chatUrl = `${Deno.env.get('SITE_URL') || 'https://test.amrobotai.com'}/live-chat/${sessionId}`;

    // Store the live chat session
    const { error: sessionError } = await supabase
      .from('live_chat_sessions')
      .insert({
        id: sessionId,
        chatbot_id: chatbotId,
        conversation_id: conversationId,
        customer_name: customerName,
        customer_email: customerEmail,
        escalation_reason: 'Customer requested human assistance',
        ai_summary: `Customer message: "${customerMessage}"`,
        live_chat_url: chatUrl,
        session_status: 'waiting',
        owner_id: ownerId
      });

    if (sessionError) {
      console.error('Failed to create chat session:', sessionError);
    }

    // Prepare the email content
    const emailSubject = `🚨 Customer Needs Help - ${botName}`;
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
            <h1 style="color: white; margin: 0; font-size: 24px; font-weight: bold;">🚨 Customer Needs Your Help!</h1>
            <p style="color: #f0f0f0; margin: 15px 0 0 0; font-size: 16px;">AmroBot AI • Live Chat Alert</p>
          </div>

          <!-- Main Content -->
          <div style="padding: 30px;">
            <h2 style="color: #333; margin-top: 0; font-size: 20px;">Hi ${ownerName},</h2>

            <p style="color: #666; font-size: 16px; line-height: 1.6; margin-bottom: 25px;">
              A customer chatting with your bot "<strong style="color: #667eea;">${botName}</strong>" has requested to speak with a human agent and needs your immediate attention.
            </p>

            <!-- Customer Details -->
            <div style="background: #f8f9fa; border-left: 4px solid #667eea; padding: 20px; margin: 25px 0; border-radius: 0 8px 8px 0;">
              <h3 style="color: #333; margin-top: 0; font-size: 18px;">Customer Request:</h3>
              <p style="color: #666; font-style: italic; font-size: 16px; margin: 10px 0;">
                "${customerMessage}"
              </p>
              ${customerName ? `<p style="color: #888; font-size: 14px; margin: 15px 0 0 0;"><strong>Customer Name:</strong> ${customerName}</p>` : ''}
              ${customerEmail ? `<p style="color: #888; font-size: 14px; margin: 5px 0 0 0;"><strong>Customer Email:</strong> ${customerEmail}</p>` : ''}
            </div>

            <!-- Single Action Button -->
            <div style="background: linear-gradient(135deg, #e3f2fd 0%, #f3e5f5 100%); padding: 30px; border-radius: 12px; margin: 25px 0; text-align: center;">
              <h3 style="color: #1976d2; margin-top: 0; font-size: 20px; margin-bottom: 20px;">🚀 Connect with Your Customer</h3>

              <div style="margin: 20px 0;">
                <a href="${chatUrl}"
                   style="display: inline-block; background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
                          color: white; padding: 18px 40px; text-decoration: none; border-radius: 12px;
                          font-weight: bold; font-size: 18px; box-shadow: 0 4px 15px rgba(102, 126, 234, 0.4);
                          transition: transform 0.2s;">
                  💬 Join Live Chat Now
                </a>
              </div>

              <p style="color: #666; font-size: 14px; margin-top: 25px; line-height: 1.5;">
                <strong>💡 One-Click Connection:</strong> Instantly join the conversation and help your customer!<br>
                <small style="color: #999;">You can also visit your <a href="${Deno.env.get('SITE_URL') || 'https://test.amrobotai.com'}/dashboard" style="color: #667eea;">dashboard</a> to see all active chats.</small>
              </p>
            </div>

            <!-- AmroBot AI Features -->
            <div style="border: 2px solid #667eea; padding: 20px; border-radius: 12px; margin: 25px 0; background: #f8f9ff;">
              <h3 style="color: #333; margin-top: 0; font-size: 16px; margin-bottom: 15px;">🤖 AmroBot AI Features:</h3>
              <ul style="color: #666; margin: 10px 0; padding-left: 20px; list-style: none;">
                <li style="margin: 10px 0; display: flex; align-items: center;">
                  <span style="color: #667eea; margin-right: 8px;">🏢</span>
                  Deploy Professional Chatbots AI Driven
                </li>
                <li style="margin: 10px 0; display: flex; align-items: center;">
                  <span style="color: #28a745; margin-right: 8px;">📈</span>
                  Seamless Conversation
                </li>
                <li style="margin: 10px 0; display: flex; align-items: center;">
                  <span style="color: #667eea; margin-right: 8px;">⚡</span>
                  Update Regularly
                </li>
              </ul>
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
              This notification was sent because a customer requested human assistance<br>
              <strong style="color: #667eea;">AmroBot AI</strong> • <a href="${Deno.env.get('SITE_URL') || 'https://test.amrobotai.com'}" style="color: #667eea; text-decoration: none;">${Deno.env.get('SITE_URL')?.replace('https://', '') || 'test.amrobotai.com'}</a>
            </p>
            <p style="color: #ccc; font-size: 12px; margin: 10px 0 0 0;">
              Session ID: ${sessionId}
            </p>
          </div>
        </div>
      </body>
      </html>
    `;

    // Send email using Resend API
    const resendApiKey = Deno.env.get('RESEND_API_KEY');

    if (!resendApiKey) {
      console.error('RESEND_API_KEY not configured');
      throw new Error('Email service not configured');
    }

    console.log('📧 Sending email via Resend API...');

    const emailResponse = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${resendApiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: 'AmroBot AI <alerts@agentic-ai.ltd>',
        to: [ownerEmail],
        subject: emailSubject,
        html: emailHtml,
        tags: [
          { name: 'type', value: 'live-chat-alert' },
          { name: 'chatbot', value: chatbotId },
          { name: 'urgent', value: 'true' }
        ]
      })
    });

    if (!emailResponse.ok) {
      const errorText = await emailResponse.text();
      console.error('Resend API error:', errorText);
      throw new Error(`Failed to send email: ${errorText}`);
    }

    const emailResult = await emailResponse.json();
    console.log('✅ Email sent successfully:', emailResult.id);

    // Update session with email status
    await supabase
      .from('live_chat_sessions')
      .update({
        email_sent: true,
        email_sent_at: new Date().toISOString(),
        resend_message_id: emailResult.id
      })
      .eq('id', sessionId);

    return new Response(
      JSON.stringify({
        success: true,
        message: 'Agent notification sent successfully',
        sessionId: sessionId,
        emailId: emailResult.id,
        chatUrl: chatUrl
      }),
      {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 200
      }
    );

  } catch (error) {
    console.error("❌ Agent notification error:", error);

    return new Response(
      JSON.stringify({
        success: false,
        error: error instanceof Error ? error.message : "Unknown error occurred"
      }),
      {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 500
      }
    );
  }
});