import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const RESEND_API_KEY = Deno.env.get("RESEND_API_KEY");
const SUPABASE_URL = Deno.env.get("SUPABASE_URL");
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
const FRONTEND_URL = Deno.env.get("FRONTEND_URL") || "https://test.amrobotai.com";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const { sessionId, teamMemberEmail, teamMemberName, invitedBy } = await req.json();

    console.log("📧 Sending team invite email:", {
      sessionId,
      teamMemberEmail,
      teamMemberName,
      invitedBy
    });

    // Initialize Supabase client
    const supabase = createClient(SUPABASE_URL!, SUPABASE_SERVICE_ROLE_KEY!);

    // Get session details
    const { data: session, error: sessionError } = await supabase
      .from("live_chat_sessions")
      .select("*")
      .eq("id", sessionId)
      .single();

    if (sessionError || !session) {
      throw new Error("Session not found");
    }

    // Get chat history
    const { data: messages } = await supabase
      .from("live_chat_messages")
      .select("*")
      .eq("session_id", sessionId)
      .order("created_at", { ascending: true });

    // Build chat history HTML
    const chatHistory = messages?.map((msg: any) => {
      const senderLabel = msg.sender_type === 'customer' ? 'Customer' :
                         msg.sender_type === 'human' ? 'Agent' :
                         'System';
      return `
        <div style="margin-bottom: 12px; padding: 10px; background: ${
          msg.sender_type === 'customer' ? '#EBF8FF' :
          msg.sender_type === 'human' ? '#F0FFF4' :
          '#FFFAF0'
        }; border-radius: 6px;">
          <strong style="color: #2D3748;">${senderLabel} (${msg.sender_name}):</strong>
          <p style="margin: 4px 0 0 0; color: #4A5568;">${msg.content}</p>
          <small style="color: #A0AEC0;">${new Date(msg.created_at).toLocaleString()}</small>
        </div>
      `;
    }).join('') || '<p>No messages yet</p>';

    const liveChatUrl = `${FRONTEND_URL}/live-chat/${sessionId}`;

    // Send email via Resend
    const emailHtml = `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
        </head>
        <body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px;">
          <div style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); padding: 30px; border-radius: 10px 10px 0 0; text-align: center;">
            <h1 style="color: white; margin: 0; font-size: 28px;">🤝 Team Collaboration Request</h1>
          </div>

          <div style="background: #ffffff; padding: 30px; border: 1px solid #e2e8f0; border-top: none; border-radius: 0 0 10px 10px;">
            <p style="font-size: 18px; color: #2d3748; margin-top: 0;">
              Hi <strong>${teamMemberName}</strong>,
            </p>

            <p style="font-size: 16px; color: #4a5568;">
              <strong>${invitedBy}</strong> has invited you to join a live chat session to help assist a customer. Your expertise is needed!
            </p>

            <div style="background: #f7fafc; padding: 20px; border-radius: 8px; margin: 20px 0;">
              <h3 style="color: #2d3748; margin-top: 0;">📊 Session Details</h3>
              <p style="margin: 8px 0;"><strong>Customer:</strong> ${session.customer_name || 'Unknown'}</p>
              <p style="margin: 8px 0;"><strong>Status:</strong> ${session.session_status}</p>
              <p style="margin: 8px 0;"><strong>Started:</strong> ${new Date(session.created_at).toLocaleString()}</p>
            </div>

            <div style="background: #fffaf0; padding: 20px; border-radius: 8px; border-left: 4px solid #ed8936; margin: 20px 0;">
              <h3 style="color: #2d3748; margin-top: 0;">💬 Chat History</h3>
              <div style="max-height: 400px; overflow-y: auto;">
                ${chatHistory}
              </div>
            </div>

            <div style="background: #ebf8ff; padding: 20px; border-radius: 8px; border-left: 4px solid #4299e1; margin: 20px 0;">
              <h3 style="color: #2d3748; margin-top: 0;">📝 AI Summary</h3>
              <p style="color: #4a5568; margin: 0;">${session.ai_summary || 'No summary available'}</p>
            </div>

            <div style="text-align: center; margin: 30px 0;">
              <a href="${liveChatUrl}"
                 style="display: inline-block; background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; text-decoration: none; padding: 16px 40px; border-radius: 8px; font-weight: bold; font-size: 18px; box-shadow: 0 4px 15px rgba(102, 126, 234, 0.4);">
                🚀 Join Live Chat Now
              </a>
            </div>

            <p style="font-size: 14px; color: #718096; text-align: center; margin: 20px 0;">
              Click the button above to join the chat and start helping the customer.
            </p>

            <div style="border-top: 2px solid #e2e8f0; margin-top: 30px; padding-top: 20px;">
              <p style="font-size: 12px; color: #a0aec0; margin: 0; text-align: center;">
                This is an automated message from AmroBOT AI Live Chat System<br>
                Need help? Contact support
              </p>
            </div>
          </div>
        </body>
      </html>
    `;

    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${RESEND_API_KEY}`,
      },
      body: JSON.stringify({
        from: "AmroBOT AI <alerts@agentic-ai.ltd>",
        to: [teamMemberEmail],
        subject: `🤝 You've been invited to join a live chat - Help needed!`,
        html: emailHtml,
      }),
    });

    const data = await res.json();

    if (!res.ok) {
      console.error("❌ Resend API error:", data);
      throw new Error(data.message || "Failed to send email");
    }

    console.log("✅ Team invite email sent:", data.id);

    return new Response(JSON.stringify({ success: true, messageId: data.id }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
      status: 200,
    });
  } catch (error: any) {
    console.error("❌ Error:", error);
    return new Response(JSON.stringify({ error: error.message }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
      status: 400,
    });
  }
});
