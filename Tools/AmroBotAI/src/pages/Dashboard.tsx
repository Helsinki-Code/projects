import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { Bot, Plus, Settings, MessageSquare, FileText, LogOut, BarChart3, Palette, TestTube2, TrendingUp, Users, Zap, CheckCircle2, Bell, Calendar, Ticket } from "lucide-react";
import { User } from "@supabase/supabase-js";
import { Badge } from "@/components/ui/badge";
import logo from "@/assets/amrobot-logo.png";

export default function Dashboard() {
  const [user, setUser] = useState<User | null>(null);
  const [chatbots, setChatbots] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState<Record<string, any>>({});
  const [isAdmin, setIsAdmin] = useState(false);
  const [subscription, setSubscription] = useState<{
    subscribed: boolean;
    maxBots: number;
    subscription_end?: string;
    plan?: string;
    planName?: string;
  }>({ subscribed: false, maxBots: 0 });
  const [loadingSubscription, setLoadingSubscription] = useState(false);
  const navigate = useNavigate();
  const { toast } = useToast();

  useEffect(() => {
    const checkAuth = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        navigate("/auth");
        return;
      }
      setUser(session.user);
      fetchChatbots();
      fetchOverallStats();
      checkAdminStatus(session.user.id);
      checkSubscription();
      setupRealTimeSubscriptions();
    };

    const checkAdminStatus = async (userId: string) => {
      const { data } = await supabase
        .from("user_roles")
        .select("role")
        .eq("user_id", userId)
        .eq("role", "admin")
        .maybeSingle();
      setIsAdmin(!!data);
    };

    const setupRealTimeSubscriptions = () => {
      // Real-time subscription for conversations
      const conversationsChannel = supabase
        .channel('dashboard-conversations-realtime')
        .on(
          'postgres_changes',
          {
            event: '*',
            schema: 'public',
            table: 'conversations',
          },
          () => {
            console.log('💬 Real-time: New conversation activity detected');
            fetchOverallStats();
          }
        )
        .subscribe();

      // Real-time subscription for messages
      const messagesChannel = supabase
        .channel('dashboard-messages-realtime')
        .on(
          'postgres_changes',
          {
            event: 'INSERT',
            schema: 'public',
            table: 'messages',
          },
          () => {
            console.log('📝 Real-time: New message activity detected');
            fetchOverallStats();
          }
        )
        .subscribe();

      // Real-time subscription for analytics events
      const analyticsChannel = supabase
        .channel('dashboard-analytics-realtime')
        .on(
          'postgres_changes',
          {
            event: 'INSERT',
            schema: 'public',
            table: 'analytics_events',
          },
          () => {
            console.log('📊 Real-time: New analytics event detected');
            fetchOverallStats();
          }
        )
        .subscribe();

      // Real-time subscription for knowledge sources
      const sourcesChannel = supabase
        .channel('dashboard-sources-realtime')
        .on(
          'postgres_changes',
          {
            event: '*',
            schema: 'public',
            table: 'knowledge_sources',
          },
          () => {
            console.log('📚 Real-time: Knowledge source updated');
            fetchOverallStats();
          }
        )
        .subscribe();

      return [conversationsChannel, messagesChannel, analyticsChannel, sourcesChannel];
    };

    const { data: authListener } = supabase.auth.onAuthStateChange((event, session) => {
      setUser(session?.user ?? null);
      if (!session) {
        navigate("/auth");
      }
    });

    checkAuth();

    // Check URL params for payment status
    const urlParams = new URLSearchParams(window.location.search);
    const paymentStatus = urlParams.get("payment");
    if (paymentStatus === "success") {
      toast({
        title: "Payment successful!",
        description: "Your subscription is now active",
      });
      // Refresh subscription after successful payment
      setTimeout(() => checkSubscription(), 2000);
      // Clear URL params
      window.history.replaceState({}, "", "/dashboard");
    } else if (paymentStatus === "cancelled") {
      toast({
        title: "Payment cancelled",
        description: "Your subscription was not activated",
      });
      window.history.replaceState({}, "", "/dashboard");
    }

    return () => {
      authListener.subscription.unsubscribe();
      // Clean up real-time subscriptions
      supabase.removeAllChannels();
    };
  }, [navigate]);

  const fetchChatbots = async () => {
    try {
      const { data, error } = await supabase
        .from("chatbots")
        .select("*")
        .order("created_at", { ascending: false });

      if (error) throw error;
      setChatbots(data || []);
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Error loading chatbots",
        description: error.message,
      });
    } finally {
      setLoading(false);
    }
  };

  const fetchOverallStats = async () => {
    try {
      const { data: bots } = await supabase.from("chatbots").select("id");
      if (!bots) return;

      const botIds = bots.map(b => b.id);

      // Get real-time conversation data
      const { data: conversations } = await supabase
        .from("conversations")
        .select("id, created_at, session_id")
        .in("chatbot_id", botIds)
        .order("created_at", { ascending: false });

      // Get real-time message data
      const { data: messages } = await supabase
        .from("messages")
        .select("id, created_at, role")
        .in("conversation_id", conversations?.map(c => c.id) || [])
        .order("created_at", { ascending: false });

      // Get real-time knowledge sources data
      const { data: sources } = await supabase
        .from("knowledge_sources")
        .select("id, status, created_at")
        .in("chatbot_id", botIds);

      // Get real-time analytics events for additional metrics
      const { data: analyticsEvents } = await supabase
        .from("analytics_events")
        .select("event_type, created_at, metadata")
        .in("chatbot_id", botIds)
        .gte("created_at", new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString())
        .order("created_at", { ascending: false });

      // Calculate real-time metrics
      const todayConversations = conversations?.filter(c =>
        new Date(c.created_at).getTime() > Date.now() - 24 * 60 * 60 * 1000
      ).length || 0;

      const todayMessages = messages?.filter(m =>
        new Date(m.created_at).getTime() > Date.now() - 24 * 60 * 60 * 1000
      ).length || 0;

      const userMessages = messages?.filter(m => m.role === 'user').length || 0;
      const botMessages = messages?.filter(m => m.role === 'assistant').length || 0;

      const widgetLoads = analyticsEvents?.filter(e => e.event_type === 'widget_loaded').length || 0;
      const chatOpens = analyticsEvents?.filter(e => e.event_type === 'chat_opened').length || 0;
      const activeSessions = new Set(conversations?.map(c => c.session_id)).size;

      setStats({
        totalBots: bots.length,
        totalConversations: conversations?.length || 0,
        totalMessages: messages?.length || 0,
        totalSources: sources?.length || 0,
        // Real-time metrics
        todayConversations,
        todayMessages,
        userMessages,
        botMessages,
        widgetLoads,
        chatOpens,
        activeSessions,
        engagementRate: widgetLoads > 0 ? ((chatOpens / widgetLoads) * 100).toFixed(1) : 0,
        completedSources: sources?.filter(s => s.status === 'completed').length || 0,
        lastActivity: messages?.[0]?.created_at || null,
      });
    } catch (error) {
      console.error("Error fetching real-time stats:", error);
    }
  };

  const handleLogout = async () => {
    try {
      setUser(null);
      setChatbots([]);
      await supabase.auth.signOut();
      navigate("/", { replace: true });
    } catch (error) {
      console.error("Logout error:", error);
      navigate("/", { replace: true });
    }
  };

  const checkSubscription = async () => {
    try {
      const { data, error } = await supabase.functions.invoke("check-subscription");
      if (error) {
        // Reset to no subscription on error
        setSubscription({ subscribed: false, maxBots: 0 });
        return;
      }
      setSubscription(data);
    } catch (error) {
      console.error("Error checking subscription:", error);
      // Reset to no subscription on error
      setSubscription({ subscribed: false, maxBots: 0 });
    }
  };

  const handleSubscribe = async (plan?: string) => {
    setLoadingSubscription(true);
    try {
      // Check URL for plan parameter if not provided
      const urlParams = new URLSearchParams(window.location.search);
      const urlPlan = urlParams.get("plan");
      const selectedPlan = plan || urlPlan;

      console.log("🛒 CHECKOUT: Starting subscription process", {
        directPlan: plan,
        urlPlan: urlPlan,
        selectedPlan: selectedPlan
      });

      if (!selectedPlan || !['small-business', 'professional'].includes(selectedPlan)) {
        throw new Error(`Invalid plan selected: ${selectedPlan}. Please select Small Business or Professional plan.`);
      }

      console.log("🛒 CHECKOUT: Calling create-checkout function", { plan: selectedPlan });

      const { data, error } = await supabase.functions.invoke("create-checkout", {
        body: { plan: selectedPlan }
      });

      if (error) {
        console.error("🛒 CHECKOUT: Function error", error);
        throw error;
      }

      console.log("🛒 CHECKOUT: Function response", {
        hasUrl: !!data?.url,
        plan: data?.plan,
        response: data
      });

      if (data?.url) {
        console.log("🛒 CHECKOUT: Redirecting to Stripe", { url: data.url });
        // Use window.location.href for better mobile compatibility
        window.location.href = data.url;
      } else {
        throw new Error("No checkout URL received from Stripe");
      }
    } catch (error: any) {
      console.error("🛒 CHECKOUT: Error occurred", error);
      toast({
        variant: "destructive",
        title: "Checkout Error",
        description: error.message || "Failed to start checkout process",
      });
    } finally {
      setLoadingSubscription(false);
    }
  };

  const handleManageSubscription = async () => {
    try {
      const { data, error } = await supabase.functions.invoke("customer-portal");
      if (error) throw error;
      if (data?.url) {
        // Use window.location.href for better mobile compatibility
        window.location.href = data.url;
      }
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Error",
        description: error.message,
      });
    }
  };

  const handleCreateBot = () => {
    if (!subscription.subscribed) {
      toast({
        variant: "destructive",
        title: "Subscription Required",
        description: "Please subscribe to create chatbots",
      });
      return;
    }
    if (chatbots.length >= subscription.maxBots) {
      toast({
        variant: "destructive",
        title: "Bot Limit Reached",
        description: `You can create up to ${subscription.maxBots} chatbots with your current plan`,
      });
      return;
    }
    navigate("/bot/new");
  };

  return (
    <div className="min-h-screen bg-[var(--gradient-hero)]">
      {/* Header with glassmorphism */}
      <header className="border-b border-border/50 bg-card/50 backdrop-blur-xl sticky top-0 z-50">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3 cursor-pointer" onClick={() => navigate("/")}>
            <img src={logo} alt="AmroBot Logo" className="w-12 h-12" />
            <span className="text-2xl font-black bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
              AmroBOT AI
            </span>
          </div>
          <div className="flex items-center gap-4">
            <div className="hidden md:flex flex-col items-end">
              <span className="text-sm font-medium">{user?.email}</span>
              <span className="text-xs text-muted-foreground">
                {subscription.subscribed
                  ? `${subscription.planName || 'Active Plan'} Account`
                  : 'Free Account'
                }
              </span>
            </div>
            {isAdmin && (
              <Button 
                variant="default" 
                size="sm" 
                onClick={() => navigate("/admin")}
                className="bg-gradient-to-r from-primary to-accent hover:opacity-90 shadow-lg"
              >
                <Settings className="w-4 h-4 mr-2" />
                Admin
              </Button>
            )}
            <Button variant="outline" size="sm" onClick={handleLogout} className="backdrop-blur-sm">
              <LogOut className="w-4 h-4 mr-2" />
              Logout
            </Button>
          </div>
        </div>
      </header>

      {/* Stats Overview */}
      <div className="container mx-auto px-4 py-8">

        {/* Subscription Status Banner */}
        {!subscription.subscribed && (
          <Card className="p-6 mb-6 bg-gradient-to-r from-primary/10 via-accent/10 to-primary/10 border-primary/30">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-xl font-bold mb-1">Choose Your Plan to Create Chatbots</h3>
                <p className="text-muted-foreground">Small Business: £100 setup + £99/month • Professional: £200 setup + £299/month</p>
              </div>
              <div className="flex gap-3">
                <Button
                  onClick={() => handleSubscribe('small-business')}
                  disabled={loadingSubscription}
                  variant="outline"
                  className="hover:bg-primary hover:text-primary-foreground"
                >
                  Small Business
                </Button>
                <Button
                  onClick={() => handleSubscribe('professional')}
                  disabled={loadingSubscription}
                  className="bg-gradient-to-r from-primary to-accent hover:opacity-90 shadow-lg"
                >
                  {loadingSubscription ? "Loading..." : "Professional"}
                </Button>
              </div>
            </div>
          </Card>
        )}

        {subscription.subscribed && (
          <Card className="p-6 mb-6 bg-gradient-to-r from-green-500/10 via-primary/10 to-green-500/10 border-green-500/30">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-xl font-bold mb-1 flex items-center gap-2">
                  <CheckCircle2 className="w-5 h-5 text-green-500" />
                  {subscription.planName || 'Active Subscription'}
                </h3>
                <p className="text-muted-foreground">
                  {chatbots.length} / {subscription.maxBots} chatbots created
                  {subscription.plan === 'small-business' && ' • Small Business Plan'}
                  {subscription.plan === 'professional' && ' • Professional Plan'}
                  {subscription.subscription_end && ` • Renews ${new Date(subscription.subscription_end).toLocaleDateString()}`}
                </p>
              </div>
              <div className="flex gap-3">
                {subscription.plan === 'small-business' && (
                  <Button
                    onClick={() => handleSubscribe('professional')}
                    className="bg-gradient-to-r from-primary to-accent hover:opacity-90 shadow-lg"
                  >
                    Upgrade to Professional
                  </Button>
                )}
                <Button
                  variant="outline"
                  onClick={handleManageSubscription}
                >
                  Manage Subscription
                </Button>
              </div>
            </div>
          </Card>
        )}

        {/* Real-Time Analytics Dashboard */}
        <div className="mb-8">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className="text-2xl font-bold mb-1">Live Analytics Dashboard</h2>
              <p className="text-muted-foreground flex items-center gap-2">
                <span className="w-2 h-2 bg-green-400 rounded-full animate-pulse shadow-lg shadow-green-400/50" />
                Real-time data from your websites
                {stats.lastActivity && (
                  <span className="text-xs bg-muted px-2 py-1 rounded">
                    Last activity: {new Date(stats.lastActivity).toLocaleTimeString()}
                  </span>
                )}
              </p>
            </div>
            <Badge className="bg-green-500/10 text-green-500 border-green-500/20">
              <TrendingUp className="w-3 h-3 mr-1 animate-pulse" />
              Live Data
            </Badge>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4 mb-6">
            <Card className="relative group overflow-hidden bg-card/50 backdrop-blur-sm border-border/50 hover:border-primary/50 transition-all">
              <div className="absolute inset-0 bg-gradient-to-br from-primary/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
              <div className="relative p-4">
                <div className="flex items-center justify-between mb-2">
                  <Bot className="w-6 h-6 text-primary" />
                  <Zap className="w-3 h-3 text-primary animate-pulse" />
                </div>
                <div className="text-2xl font-black bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent mb-1">
                  {stats.totalBots || 0}
                </div>
                <div className="text-xs text-muted-foreground font-medium">Active Bots</div>
              </div>
            </Card>

            <Card className="relative group overflow-hidden bg-card/50 backdrop-blur-sm border-border/50 hover:border-green-500/50 transition-all">
              <div className="absolute inset-0 bg-gradient-to-br from-green-500/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
              <div className="relative p-4">
                <div className="flex items-center justify-between mb-2">
                  <Users className="w-6 h-6 text-green-500" />
                  <span className="w-2 h-2 bg-green-400 rounded-full animate-pulse" />
                </div>
                <div className="text-2xl font-black text-green-500 mb-1">
                  {stats.activeSessions || 0}
                </div>
                <div className="text-xs text-muted-foreground font-medium">Active Sessions</div>
              </div>
            </Card>

            <Card className="relative group overflow-hidden bg-card/50 backdrop-blur-sm border-border/50 hover:border-blue-500/50 transition-all">
              <div className="absolute inset-0 bg-gradient-to-br from-blue-500/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
              <div className="relative p-4">
                <div className="flex items-center justify-between mb-2">
                  <MessageSquare className="w-6 h-6 text-blue-500" />
                  <TrendingUp className="w-3 h-3 text-blue-500" />
                </div>
                <div className="text-2xl font-black text-blue-500 mb-1">
                  {stats.todayConversations || 0}
                </div>
                <div className="text-xs text-muted-foreground font-medium">Today's Chats</div>
              </div>
            </Card>

            <Card className="relative group overflow-hidden bg-card/50 backdrop-blur-sm border-border/50 hover:border-purple-500/50 transition-all">
              <div className="absolute inset-0 bg-gradient-to-br from-purple-500/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
              <div className="relative p-4">
                <div className="flex items-center justify-between mb-2">
                  <BarChart3 className="w-6 h-6 text-purple-500" />
                  <span className="text-xs bg-purple-500/20 text-purple-500 px-1 rounded">
                    {stats.engagementRate}%
                  </span>
                </div>
                <div className="text-2xl font-black text-purple-500 mb-1">
                  {stats.chatOpens || 0}
                </div>
                <div className="text-xs text-muted-foreground font-medium">Chat Opens</div>
              </div>
            </Card>

            <Card className="relative group overflow-hidden bg-card/50 backdrop-blur-sm border-border/50 hover:border-orange-500/50 transition-all">
              <div className="absolute inset-0 bg-gradient-to-br from-orange-500/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
              <div className="relative p-4">
                <div className="flex items-center justify-between mb-2">
                  <MessageSquare className="w-6 h-6 text-orange-500" />
                  <span className="text-xs text-orange-500">{stats.todayMessages}</span>
                </div>
                <div className="text-2xl font-black text-orange-500 mb-1">
                  {stats.totalMessages || 0}
                </div>
                <div className="text-xs text-muted-foreground font-medium">Total Messages</div>
              </div>
            </Card>

            <Card className="relative group overflow-hidden bg-card/50 backdrop-blur-sm border-border/50 hover:border-cyan-500/50 transition-all">
              <div className="absolute inset-0 bg-gradient-to-br from-cyan-500/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
              <div className="relative p-4">
                <div className="flex items-center justify-between mb-2">
                  <FileText className="w-6 h-6 text-cyan-500" />
                  <CheckCircle2 className="w-3 h-3 text-green-400" />
                </div>
                <div className="text-2xl font-black text-cyan-500 mb-1">
                  {stats.completedSources || 0}/{stats.totalSources || 0}
                </div>
                <div className="text-xs text-muted-foreground font-medium">Knowledge Sources</div>
              </div>
            </Card>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <main className="container mx-auto px-4 pb-12">
        <div className="flex justify-between items-center mb-8">
          <div>
            <h2 className="text-4xl font-black mb-2">
              Your <span className="bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">AI Chatbots</span>
            </h2>
            <p className="text-muted-foreground text-lg">
              Create and manage your intelligent AI assistants
            </p>
          </div>
          <Button
            variant="hero"
            size="lg"
            onClick={handleCreateBot}
            className="shadow-[var(--shadow-glow)]"
            disabled={!subscription.subscribed || chatbots.length >= subscription.maxBots}
          >
            <Plus className="w-5 h-5 mr-2" />
            Create New Bot
          </Button>
        </div>

        {loading ? (
          <div className="text-center py-20">
            <div className="inline-flex items-center gap-3 text-muted-foreground">
              <div className="w-6 h-6 border-2 border-primary border-t-transparent rounded-full animate-spin" />
              <span>Loading your bots...</span>
            </div>
          </div>
        ) : chatbots.length === 0 ? (
          <Card className="p-12 text-center bg-card/50 backdrop-blur-sm border-border/50">
            <div className="w-20 h-20 rounded-full bg-gradient-to-br from-primary/20 to-accent/20 flex items-center justify-center mx-auto mb-6">
              <Bot className="w-10 h-10 text-primary" />
            </div>
            <h3 className="text-2xl font-bold mb-3">No chatbots yet</h3>
            <p className="text-muted-foreground mb-6 max-w-md mx-auto">
              Get started by creating your first AI-powered chatbot. It only takes a few minutes!
            </p>
            <Button variant="hero" size="lg" onClick={handleCreateBot} disabled={!subscription.subscribed}>
              <Plus className="w-5 h-5 mr-2" />
              Create Your First Bot
            </Button>
          </Card>
        ) : (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {chatbots.map((bot) => (
              <Card
                key={bot.id}
                className="group relative overflow-hidden cursor-pointer transition-all duration-300 hover:shadow-[var(--shadow-card)] bg-card/50 backdrop-blur-sm border-border/50 hover:border-primary/50"
                onClick={() => navigate(`/bot/${bot.id}`)}
              >
                {/* Animated gradient background */}
                <div className="absolute inset-0 bg-gradient-to-br from-primary/5 via-transparent to-accent/5 opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
                
                <div className="relative p-6">
                  {/* Header */}
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex items-center gap-3">
                      <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-primary to-accent flex items-center justify-center shadow-lg group-hover:scale-110 group-hover:rotate-3 transition-all duration-300">
                        <Bot className="w-6 h-6 text-primary-foreground" />
                      </div>
                      <div>
                        <h3 className="font-bold text-lg group-hover:text-primary transition-colors">{bot.name}</h3>
                        <Badge variant={bot.status === "active" ? "default" : "secondary"} className="text-xs">
                          {bot.status}
                        </Badge>
                      </div>
                    </div>
                  </div>

                  {/* Description */}
                  <p className="text-sm text-muted-foreground mb-6 line-clamp-2 min-h-[40px]">
                    {bot.description || "No description provided"}
                  </p>

                  {/* Model Info */}
                  <div className="flex items-center gap-2 mb-6 text-xs">
                    <Zap className="w-3 h-3 text-primary" />
                    <span className="text-muted-foreground font-medium">
                      {bot.model.split('/').pop()?.replace(/-/g, ' ').toUpperCase() || 'AI Model'}
                    </span>
                  </div>

                  {/* Quick Actions */}
                  <div className="grid gap-2 grid-cols-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={(e) => {
                        e.stopPropagation();
                        navigate(`/bot/${bot.id}/test`);
                      }}
                      className="backdrop-blur-sm"
                    >
                      <TestTube2 className="w-3 h-3 mr-1" />
                      Test
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={(e) => {
                        e.stopPropagation();
                        navigate(`/bot/${bot.id}/analytics`);
                      }}
                      className="backdrop-blur-sm"
                    >
                      <BarChart3 className="w-3 h-3 mr-1" />
                      Analytics
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={(e) => {
                        e.stopPropagation();
                        navigate(`/bot/${bot.id}/knowledge`);
                      }}
                      className="backdrop-blur-sm"
                    >
                      <FileText className="w-3 h-3 mr-1" />
                      Knowledge
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={(e) => {
                        e.stopPropagation();
                        navigate(`/bot/${bot.id}/customize`);
                      }}
                      className="backdrop-blur-sm"
                    >
                      <Palette className="w-3 h-3 mr-1" />
                      Customize
                    </Button>
                  </div>

                  {/* NEW: Agent Features - Professional Plan */}
                  {subscription.plan === 'professional' && (
                    <div className="grid gap-2 grid-cols-2 mt-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={(e) => {
                          e.stopPropagation();
                          navigate(`/bot/${bot.id}/appointments`);
                        }}
                        className="backdrop-blur-sm border-blue-500/50 text-blue-400 hover:bg-blue-500/20"
                      >
                        <Calendar className="w-3 h-3 mr-1" />
                        Appointments
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={(e) => {
                          e.stopPropagation();
                          navigate(`/bot/${bot.id}/tickets`);
                        }}
                        className="backdrop-blur-sm border-orange-500/50 text-orange-400 hover:bg-orange-500/20"
                      >
                        <Ticket className="w-3 h-3 mr-1" />
                        Tickets
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={(e) => {
                          e.stopPropagation();
                          navigate(`/team-management`);
                        }}
                        className="backdrop-blur-sm border-cyan-500/50 text-cyan-400 hover:bg-cyan-500/20"
                      >
                        <Users className="w-3 h-3 mr-1" />
                        Team
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={(e) => {
                          e.stopPropagation();
                          navigate(`/live-chat-dashboard`);
                        }}
                        className="backdrop-blur-sm border-purple-500/50 text-purple-400 hover:bg-purple-500/20 col-span-2"
                      >
                        <Bell className="w-3 h-3 mr-1" />
                        Live Chat
                      </Button>
                    </div>
                  )}

                </div>
              </Card>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
