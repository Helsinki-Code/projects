import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const RESEND_API_KEY = Deno.env.get("RESEND_API_KEY");
const FRONTEND_URL = Deno.env.get("FRONTEND_URL") || "https://test.amrobotai.com";
const SUPABASE_URL = Deno.env.get("SUPABASE_URL");
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const { teamMemberEmail, teamMemberName, ownerName, ownerEmail, role, invitationId, invitationToken } = await req.json();

    console.log("📧 Sending team onboarding email:", {
      teamMemberEmail,
      teamMemberName,
      ownerName,
      role,
      invitationId,
      invitationToken,
      hasResendKey: !!RESEND_API_KEY
    });

    // Validate required fields
    if (!teamMemberEmail || !teamMemberName || !ownerName || !role) {
      throw new Error("Missing required fields: teamMemberEmail, teamMemberName, ownerName, or role");
    }

    if (!invitationToken) {
      throw new Error("Missing invitation token");
    }

    if (!RESEND_API_KEY) {
      throw new Error("RESEND_API_KEY not configured");
    }

    // Create invitation acceptance URL with token
    const acceptUrl = `${FRONTEND_URL}/accept-invitation/${invitationToken}`;
    const rejectUrl = `${FRONTEND_URL}/reject-invitation/${invitationToken}`;

    const emailHtml = `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
        </head>
        <body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px;">
          <div style="background: linear-gradient(135deg, #00d4ff 0%, #0099ff 100%); padding: 40px 30px; border-radius: 10px 10px 0 0; text-align: center;">
            <h1 style="color: white; margin: 0; font-size: 32px;">🎉 Welcome to AmroBOT AI!</h1>
            <p style="color: white; font-size: 18px; margin: 10px 0 0 0;">You've been invited to join the team</p>
          </div>

          <div style="background: #ffffff; padding: 40px 30px; border: 1px solid #e2e8f0; border-top: none; border-radius: 0 0 10px 10px;">
            <p style="font-size: 18px; color: #2d3748; margin-top: 0;">
              Hi <strong>${teamMemberName}</strong>,
            </p>

            <p style="font-size: 16px; color: #4a5568;">
              Great news! <strong>${ownerName}</strong> (${ownerEmail}) has invited you to join their team on AmroBOT AI as a <strong>${role}</strong>.
            </p>

            <div style="background: linear-gradient(135deg, #e0f7ff 0%, #ccf0ff 100%); padding: 25px; border-radius: 10px; margin: 25px 0; border-left: 5px solid #00d4ff;">
              <h3 style="color: #0099ff; margin-top: 0; font-size: 20px;">🚀 What's Next?</h3>
              <ol style="color: #2d3748; margin: 15px 0; padding-left: 20px;">
                <li style="margin-bottom: 10px;">Click the button below to create your account</li>
                <li style="margin-bottom: 10px;">Set up your password and profile</li>
                <li style="margin-bottom: 10px;">Access your team member dashboard</li>
                <li>Start helping customers with live chat and support tickets!</li>
              </ol>
            </div>

            <div style="background: #f7fafc; padding: 20px; border-radius: 8px; margin: 25px 0;">
              <h3 style="color: #2d3748; margin-top: 0;">📋 Your Role: ${role.toUpperCase()}</h3>
              <p style="color: #4a5568; margin: 0;">As a team member, you'll have access to:</p>
              <ul style="color: #4a5568; margin: 10px 0;">
                <li>Live chat sessions when invited by ${ownerName}</li>
                <li>Support ticket management and resolution</li>
                <li>Real-time collaboration with the team</li>
                <li>Chat history and customer information</li>
              </ul>
            </div>

            <div style="text-align: center; margin: 35px 0;">
              <a href="${acceptUrl}"
                 style="display: inline-block; background: linear-gradient(135deg, #00d4ff 0%, #0099ff 100%); color: white; text-decoration: none; padding: 18px 50px; border-radius: 50px; font-weight: bold; font-size: 18px; box-shadow: 0 6px 20px rgba(0, 153, 255, 0.4); transition: all 0.3s; margin-right: 10px;">
                ✅ Accept & Join Team
              </a>
              <a href="${rejectUrl}"
                 style="display: inline-block; background: #718096; color: white; text-decoration: none; padding: 18px 50px; border-radius: 50px; font-weight: bold; font-size: 18px; box-shadow: 0 6px 20px rgba(113, 128, 150, 0.4); transition: all 0.3s;">
                ❌ Decline Invitation
              </a>
            </div>

            <p style="font-size: 14px; color: #718096; text-align: center; margin: 25px 0; padding: 20px; background: #fffaf0; border-radius: 8px; border: 1px solid #f6ad55;">
              ⚠️ <strong>Important:</strong> This invitation is specifically for <strong>${teamMemberEmail}</strong>.
              Please use this exact email address when creating your account.
            </p>

            <div style="border-top: 2px solid #e2e8f0; margin-top: 35px; padding-top: 25px;">
              <p style="font-size: 13px; color: #a0aec0; margin: 0; text-align: center;">
                Questions? Contact your team administrator: ${ownerEmail}
              </p>
              <p style="font-size: 12px; color: #cbd5e0; margin: 10px 0 0 0; text-align: center;">
                This is an automated invitation from AmroBOT AI<br>
                © 2025 AmroBOT AI - AI-Powered Customer Support
              </p>
            </div>
          </div>
        </body>
      </html>
    `;

    // Build email payload
    const emailPayload: any = {
      from: "AmroBOT AI <alerts@agentic-ai.ltd>",
      to: [teamMemberEmail],
      subject: `🎉 You've been invited to join ${ownerName}'s team on AmroBOT AI!`,
      html: emailHtml,
      tags: [
        { name: 'type', value: 'team-invitation' }
      ]
    };

    // Add invitation_id tag if available
    if (invitationId) {
      emailPayload.tags.push({ name: 'invitation_id', value: invitationId });
    }

    console.log("📤 Sending email via Resend...");

    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${RESEND_API_KEY}`,
      },
      body: JSON.stringify(emailPayload),
    });

    const data = await res.json();

    if (!res.ok) {
      console.error("❌ Resend API error:", data);
      throw new Error(data.message || "Failed to send email");
    }

    console.log("✅ Team onboarding email sent:", data.id);

    // Update invitation with email tracking
    if (invitationId && SUPABASE_URL && SUPABASE_SERVICE_ROLE_KEY) {
      const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);
      await supabase
        .from('team_invitations')
        .update({
          email_sent: true,
          email_sent_at: new Date().toISOString(),
          resend_message_id: data.id
        })
        .eq('id', invitationId);
    }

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
