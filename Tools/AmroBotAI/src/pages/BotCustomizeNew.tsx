/**
 * BotCustomize - Modern Professional Design
 * Complete chatbot customization interface with multi-platform embed codes
 */

import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import {
  ArrowLeft,
  Palette,
  Eye,
  Bot,
  Lock,
  Sparkles,
  Settings,
  Code2,
  Save,
  RefreshCw,
  Loader2,
} from "lucide-react";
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
import { Separator } from "@/components/ui/separator";
import { EmbedCodeGenerator } from "@/components/EmbedCodeGenerator";

export default function BotCustomizeNew() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [themeColor, setThemeColor] = useState("#3b82f6");
  const [position, setPosition] = useState("bottom-right");
  const [avatarUrl, setAvatarUrl] = useState("");
  const [agentAvatarUrl, setAgentAvatarUrl] = useState("");
  const [welcomeMessage, setWelcomeMessage] = useState("Hi! How can I help you today?");
  const [placeholderText, setPlaceholderText] = useState("Type your message...");
  const [botNameDisplay, setBotNameDisplay] = useState("");
  const [botDescription, setBotDescription] = useState("Online • Ready to help");
  const [showBranding, setShowBranding] = useState(true);
  const [hasSubscription, setHasSubscription] = useState(false);
  const [checkingSubscription, setCheckingSubscription] = useState(true);
  const [previewKey, setPreviewKey] = useState(0);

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
    setLoading(true);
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
        setBotDescription(data.bot_description || "Online • Ready to help");
        setShowBranding(data.show_branding !== false);
      }
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Error loading settings",
        description: error.message,
      });
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    setSaving(true);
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
          bot_description: botDescription,
          show_branding: showBranding,
        })
        .eq("chatbot_id", id);

      if (error) throw error;

      toast({
        title: "✅ Settings saved!",
        description: "Your chatbot appearance has been updated",
      });

      // Refresh preview
      setPreviewKey(prev => prev + 1);
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Error saving settings",
        description: error.message,
      });
    } finally {
      setSaving(false);
    }
  };

  if (checkingSubscription) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-background via-background to-primary/5 flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="w-16 h-16 mx-auto mb-4 text-primary animate-spin" />
          <p className="text-muted-foreground">Checking subscription...</p>
        </div>
      </div>
    );
  }

  if (!hasSubscription) {
    return null;
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-background to-primary/5">
      {/* Modern Header */}
      <header className="sticky top-0 z-50 border-b border-border bg-background/80 backdrop-blur-lg">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <img src={logo} alt="AmroBot Logo" className="w-10 h-10" />
              <div>
                <div className="flex items-center gap-3">
                  <h1 className="text-2xl font-black">Customize & Embed</h1>
                  <Badge variant="secondary" className="gap-1">
                    <Sparkles className="w-3 h-3" />
                    Pro
                  </Badge>
                </div>
                <p className="text-sm text-muted-foreground">Design your chatbot and get embed codes</p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <Button
                variant="outline"
                onClick={() => navigate("/dashboard")}
              >
                <ArrowLeft className="w-4 h-4 mr-2" />
                Dashboard
              </Button>
              <Button
                onClick={handleSave}
                disabled={saving}
                className="gap-2"
              >
                {saving ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Saving...
                  </>
                ) : (
                  <>
                    <Save className="w-4 h-4" />
                    Save Changes
                  </>
                )}
              </Button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-4 py-8 max-w-7xl">
        <Tabs defaultValue="appearance" className="space-y-6">
          <TabsList className="grid w-full grid-cols-3 lg:w-auto">
            <TabsTrigger value="appearance" className="gap-2">
              <Palette className="w-4 h-4" />
              Appearance
            </TabsTrigger>
            <TabsTrigger value="embed" className="gap-2">
              <Code2 className="w-4 h-4" />
              Embed Code
            </TabsTrigger>
            <TabsTrigger value="preview" className="gap-2">
              <Eye className="w-4 h-4" />
              Live Preview
            </TabsTrigger>
          </TabsList>

          {/* APPEARANCE TAB */}
          <TabsContent value="appearance" className="space-y-6">
            <div className="grid lg:grid-cols-2 gap-6">
              {/* Left Column - Settings */}
              <div className="space-y-6">
                {/* Branding Section */}
                <Card className="p-6">
                  <div className="flex items-center gap-3 mb-6">
                    <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-purple-500 to-pink-600 flex items-center justify-center">
                      <Bot className="w-6 h-6 text-white" />
                    </div>
                    <div>
                      <h3 className="text-lg font-semibold">Bot Identity</h3>
                      <p className="text-sm text-muted-foreground">Name and avatar settings</p>
                    </div>
                  </div>

                  <div className="space-y-4">
                    <div>
                      <Label htmlFor="botName">Bot Display Name</Label>
                      <Input
                        id="botName"
                        value={botNameDisplay}
                        onChange={(e) => setBotNameDisplay(e.target.value)}
                        placeholder="AmroBOT AI"
                        className="mt-2"
                      />
                      <p className="text-xs text-muted-foreground mt-1">
                        Shown in the chat header
                      </p>
                    </div>

                    <div>
                      <Label htmlFor="botDescription">Bot Description</Label>
                      <Input
                        id="botDescription"
                        value={botDescription}
                        onChange={(e) => setBotDescription(e.target.value)}
                        placeholder="Online • Ready to help"
                        className="mt-2"
                      />
                    </div>

                    <div>
                      <Label htmlFor="avatarUrl">Bot Avatar URL (Optional)</Label>
                      <Input
                        id="avatarUrl"
                        value={avatarUrl}
                        onChange={(e) => setAvatarUrl(e.target.value)}
                        placeholder="https://example.com/avatar.png"
                        className="mt-2"
                      />
                      <p className="text-xs text-muted-foreground mt-1">
                        Leave empty to use emoji default
                      </p>
                    </div>

                    <div>
                      <Label htmlFor="agentAvatar">Agent Avatar URL (Optional)</Label>
                      <Input
                        id="agentAvatar"
                        value={agentAvatarUrl}
                        onChange={(e) => setAgentAvatarUrl(e.target.value)}
                        placeholder="https://example.com/agent.png"
                        className="mt-2"
                      />
                    </div>
                  </div>
                </Card>

                {/* Theme & Colors */}
                <Card className="p-6">
                  <div className="flex items-center gap-3 mb-6">
                    <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-blue-500 to-cyan-600 flex items-center justify-center">
                      <Palette className="w-6 h-6 text-white" />
                    </div>
                    <div>
                      <h3 className="text-lg font-semibold">Theme & Colors</h3>
                      <p className="text-sm text-muted-foreground">Customize appearance</p>
                    </div>
                  </div>

                  <div className="space-y-4">
                    <div>
                      <Label htmlFor="themeColor">Primary Color</Label>
                      <div className="flex gap-3 mt-2">
                        <Input
                          id="themeColor"
                          type="color"
                          value={themeColor}
                          onChange={(e) => setThemeColor(e.target.value)}
                          className="w-20 h-10 cursor-pointer"
                        />
                        <Input
                          value={themeColor}
                          onChange={(e) => setThemeColor(e.target.value)}
                          placeholder="#3b82f6"
                          className="flex-1"
                        />
                      </div>
                    </div>

                    <div>
                      <Label htmlFor="position">Widget Position</Label>
                      <Select value={position} onValueChange={setPosition}>
                        <SelectTrigger className="mt-2">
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
                  </div>
                </Card>

                {/* Messages */}
                <Card className="p-6">
                  <div className="flex items-center gap-3 mb-6">
                    <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-green-500 to-emerald-600 flex items-center justify-center">
                      <Settings className="w-6 h-6 text-white" />
                    </div>
                    <div>
                      <h3 className="text-lg font-semibold">Messages</h3>
                      <p className="text-sm text-muted-foreground">Default text content</p>
                    </div>
                  </div>

                  <div className="space-y-4">
                    <div>
                      <Label htmlFor="welcomeMessage">Welcome Message</Label>
                      <Textarea
                        id="welcomeMessage"
                        value={welcomeMessage}
                        onChange={(e) => setWelcomeMessage(e.target.value)}
                        placeholder="Hi! How can I help you today?"
                        className="mt-2 min-h-[80px]"
                      />
                    </div>

                    <div>
                      <Label htmlFor="placeholder">Input Placeholder</Label>
                      <Input
                        id="placeholder"
                        value={placeholderText}
                        onChange={(e) => setPlaceholderText(e.target.value)}
                        placeholder="Type your message..."
                        className="mt-2"
                      />
                    </div>
                  </div>
                </Card>

                {/* Branding */}
                <Card className="p-6">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <Lock className="w-5 h-5 text-muted-foreground" />
                      <div>
                        <Label htmlFor="branding" className="cursor-pointer">Show "Powered by AmroBOT AI"</Label>
                        <p className="text-xs text-muted-foreground">Remove branding (Pro feature)</p>
                      </div>
                    </div>
                    <Switch
                      id="branding"
                      checked={showBranding}
                      onCheckedChange={setShowBranding}
                    />
                  </div>
                </Card>
              </div>

              {/* Right Column - Live Preview */}
              <div className="lg:sticky lg:top-24 h-fit">
                <Card className="p-6">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="font-semibold">Live Preview</h3>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setPreviewKey(prev => prev + 1)}
                    >
                      <RefreshCw className="w-4 h-4 mr-2" />
                      Refresh
                    </Button>
                  </div>
                  <div className="aspect-[9/16] bg-gradient-to-br from-muted to-muted/50 rounded-xl overflow-hidden relative">
                    <iframe
                      key={previewKey}
                      src={`/widget/${id}`}
                      className="w-full h-full"
                      title="Widget Preview"
                    />
                  </div>
                </Card>
              </div>
            </div>
          </TabsContent>

          {/* EMBED CODE TAB */}
          <TabsContent value="embed" className="space-y-6">
            <EmbedCodeGenerator
              botId={id || ''}
              botName={botNameDisplay || 'AmroBOT AI'}
              settings={{
                theme_color: themeColor,
                position,
                show_branding: showBranding,
              }}
            />
          </TabsContent>

          {/* PREVIEW TAB */}
          <TabsContent value="preview" className="space-y-6">
            <Card className="p-8">
              <div className="max-w-4xl mx-auto space-y-6">
                <div className="text-center">
                  <h2 className="text-3xl font-bold mb-2">Full Page Preview</h2>
                  <p className="text-muted-foreground">
                    See how your chatbot looks in action
                  </p>
                </div>

                <div className="aspect-video bg-gradient-to-br from-background to-muted rounded-xl overflow-hidden border-2 border-border shadow-2xl">
                  <iframe
                    key={previewKey}
                    src={`/widget/${id}`}
                    className="w-full h-full"
                    title="Full Preview"
                  />
                </div>

                <div className="flex justify-center gap-4">
                  <Button
                    variant="outline"
                    onClick={() => window.open(`/widget/${id}`, '_blank')}
                  >
                    <Eye className="w-4 h-4 mr-2" />
                    Open in New Tab
                  </Button>
                  <Button
                    onClick={() => setPreviewKey(prev => prev + 1)}
                  >
                    <RefreshCw className="w-4 h-4 mr-2" />
                    Refresh Preview
                  </Button>
                </div>
              </div>
            </Card>
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
}
