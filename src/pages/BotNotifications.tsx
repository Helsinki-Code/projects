import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { ArrowLeft, Bell, Crown, Shield } from "lucide-react";
import logo from "@/assets/amrobot-logo.png";
import NotificationSettings from "@/components/NotificationSettings";

export default function BotNotifications() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  const [hasSubscription, setHasSubscription] = useState(false);
  const [subscriptionPlan, setSubscriptionPlan] = useState<string | null>(null);
  const [checkingSubscription, setCheckingSubscription] = useState(true);

  useEffect(() => {
    checkSubscription();
  }, [id]);

  const checkSubscription = async () => {
    try {
      const { data, error } = await supabase.functions.invoke("check-subscription");
      if (error) throw error;

      setHasSubscription(data?.subscribed || false);
      setSubscriptionPlan(data?.plan || null);

      if (!data?.subscribed || data?.plan !== 'professional') {
        toast({
          variant: "destructive",
          title: "Professional Plan Required",
          description: "Live chat handoff is available only for Professional plan users",
        });
        setTimeout(() => navigate("/dashboard"), 2000);
      }
    } catch (error: any) {
      console.error("Subscription check failed:", error);
      toast({
        variant: "destructive",
        title: "Error",
        description: "Failed to verify subscription status",
      });
    } finally {
      setCheckingSubscription(false);
    }
  };

  if (checkingSubscription) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-cyan-400 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-cyan-400">Checking subscription...</p>
        </div>
      </div>
    );
  }

  if (!hasSubscription || subscriptionPlan !== 'professional') {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900">
        {/* Animated Background */}
        <div className="absolute inset-0 overflow-hidden">
          {[...Array(50)].map((_, i) => (
            <div
              key={i}
              className="absolute w-1 h-1 bg-cyan-400/30 rounded-full animate-pulse"
              style={{
                left: `${Math.random() * 100}%`,
                top: `${Math.random() * 100}%`,
                animationDelay: `${i * 0.4}s`,
                animationDuration: `${5 + Math.random() * 2}s`,
              }}
            />
          ))}
        </div>

        <div className="container mx-auto px-4 py-12 max-w-2xl relative z-10">
          <div className="text-center space-y-6">
            <img src={logo} alt="AmroBot Logo" className="w-16 h-16 mx-auto drop-shadow-lg" />

            <div className="space-y-4">
              <div className="flex items-center justify-center space-x-2">
                <Crown className="w-8 h-8 text-yellow-400" />
                <h2 className="text-3xl font-bold text-white">Professional Feature</h2>
              </div>

              <p className="text-gray-300 text-lg">
                Live chat handoff with instant notifications is available exclusively for Professional plan subscribers.
              </p>
            </div>

            <Card className="bg-gradient-to-br from-purple-900/50 to-blue-900/50 border-purple-500/30 p-8 space-y-6">
              <div className="text-center">
                <Bell className="w-12 h-12 text-purple-400 mx-auto mb-4" />
                <h3 className="text-xl font-semibold text-white mb-3">Unlock Live Chat Handoff</h3>
                <p className="text-gray-300 mb-6">
                  Get instant WhatsApp, SMS, and email notifications when customers need human assistance.
                </p>
              </div>

              <div className="grid grid-cols-1 gap-4">
                {[
                  "Multi-channel instant notifications (WhatsApp, SMS, Email)",
                  "VIP customer priority routing with voice calls",
                  "Real-time handoff with conversation context",
                  "Custom notification preferences and timing",
                  "Professional live chat interface",
                  "Detailed analytics and session tracking"
                ].map((feature, index) => (
                  <div key={index} className="flex items-center space-x-3">
                    <Shield className="w-4 h-4 text-green-400 flex-shrink-0" />
                    <span className="text-sm text-gray-300">{feature}</span>
                  </div>
                ))}
              </div>

              <div className="flex gap-4 pt-6">
                <Button
                  onClick={() => navigate("/pricing")}
                  className="flex-1 bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700 text-white font-semibold py-3"
                >
                  <Crown className="w-4 h-4 mr-2" />
                  Upgrade to Professional
                </Button>
                <Button
                  variant="outline"
                  onClick={() => navigate("/dashboard")}
                  className="border-gray-600 text-gray-300 hover:bg-gray-800"
                >
                  <ArrowLeft className="w-4 h-4 mr-2" />
                  Back to Dashboard
                </Button>
              </div>
            </Card>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900">
      {/* Animated Background */}
      <div className="absolute inset-0 overflow-hidden">
        {[...Array(50)].map((_, i) => (
          <div
            key={i}
            className="absolute w-1 h-1 bg-cyan-400/30 rounded-full animate-pulse"
            style={{
              left: `${Math.random() * 100}%`,
              top: `${Math.random() * 100}%`,
              animationDelay: `${i * 0.4}s`,
              animationDuration: `${5 + Math.random() * 2}s`,
            }}
          />
        ))}
      </div>

      {/* Gradient Orbs */}
      <div className="absolute top-10 left-20 w-72 h-72 bg-gradient-to-br from-cyan-500/15 via-blue-500/10 to-transparent rounded-full blur-3xl animate-pulse" />
      <div className="absolute bottom-10 right-20 w-96 h-96 bg-gradient-to-tl from-cyan-400/15 via-teal-500/10 to-transparent rounded-full blur-3xl animate-pulse" style={{ animationDelay: '2s' }} />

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
              Live Chat Notifications
            </h1>
            <p className="text-cyan-400/70 text-sm font-medium">Professional Feature • Instant Handoff System</p>
          </div>

          <div className="flex items-center gap-3 px-6 py-3 rounded-full bg-gradient-to-r from-purple-500/20 to-cyan-500/20 border border-purple-400/30 shadow-lg shadow-purple-500/20">
            <Bell className="w-4 h-4 text-purple-300 animate-pulse" />
            <span className="text-sm text-purple-300 font-bold tracking-wide">PRO MODE</span>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-12 max-w-6xl relative z-10">
        <div className="space-y-8">
          {/* Feature Introduction */}
          <Card className="bg-gradient-to-br from-blue-900/30 to-purple-900/30 border-blue-500/30 p-8">
            <div className="flex items-start space-x-4">
              <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-purple-500 rounded-full flex items-center justify-center">
                <Bell className="w-6 h-6 text-white" />
              </div>
              <div className="flex-1">
                <h2 className="text-2xl font-bold text-white mb-2">Live Chat Handoff System</h2>
                <p className="text-gray-300 mb-4">
                  When your AI chatbot detects that a customer needs human assistance, it automatically triggers notifications
                  through your preferred channels. Configure your Twilio credentials below to enable instant WhatsApp, SMS,
                  and voice notifications.
                </p>
                <div className="flex items-center space-x-2 text-sm text-green-400">
                  <Shield className="w-4 h-4" />
                  <span>Your credentials are encrypted and stored securely</span>
                </div>
              </div>
            </div>
          </Card>

          {/* Notification Settings Component */}
          <NotificationSettings botId={id} />
        </div>
      </main>
    </div>
  );
}