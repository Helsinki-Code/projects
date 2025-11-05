import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const CALENDLY_CLIENT_ID = Deno.env.get("CALENDLY_CLIENT_ID");
const CALENDLY_CLIENT_SECRET = Deno.env.get("CALENDLY_CLIENT_SECRET");
const CALENDLY_REDIRECT_URI = Deno.env.get("CALENDLY_REDIRECT_URI") || "https://test.amrobotai.com/calendar-oauth-callback";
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
    const { action, code, chatbotId } = await req.json();

    console.log("📅 Calendly OAuth request:", { action, hasChatbotId: !!chatbotId, hasCode: !!code });

    if (!CALENDLY_CLIENT_ID || !CALENDLY_CLIENT_SECRET) {
      throw new Error("Calendly OAuth credentials not configured");
    }

    // ACTION 1: Get Authorization URL
    if (action === "get_auth_url") {
      const authUrl = `https://auth.calendly.com/oauth/authorize?client_id=${CALENDLY_CLIENT_ID}&response_type=code&redirect_uri=${encodeURIComponent(CALENDLY_REDIRECT_URI)}`;

      console.log("✅ Generated auth URL");

      return new Response(
        JSON.stringify({
          success: true,
          authUrl,
          redirectUri: CALENDLY_REDIRECT_URI
        }),
        {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
          status: 200,
        }
      );
    }

    // ACTION 2: Exchange Code for Token
    if (action === "exchange_code" && code && chatbotId) {
      console.log("🔄 Exchanging authorization code for access token...");

      // Exchange code for access token
      const tokenResponse = await fetch("https://auth.calendly.com/oauth/token", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          grant_type: "authorization_code",
          code: code,
          client_id: CALENDLY_CLIENT_ID,
          client_secret: CALENDLY_CLIENT_SECRET,
          redirect_uri: CALENDLY_REDIRECT_URI,
        }),
      });

      const tokenData = await tokenResponse.json();
      console.log("📩 Token response status:", tokenResponse.status);

      if (!tokenResponse.ok) {
        console.error("❌ Token exchange failed:", tokenData);
        throw new Error(tokenData.error_description || "Failed to exchange code for token");
      }

      console.log("✅ Got access token");

      const { access_token, refresh_token, expires_in } = tokenData;

      // Get user info from Calendly
      console.log("🔄 Fetching user info...");
      const userResponse = await fetch("https://api.calendly.com/users/me", {
        headers: {
          "Authorization": `Bearer ${access_token}`,
          "Content-Type": "application/json",
        },
      });

      const userData = await userResponse.json();
      console.log("📩 User response status:", userResponse.status);

      if (!userResponse.ok) {
        console.error("❌ Failed to get user info:", userData);
        throw new Error("Failed to get Calendly user info");
      }

      console.log("✅ Got user info");

      const schedulingUrl = userData.resource.scheduling_url;
      const calendlyUserId = userData.resource.uri;

      console.log("📅 Scheduling URL:", schedulingUrl);

      // Store in database
      const supabase = createClient(SUPABASE_URL!, SUPABASE_SERVICE_ROLE_KEY!);

      const calendarSettings = {
        provider: "calendly",
        access_token: access_token,
        refresh_token: refresh_token,
        expires_at: new Date(Date.now() + expires_in * 1000).toISOString(),
        scheduling_url: schedulingUrl,
        calendly_user_id: calendlyUserId,
        connected_at: new Date().toISOString(),
      };

      console.log("💾 Saving to database...");

      const { error: updateError } = await supabase
        .from("chatbots")
        .update({ calendar_settings: calendarSettings })
        .eq("id", chatbotId);

      if (updateError) {
        console.error("❌ Database update failed:", updateError);
        throw updateError;
      }

      console.log("✅ Calendly integration complete!");

      return new Response(
        JSON.stringify({
          success: true,
          schedulingUrl: schedulingUrl,
          message: "Calendly connected successfully!",
        }),
        {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
          status: 200,
        }
      );
    }

    // ACTION 3: Refresh Token
    if (action === "refresh_token" && chatbotId) {
      console.log("🔄 Refreshing access token...");

      const supabase = createClient(SUPABASE_URL!, SUPABASE_SERVICE_ROLE_KEY!);

      // Get current settings
      const { data: chatbot } = await supabase
        .from("chatbots")
        .select("calendar_settings")
        .eq("id", chatbotId)
        .single();

      if (!chatbot?.calendar_settings?.refresh_token) {
        throw new Error("No refresh token found");
      }

      const refreshToken = chatbot.calendar_settings.refresh_token;

      const tokenResponse = await fetch("https://auth.calendly.com/oauth/token", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          grant_type: "refresh_token",
          refresh_token: refreshToken,
          client_id: CALENDLY_CLIENT_ID,
          client_secret: CALENDLY_CLIENT_SECRET,
        }),
      });

      const tokenData = await tokenResponse.json();

      if (!tokenResponse.ok) {
        console.error("❌ Token refresh failed:", tokenData);
        throw new Error("Failed to refresh token");
      }

      console.log("✅ Token refreshed");

      const { access_token, refresh_token: new_refresh_token, expires_in } = tokenData;

      const updatedSettings = {
        ...chatbot.calendar_settings,
        access_token: access_token,
        refresh_token: new_refresh_token || refreshToken,
        expires_at: new Date(Date.now() + expires_in * 1000).toISOString(),
      };

      await supabase
        .from("chatbots")
        .update({ calendar_settings: updatedSettings })
        .eq("id", chatbotId);

      return new Response(
        JSON.stringify({ success: true, message: "Token refreshed" }),
        {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
          status: 200,
        }
      );
    }

    throw new Error("Invalid action or missing parameters");

  } catch (error: any) {
    console.error("❌ Error:", error);
    return new Response(
      JSON.stringify({ error: error.message }),
      {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 400,
      }
    );
  }
});
