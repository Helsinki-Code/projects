import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { chatbotId, periodHours = 24 } = await req.json();

    if (!chatbotId) {
      return new Response(
        JSON.stringify({ error: "Missing chatbotId" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    const periodStart = new Date(Date.now() - periodHours * 60 * 60 * 1000).toISOString();
    const periodEnd = new Date().toISOString();

    // Get events for period
    const { data: events } = await supabase
      .from("analytics_events")
      .select("*")
      .eq("chatbot_id", chatbotId)
      .gte("created_at", periodStart);

    // Get conversations for period
    const { data: conversations } = await supabase
      .from("conversations")
      .select("*, messages(*)")
      .eq("chatbot_id", chatbotId)
      .gte("created_at", periodStart);

    // Get feedback
    const { data: feedback } = await supabase
      .from("conversation_feedback")
      .select("rating, conversation_id")
      .in("conversation_id", conversations?.map((c: any) => c.id) || []);

    // Calculate metrics
    const widgetLoads = events?.filter((e: any) => e.event_type === "widget_loaded").length || 0;
    const chatOpens = events?.filter((e: any) => e.event_type === "chat_opened").length || 0;
    const totalConversations = conversations?.length || 0;
    const totalMessages = conversations?.reduce((sum: number, c: any) => sum + (c.messages?.length || 0), 0) || 0;
    
    const avgMessagesPerConversation = totalConversations > 0 
      ? (totalMessages / totalConversations).toFixed(2) 
      : "0.00";

    const engagementRate = widgetLoads > 0 
      ? ((chatOpens / widgetLoads) * 100).toFixed(2) 
      : "0.00";

    // Calculate average session duration
    const sessionEnds = events?.filter((e: any) => e.event_type === "session_ended" && e.duration_ms) || [];
    const avgSessionDuration = sessionEnds.length > 0
      ? Math.round(sessionEnds.reduce((sum: number, e: any) => sum + (e.duration_ms || 0), 0) / sessionEnds.length)
      : 0;

    // Calculate average response time
    const responseEvents = events?.filter((e: any) => e.event_type === "bot_response_time" && e.duration_ms) || [];
    const avgResponseTime = responseEvents.length > 0
      ? Math.round(responseEvents.reduce((sum: number, e: any) => sum + (e.duration_ms || 0), 0) / responseEvents.length)
      : 0;

    // Calculate satisfaction score
    const avgSatisfaction = feedback && feedback.length > 0
      ? (feedback.reduce((sum: number, f: any) => sum + f.rating, 0) / feedback.length).toFixed(2)
      : "0.00";

    // Get top questions (first user message in conversations)
    const topQuestions = conversations
      ?.map((c: any) => c.messages?.find((m: any) => m.role === "user")?.content)
      .filter(Boolean)
      .slice(0, 10) || [];

    const aggregatedData = {
      chatbot_id: chatbotId,
      period_start: periodStart,
      period_end: periodEnd,
      total_widget_loads: widgetLoads,
      total_chat_opens: chatOpens,
      total_conversations: totalConversations,
      total_messages: totalMessages,
      avg_session_duration_ms: avgSessionDuration,
      avg_messages_per_conversation: parseFloat(avgMessagesPerConversation),
      avg_response_time_ms: avgResponseTime,
      engagement_rate: parseFloat(engagementRate),
      satisfaction_score: parseFloat(avgSatisfaction),
      top_questions: topQuestions,
    };

    // Store aggregated data
    await supabase.from("analytics_summary").insert(aggregatedData);

    return new Response(
      JSON.stringify({ success: true, data: aggregatedData }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (e) {
    console.error("analytics-aggregation error:", e);
    return new Response(
      JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});