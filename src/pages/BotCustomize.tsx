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
  
  const embedCode = `<!-- AmroBOT Chatbot Widget -->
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
    <div className="min-h-screen bg-background">
      <header className="border-b border-border bg-card">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <img src={logo} alt="AmroBot Logo" className="w-8 h-8" />
            <Button variant="ghost" onClick={() => navigate("/dashboard")}>
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back
            </Button>
          </div>
          <h1 className="text-xl font-semibold">Customize Appearance</h1>
          <div className="w-24" />
        </div>
      </header>

      <main className="container mx-auto px-4 py-8 max-w-6xl">
        <div className="grid md:grid-cols-2 gap-8">
          {/* Settings Panel */}
          <Card className="p-6 space-y-6">
            <div className="flex items-center gap-2 mb-4">
              <Palette className="w-5 h-5" />
              <h2 className="text-xl font-semibold">Appearance Settings</h2>
            </div>

            <div>
              <Label htmlFor="themeColor">Theme Color</Label>
              <div className="flex gap-2 mt-1">
                <Input
                  id="themeColor"
                  type="color"
                  value={themeColor}
                  onChange={(e) => setThemeColor(e.target.value)}
                  className="w-20 h-10"
                />
                <Input
                  value={themeColor}
                  onChange={(e) => setThemeColor(e.target.value)}
                  placeholder="#3b82f6"
                />
              </div>
            </div>

            <div>
              <Label htmlFor="position">Widget Position</Label>
              <Select value={position} onValueChange={setPosition}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="bottom-right">Bottom Right</SelectItem>
                  <SelectItem value="bottom-left">Bottom Left</SelectItem>
                  <SelectItem value="top-right">Top Right</SelectItem>
                  <SelectItem value="top-left">Top Left</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label htmlFor="botName">Bot Display Name</Label>
              <Input
                id="botName"
                value={botNameDisplay}
                onChange={(e) => setBotNameDisplay(e.target.value)}
                placeholder="AI Assistant"
              />
            </div>

            <div>
              <Label htmlFor="avatarUrl">Avatar URL (Optional)</Label>
              <Input
                id="avatarUrl"
                type="url"
                value={avatarUrl}
                onChange={(e) => setAvatarUrl(e.target.value)}
                placeholder="https://example.com/avatar.png"
              />
            </div>

            <div>
              <Label htmlFor="welcomeMsg">Welcome Message</Label>
              <Textarea
                id="welcomeMsg"
                value={welcomeMessage}
                onChange={(e) => setWelcomeMessage(e.target.value)}
                placeholder="Hi! How can I help you today?"
                rows={3}
              />
            </div>

            <div>
              <Label htmlFor="placeholder">Input Placeholder</Label>
              <Input
                id="placeholder"
                value={placeholderText}
                onChange={(e) => setPlaceholderText(e.target.value)}
                placeholder="Type your message..."
              />
            </div>

            <div className="flex items-center justify-between">
              <Label htmlFor="branding">Show AmroBOT Branding</Label>
              <Switch
                id="branding"
                checked={showBranding}
                onCheckedChange={setShowBranding}
              />
            </div>

            <div className="flex gap-3 pt-4">
              <Button
                onClick={handleSave}
                variant="hero"
                disabled={loading}
                className="flex-1"
              >
                {loading ? "Saving..." : "Save Changes"}
              </Button>
              <Button
                variant="outline"
                onClick={() => window.open(`/widget/${id}`, "_blank")}
              >
                <Eye className="w-4 h-4 mr-2" />
                Preview
              </Button>
            </div>
          </Card>

          {/* Embed Code Panel */}
          <div className="space-y-6">
            <Card className="p-6">
              <div>
                <h2 className="text-xl font-semibold mb-4">Live Preview</h2>
                <div className="relative border-2 border-dashed border-border rounded-lg p-8 bg-muted/30 min-h-[400px]">
                  <div
                    className={`absolute ${
                      position === "bottom-right" ? "bottom-4 right-4" :
                      position === "bottom-left" ? "bottom-4 left-4" :
                      position === "top-right" ? "top-4 right-4" :
                      "top-4 left-4"
                    }`}
                  >
                    <Button
                      size="lg"
                      className="w-16 h-16 rounded-full shadow-lg cursor-default"
                      style={{ backgroundColor: themeColor }}
                    >
                      <Bot className="w-8 h-8 text-white" />
                    </Button>
                  </div>
                  <p className="text-center text-muted-foreground">
                    Preview of widget position
                  </p>
                </div>
              </div>
            </Card>

            <Card className="p-6">
              <div>
                <h2 className="text-xl font-semibold mb-4">Embed on Your Website</h2>
                <p className="text-muted-foreground mb-4">
                  Copy and paste this code into your website's HTML, just before the closing {`</body>`} tag:
                </p>
                
                <div className="relative">
                  <pre className="bg-muted p-4 rounded-lg overflow-x-auto text-xs">
                    <code>{embedCode}</code>
                  </pre>
                  <Button
                    size="sm"
                    variant="outline"
                    className="absolute top-2 right-2"
                    onClick={() => {
                      navigator.clipboard.writeText(embedCode);
                      toast({ title: "Copied to clipboard!" });
                    }}
                  >
                    Copy Code
                  </Button>
                </div>
              </div>

              <div className="border-t pt-6 mt-6">
                <h3 className="font-semibold mb-2">Quick Start Guide</h3>
                <ol className="space-y-2 text-sm text-muted-foreground">
                  <li>1. Copy the embed code above</li>
                  <li>2. Open your website's HTML file</li>
                  <li>3. Paste the code before the closing {`</body>`} tag</li>
                  <li>4. Save and refresh your website</li>
                  <li>5. Your chatbot will appear on your site!</li>
                </ol>
              </div>

              <div className="border-t pt-6 mt-6">
                <h3 className="font-semibold mb-2">Features Included</h3>
                <ul className="space-y-1 text-sm text-muted-foreground">
                  <li>✓ Real-time AI responses</li>
                  <li>✓ Customizable appearance</li>
                  <li>✓ Mobile responsive</li>
                  <li>✓ Conversation tracking</li>
                  <li>✓ Analytics integration</li>
                </ul>
              </div>
            </Card>
          </div>
        </div>
      </main>
    </div>
  );
}