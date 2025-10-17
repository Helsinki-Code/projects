import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { ArrowLeft, MessageSquare, Eye, TrendingUp, Users } from "lucide-react";

export default function BotAnalytics() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [stats, setStats] = useState({
    totalConversations: 0,
    totalMessages: 0,
    widgetLoads: 0,
    chatOpens: 0,
  });
  const [conversations, setConversations] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchAnalytics();
    
    // Subscribe to real-time updates
    const eventsChannel = supabase
      .channel('analytics-events')
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'analytics_events',
          filter: `chatbot_id=eq.${id}`,
        },
        () => {
          fetchAnalytics(); // Refresh when new event comes in
        }
      )
      .subscribe();

    const conversationsChannel = supabase
      .channel('conversations-updates')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'conversations',
          filter: `chatbot_id=eq.${id}`,
        },
        () => {
          fetchConversations();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(eventsChannel);
      supabase.removeChannel(conversationsChannel);
    };
  }, [id]);

  const fetchAnalytics = async () => {
    try {
      // Get event counts
      const { data: events, error: eventsError } = await supabase
        .from("analytics_events")
        .select("event_type")
        .eq("chatbot_id", id);

      if (eventsError) throw eventsError;

      const widgetLoads = events?.filter((e) => e.event_type === "widget_loaded").length || 0;
      const chatOpens = events?.filter((e) => e.event_type === "chat_opened").length || 0;

      // Get conversation count
      const { count: convCount, error: convError } = await supabase
        .from("conversations")
        .select("*", { count: "exact", head: true })
        .eq("chatbot_id", id);

      if (convError) throw convError;

      // Get message count
      const { count: msgCount, error: msgError } = await supabase
        .from("messages")
        .select("conversation_id", { count: "exact", head: true })
        .in(
          "conversation_id",
          (await supabase
            .from("conversations")
            .select("id")
            .eq("chatbot_id", id)).data?.map((c) => c.id) || []
        );

      if (msgError) throw msgError;

      setStats({
        totalConversations: convCount || 0,
        totalMessages: msgCount || 0,
        widgetLoads,
        chatOpens,
      });

      await fetchConversations();
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Error loading analytics",
        description: error.message,
      });
    } finally {
      setLoading(false);
    }
  };

  const fetchConversations = async () => {
    try {
      const { data: conversations, error } = await supabase
        .from("conversations")
        .select(`
          *,
          messages (
            id,
            role,
            content,
            created_at
          )
        `)
        .eq("chatbot_id", id)
        .order("created_at", { ascending: false })
        .limit(20);

      if (error) throw error;
      setConversations(conversations || []);
    } catch (error: any) {
      console.error("Error fetching conversations:", error);
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-border bg-card">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <Button variant="ghost" onClick={() => navigate("/dashboard")}>
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back
          </Button>
          <h1 className="text-xl font-semibold">Real-Time Analytics</h1>
          <div className="w-24" />
        </div>
      </header>

      <main className="container mx-auto px-4 py-8 max-w-6xl">
        {loading ? (
          <div className="text-center py-12">
            <p className="text-muted-foreground">Loading analytics...</p>
          </div>
        ) : (
          <>
            {/* Stats Cards */}
            <div className="grid md:grid-cols-4 gap-6 mb-8">
              <Card className="p-6">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-lg bg-gradient-to-br from-blue-500 to-blue-600 flex items-center justify-center">
                    <Eye className="w-6 h-6 text-white" />
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Widget Loads</p>
                    <p className="text-2xl font-bold">{stats.widgetLoads}</p>
                  </div>
                </div>
              </Card>

              <Card className="p-6">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-lg bg-gradient-to-br from-green-500 to-green-600 flex items-center justify-center">
                    <Users className="w-6 h-6 text-white" />
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Chat Opens</p>
                    <p className="text-2xl font-bold">{stats.chatOpens}</p>
                  </div>
                </div>
              </Card>

              <Card className="p-6">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-lg bg-gradient-to-br from-purple-500 to-purple-600 flex items-center justify-center">
                    <MessageSquare className="w-6 h-6 text-white" />
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Conversations</p>
                    <p className="text-2xl font-bold">{stats.totalConversations}</p>
                  </div>
                </div>
              </Card>

              <Card className="p-6">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-lg bg-gradient-to-br from-orange-500 to-orange-600 flex items-center justify-center">
                    <TrendingUp className="w-6 h-6 text-white" />
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Total Messages</p>
                    <p className="text-2xl font-bold">{stats.totalMessages}</p>
                  </div>
                </div>
              </Card>
            </div>

            {/* Conversations List */}
            <Card className="p-6">
              <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
                <MessageSquare className="w-5 h-5" />
                Recent Conversations
                <span className="ml-auto text-sm font-normal text-green-600 flex items-center gap-1">
                  <span className="w-2 h-2 bg-green-600 rounded-full animate-pulse" />
                  Live Updates
                </span>
              </h2>

              {conversations.length === 0 ? (
                <p className="text-center py-8 text-muted-foreground">
                  No conversations yet. Waiting for users to chat...
                </p>
              ) : (
                <div className="space-y-4">
                  {conversations.map((conv) => (
                    <Card key={conv.id} className="p-4 bg-muted/30">
                      <div className="flex justify-between items-start mb-2">
                        <div>
                          <p className="font-semibold">
                            {conv.user_name || conv.user_email || "Anonymous User"}
                          </p>
                          <p className="text-sm text-muted-foreground">
                            {new Date(conv.created_at).toLocaleString()}
                          </p>
                        </div>
                        <div className="text-sm text-muted-foreground">
                          {conv.messages?.length || 0} messages
                        </div>
                      </div>

                      <div className="space-y-2 mt-3">
                        {conv.messages?.slice(0, 3).map((msg: any) => (
                          <div
                            key={msg.id}
                            className={`text-sm p-2 rounded ${
                              msg.role === "user"
                                ? "bg-primary/10 text-primary"
                                : "bg-secondary"
                            }`}
                          >
                            <span className="font-medium">
                              {msg.role === "user" ? "User" : "Bot"}:
                            </span>{" "}
                            {msg.content.substring(0, 100)}
                            {msg.content.length > 100 && "..."}
                          </div>
                        ))}
                        {(conv.messages?.length || 0) > 3 && (
                          <p className="text-xs text-muted-foreground text-center">
                            +{conv.messages.length - 3} more messages
                          </p>
                        )}
                      </div>
                    </Card>
                  ))}
                </div>
              )}
            </Card>
          </>
        )}
      </main>
    </div>
  );
}