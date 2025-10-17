import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { Bot, Plus, Settings, MessageSquare, FileText, LogOut, BarChart3, Palette, TestTube2, TrendingUp, Users, Zap, CheckCircle2 } from "lucide-react";
import { User } from "@supabase/supabase-js";
import { Badge } from "@/components/ui/badge";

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
      
      const { data: conversations } = await supabase
        .from("conversations")
        .select("id")
        .in("chatbot_id", botIds);

      const { data: messages } = await supabase
        .from("messages")
        .select("id")
        .in("conversation_id", conversations?.map(c => c.id) || []);

      const { data: sources } = await supabase
        .from("knowledge_sources")
        .select("id")
        .in("chatbot_id", botIds);

      setStats({
        totalBots: bots.length,
        totalConversations: conversations?.length || 0,
        totalMessages: messages?.length || 0,
        totalSources: sources?.length || 0,
      });
    } catch (error) {
      console.error("Error fetching stats:", error);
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
      if (error) throw error;
      setSubscription(data);
    } catch (error) {
      console.error("Error checking subscription:", error);
    }
  };

  const handleSubscribe = async () => {
    setLoadingSubscription(true);
    try {
      const { data, error } = await supabase.functions.invoke("create-checkout");
      if (error) throw error;
      if (data?.url) {
        window.open(data.url, "_blank");
      }
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Error",
        description: error.message,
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
        window.open(data.url, "_blank");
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
            <div className="relative group">
              <div className="absolute inset-0 bg-gradient-to-br from-primary to-accent rounded-xl blur-lg opacity-75 group-hover:opacity-100 transition-opacity" />
              <div className="relative w-12 h-12 rounded-xl bg-gradient-to-br from-primary to-accent flex items-center justify-center shadow-[var(--shadow-glow)]">
                <Bot className="w-7 h-7 text-primary-foreground" />
              </div>
            </div>
            <span className="text-2xl font-black bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
              Amro Bot
            </span>
          </div>
          <div className="flex items-center gap-4">
            <div className="hidden md:flex flex-col items-end">
              <span className="text-sm font-medium">{user?.email}</span>
              <span className="text-xs text-muted-foreground">Premium Account</span>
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
                <h3 className="text-xl font-bold mb-1">Subscribe to Create Chatbots</h3>
                <p className="text-muted-foreground">£99/month - Create up to 5 professional AI chatbots</p>
              </div>
              <Button
                onClick={handleSubscribe}
                disabled={loadingSubscription}
                className="bg-gradient-to-r from-primary to-accent hover:opacity-90 shadow-lg"
              >
                {loadingSubscription ? "Loading..." : "Subscribe Now"}
              </Button>
            </div>
          </Card>
        )}

        {subscription.subscribed && (
          <Card className="p-6 mb-6 bg-gradient-to-r from-green-500/10 via-primary/10 to-green-500/10 border-green-500/30">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-xl font-bold mb-1 flex items-center gap-2">
                  <CheckCircle2 className="w-5 h-5 text-green-500" />
                  Active Subscription
                </h3>
                <p className="text-muted-foreground">
                  {chatbots.length} / {subscription.maxBots} chatbots created
                  {subscription.subscription_end && ` • Renews ${new Date(subscription.subscription_end).toLocaleDateString()}`}
                </p>
              </div>
              <Button
                variant="outline"
                onClick={handleManageSubscription}
              >
                Manage Subscription
              </Button>
            </div>
          </Card>
        )}

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
          <Card className="relative group overflow-hidden bg-card/50 backdrop-blur-sm border-border/50 hover:border-primary/50 transition-all">
            <div className="absolute inset-0 bg-gradient-to-br from-primary/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
            <div className="relative p-6">
              <div className="flex items-center justify-between mb-2">
                <Bot className="w-8 h-8 text-primary" />
                <Zap className="w-4 h-4 text-primary animate-pulse" />
              </div>
              <div className="text-3xl font-black bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent mb-1">
                {stats.totalBots || 0}
              </div>
              <div className="text-sm text-muted-foreground font-medium">Active Bots</div>
            </div>
          </Card>

          <Card className="relative group overflow-hidden bg-card/50 backdrop-blur-sm border-border/50 hover:border-primary/50 transition-all">
            <div className="absolute inset-0 bg-gradient-to-br from-primary/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
            <div className="relative p-6">
              <Users className="w-8 h-8 text-primary mb-2" />
              <div className="text-3xl font-black bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent mb-1">
                {stats.totalConversations || 0}
              </div>
              <div className="text-sm text-muted-foreground font-medium">Conversations</div>
            </div>
          </Card>

          <Card className="relative group overflow-hidden bg-card/50 backdrop-blur-sm border-border/50 hover:border-primary/50 transition-all">
            <div className="absolute inset-0 bg-gradient-to-br from-primary/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
            <div className="relative p-6">
              <MessageSquare className="w-8 h-8 text-primary mb-2" />
              <div className="text-3xl font-black bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent mb-1">
                {stats.totalMessages || 0}
              </div>
              <div className="text-sm text-muted-foreground font-medium">Messages</div>
            </div>
          </Card>

          <Card className="relative group overflow-hidden bg-card/50 backdrop-blur-sm border-border/50 hover:border-primary/50 transition-all">
            <div className="absolute inset-0 bg-gradient-to-br from-primary/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
            <div className="relative p-6">
              <FileText className="w-8 h-8 text-primary mb-2" />
              <div className="text-3xl font-black bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent mb-1">
                {stats.totalSources || 0}
              </div>
              <div className="text-sm text-muted-foreground font-medium">Knowledge Sources</div>
            </div>
          </Card>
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
                  <div className="grid grid-cols-2 gap-2">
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
                </div>
              </Card>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
