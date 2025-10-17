import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { 
  ArrowLeft, MessageSquare, Eye, TrendingUp, Users, Clock, 
  ThumbsUp, Zap, Activity, BarChart3, TrendingDown
} from "lucide-react";
import { 
  LineChart, Line, BarChart, Bar, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer 
} from "recharts";

export default function BotAnalytics() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { toast } = useToast();
  
  const [stats, setStats] = useState({
    totalConversations: 0,
    totalMessages: 0,
    widgetLoads: 0,
    chatOpens: 0,
    avgResponseTime: 0,
    avgSessionDuration: 0,
    engagementRate: 0,
    avgMessagesPerConv: 0,
    satisfactionScore: 0,
  });
  
  const [conversations, setConversations] = useState<any[]>([]);
  const [events, setEvents] = useState<any[]>([]);
  const [timeSeriesData, setTimeSeriesData] = useState<any[]>([]);
  const [deviceData, setDeviceData] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchAllAnalytics();
    
    // Real-time subscriptions
    const eventsChannel = supabase
      .channel('analytics-events-realtime')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'analytics_events',
          filter: `chatbot_id=eq.${id}`,
        },
        () => {
          fetchAllAnalytics();
        }
      )
      .subscribe();

    const conversationsChannel = supabase
      .channel('conversations-realtime')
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

    const messagesChannel = supabase
      .channel('messages-realtime')
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'messages',
        },
        () => {
          fetchConversations();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(eventsChannel);
      supabase.removeChannel(conversationsChannel);
      supabase.removeChannel(messagesChannel);
    };
  }, [id]);

  const fetchAllAnalytics = async () => {
    try {
      await Promise.all([
        fetchEvents(),
        fetchConversations(),
        fetchStats(),
      ]);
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

  const fetchEvents = async () => {
    const { data: eventsData, error } = await supabase
      .from("analytics_events")
      .select("*")
      .eq("chatbot_id", id)
      .order("created_at", { ascending: false })
      .limit(1000);

    if (error) throw error;
    setEvents(eventsData || []);

    // Process time series data for charts
    const last24Hours = Date.now() - 24 * 60 * 60 * 1000;
    const recentEvents = eventsData?.filter(e => new Date(e.created_at).getTime() > last24Hours) || [];
    
    const hourlyData = Array.from({ length: 24 }, (_, i) => {
      const hour = new Date(Date.now() - (23 - i) * 60 * 60 * 1000);
      const hourEvents = recentEvents.filter(e => {
        const eventHour = new Date(e.created_at).getHours();
        return eventHour === hour.getHours();
      });
      
      return {
        hour: hour.getHours() + ':00',
        messages: hourEvents.filter(e => e.event_type === 'message_sent').length,
        opens: hourEvents.filter(e => e.event_type === 'chat_opened').length,
      };
    });
    
    setTimeSeriesData(hourlyData);

    // Process device data
    const deviceCounts = eventsData?.reduce((acc: any, e) => {
      const device = e.device_type || 'unknown';
      acc[device] = (acc[device] || 0) + 1;
      return acc;
    }, {});

    setDeviceData(
      Object.entries(deviceCounts || {}).map(([name, value]) => ({ name, value }))
    );
  };

  const fetchConversations = async () => {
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
  };

  const fetchStats = async () => {
    // Get event counts
    const { data: eventsData } = await supabase
      .from("analytics_events")
      .select("event_type, duration_ms")
      .eq("chatbot_id", id);

    const widgetLoads = eventsData?.filter(e => e.event_type === "widget_loaded").length || 0;
    const chatOpens = eventsData?.filter(e => e.event_type === "chat_opened").length || 0;

    // Calculate average response time
    const responseTimes = eventsData?.filter(e => e.event_type === "bot_response_time" && e.duration_ms) || [];
    const avgResponseTime = responseTimes.length > 0
      ? Math.round(responseTimes.reduce((sum, e) => sum + (e.duration_ms || 0), 0) / responseTimes.length)
      : 0;

    // Calculate average session duration
    const sessionEnds = eventsData?.filter(e => e.event_type === "session_ended" && e.duration_ms) || [];
    const avgSessionDuration = sessionEnds.length > 0
      ? Math.round(sessionEnds.reduce((sum, e) => sum + (e.duration_ms || 0), 0) / sessionEnds.length)
      : 0;

    // Get conversation count
    const { count: convCount } = await supabase
      .from("conversations")
      .select("*", { count: "exact", head: true })
      .eq("chatbot_id", id);

    // Get message count
    const { count: msgCount } = await supabase
      .from("messages")
      .select("conversation_id", { count: "exact", head: true })
      .in(
        "conversation_id",
        conversations.map(c => c.id)
      );

    // Get feedback
    const { data: feedback } = await supabase
      .from("conversation_feedback")
      .select("rating")
      .in("conversation_id", conversations.map(c => c.id));

    const avgSatisfaction = feedback && feedback.length > 0
      ? feedback.reduce((sum, f) => sum + f.rating, 0) / feedback.length
      : 0;

    const engagementRate = widgetLoads > 0 ? (chatOpens / widgetLoads) * 100 : 0;
    const avgMessagesPerConv = (convCount || 0) > 0 ? (msgCount || 0) / (convCount || 1) : 0;

    setStats({
      totalConversations: convCount || 0,
      totalMessages: msgCount || 0,
      widgetLoads,
      chatOpens,
      avgResponseTime,
      avgSessionDuration,
      engagementRate,
      avgMessagesPerConv,
      satisfactionScore: avgSatisfaction,
    });
  };

  const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6'];

  const formatDuration = (ms: number) => {
    if (ms < 1000) return `${ms}ms`;
    const seconds = Math.floor(ms / 1000);
    if (seconds < 60) return `${seconds}s`;
    const minutes = Math.floor(seconds / 60);
    return `${minutes}m ${seconds % 60}s`;
  };

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-border bg-card">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <Button variant="ghost" onClick={() => navigate("/dashboard")}>
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back
          </Button>
          <h1 className="text-xl font-semibold">Comprehensive Real-Time Analytics</h1>
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 bg-green-600 rounded-full animate-pulse" />
            <span className="text-sm text-green-600 font-medium">Live</span>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8 max-w-7xl">
        {loading ? (
          <div className="text-center py-12">
            <Activity className="w-12 h-12 mx-auto mb-4 animate-spin text-primary" />
            <p className="text-muted-foreground">Loading analytics...</p>
          </div>
        ) : (
          <div className="space-y-8">
            {/* Top Stats Row */}
            <div className="grid md:grid-cols-5 gap-4">
              <Card className="p-6">
                <div className="flex items-center gap-3 mb-2">
                  <Eye className="w-5 h-5 text-blue-500" />
                  <p className="text-sm text-muted-foreground">Widget Loads</p>
                </div>
                <p className="text-3xl font-bold">{stats.widgetLoads}</p>
              </Card>

              <Card className="p-6">
                <div className="flex items-center gap-3 mb-2">
                  <Users className="w-5 h-5 text-green-500" />
                  <p className="text-sm text-muted-foreground">Chat Opens</p>
                </div>
                <p className="text-3xl font-bold">{stats.chatOpens}</p>
                <p className="text-xs text-muted-foreground mt-1">
                  {stats.engagementRate.toFixed(1)}% engagement
                </p>
              </Card>

              <Card className="p-6">
                <div className="flex items-center gap-3 mb-2">
                  <MessageSquare className="w-5 h-5 text-purple-500" />
                  <p className="text-sm text-muted-foreground">Conversations</p>
                </div>
                <p className="text-3xl font-bold">{stats.totalConversations}</p>
              </Card>

              <Card className="p-6">
                <div className="flex items-center gap-3 mb-2">
                  <TrendingUp className="w-5 h-5 text-orange-500" />
                  <p className="text-sm text-muted-foreground">Messages</p>
                </div>
                <p className="text-3xl font-bold">{stats.totalMessages}</p>
                <p className="text-xs text-muted-foreground mt-1">
                  {stats.avgMessagesPerConv.toFixed(1)} avg/conv
                </p>
              </Card>

              <Card className="p-6">
                <div className="flex items-center gap-3 mb-2">
                  <Zap className="w-5 h-5 text-yellow-500" />
                  <p className="text-sm text-muted-foreground">Avg Response</p>
                </div>
                <p className="text-3xl font-bold">{formatDuration(stats.avgResponseTime)}</p>
              </Card>
            </div>

            {/* Charts Section */}
            <div className="grid md:grid-cols-2 gap-6">
              {/* Message Volume Chart */}
              <Card className="p-6">
                <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
                  <BarChart3 className="w-5 h-5" />
                  Message Volume (Last 24h)
                </h3>
                <ResponsiveContainer width="100%" height={250}>
                  <LineChart data={timeSeriesData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="hour" />
                    <YAxis />
                    <Tooltip />
                    <Legend />
                    <Line type="monotone" dataKey="messages" stroke="#3b82f6" strokeWidth={2} />
                    <Line type="monotone" dataKey="opens" stroke="#10b981" strokeWidth={2} />
                  </LineChart>
                </ResponsiveContainer>
              </Card>

              {/* Device Distribution */}
              <Card className="p-6">
                <h3 className="text-lg font-semibold mb-4">Device Distribution</h3>
                <ResponsiveContainer width="100%" height={250}>
                  <PieChart>
                    <Pie
                      data={deviceData}
                      cx="50%"
                      cy="50%"
                      labelLine={false}
                      label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`}
                      outerRadius={80}
                      fill="#8884d8"
                      dataKey="value"
                    >
                      {deviceData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              </Card>
            </div>

            {/* Advanced Metrics */}
            <div className="grid md:grid-cols-3 gap-4">
              <Card className="p-6">
                <div className="flex items-center gap-3 mb-2">
                  <Clock className="w-5 h-5 text-indigo-500" />
                  <p className="text-sm text-muted-foreground">Avg Session Duration</p>
                </div>
                <p className="text-2xl font-bold">{formatDuration(stats.avgSessionDuration)}</p>
              </Card>

              <Card className="p-6">
                <div className="flex items-center gap-3 mb-2">
                  <ThumbsUp className="w-5 h-5 text-pink-500" />
                  <p className="text-sm text-muted-foreground">Satisfaction Score</p>
                </div>
                <p className="text-2xl font-bold">{stats.satisfactionScore.toFixed(1)}/5</p>
                <div className="flex gap-1 mt-2">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <div
                      key={star}
                      className={`w-4 h-4 rounded-full ${
                        star <= Math.round(stats.satisfactionScore)
                          ? 'bg-yellow-400'
                          : 'bg-gray-300'
                      }`}
                    />
                  ))}
                </div>
              </Card>

              <Card className="p-6">
                <div className="flex items-center gap-3 mb-2">
                  <TrendingDown className="w-5 h-5 text-red-500" />
                  <p className="text-sm text-muted-foreground">Engagement Rate</p>
                </div>
                <p className="text-2xl font-bold">{stats.engagementRate.toFixed(1)}%</p>
                <p className="text-xs text-muted-foreground mt-1">
                  {stats.chatOpens} / {stats.widgetLoads} opened chat
                </p>
              </Card>
            </div>

            {/* Recent Conversations */}
            <Card className="p-6">
              <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
                <MessageSquare className="w-5 h-5" />
                Recent Conversations
              </h2>

              {conversations.length === 0 ? (
                <p className="text-center py-8 text-muted-foreground">
                  No conversations yet. Waiting for users to chat...
                </p>
              ) : (
                <div className="space-y-4">
                  {conversations.map((conv) => (
                    <Card key={conv.id} className="p-4 bg-muted/30 hover:bg-muted/50 transition-colors">
                      <div className="flex justify-between items-start mb-3">
                        <div>
                          <p className="font-semibold">
                            {conv.user_name || conv.user_email || "Anonymous User"}
                          </p>
                          <p className="text-sm text-muted-foreground">
                            {new Date(conv.created_at).toLocaleString()}
                          </p>
                        </div>
                        <div className="text-sm text-muted-foreground bg-primary/10 px-3 py-1 rounded-full">
                          {conv.messages?.length || 0} messages
                        </div>
                      </div>

                      <div className="space-y-2">
                        {conv.messages?.slice(0, 3).map((msg: any) => (
                          <div
                            key={msg.id}
                            className={`text-sm p-3 rounded-lg ${
                              msg.role === "user"
                                ? "bg-primary/10 text-primary"
                                : "bg-secondary"
                            }`}
                          >
                            <span className="font-medium">
                              {msg.role === "user" ? "User" : "Bot"}:
                            </span>{" "}
                            {msg.content.substring(0, 150)}
                            {msg.content.length > 150 && "..."}
                          </div>
                        ))}
                        {(conv.messages?.length || 0) > 3 && (
                          <p className="text-xs text-muted-foreground text-center py-1">
                            +{conv.messages.length - 3} more messages
                          </p>
                        )}
                      </div>
                    </Card>
                  ))}
                </div>
              )}
            </Card>
          </div>
        )}
      </main>
    </div>
  );
}