import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { 
  ArrowLeft, MessageSquare, Eye, TrendingUp, Users, Clock, 
  ThumbsUp, Zap, Activity, BarChart3, TrendingDown, Sparkles, Lock
} from "lucide-react";
import logo from "@/assets/amrobot-logo.png";
import { Badge } from "@/components/ui/badge";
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
  const [hasSubscription, setHasSubscription] = useState(false);
  const [checkingSubscription, setCheckingSubscription] = useState(true);

  useEffect(() => {
    checkSubscription();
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

  const checkSubscription = async () => {
    try {
      const { data, error } = await supabase.functions.invoke("check-subscription");
      if (error) throw error;
      setHasSubscription(data?.subscribed || false);
      if (!data?.subscribed) {
        toast({
          variant: "destructive",
          title: "Subscription Required",
          description: "You need an active subscription to view analytics",
        });
        setTimeout(() => navigate("/dashboard"), 2000);
      }
    } catch (error) {
      console.error("Subscription check error:", error);
      navigate("/dashboard");
    } finally {
      setCheckingSubscription(false);
    }
  };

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

  const COLORS = ['#00D9FF', '#0EA5E9', '#06B6D4', '#14B8A6', '#10B981'];

  const formatDuration = (ms: number) => {
    if (ms < 1000) return `${ms}ms`;
    const seconds = Math.floor(ms / 1000);
    if (seconds < 60) return `${seconds}s`;
    const minutes = Math.floor(seconds / 60);
    return `${minutes}m ${seconds % 60}s`;
  };

  if (checkingSubscription) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-muted-foreground">Checking subscription...</p>
        </div>
      </div>
    );
  }

  if (!hasSubscription) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Card className="p-8 max-w-md text-center">
          <Lock className="w-16 h-16 text-muted-foreground mx-auto mb-4" />
          <h2 className="text-2xl font-bold mb-2">Subscription Required</h2>
          <p className="text-muted-foreground mb-4">
            You need an active subscription to view analytics
          </p>
          <Button onClick={() => navigate("/dashboard")}>
            Return to Dashboard
          </Button>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[var(--gradient-hero)]">
      <header className="border-b border-border/50 bg-card/50 backdrop-blur-xl sticky top-0 z-50">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <img src={logo} alt="AmroBot Logo" className="w-10 h-10" />
            <Button variant="ghost" onClick={() => navigate("/dashboard")} className="backdrop-blur-sm">
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back
            </Button>
          </div>
          <h1 className="text-xl font-black bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
            Real-Time Analytics Dashboard
          </h1>
          <div className="flex items-center gap-2 px-4 py-2 rounded-full bg-green-500/10 border border-green-500/20">
            <span className="w-2 h-2 bg-green-500 rounded-full animate-pulse shadow-lg shadow-green-500/50" />
            <span className="text-sm text-green-500 font-semibold">Live</span>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8 max-w-7xl">
        {loading ? (
          <div className="text-center py-20">
            <Activity className="w-16 h-16 mx-auto mb-4 animate-spin text-primary" />
            <p className="text-muted-foreground text-lg font-medium">Loading advanced analytics...</p>
          </div>
        ) : (
          <div className="space-y-6">
            {/* Top Stats Row */}
            <div className="grid md:grid-cols-5 gap-4">
              {[
                { icon: Eye, label: "Widget Loads", value: stats.widgetLoads, color: "text-blue-500", extra: null },
                { icon: Users, label: "Chat Opens", value: stats.chatOpens, color: "text-green-500", extra: `${stats.engagementRate.toFixed(1)}% engagement` },
                { icon: MessageSquare, label: "Conversations", value: stats.totalConversations, color: "text-purple-500", extra: null },
                { icon: TrendingUp, label: "Messages", value: stats.totalMessages, color: "text-orange-500", extra: `${stats.avgMessagesPerConv.toFixed(1)} avg/conv` },
                { icon: Zap, label: "Avg Response", value: formatDuration(stats.avgResponseTime), color: "text-yellow-500", extra: null },
              ].map((stat, idx) => (
                <Card key={idx} className="relative group overflow-hidden bg-card/50 backdrop-blur-sm border-border/50 hover:border-primary/50 transition-all">
                  <div className="absolute inset-0 bg-gradient-to-br from-primary/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
                  <div className="relative p-6">
                    <div className="flex items-center gap-3 mb-2">
                      <stat.icon className={`w-5 h-5 ${stat.color}`} />
                      <p className="text-sm text-muted-foreground font-medium">{stat.label}</p>
                    </div>
                    <p className="text-3xl font-black bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
                      {stat.value}
                    </p>
                    {stat.extra && (
                      <p className="text-xs text-muted-foreground mt-1 font-medium">{stat.extra}</p>
                    )}
                  </div>
                </Card>
              ))}
            </div>

            {/* Charts Section */}
            <div className="grid md:grid-cols-2 gap-6">
              {/* Message Volume Chart */}
              <Card className="relative overflow-hidden bg-card/50 backdrop-blur-sm border-border/50 p-6">
                <div className="absolute top-0 right-0 w-32 h-32 bg-gradient-to-br from-primary/10 to-transparent rounded-full blur-3xl" />
                <h3 className="text-lg font-bold mb-6 flex items-center gap-2 relative z-10">
                  <BarChart3 className="w-5 h-5 text-primary" />
                  Message Volume (24h)
                </h3>
                <ResponsiveContainer width="100%" height={250}>
                  <LineChart data={timeSeriesData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" opacity={0.3} />
                    <XAxis dataKey="hour" stroke="hsl(var(--muted-foreground))" style={{ fontSize: '12px' }} />
                    <YAxis stroke="hsl(var(--muted-foreground))" style={{ fontSize: '12px' }} />
                    <Tooltip contentStyle={{ backgroundColor: 'hsl(var(--card))', border: '1px solid hsl(var(--border))', borderRadius: '8px' }} />
                    <Legend />
                    <Line type="monotone" dataKey="messages" stroke="hsl(var(--primary))" strokeWidth={3} dot={{ fill: 'hsl(var(--primary))', r: 4 }} />
                    <Line type="monotone" dataKey="opens" stroke="hsl(var(--accent))" strokeWidth={3} dot={{ fill: 'hsl(var(--accent))', r: 4 }} />
                  </LineChart>
                </ResponsiveContainer>
              </Card>

              {/* Device Distribution */}
              <Card className="relative overflow-hidden bg-card/50 backdrop-blur-sm border-border/50 p-6">
                <div className="absolute top-0 right-0 w-32 h-32 bg-gradient-to-br from-accent/10 to-transparent rounded-full blur-3xl" />
                <h3 className="text-lg font-bold mb-6 flex items-center gap-2 relative z-10">
                  <Activity className="w-5 h-5 text-accent" />
                  Device Distribution
                </h3>
                <ResponsiveContainer width="100%" height={250}>
                  <PieChart>
                    <Pie
                      data={deviceData}
                      cx="50%"
                      cy="50%"
                      labelLine={false}
                      label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`}
                      outerRadius={90}
                      fill="#8884d8"
                      dataKey="value"
                    >
                      {deviceData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip contentStyle={{ backgroundColor: 'hsl(var(--card))', border: '1px solid hsl(var(--border))', borderRadius: '8px' }} />
                  </PieChart>
                </ResponsiveContainer>
              </Card>
            </div>

            {/* Advanced Metrics */}
            <div className="grid md:grid-cols-3 gap-4">
              {[
                { icon: Clock, label: "Avg Session Duration", value: formatDuration(stats.avgSessionDuration), color: "text-indigo-500" },
                { icon: ThumbsUp, label: "Satisfaction Score", value: `${stats.satisfactionScore.toFixed(1)}/5`, color: "text-pink-500", stars: Math.round(stats.satisfactionScore) },
                { icon: TrendingDown, label: "Engagement Rate", value: `${stats.engagementRate.toFixed(1)}%`, color: "text-red-500", extra: `${stats.chatOpens} / ${stats.widgetLoads}` },
              ].map((metric, idx) => (
                <Card key={idx} className="relative group overflow-hidden bg-card/50 backdrop-blur-sm border-border/50 hover:border-primary/50 transition-all p-6">
                  <div className="absolute inset-0 bg-gradient-to-br from-primary/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
                  <div className="relative">
                    <div className="flex items-center gap-3 mb-2">
                      <metric.icon className={`w-5 h-5 ${metric.color}`} />
                      <p className="text-sm text-muted-foreground font-medium">{metric.label}</p>
                    </div>
                    <p className="text-2xl font-black bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
                      {metric.value}
                    </p>
                    {metric.stars && (
                      <div className="flex gap-1 mt-2">
                        {[1, 2, 3, 4, 5].map((star) => (
                          <div
                            key={star}
                            className={`w-4 h-4 rounded-full transition-all ${
                              star <= metric.stars
                                ? 'bg-yellow-400 shadow-lg shadow-yellow-400/50'
                                : 'bg-gray-300 dark:bg-gray-700'
                            }`}
                          />
                        ))}
                      </div>
                    )}
                    {metric.extra && (
                      <p className="text-xs text-muted-foreground mt-2 font-medium">{metric.extra}</p>
                    )}
                  </div>
                </Card>
              ))}
            </div>

            {/* Recent Conversations - Enhanced */}
            <Card className="relative overflow-hidden bg-card/50 backdrop-blur-sm border-border/50 p-6">
              <div className="absolute top-0 right-0 w-64 h-64 bg-gradient-to-br from-primary/5 via-accent/5 to-transparent rounded-full blur-3xl" />
              
              <div className="relative z-10">
                <div className="flex items-center justify-between mb-6">
                  <h2 className="text-2xl font-black flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary to-accent flex items-center justify-center shadow-[var(--shadow-glow)]">
                      <MessageSquare className="w-5 h-5 text-primary-foreground" />
                    </div>
                    <span className="bg-gradient-to-r from-foreground to-foreground/70 bg-clip-text text-transparent">
                      Live Conversations
                    </span>
                  </h2>
                  <Badge className="bg-green-500/10 text-green-500 border-green-500/20 shadow-sm">
                    <Sparkles className="w-3 h-3 mr-1 animate-pulse" />
                    Real-time Updates
                  </Badge>
                </div>

                {conversations.length === 0 ? (
                  <div className="text-center py-16">
                    <div className="w-16 h-16 rounded-full bg-gradient-to-br from-primary/20 to-accent/20 flex items-center justify-center mx-auto mb-4">
                      <MessageSquare className="w-8 h-8 text-primary" />
                    </div>
                    <p className="text-lg font-medium text-muted-foreground">
                      No conversations yet. Waiting for users to start chatting...
                    </p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {conversations.map((conv) => (
                      <Card key={conv.id} className="relative group overflow-hidden bg-background/50 backdrop-blur-sm border-border/50 hover:border-primary/30 transition-all p-5 animate-in fade-in slide-in-from-bottom-4 duration-300">
                        <div className="absolute inset-0 bg-gradient-to-r from-primary/5 via-transparent to-accent/5 opacity-0 group-hover:opacity-100 transition-opacity" />
                        
                        <div className="relative z-10">
                          <div className="flex justify-between items-start mb-4">
                            <div className="flex items-center gap-3">
                              <div className="w-10 h-10 rounded-full bg-gradient-to-br from-primary to-accent flex items-center justify-center text-primary-foreground font-bold shadow-lg">
                                {(conv.user_name || conv.user_email || "U")[0].toUpperCase()}
                              </div>
                              <div>
                                <p className="font-bold text-foreground">
                                  {conv.user_name || conv.user_email || "Anonymous User"}
                                </p>
                                <p className="text-xs text-muted-foreground font-medium">
                                  {new Date(conv.created_at).toLocaleString()}
                                </p>
                              </div>
                            </div>
                            <Badge className="bg-primary/10 text-primary border-primary/20 shadow-sm font-semibold">
                              {conv.messages?.length || 0} messages
                            </Badge>
                          </div>

                          <div className="space-y-2">
                            {conv.messages?.slice(0, 3).map((msg: any) => (
                              <div
                                key={msg.id}
                                className={`text-sm p-3 rounded-xl transition-all ${
                                  msg.role === "user"
                                    ? "bg-gradient-to-r from-primary/10 to-primary/5 text-foreground border border-primary/20"
                                    : "bg-secondary/50 text-secondary-foreground border border-border/50"
                                }`}
                              >
                                <span className="font-bold text-xs uppercase tracking-wide opacity-70">
                                  {msg.role === "user" ? "User" : "Bot"}
                                </span>
                                <p className="mt-1 leading-relaxed">
                                  {msg.content.substring(0, 150)}
                                  {msg.content.length > 150 && "..."}
                                </p>
                              </div>
                            ))}
                            {(conv.messages?.length || 0) > 3 && (
                              <p className="text-xs text-muted-foreground text-center py-2 font-medium">
                                +{conv.messages.length - 3} more messages in this conversation
                              </p>
                            )}
                          </div>
                        </div>
                      </Card>
                    ))}
                  </div>
                )}
              </div>
            </Card>
          </div>
        )}
      </main>
    </div>
  );
}
