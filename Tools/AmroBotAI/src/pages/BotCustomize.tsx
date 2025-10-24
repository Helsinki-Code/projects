import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { ArrowLeft, Palette, Eye, Bot, Lock } from "lucide-react";
import logo from "@/assets/amrobot-logo.png";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";

export default function BotCustomize() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  const [themeColor, setThemeColor] = useState("#3b82f6");
  const [position, setPosition] = useState("bottom-right");
  const [avatarUrl, setAvatarUrl] = useState("");
  const [agentAvatarUrl, setAgentAvatarUrl] = useState("");
  const [welcomeMessage, setWelcomeMessage] = useState("Hi! How can I help you today?");
  const [placeholderText, setPlaceholderText] = useState("Type your message...");
  const [botNameDisplay, setBotNameDisplay] = useState("");
  const [showBranding, setShowBranding] = useState(true);
  const [hasSubscription, setHasSubscription] = useState(false);
  const [checkingSubscription, setCheckingSubscription] = useState(true);

  useEffect(() => {
    checkSubscription();
    fetchSettings();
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
          description: "You need an active subscription to customize bots",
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

  const fetchSettings = async () => {
    try {
      const { data, error } = await supabase
        .from("chatbot_settings")
        .select("*")
        .eq("chatbot_id", id)
        .single();

      if (data) {
        setThemeColor(data.theme_color || "#3b82f6");
        setPosition(data.position || "bottom-right");
        setAvatarUrl(data.avatar_url || "");
        setAgentAvatarUrl(data.agent_avatar_url || "");
        setWelcomeMessage(data.welcome_message || "Hi! How can I help you today?");
        setPlaceholderText(data.placeholder_text || "Type your message...");
        setBotNameDisplay(data.bot_name_display || "");
        setShowBranding(data.show_branding !== false);
      }
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Error loading settings",
        description: error.message,
      });
    }
  };

  const handleSave = async () => {
    setLoading(true);
    try {
      const { error } = await supabase
        .from("chatbot_settings")
        .update({
          theme_color: themeColor,
          position,
          avatar_url: avatarUrl || null,
          agent_avatar_url: agentAvatarUrl || null,
          welcome_message: welcomeMessage,
          placeholder_text: placeholderText,
          bot_name_display: botNameDisplay,
          show_branding: showBranding,
        })
        .eq("chatbot_id", id);

      if (error) throw error;

      toast({
        title: "Settings saved!",
        description: "Your chatbot appearance has been updated",
      });
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Error saving settings",
        description: error.message,
      });
    } finally {
      setLoading(false);
    }
  };

  const positionStyles = {
    'bottom-right': 'bottom: 20px; right: 20px;',
    'bottom-left': 'bottom: 20px; left: 20px;',
    'top-right': 'top: 20px; right: 20px;',
    'top-left': 'top: 20px; left: 20px;',
  };

  // Use the full deployed URL for the widget
  const widgetUrl = window.location.hostname === 'localhost' 
    ? `http://localhost:8080/widget/${id}`
    : `${window.location.origin}/widget/${id}`;
  
  const embedCode = `<!-- AmroBot AI Chatbot Widget -->
<iframe 
  src="${widgetUrl}" 
  style="position: fixed; ${positionStyles[position as keyof typeof positionStyles]} border: none; z-index: 9999;" 
  width="400" 
  height="650"
  allow="microphone; camera"
></iframe>`;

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
            You need an active subscription to customize your bots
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
          {[...Array(20)].map((_, i) => (
            <div
              key={i}
              className="absolute w-1 h-1 bg-cyan-400/50 rounded-full animate-float opacity-60"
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
        <div className="absolute top-1/3 left-1/3 w-64 h-64 bg-gradient-to-r from-cyan-300/8 via-blue-400/8 to-cyan-500/8 rounded-full blur-2xl animate-pulse" style={{ animationDelay: '4s' }} />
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
              Bot Design Studio
            </h1>
            <p className="text-cyan-400/70 text-sm font-medium">Advanced Customization Lab</p>
          </div>

          <div className="flex items-center gap-3 px-6 py-3 rounded-full bg-gradient-to-r from-purple-500/20 to-cyan-500/20 border border-purple-400/30 shadow-lg shadow-purple-500/20">
            <Palette className="w-4 h-4 text-purple-300 animate-pulse" />
            <span className="text-sm text-purple-300 font-bold tracking-wide">DESIGN MODE</span>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-12 max-w-7xl relative z-10">
        <div className="grid md:grid-cols-2 gap-8">
          {/* Settings Panel - Design Control Center */}
          <Card className="relative overflow-hidden bg-black/40 backdrop-blur-xl border border-cyan-500/30 shadow-lg shadow-cyan-500/10 p-8 space-y-8">
            <div className="absolute inset-0 bg-gradient-to-br from-cyan-500/5 via-transparent to-cyan-400/5" />
            <div className="absolute top-0 right-0 w-40 h-40 bg-gradient-to-br from-cyan-400/20 to-transparent rounded-full blur-3xl animate-pulse" />

            <div className="relative z-10">
              <div className="flex items-center gap-4 mb-8">
                <div className="w-14 h-14 rounded-xl bg-gradient-to-br from-cyan-500/20 to-cyan-400/20 border border-cyan-400/30 flex items-center justify-center shadow-lg shadow-cyan-500/20">
                  <Palette className="w-7 h-7 text-cyan-400" />
                </div>
                <div>
                  <h2 className="text-2xl font-black bg-gradient-to-r from-cyan-300 to-cyan-500 bg-clip-text text-transparent">
                    Design Control Center
                  </h2>
                  <p className="text-cyan-400/70 font-medium">Customize your AI assistant</p>
                </div>
              </div>

              {/* Theme Color Control */}
              <div className="space-y-3">
                <Label htmlFor="themeColor" className="text-cyan-300 font-bold text-sm uppercase tracking-wide">Theme Color</Label>
                <div className="flex gap-4">
                  <div className="relative">
                    <Input
                      id="themeColor"
                      type="color"
                      value={themeColor}
                      onChange={(e) => setThemeColor(e.target.value)}
                      className="w-16 h-16 rounded-xl border-2 border-cyan-400/30 shadow-lg shadow-cyan-500/20 cursor-pointer"
                    />
                    <div className="absolute inset-0 rounded-xl border-2 border-cyan-400/50 animate-pulse opacity-50" />
                  </div>
                  <Input
                    value={themeColor}
                    onChange={(e) => setThemeColor(e.target.value)}
                    placeholder="#22d3ee"
                    className="bg-black/30 border-cyan-400/30 text-cyan-200 placeholder:text-cyan-400/50 focus:border-cyan-400 focus:ring-2 focus:ring-cyan-400/20 backdrop-blur-sm shadow-lg shadow-cyan-500/10"
                  />
                </div>
              </div>

              {/* Widget Position */}
              <div className="space-y-3">
                <Label htmlFor="position" className="text-cyan-300 font-bold text-sm uppercase tracking-wide">Widget Position</Label>
                <Select value={position} onValueChange={setPosition}>
                  <SelectTrigger className="bg-black/30 border-cyan-400/30 text-cyan-200 focus:border-cyan-400 focus:ring-2 focus:ring-cyan-400/20 backdrop-blur-sm shadow-lg shadow-cyan-500/10">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-black/90 border-cyan-400/30 backdrop-blur-xl">
                    <SelectItem value="bottom-right" className="text-cyan-200 focus:bg-cyan-500/20 focus:text-cyan-100">Bottom Right</SelectItem>
                    <SelectItem value="bottom-left" className="text-cyan-200 focus:bg-cyan-500/20 focus:text-cyan-100">Bottom Left</SelectItem>
                    <SelectItem value="top-right" className="text-cyan-200 focus:bg-cyan-500/20 focus:text-cyan-100">Top Right</SelectItem>
                    <SelectItem value="top-left" className="text-cyan-200 focus:bg-cyan-500/20 focus:text-cyan-100">Top Left</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Bot Display Name */}
              <div className="space-y-3">
                <Label htmlFor="botName" className="text-cyan-300 font-bold text-sm uppercase tracking-wide">Bot Display Name</Label>
                <Input
                  id="botName"
                  value={botNameDisplay}
                  onChange={(e) => setBotNameDisplay(e.target.value)}
                  placeholder="AI Assistant"
                  className="bg-black/30 border-cyan-400/30 text-cyan-200 placeholder:text-cyan-400/50 focus:border-cyan-400 focus:ring-2 focus:ring-cyan-400/20 backdrop-blur-sm shadow-lg shadow-cyan-500/10"
                />
              </div>

              {/* Bot Avatar URL */}
              <div className="space-y-3">
                <Label htmlFor="avatarUrl" className="text-cyan-300 font-bold text-sm uppercase tracking-wide">Bot Avatar URL (Optional)</Label>
                <Input
                  id="avatarUrl"
                  type="url"
                  value={avatarUrl}
                  onChange={(e) => setAvatarUrl(e.target.value)}
                  placeholder="https://example.com/bot-avatar.png"
                  className="bg-black/30 border-cyan-400/30 text-cyan-200 placeholder:text-cyan-400/50 focus:border-cyan-400 focus:ring-2 focus:ring-cyan-400/20 backdrop-blur-sm shadow-lg shadow-cyan-500/10"
                />
                <p className="text-xs text-cyan-400/60">Avatar shown when AI bot is responding</p>
              </div>

              {/* Agent Avatar URL */}
              <div className="space-y-3">
                <Label htmlFor="agentAvatarUrl" className="text-purple-300 font-bold text-sm uppercase tracking-wide flex items-center gap-2">
                  Human Agent Avatar URL (Optional)
                  <span className="px-2 py-1 bg-purple-500/20 text-purple-300 text-xs rounded-full border border-purple-400/30">PRO</span>
                </Label>
                <Input
                  id="agentAvatarUrl"
                  type="url"
                  value={agentAvatarUrl}
                  onChange={(e) => setAgentAvatarUrl(e.target.value)}
                  placeholder="https://example.com/agent-avatar.png"
                  className="bg-black/30 border-purple-400/30 text-purple-200 placeholder:text-purple-400/50 focus:border-purple-400 focus:ring-2 focus:ring-purple-400/20 backdrop-blur-sm shadow-lg shadow-purple-500/10"
                />
                <p className="text-xs text-purple-400/60">Avatar shown when human agent joins the chat</p>
              </div>

              {/* Welcome Message */}
              <div className="space-y-3">
                <Label htmlFor="welcomeMsg" className="text-cyan-300 font-bold text-sm uppercase tracking-wide">Welcome Message</Label>
                <Textarea
                  id="welcomeMsg"
                  value={welcomeMessage}
                  onChange={(e) => setWelcomeMessage(e.target.value)}
                  placeholder="Hi! How can I help you today?"
                  rows={3}
                  className="bg-black/30 border-cyan-400/30 text-cyan-200 placeholder:text-cyan-400/50 focus:border-cyan-400 focus:ring-2 focus:ring-cyan-400/20 backdrop-blur-sm shadow-lg shadow-cyan-500/10 resize-none"
                />
              </div>

              {/* Input Placeholder */}
              <div className="space-y-3">
                <Label htmlFor="placeholder" className="text-cyan-300 font-bold text-sm uppercase tracking-wide">Input Placeholder</Label>
                <Input
                  id="placeholder"
                  value={placeholderText}
                  onChange={(e) => setPlaceholderText(e.target.value)}
                  placeholder="Type your message..."
                  className="bg-black/30 border-cyan-400/30 text-cyan-200 placeholder:text-cyan-400/50 focus:border-cyan-400 focus:ring-2 focus:ring-cyan-400/20 backdrop-blur-sm shadow-lg shadow-cyan-500/10"
                />
              </div>

              {/* Branding Toggle */}
              <div className="flex items-center justify-between p-4 bg-black/20 rounded-xl border border-cyan-400/20 backdrop-blur-sm">
                <div>
                  <Label htmlFor="branding" className="text-cyan-300 font-bold text-sm uppercase tracking-wide">Show AmroBot AI Branding</Label>
                  <p className="text-xs text-cyan-400/60 mt-1">Display powered by AmroBot AI</p>
                </div>
                <Switch
                  id="branding"
                  checked={showBranding}
                  onCheckedChange={setShowBranding}
                  className="data-[state=checked]:bg-cyan-500 data-[state=unchecked]:bg-gray-600"
                />
              </div>

              {/* Action Buttons */}
              <div className="flex gap-4 pt-6">
                <Button
                  onClick={handleSave}
                  disabled={loading}
                  className="flex-1 bg-gradient-to-r from-cyan-500 to-cyan-600 hover:from-cyan-600 hover:to-cyan-700 text-white font-bold py-3 px-6 rounded-xl shadow-lg shadow-cyan-500/30 hover:shadow-cyan-400/40 transition-all duration-300 border border-cyan-400/30"
                >
                  {loading ? (
                    <div className="flex items-center gap-2">
                      <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      Saving...
                    </div>
                  ) : (
                    "Save Changes"
                  )}
                </Button>
                <Button
                  variant="outline"
                  onClick={() => window.open(`/widget/${id}`, "_blank")}
                  className="bg-black/40 border-cyan-400/30 text-cyan-300 hover:bg-cyan-500/20 hover:text-cyan-200 hover:border-cyan-400/50 backdrop-blur-sm shadow-lg shadow-cyan-500/10 px-6 py-3"
                >
                  <Eye className="w-4 h-4 mr-2" />
                  Preview
                </Button>
              </div>
            </div>
          </Card>

          {/* Preview & Integration Panel */}
          <div className="space-y-8">
            {/* Live Preview */}
            <Card className="relative overflow-hidden bg-black/40 backdrop-blur-xl border border-cyan-500/30 shadow-lg shadow-cyan-500/10 p-8">
              <div className="absolute inset-0 bg-gradient-to-br from-cyan-500/5 via-transparent to-cyan-400/5" />
              <div className="absolute top-0 right-0 w-32 h-32 bg-gradient-to-br from-cyan-400/20 to-transparent rounded-full blur-3xl animate-pulse" />

              <div className="relative z-10">
                <div className="flex items-center gap-3 mb-6">
                  <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-cyan-500/20 to-cyan-400/20 border border-cyan-400/30 flex items-center justify-center shadow-lg shadow-cyan-500/20">
                    <Eye className="w-5 h-5 text-cyan-400" />
                  </div>
                  <div>
                    <h2 className="text-xl font-black bg-gradient-to-r from-cyan-300 to-cyan-500 bg-clip-text text-transparent">
                      Live Preview Studio
                    </h2>
                    <p className="text-cyan-400/70 text-sm font-medium">Real-time widget positioning</p>
                  </div>
                </div>

                <div className="relative border-2 border-dashed border-cyan-400/30 rounded-xl p-8 bg-black/20 backdrop-blur-sm min-h-[300px] overflow-hidden">
                  <div className="absolute inset-0 bg-gradient-to-br from-cyan-900/10 to-transparent opacity-50" />

                  {/* Widget Position Demo */}
                  <div
                    className={`absolute transition-all duration-500 ${
                      position === "bottom-right" ? "bottom-4 right-4" :
                      position === "bottom-left" ? "bottom-4 left-4" :
                      position === "top-right" ? "top-4 right-4" :
                      "top-4 left-4"
                    }`}
                  >
                    <div className="relative group">
                      <Button
                        size="lg"
                        className="w-16 h-16 rounded-full shadow-lg shadow-cyan-500/30 cursor-default border-2 border-white/20 transition-all duration-300 group-hover:shadow-cyan-400/50"
                        style={{ backgroundColor: themeColor }}
                      >
                        <Bot className="w-8 h-8 text-white" />
                      </Button>
                      <div className="absolute inset-0 rounded-full border-2 border-cyan-400/50 animate-ping opacity-30" />
                    </div>
                  </div>

                  <div className="text-center text-cyan-400/60 font-medium">
                    Interactive widget position preview
                  </div>
                </div>
              </div>
            </Card>

            {/* Integration Hub */}
            <Card className="relative overflow-hidden bg-black/40 backdrop-blur-xl border border-cyan-500/30 shadow-lg shadow-cyan-500/10 p-8">
              <div className="absolute inset-0 bg-gradient-to-br from-cyan-400/5 via-transparent to-cyan-500/5" />
              <div className="absolute top-0 right-0 w-40 h-40 bg-gradient-to-br from-cyan-500/20 to-transparent rounded-full blur-3xl animate-pulse" style={{ animationDelay: '1s' }} />

              <div className="relative z-10">
                <div className="flex items-center gap-3 mb-6">
                  <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-cyan-500/20 to-cyan-400/20 border border-cyan-400/30 flex items-center justify-center shadow-lg shadow-cyan-500/20">
                    <Bot className="w-5 h-5 text-cyan-400" />
                  </div>
                  <div>
                    <h2 className="text-xl font-black bg-gradient-to-r from-cyan-300 to-cyan-500 bg-clip-text text-transparent">
                      Integration Hub
                    </h2>
                    <p className="text-cyan-400/70 text-sm font-medium">Deploy to your website</p>
                  </div>
                </div>

                <div className="space-y-6">
                  {/* Embed Code Section */}
                  <div>
                    <h3 className="text-cyan-300 font-bold mb-3 text-sm uppercase tracking-wide">Embed Code</h3>
                    <p className="text-cyan-400/70 mb-4 text-sm">
                      Copy and paste this code into your website's HTML, just before the closing {`</body>`} tag:
                    </p>

                    <div className="relative">
                      <pre className="bg-black/40 border border-cyan-400/30 p-4 rounded-xl overflow-x-auto text-xs backdrop-blur-sm shadow-lg shadow-cyan-500/10">
                        <code className="text-cyan-200 font-mono">{embedCode}</code>
                      </pre>
                      <Button
                        size="sm"
                        onClick={() => {
                          navigator.clipboard.writeText(embedCode);
                          toast({ title: "Copied to clipboard!", description: "Embed code copied successfully" });
                        }}
                        className="absolute top-2 right-2 bg-cyan-500/20 border border-cyan-400/30 text-cyan-300 hover:bg-cyan-500/30 hover:text-cyan-200 backdrop-blur-sm shadow-lg shadow-cyan-500/20"
                      >
                        Copy Code
                      </Button>
                    </div>
                  </div>

                  {/* Quick Start Guide */}
                  <div className="border-t border-cyan-400/20 pt-6">
                    <h3 className="text-cyan-300 font-bold mb-4 text-sm uppercase tracking-wide">Quick Start Guide</h3>
                    <div className="space-y-3">
                      {[
                        "Copy the embed code above",
                        "Open your website's HTML file",
                        "Paste the code before the closing </body> tag",
                        "Save and refresh your website",
                        "Your AI chatbot will appear on your site!"
                      ].map((step, index) => (
                        <div key={index} className="flex items-center gap-3">
                          <div className="w-6 h-6 rounded-full bg-gradient-to-r from-cyan-500 to-cyan-600 flex items-center justify-center text-white text-xs font-bold shadow-lg shadow-cyan-500/30">
                            {index + 1}
                          </div>
                          <p className="text-cyan-200/80 text-sm font-medium">{step}</p>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Features */}
                  <div className="border-t border-cyan-400/20 pt-6">
                    <h3 className="text-cyan-300 font-bold mb-4 text-sm uppercase tracking-wide">Features Included</h3>
                    <div className="grid grid-cols-1 gap-2">
                      {[
                        "Real-time AI responses",
                        "Customizable appearance",
                        "Mobile responsive design",
                        "Conversation tracking",
                        "Advanced analytics integration"
                      ].map((feature, index) => (
                        <div key={index} className="flex items-center gap-3 p-2 bg-cyan-500/10 rounded-lg border border-cyan-400/20 backdrop-blur-sm">
                          <div className="w-2 h-2 rounded-full bg-cyan-400 shadow-lg shadow-cyan-400/50 animate-pulse" />
                          <p className="text-cyan-200/80 text-sm font-medium">{feature}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </Card>
          </div>
        </div>
      </main>

      {/* Custom Animations and Styles */}
      <style>{`
        @keyframes float {
          0%, 100% { transform: translateY(0px) rotate(0deg); opacity: 0.6; }
          50% { transform: translateY(-12px) rotate(180deg); opacity: 1; }
        }

        .animate-float {
          animation: float 5s ease-in-out infinite;
        }

        /* Custom Scrollbar */
        ::-webkit-scrollbar {
          width: 6px;
        }

        ::-webkit-scrollbar-track {
          background: rgba(34, 211, 238, 0.1);
          border-radius: 3px;
        }

        ::-webkit-scrollbar-thumb {
          background: linear-gradient(to bottom, #22d3ee, #06b6d4);
          border-radius: 3px;
          box-shadow: 0 0 8px rgba(34, 211, 238, 0.3);
        }

        ::-webkit-scrollbar-thumb:hover {
          background: linear-gradient(to bottom, #06b6d4, #0891b2);
          box-shadow: 0 0 12px rgba(34, 211, 238, 0.5);
        }

        /* Enhanced Form Inputs */
        .bg-black\\/30:focus-within {
          box-shadow: 0 0 20px rgba(34, 211, 238, 0.2);
        }
      `}</style>
    </div>
  );
}