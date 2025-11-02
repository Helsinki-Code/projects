import { useState, useEffect } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { ArrowLeft, Bot, Lock } from "lucide-react";
import logo from "@/assets/amrobot-logo.png";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs";
import { CalendarIntegration } from "@/components/CalendarIntegration";
import { AgentToolsConfig } from "@/components/AgentToolsConfig";

export default function BotCreate() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [systemPrompt, setSystemPrompt] = useState(
    "You are a helpful AI assistant. Answer questions clearly and concisely."
  );
  const [model, setModel] = useState("google/gemini-2.5-flash");
  const [websiteUrl, setWebsiteUrl] = useState("");
  const [hasSubscription, setHasSubscription] = useState(false);
  const [checkingSubscription, setCheckingSubscription] = useState(true);
  const [calendarConfig, setCalendarConfig] = useState<any>(null);
  const [ownerEmail, setOwnerEmail] = useState("");

  useEffect(() => {
    checkSubscription();
    loadOwnerEmail();
    if (id && id !== "new") {
      fetchBot();
    }
  }, [id]);

  const loadOwnerEmail = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (user?.email) {
      setOwnerEmail(user.email);
    }
  };

  const checkSubscription = async () => {
    try {
      const { data, error } = await supabase.functions.invoke("check-subscription");
      if (error) throw error;
      setHasSubscription(data?.subscribed || false);
      if (!data?.subscribed) {
        toast({
          variant: "destructive",
          title: "Subscription Required",
          description: "You need an active subscription to manage bots",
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

  const fetchBot = async () => {
    try {
      const { data, error } = await supabase
        .from("chatbots")
        .select("*")
        .eq("id", id)
        .single();

      if (error) throw error;
      if (data) {
        setName(data.name);
        setDescription(data.description || "");
        setSystemPrompt(data.system_prompt);
        setModel(data.model);
        setWebsiteUrl(data.website_url || "");
        setCalendarConfig(data.calendar_integration);
        setOwnerEmail(data.owner_email || "");
      }
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Error loading bot",
        description: error.message,
      });
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Not authenticated");

      if (id && id !== "new") {
        const { error } = await supabase
          .from("chatbots")
          .update({
            name,
            description,
            system_prompt: systemPrompt,
            model,
            website_url: websiteUrl,
            calendar_integration: calendarConfig,
            owner_email: ownerEmail,
          })
          .eq("id", id);

        if (error) throw error;
        toast({ title: "Bot updated successfully!" });
        navigate("/dashboard");
      } else {
        const { data, error } = await supabase
          .from("chatbots")
          .insert({
            user_id: user.id,
            name,
            description,
            system_prompt: systemPrompt,
            model,
            website_url: websiteUrl,
            calendar_integration: calendarConfig,
            owner_email: ownerEmail,
          })
          .select()
          .single();

        if (error) throw error;
        toast({ title: "Bot created successfully!" });
        navigate("/dashboard");
      }
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Error",
        description: error.message,
      });
    } finally {
      setLoading(false);
    }
  };

  const handleCalendarUpdate = (config: any) => {
    setCalendarConfig(config);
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
            You need an active subscription to access this feature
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
        <div className="container mx-auto px-4 py-4 flex items-center gap-4">
          <img src={logo} alt="AmroBot Logo" className="w-8 h-8" />
          <Button variant="ghost" onClick={() => navigate("/dashboard")}>
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Dashboard
          </Button>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8 max-w-4xl">
        <div className="flex items-center gap-3 mb-8">
          <div className="w-14 h-14 rounded-lg bg-gradient-to-br from-primary to-accent flex items-center justify-center">
            <Bot className="w-7 h-7 text-primary-foreground" />
          </div>
          <div>
            <h1 className="text-3xl font-bold">
              {id && id !== "new" ? "Edit Bot" : "Create New Bot"}
            </h1>
            <p className="text-muted-foreground">
              Configure your AI chatbot with advanced agent features
            </p>
          </div>
        </div>

        <Tabs defaultValue="basic" className="w-full">
          <TabsList className="grid w-full grid-cols-3 mb-6">
            <TabsTrigger value="basic">Basic Settings</TabsTrigger>
            <TabsTrigger value="agents">AI Agents</TabsTrigger>
            <TabsTrigger value="calendar">Calendar Booking</TabsTrigger>
          </TabsList>

          <TabsContent value="basic">
            <Card className="p-8">
              <form onSubmit={handleSubmit} className="space-y-6">
                <div>
                  <Label htmlFor="name">Bot Name *</Label>
                  <Input
                    id="name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    required
                    placeholder="Customer Support Bot"
                  />
                </div>

                <div>
                  <Label htmlFor="description">Description</Label>
                  <Textarea
                    id="description"
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="A brief description of what this bot does"
                    rows={3}
                  />
                </div>

                <div>
                  <Label htmlFor="model">AI Model</Label>
                  <Select value={model} onValueChange={setModel}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="google/gemini-2.5-flash">
                        Gemini 2.5 Flash (Fast & Balanced)
                      </SelectItem>
                      <SelectItem value="google/gemini-2.5-pro">
                        Gemini 2.5 Pro (Most Capable)
                      </SelectItem>
                      <SelectItem value="google/gemini-2.5-flash-lite">
                        Gemini 2.5 Flash Lite (Fastest)
                      </SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label htmlFor="websiteUrl">Website URL (Optional)</Label>
                  <Input
                    id="websiteUrl"
                    type="url"
                    value={websiteUrl}
                    onChange={(e) => setWebsiteUrl(e.target.value)}
                    placeholder="https://example.com"
                  />
                  <p className="text-sm text-muted-foreground mt-1">
                    Add your website to automatically scrape and index content
                  </p>
                </div>

                <div>
                  <Label htmlFor="ownerEmail">Support Email *</Label>
                  <Input
                    id="ownerEmail"
                    type="email"
                    value={ownerEmail}
                    onChange={(e) => setOwnerEmail(e.target.value)}
                    required
                    placeholder="support@yourcompany.com"
                  />
                  <p className="text-sm text-muted-foreground mt-1">
                    Tickets and appointment notifications will be sent here
                  </p>
                </div>

                <div>
                  <Label htmlFor="systemPrompt">System Prompt *</Label>
                  <Textarea
                    id="systemPrompt"
                    value={systemPrompt}
                    onChange={(e) => setSystemPrompt(e.target.value)}
                    required
                    placeholder="Define how your bot should behave..."
                    rows={6}
                  />
                  <p className="text-sm text-muted-foreground mt-1">
                    This prompt defines your bot's personality and behavior
                  </p>
                </div>

                <div className="flex gap-3">
                  <Button
                    type="submit"
                    variant="hero"
                    size="lg"
                    disabled={loading}
                    className="flex-1"
                  >
                    {loading ? "Saving..." : id && id !== "new" ? "Update Bot" : "Create Bot"}
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="lg"
                    onClick={() => navigate("/dashboard")}
                  >
                    Cancel
                  </Button>
                </div>
              </form>
            </Card>
          </TabsContent>

          <TabsContent value="agents">
            <AgentToolsConfig chatbotId={id && id !== "new" ? id : undefined} onUpdate={(tools) => {
              console.log("Agent tools updated:", tools);
            }} />
          </TabsContent>

          <TabsContent value="calendar">
            <CalendarIntegration
              chatbotId={id && id !== "new" ? id : undefined}
              calendarConfig={calendarConfig}
              onUpdate={handleCalendarUpdate}
            />
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
}
