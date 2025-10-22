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

  const [lastUpdate, setLastUpdate] = useState<Date>(new Date());
  const [isLiveUpdating, setIsLiveUpdating] = useState(false);

  useEffect(() => {
    checkSubscription();
    fetchAllAnalytics();

    // Set up auto-refresh every 30 seconds for super fresh data
    const refreshInterval = setInterval(() => {
      console.log('🔄 Auto-refreshing analytics data...');
      setIsLiveUpdating(true);
      fetchAllAnalytics().finally(() => {
        setLastUpdate(new Date());
        setTimeout(() => setIsLiveUpdating(false), 1000);
      });
    }, 30000);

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
        (payload) => {
          console.log('📊 Real-time analytics event:', payload.eventType, payload.new);
          setIsLiveUpdating(true);
          fetchAllAnalytics().finally(() => {
            setLastUpdate(new Date());
            setTimeout(() => setIsLiveUpdating(false), 800);
          });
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
        (payload) => {
          console.log('💬 Real-time conversation update:', payload.eventType, payload.new);
          setIsLiveUpdating(true);
          fetchConversations().finally(() => {
            setLastUpdate(new Date());
            setTimeout(() => setIsLiveUpdating(false), 800);
          });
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
        (payload) => {
          console.log('💌 Real-time message:', payload.new);
          setIsLiveUpdating(true);
          fetchConversations().finally(() => {
            setLastUpdate(new Date());
            setTimeout(() => setIsLiveUpdating(false), 800);
          });
        }
      )
      .subscribe();

    return () => {
      clearInterval(refreshInterval);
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

  const COLORS = ['#22d3ee', '#06b6d4', '#0891b2', '#0e7490', '#155e75'];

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
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-900 to-cyan-900 relative overflow-hidden">
      {/* Animated Background Effects */}
      <div className="absolute inset-0 overflow-hidden">
        {/* Floating Particles */}
        <div className="absolute inset-0">
          {[...Array(25)].map((_, i) => (
            <div
              key={i}
              className="absolute w-1 h-1 bg-cyan-400/60 rounded-full animate-float opacity-70"
              style={{
                left: `${Math.random() * 100}%`,
                top: `${Math.random() * 100}%`,
                animationDelay: `${i * 0.3}s`,
                animationDuration: `${4 + Math.random() * 3}s`,
              }}
            />
          ))}
        </div>

        {/* Gradient Orbs */}
        <div className="absolute top-20 left-10 w-64 h-64 bg-gradient-to-br from-cyan-500/10 via-blue-500/10 to-transparent rounded-full blur-3xl animate-pulse" />
        <div className="absolute bottom-20 right-10 w-96 h-96 bg-gradient-to-tl from-cyan-400/10 via-teal-500/10 to-transparent rounded-full blur-3xl animate-pulse" style={{ animationDelay: '1s' }} />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-80 h-80 bg-gradient-to-r from-cyan-300/5 via-blue-400/5 to-cyan-500/5 rounded-full blur-2xl animate-pulse" style={{ animationDelay: '2s' }} />
      </div>

      <header className="border-b border-cyan-500/20 bg-black/40 backdrop-blur-xl sticky top-0 z-50 shadow-lg shadow-cyan-500/10">
        <div className="container mx-auto px-4 py-6 flex items-center justify-between">
          <div className="flex items-center gap-6">
            <img src={logo} alt="AmroBot Logo" className="w-12 h-12 drop-shadow-lg" />
            <Button
              variant="ghost"
              onClick={() => navigate("/dashboard")}
              className="backdrop-blur-sm bg-cyan-500/10 border border-cyan-400/30 text-cyan-300 hover:bg-cyan-500/20 hover:text-cyan-200 transition-all shadow-lg shadow-cyan-500/20"
            >
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back to Dashboard
            </Button>
          </div>

          <div className="text-center">
            <h1 className="text-3xl font-black bg-gradient-to-r from-cyan-300 via-cyan-400 to-cyan-500 bg-clip-text text-transparent drop-shadow-sm">
              AI Analytics Lab
            </h1>
            <p className="text-cyan-400/70 text-sm font-medium">Real-Time Intelligence Dashboard</p>
          </div>

          <div className="flex items-center gap-4">
            <div className="flex items-center gap-3 px-6 py-3 rounded-full bg-gradient-to-r from-green-500/20 to-cyan-500/20 border border-green-400/30 shadow-lg shadow-green-500/20">
              <div className="relative">
                <span className={`w-3 h-3 bg-green-400 rounded-full ${isLiveUpdating ? 'animate-ping' : 'animate-pulse'} absolute`} />
                <span className={`w-3 h-3 bg-green-400 rounded-full shadow-lg shadow-green-400/50 ${isLiveUpdating ? 'scale-110' : ''} transition-transform`} />
              </div>
              <span className="text-sm text-green-300 font-bold tracking-wide">
                {isLiveUpdating ? 'UPDATING...' : 'LIVE DATA'}
              </span>
            </div>
            <div className="text-xs text-cyan-400/60 bg-black/20 px-3 py-2 rounded-full border border-cyan-500/20">
              Last update: {lastUpdate.toLocaleTimeString()}
            </div>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-12 max-w-7xl relative z-10">
        {loading ? (
          <div className="text-center py-32">
            <div className="relative inline-block mb-8">
              <div className="absolute inset-0 w-20 h-20 border-4 border-cyan-400/30 rounded-full animate-ping" />
              <div className="absolute inset-2 w-16 h-16 border-4 border-cyan-500/50 rounded-full animate-spin" />
              <Activity className="w-20 h-20 mx-auto text-cyan-400 animate-pulse relative z-10" />
            </div>
            <h2 className="text-2xl font-bold bg-gradient-to-r from-cyan-300 to-cyan-500 bg-clip-text text-transparent mb-4">
              Analyzing Intelligence Data
            </h2>
            <p className="text-cyan-400/70 text-lg font-medium">Processing real-time analytics...</p>
          </div>
        ) : (
          <div className="space-y-6">
            {/* Top Stats Row - Intelligence Metrics */}
            <div className="mb-8">
              <div className="text-center mb-8">
                <h2 className="text-2xl font-black bg-gradient-to-r from-cyan-300 to-cyan-500 bg-clip-text text-transparent mb-2">
                  Intelligence Metrics
                </h2>
                <p className="text-cyan-400/70 font-medium">Real-time performance indicators</p>
              </div>

              <div className="grid md:grid-cols-5 gap-6">
                {[
                  { icon: Eye, label: "Widget Loads", value: stats.widgetLoads, color: "text-cyan-400", extra: null },
                  { icon: Users, label: "Chat Opens", value: stats.chatOpens, color: "text-cyan-300", extra: `${stats.engagementRate.toFixed(1)}% engagement` },
                  { icon: MessageSquare, label: "Conversations", value: stats.totalConversations, color: "text-cyan-500", extra: null },
                  { icon: TrendingUp, label: "Messages", value: stats.totalMessages, color: "text-cyan-400", extra: `${stats.avgMessagesPerConv.toFixed(1)} avg/conv` },
                  { icon: Zap, label: "Avg Response", value: formatDuration(stats.avgResponseTime), color: "text-cyan-300", extra: null },
                ].map((stat, idx) => (
                  <Card key={idx} className="relative group overflow-hidden bg-black/40 backdrop-blur-xl border border-cyan-500/30 hover:border-cyan-400/50 transition-all duration-500 shadow-lg shadow-cyan-500/10 hover:shadow-cyan-400/20">
                    <div className="absolute inset-0 bg-gradient-to-br from-cyan-500/10 via-transparent to-cyan-400/5 opacity-0 group-hover:opacity-100 transition-all duration-500" />
                    <div className="absolute top-0 right-0 w-16 h-16 bg-gradient-to-br from-cyan-400/20 to-transparent rounded-full blur-xl" />

                    <div className="relative p-6 z-10">
                      <div className="flex items-center gap-3 mb-4">
                        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-cyan-500/20 to-cyan-400/20 border border-cyan-400/30 flex items-center justify-center shadow-lg shadow-cyan-500/20">
                          <stat.icon className={`w-5 h-5 ${stat.color}`} />
                        </div>
                        <p className="text-sm text-cyan-300/80 font-bold uppercase tracking-wide">{stat.label}</p>
                      </div>

                      <div className="space-y-2">
                        <p className="text-4xl font-black bg-gradient-to-r from-cyan-300 via-cyan-400 to-cyan-500 bg-clip-text text-transparent drop-shadow-sm">
                          {stat.value}
                        </p>
                        {stat.extra && (
                          <p className="text-xs text-cyan-400/60 font-semibold bg-cyan-500/10 px-3 py-1 rounded-full border border-cyan-500/20">
                            {stat.extra}
                          </p>
                        )}
                      </div>
                    </div>

                    {/* Animated Border */}
                    <div className="absolute inset-0 rounded-lg bg-gradient-to-r from-cyan-500/0 via-cyan-400/50 to-cyan-500/0 opacity-0 group-hover:opacity-100 transition-opacity duration-500 blur-sm" style={{
                      background: `linear-gradient(45deg, transparent, rgba(34, 211, 238, 0.3), transparent)`,
                      animation: 'shimmer 3s ease-in-out infinite'
                    }} />
                  </Card>
                ))}
              </div>
            </div>

            {/* Charts Section - Data Visualization */}
            <div className="mb-12">
              <div className="text-center mb-8">
                <h2 className="text-2xl font-black bg-gradient-to-r from-cyan-300 to-cyan-500 bg-clip-text text-transparent mb-2">
                  Data Visualization Lab
                </h2>
                <p className="text-cyan-400/70 font-medium">Interactive intelligence graphs</p>
              </div>

              <div className="grid md:grid-cols-2 gap-8">
                {/* Message Volume Chart */}
                <Card className="relative overflow-hidden bg-black/40 backdrop-blur-xl border border-cyan-500/30 shadow-lg shadow-cyan-500/10 p-8">
                  <div className="absolute inset-0 bg-gradient-to-br from-cyan-500/5 via-transparent to-cyan-400/5" />
                  <div className="absolute top-0 right-0 w-40 h-40 bg-gradient-to-br from-cyan-400/20 to-transparent rounded-full blur-3xl animate-pulse" />

                  <div className="relative z-10">
                    <div className="flex items-center gap-3 mb-8">
                      <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-cyan-500/20 to-cyan-400/20 border border-cyan-400/30 flex items-center justify-center shadow-lg shadow-cyan-500/20">
                        <BarChart3 className="w-6 h-6 text-cyan-400" />
                      </div>
                      <div>
                        <h3 className="text-xl font-black text-cyan-300">Message Intelligence</h3>
                        <p className="text-sm text-cyan-400/60 font-medium">Last 24 hours activity</p>
                      </div>
                    </div>

                    <div className="bg-black/30 rounded-xl border border-cyan-500/20 p-4 backdrop-blur-sm">
                      <ResponsiveContainer width="100%" height={280}>
                        <LineChart data={timeSeriesData}>
                          <CartesianGrid strokeDasharray="3 3" stroke="rgba(34, 211, 238, 0.1)" opacity={0.5} />
                          <XAxis
                            dataKey="hour"
                            stroke="rgba(34, 211, 238, 0.6)"
                            style={{ fontSize: '12px', fontWeight: '600' }}
                          />
                          <YAxis
                            stroke="rgba(34, 211, 238, 0.6)"
                            style={{ fontSize: '12px', fontWeight: '600' }}
                          />
                          <Tooltip
                            contentStyle={{
                              backgroundColor: 'rgba(0, 0, 0, 0.9)',
                              border: '1px solid rgba(34, 211, 238, 0.3)',
                              borderRadius: '12px',
                              color: 'rgb(34, 211, 238)',
                              fontWeight: '600'
                            }}
                          />
                          <Legend />
                          <Line
                            type="monotone"
                            dataKey="messages"
                            stroke="#22d3ee"
                            strokeWidth={3}
                            dot={{ fill: '#22d3ee', r: 5, strokeWidth: 2, stroke: '#0891b2' }}
                            name="Messages"
                          />
                          <Line
                            type="monotone"
                            dataKey="opens"
                            stroke="#06b6d4"
                            strokeWidth={3}
                            dot={{ fill: '#06b6d4', r: 5, strokeWidth: 2, stroke: '#0891b2' }}
                            name="Chat Opens"
                          />
                        </LineChart>
                      </ResponsiveContainer>
                    </div>
                  </div>
                </Card>

                {/* Device Distribution */}
                <Card className="relative overflow-hidden bg-black/40 backdrop-blur-xl border border-cyan-500/30 shadow-lg shadow-cyan-500/10 p-8">
                  <div className="absolute inset-0 bg-gradient-to-br from-cyan-400/5 via-transparent to-cyan-500/5" />
                  <div className="absolute top-0 right-0 w-40 h-40 bg-gradient-to-br from-cyan-500/20 to-transparent rounded-full blur-3xl animate-pulse" style={{ animationDelay: '1s' }} />

                  <div className="relative z-10">
                    <div className="flex items-center gap-3 mb-8">
                      <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-cyan-500/20 to-cyan-400/20 border border-cyan-400/30 flex items-center justify-center shadow-lg shadow-cyan-500/20">
                        <Activity className="w-6 h-6 text-cyan-400" />
                      </div>
                      <div>
                        <h3 className="text-xl font-black text-cyan-300">Device Analytics</h3>
                        <p className="text-sm text-cyan-400/60 font-medium">User device distribution</p>
                      </div>
                    </div>

                    <div className="bg-black/30 rounded-xl border border-cyan-500/20 p-4 backdrop-blur-sm">
                      <ResponsiveContainer width="100%" height={280}>
                        <PieChart>
                          <Pie
                            data={deviceData}
                            cx="50%"
                            cy="50%"
                            labelLine={false}
                            label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`}
                            outerRadius={100}
                            fill="#8884d8"
                            dataKey="value"
                          >
                            {deviceData.map((entry, index) => (
                              <Cell key={`cell-${index}`} fill={['#22d3ee', '#06b6d4', '#0891b2', '#0e7490', '#155e75'][index % 5]} />
                            ))}
                          </Pie>
                          <Tooltip
                            contentStyle={{
                              backgroundColor: 'rgba(0, 0, 0, 0.9)',
                              border: '1px solid rgba(34, 211, 238, 0.3)',
                              borderRadius: '12px',
                              color: 'rgb(34, 211, 238)',
                              fontWeight: '600'
                            }}
                          />
                        </PieChart>
                      </ResponsiveContainer>
                    </div>
                  </div>
                </Card>
              </div>
            </div>

            {/* Advanced Metrics - Performance Indicators */}
            <div className="mb-12">
              <div className="text-center mb-8">
                <h2 className="text-2xl font-black bg-gradient-to-r from-cyan-300 to-cyan-500 bg-clip-text text-transparent mb-2">
                  Performance Intelligence
                </h2>
                <p className="text-cyan-400/70 font-medium">Advanced behavioral metrics</p>
              </div>

              <div className="grid md:grid-cols-3 gap-8">
                {[
                  { icon: Clock, label: "Avg Session Duration", value: formatDuration(stats.avgSessionDuration), color: "text-cyan-400" },
                  { icon: ThumbsUp, label: "Satisfaction Score", value: `${stats.satisfactionScore.toFixed(1)}/5`, color: "text-cyan-300", stars: Math.round(stats.satisfactionScore) },
                  { icon: TrendingUp, label: "Engagement Rate", value: `${stats.engagementRate.toFixed(1)}%`, color: "text-cyan-500", extra: `${stats.chatOpens} / ${stats.widgetLoads}` },
                ].map((metric, idx) => (
                  <Card key={idx} className="relative group overflow-hidden bg-black/40 backdrop-blur-xl border border-cyan-500/30 hover:border-cyan-400/50 transition-all duration-500 shadow-lg shadow-cyan-500/10 hover:shadow-cyan-400/20 p-8">
                    <div className="absolute inset-0 bg-gradient-to-br from-cyan-500/10 via-transparent to-cyan-400/5 opacity-0 group-hover:opacity-100 transition-all duration-500" />
                    <div className="absolute top-0 right-0 w-20 h-20 bg-gradient-to-br from-cyan-400/20 to-transparent rounded-full blur-xl animate-pulse" style={{ animationDelay: `${idx * 0.5}s` }} />

                    <div className="relative z-10">
                      <div className="flex items-center gap-4 mb-6">
                        <div className="w-14 h-14 rounded-xl bg-gradient-to-br from-cyan-500/20 to-cyan-400/20 border border-cyan-400/30 flex items-center justify-center shadow-lg shadow-cyan-500/20">
                          <metric.icon className={`w-7 h-7 ${metric.color}`} />
                        </div>
                        <div>
                          <p className="text-sm text-cyan-300/80 font-bold uppercase tracking-wide">{metric.label}</p>
                          <p className="text-3xl font-black bg-gradient-to-r from-cyan-300 via-cyan-400 to-cyan-500 bg-clip-text text-transparent">
                            {metric.value}
                          </p>
                        </div>
                      </div>

                      {metric.stars && (
                        <div className="flex gap-2 mb-4 justify-center">
                          {[1, 2, 3, 4, 5].map((star) => (
                            <div
                              key={star}
                              className={`w-6 h-6 rounded-full transition-all duration-300 ${
                                star <= metric.stars
                                  ? 'bg-gradient-to-r from-cyan-400 to-cyan-500 shadow-lg shadow-cyan-400/50 animate-pulse'
                                  : 'bg-gray-600/50 border border-gray-500/30'
                              }`}
                            />
                          ))}
                        </div>
                      )}

                      {metric.extra && (
                        <div className="text-center">
                          <p className="text-xs text-cyan-400/60 font-semibold bg-cyan-500/10 px-4 py-2 rounded-full border border-cyan-500/20 inline-block">
                            {metric.extra}
                          </p>
                        </div>
                      )}
                    </div>

                    {/* Animated Border Effect */}
                    <div className="absolute inset-0 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity duration-500" style={{
                      background: `linear-gradient(45deg, transparent, rgba(34, 211, 238, 0.2), transparent)`,
                      animation: 'shimmer 2s ease-in-out infinite'
                    }} />
                  </Card>
                ))}
              </div>
            </div>

            {/* Live Conversations - Intelligence Monitor */}
            <Card className="relative overflow-hidden bg-black/40 backdrop-blur-xl border border-cyan-500/30 shadow-lg shadow-cyan-500/10 p-8">
              <div className="absolute inset-0 bg-gradient-to-br from-cyan-500/5 via-transparent to-cyan-400/5" />
              <div className="absolute top-0 right-0 w-80 h-80 bg-gradient-to-br from-cyan-400/20 via-cyan-500/10 to-transparent rounded-full blur-3xl animate-pulse" />

              <div className="relative z-10">
                <div className="flex items-center justify-between mb-8">
                  <div className="flex items-center gap-4">
                    <div className="w-16 h-16 rounded-xl bg-gradient-to-br from-cyan-500/20 to-cyan-400/20 border border-cyan-400/30 flex items-center justify-center shadow-lg shadow-cyan-500/20">
                      <MessageSquare className="w-8 h-8 text-cyan-400" />
                    </div>
                    <div>
                      <h2 className="text-3xl font-black bg-gradient-to-r from-cyan-300 via-cyan-400 to-cyan-500 bg-clip-text text-transparent">
                        Live Intelligence Monitor
                      </h2>
                      <p className="text-cyan-400/70 font-medium">Real-time conversation analysis</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 px-6 py-3 rounded-full bg-gradient-to-r from-green-500/20 to-cyan-500/20 border border-green-400/30 shadow-lg shadow-green-500/20">
                    <div className="relative">
                      <Sparkles className="w-4 h-4 text-green-300 animate-pulse" />
                      <div className="absolute inset-0 animate-ping">
                        <Sparkles className="w-4 h-4 text-green-300/50" />
                      </div>
                    </div>
                    <span className="text-sm text-green-300 font-bold tracking-wide">REAL-TIME UPDATES</span>
                  </div>
                </div>

                {conversations.length === 0 ? (
                  <div className="text-center py-20">
                    <div className="relative inline-block mb-8">
                      <div className="w-24 h-24 rounded-full bg-gradient-to-br from-cyan-500/20 to-cyan-400/20 border border-cyan-400/30 flex items-center justify-center mx-auto shadow-lg shadow-cyan-500/20">
                        <MessageSquare className="w-12 h-12 text-cyan-400" />
                      </div>
                      <div className="absolute inset-0 rounded-full border-2 border-cyan-400/30 animate-ping" />
                    </div>
                    <h3 className="text-xl font-bold text-cyan-300 mb-3">Intelligence Standby</h3>
                    <p className="text-cyan-400/70 font-medium">
                      Monitoring for incoming conversations...
                    </p>
                  </div>
                ) : (
                  <div className="space-y-6">
                    {conversations.map((conv) => (
                      <Card key={conv.id} className="relative group overflow-hidden bg-black/30 backdrop-blur-xl border border-cyan-500/20 hover:border-cyan-400/40 transition-all duration-500 p-6 shadow-lg shadow-cyan-500/5 hover:shadow-cyan-400/10">
                        <div className="absolute inset-0 bg-gradient-to-r from-cyan-500/5 via-transparent to-cyan-400/5 opacity-0 group-hover:opacity-100 transition-all duration-500" />
                        <div className="absolute top-0 right-0 w-32 h-32 bg-gradient-to-br from-cyan-400/10 to-transparent rounded-full blur-xl animate-pulse" />

                        <div className="relative z-10">
                          <div className="flex justify-between items-start mb-6">
                            <div className="flex items-center gap-4">
                              <div className="relative">
                                <div className="w-14 h-14 rounded-full bg-gradient-to-br from-cyan-500 to-cyan-400 flex items-center justify-center text-black font-bold shadow-lg shadow-cyan-500/50 text-lg">
                                  {(conv.user_name || conv.user_email || "U")[0].toUpperCase()}
                                </div>
                                <div className="absolute -top-1 -right-1 w-5 h-5 bg-green-400 rounded-full border-2 border-black shadow-lg shadow-green-400/50 animate-pulse" />
                              </div>
                              <div>
                                <p className="font-bold text-cyan-200 text-lg">
                                  {conv.user_name || conv.user_email || "Anonymous User"}
                                </p>
                                <p className="text-sm text-cyan-400/60 font-medium">
                                  {new Date(conv.created_at).toLocaleString()}
                                </p>
                              </div>
                            </div>

                            <div className="flex items-center gap-2 px-4 py-2 rounded-full bg-gradient-to-r from-cyan-500/20 to-cyan-400/20 border border-cyan-400/30 shadow-lg shadow-cyan-500/20">
                              <MessageSquare className="w-4 h-4 text-cyan-400" />
                              <span className="text-sm text-cyan-300 font-bold">
                                {conv.messages?.length || 0} messages
                              </span>
                            </div>
                          </div>

                          <div className="space-y-3">
                            {conv.messages?.slice(0, 3).map((msg: any) => (
                              <div
                                key={msg.id}
                                className={`text-sm p-4 rounded-xl transition-all duration-300 border backdrop-blur-sm ${
                                  msg.role === "user"
                                    ? "bg-gradient-to-r from-cyan-500/20 to-cyan-400/10 text-cyan-100 border-cyan-400/30 shadow-lg shadow-cyan-500/10"
                                    : "bg-gradient-to-r from-gray-600/20 to-gray-700/10 text-gray-200 border-gray-500/30"
                                }`}
                              >
                                <div className="flex items-center gap-2 mb-2">
                                  <span className={`font-bold text-xs uppercase tracking-wide px-2 py-1 rounded-full border ${
                                    msg.role === "user"
                                      ? "text-cyan-300 bg-cyan-500/20 border-cyan-400/30"
                                      : "text-gray-300 bg-gray-600/20 border-gray-500/30"
                                  }`}>
                                    {msg.role === "user" ? "User" : "AI Bot"}
                                  </span>
                                </div>
                                <p className="leading-relaxed font-medium">
                                  {msg.content.substring(0, 150)}
                                  {msg.content.length > 150 && "..."}
                                </p>
                              </div>
                            ))}
                            {(conv.messages?.length || 0) > 3 && (
                              <div className="text-center py-3">
                                <p className="text-xs text-cyan-400/60 font-semibold bg-cyan-500/10 px-4 py-2 rounded-full border border-cyan-500/20 inline-block">
                                  +{conv.messages.length - 3} more messages in this conversation
                                </p>
                              </div>
                            )}
                          </div>
                        </div>

                        {/* Animated Border */}
                        <div className="absolute inset-0 rounded-xl opacity-0 group-hover:opacity-100 transition-opacity duration-500" style={{
                          background: `linear-gradient(45deg, transparent, rgba(34, 211, 238, 0.15), transparent)`,
                          animation: 'shimmer 3s ease-in-out infinite'
                        }} />
                      </Card>
                    ))}
                  </div>
                )}
              </div>
            </Card>
          </div>
        )}
      </main>

      {/* Custom Animations and Styles */}
      <style>{`
        @keyframes float {
          0%, 100% { transform: translateY(0px) rotate(0deg); opacity: 0.7; }
          50% { transform: translateY(-15px) rotate(180deg); opacity: 1; }
        }

        @keyframes shimmer {
          0% { transform: translateX(-100%); }
          100% { transform: translateX(100%); }
        }

        .animate-float {
          animation: float 4s ease-in-out infinite;
        }

        /* Custom Scrollbar */
        ::-webkit-scrollbar {
          width: 8px;
        }

        ::-webkit-scrollbar-track {
          background: rgba(34, 211, 238, 0.1);
          border-radius: 4px;
        }

        ::-webkit-scrollbar-thumb {
          background: linear-gradient(to bottom, #22d3ee, #06b6d4);
          border-radius: 4px;
          box-shadow: 0 0 10px rgba(34, 211, 238, 0.3);
        }

        ::-webkit-scrollbar-thumb:hover {
          background: linear-gradient(to bottom, #06b6d4, #0891b2);
          box-shadow: 0 0 15px rgba(34, 211, 238, 0.5);
        }
      `}</style>
    </div>
  );
}
