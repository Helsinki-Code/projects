import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { Bot, Plus, Settings, MessageSquare, FileText, LogOut } from "lucide-react";
import { User } from "@supabase/supabase-js";

export default function Dashboard() {
  const [user, setUser] = useState<User | null>(null);
  const [chatbots, setChatbots] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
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
    };

    const { data: authListener } = supabase.auth.onAuthStateChange((event, session) => {
      setUser(session?.user ?? null);
      if (!session) {
        navigate("/auth");
      }
    });

    checkAuth();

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

  const handleLogout = async () => {
    await supabase.auth.signOut();
    navigate("/");
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b border-border bg-card">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-primary to-accent flex items-center justify-center">
              <Bot className="w-6 h-6 text-primary-foreground" />
            </div>
            <h1 className="text-2xl font-bold">Amro Bot</h1>
          </div>
          <Button variant="ghost" size="sm" onClick={handleLogout}>
            <LogOut className="w-4 h-4 mr-2" />
            Logout
          </Button>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-4 py-8">
        <div className="flex justify-between items-center mb-8">
          <div>
            <h2 className="text-3xl font-bold mb-2">Your Chatbots</h2>
            <p className="text-muted-foreground">
              Create and manage your AI-powered chatbots
            </p>
          </div>
          <Button
            variant="hero"
            size="lg"
            onClick={() => navigate("/bot/new")}
          >
            <Plus className="w-5 h-5 mr-2" />
            Create Bot
          </Button>
        </div>

        {loading ? (
          <div className="text-center py-12">
            <p className="text-muted-foreground">Loading your chatbots...</p>
          </div>
        ) : chatbots.length === 0 ? (
          <Card className="p-12 text-center">
            <Bot className="w-16 h-16 mx-auto mb-4 text-muted-foreground" />
            <h3 className="text-xl font-semibold mb-2">No chatbots yet</h3>
            <p className="text-muted-foreground mb-6">
              Create your first chatbot to get started
            </p>
            <Button variant="hero" onClick={() => navigate("/bot/new")}>
              <Plus className="w-4 h-4 mr-2" />
              Create Your First Bot
            </Button>
          </Card>
        ) : (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {chatbots.map((bot) => (
              <Card
                key={bot.id}
                className="p-6 hover:border-primary/50 transition-all duration-300 hover:shadow-[var(--shadow-card)] cursor-pointer"
                onClick={() => navigate(`/bot/${bot.id}`)}
              >
                <div className="flex items-start justify-between mb-4">
                  <div className="w-12 h-12 rounded-lg bg-gradient-to-br from-primary to-accent flex items-center justify-center">
                    <Bot className="w-6 h-6 text-primary-foreground" />
                  </div>
                  <div className={`px-2 py-1 rounded-full text-xs ${
                    bot.status === 'active' 
                      ? 'bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-300'
                      : 'bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300'
                  }`}>
                    {bot.status}
                  </div>
                </div>

                <h3 className="text-xl font-semibold mb-2">{bot.name}</h3>
                <p className="text-muted-foreground text-sm mb-4 line-clamp-2">
                  {bot.description || "No description"}
                </p>

                <div className="grid grid-cols-2 gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={(e) => {
                      e.stopPropagation();
                      navigate(`/bot/${bot.id}/test`);
                    }}
                  >
                    <MessageSquare className="w-4 h-4 mr-1" />
                    Test
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={(e) => {
                      e.stopPropagation();
                      navigate(`/bot/${bot.id}/analytics`);
                    }}
                  >
                    <FileText className="w-4 h-4 mr-1" />
                    Analytics
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={(e) => {
                      e.stopPropagation();
                      navigate(`/bot/${bot.id}/customize`);
                    }}
                  >
                    <Settings className="w-4 h-4 mr-1" />
                    Customize
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={(e) => {
                      e.stopPropagation();
                      navigate(`/bot/${bot.id}/knowledge`);
                    }}
                  >
                    <FileText className="w-4 h-4 mr-1" />
                    Knowledge
                  </Button>
                </div>
              </Card>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}