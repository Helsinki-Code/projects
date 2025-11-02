import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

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
    const {
      chatbotId,
      conversationId,
      customerName,
      customerEmail,
      customerPhone,
      subject,
      description,
      category,
      aiSummary,
      priority = 3
    } = await req.json();

    console.log("🎫 Creating support ticket:", {
      chatbotId,
      customerEmail,
      subject
    });

    // Validate required fields
    if (!chatbotId || !customerName || !customerEmail || !subject || !description) {
      throw new Error("Missing required fields");
    }

    const supabase = createClient(SUPABASE_URL!, SUPABASE_SERVICE_ROLE_KEY!);

    // Create the ticket
    const { data: ticket, error } = await supabase
      .from("support_tickets")
      .insert({
        chatbot_id: chatbotId,
        customer_name: customerName,
        customer_email: customerEmail,
        customer_phone: customerPhone || null,
        subject: subject,
        description: description,
        category: category || 'general',
        priority: priority,
        status: 'open',
        conversation_id: conversationId || null,
        ai_summary: aiSummary || null
      })
      .select()
      .single();

    if (error) {
      console.error("❌ Failed to create ticket:", error);
      throw error;
    }

    console.log("✅ Ticket created:", ticket.ticket_number);

    // Add initial comment with the description
    await supabase
      .from("ticket_comments")
      .insert({
        ticket_id: ticket.id,
        author_name: customerName,
        author_email: customerEmail,
        comment_type: 'comment',
        content: description,
        is_internal: false
      });

    // Get chatbot owner email for notification
    const { data: chatbot } = await supabase
      .from("chatbots")
      .select("user_id, users(email)")
      .eq("id", chatbotId)
      .single();

    // Send email notification to owner (optional - implement if needed)
    // await supabase.functions.invoke('send-ticket-notification', { ... });

    return new Response(
      JSON.stringify({
        success: true,
        ticketNumber: ticket.ticket_number,
        ticketId: ticket.id
      }),
      {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 200,
      }
    );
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
