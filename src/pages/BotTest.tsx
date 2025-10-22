import { useState, useEffect, useRef } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import {
  ArrowLeft, Send, Bot, User, Lock, Sparkles, Zap, Activity,
  MessageSquare, Brain, Monitor, Cpu, Network, Stars, Rocket
} from "lucide-react";
import logo from "@/assets/amrobot-logo.png";

type Message = {
  role: "user" | "assistant";
  content: string;
  timestamp: Date;
};

export default function BotTest() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [botName, setBotName] = useState("");
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const [hasSubscription, setHasSubscription] = useState(false);
  const [checkingSubscription, setCheckingSubscription] = useState(true);
  const [isTyping, setIsTyping] = useState(false);
  const [messageCount, setMessageCount] = useState(0);

  useEffect(() => {
    checkSubscription();
    fetchBot();
    addWelcomeMessage();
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
          description: "You need an active subscription to test bots",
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

  const addWelcomeMessage = () => {
    setTimeout(() => {
      setMessages([{
        role: "assistant",
        content: "👋 Hello! I'm your AI assistant. I'm ready to help you with any questions you have. What would you like to know?",
        timestamp: new Date()
      }]);
    }, 1000);
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const fetchBot = async () => {
    try {
      const { data, error } = await supabase
        .from("chatbots")
        .select("name, description")
        .eq("id", id)
        .single();

      if (error) throw error;
      setBotName(data.name);
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Error",
        description: error.message,
      });
    }
  };

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  const sendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || loading) return;

    const userMessage: Message = {
      role: "user",
      content: input,
      timestamp: new Date()
    };
    setMessages((prev) => [...prev, userMessage]);
    setInput("");
    setLoading(true);
    setIsTyping(true);
    setMessageCount(prev => prev + 1);

    try {
      const CHAT_URL = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/chat`;

      const resp = await fetch(CHAT_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}`,
        },
        body: JSON.stringify({
          messages: [...messages, userMessage].map(m => ({
            role: m.role,
            content: m.content
          })),
          chatbotId: id,
        }),
      });

      if (!resp.ok) {
        if (resp.status === 402) {
          throw new Error("AI credits exhausted. Please add credits to continue.");
        }
        if (resp.status === 429) {
          throw new Error("Rate limit exceeded. Please try again later.");
        }
        throw new Error("Failed to get response");
      }

      if (!resp.body) {
        throw new Error("Failed to get response");
      }

      const reader = resp.body.getReader();
      const decoder = new TextDecoder();
      let assistantContent = "";
      let textBuffer = "";
      let streamDone = false;

      // Add typing indicator
      setMessages((prev) => [...prev, {
        role: "assistant",
        content: "",
        timestamp: new Date()
      }]);

      const upsertAssistant = (chunk: string) => {
        assistantContent += chunk;
        setMessages((prev) => {
          const newMessages = [...prev];
          const lastIndex = newMessages.length - 1;
          if (newMessages[lastIndex]?.role === "assistant") {
            newMessages[lastIndex] = {
              ...newMessages[lastIndex],
              content: assistantContent
            };
          }
          return newMessages;
        });
      };

      while (!streamDone) {
        const { done, value } = await reader.read();
        if (done) break;
        textBuffer += decoder.decode(value, { stream: true });

        let newlineIndex: number;
        while ((newlineIndex = textBuffer.indexOf("\n")) !== -1) {
          let line = textBuffer.slice(0, newlineIndex);
          textBuffer = textBuffer.slice(newlineIndex + 1);

          if (line.endsWith("\r")) line = line.slice(0, -1);
          if (line.startsWith(":") || line.trim() === "") continue;
          if (!line.startsWith("data: ")) continue;

          const jsonStr = line.slice(6).trim();
          if (jsonStr === "[DONE]") {
            streamDone = true;
            break;
          }

          try {
            const parsed = JSON.parse(jsonStr);
            const content = parsed.choices?.[0]?.delta?.content;
            if (content) upsertAssistant(content);
          } catch {
            textBuffer = line + "\n" + textBuffer;
            break;
          }
        }
      }
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Error",
        description: error.message || "Failed to send message",
      });
      // Remove the empty assistant message on error
      setMessages((prev) => prev.slice(0, -1));
    } finally {
      setLoading(false);
      setIsTyping(false);
    }
  };

  if (checkingSubscription) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-900 via-black to-cyan-900 flex items-center justify-center">
        <div className="text-center">
          <div className="relative w-20 h-20 mx-auto mb-6">
            <div className="w-20 h-20 border-4 border-cyan-400/30 rounded-full animate-spin" />
            <div className="absolute inset-2 border-4 border-cyan-400 border-t-transparent rounded-full animate-spin" style={{ animationDirection: 'reverse', animationDuration: '1.5s' }} />
            <div className="absolute inset-0 flex items-center justify-center">
              <Sparkles className="w-8 h-8 text-cyan-400 animate-pulse" />
            </div>
          </div>
          <p className="text-cyan-400 font-medium text-lg">Initializing AI Testing Environment...</p>
          <div className="flex justify-center gap-1 mt-4">
            <div className="w-2 h-2 bg-cyan-400 rounded-full animate-bounce" />
            <div className="w-2 h-2 bg-cyan-400 rounded-full animate-bounce" style={{ animationDelay: '0.1s' }} />
            <div className="w-2 h-2 bg-cyan-400 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }} />
          </div>
        </div>
      </div>
    );
  }

  if (!hasSubscription) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-900 via-black to-cyan-900 flex items-center justify-center p-4">
        <Card className="p-12 max-w-md text-center bg-gray-900/90 border-cyan-400/30 backdrop-blur-xl shadow-2xl shadow-cyan-400/20">
          <div className="relative mb-8">
            <div className="w-24 h-24 mx-auto rounded-full bg-gradient-to-br from-cyan-400 via-cyan-500 to-blue-500 p-6 shadow-lg shadow-cyan-400/30">
              <Lock className="w-12 h-12 text-white" />
            </div>
            <div className="absolute inset-0 rounded-full border-4 border-cyan-400/50 animate-ping" />
          </div>
          <h2 className="text-3xl font-bold mb-4 text-white">Access Restricted</h2>
          <p className="text-cyan-300 mb-8 text-lg">
            Premium subscription required to access AI bot testing
          </p>
          <Button
            onClick={() => navigate("/dashboard")}
            className="bg-gradient-to-r from-cyan-400 to-blue-500 hover:from-cyan-300 hover:to-blue-400 text-white font-semibold px-8 py-3 rounded-xl shadow-lg shadow-cyan-400/30 transition-all duration-300"
          >
            <ArrowLeft className="w-5 h-5 mr-2" />
            Back to Dashboard
          </Button>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-black to-cyan-900 flex flex-col">
      {/* Animated Background Effect */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute inset-0">
          {[...Array(20)].map((_, i) => (
            <div
              key={i}
              className="absolute w-1 h-1 bg-cyan-400/30 rounded-full animate-pulse"
              style={{
                left: `${Math.random() * 100}%`,
                top: `${Math.random() * 100}%`,
                animationDelay: `${Math.random() * 3}s`,
                animationDuration: `${2 + Math.random() * 2}s`,
              }}
            />
          ))}
        </div>
      </div>

      {/* Header */}
      <header className="relative border-b border-cyan-400/30 bg-gray-900/80 backdrop-blur-xl shadow-lg shadow-cyan-400/10">
        <div className="container mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-6">
              <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-cyan-400 to-blue-500 flex items-center justify-center shadow-lg shadow-cyan-400/30">
                <img src={logo} alt="AmroBot Logo" className="w-8 h-8" />
              </div>
              <Button
                variant="ghost"
                onClick={() => navigate("/dashboard")}
                className="text-cyan-400 hover:text-white hover:bg-cyan-400/20 transition-all duration-300 font-medium"
              >
                <ArrowLeft className="w-5 h-5 mr-2" />
                Dashboard
              </Button>
            </div>

            <div className="text-center">
              <h1 className="text-2xl font-bold bg-gradient-to-r from-cyan-400 via-blue-400 to-cyan-300 bg-clip-text text-transparent">
                AI Bot Testing Lab
              </h1>
              <p className="text-cyan-400/80 text-sm mt-1 flex items-center justify-center gap-2">
                <Brain className="w-4 h-4" />
                {botName || 'Loading...'}
              </p>
            </div>

            <div className="flex items-center gap-4">
              <div className="px-4 py-2 rounded-full bg-cyan-400/10 border border-cyan-400/30 flex items-center gap-2">
                <Activity className="w-4 h-4 text-cyan-400" />
                <span className="text-cyan-400 text-sm font-medium">{messageCount} messages</span>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Main Chat Interface */}
      <main className="flex-1 container mx-auto px-6 py-8 max-w-6xl flex flex-col">
        <Card className="flex-1 flex flex-col overflow-hidden bg-gray-900/50 border-cyan-400/30 backdrop-blur-xl shadow-2xl shadow-cyan-400/20">
          {/* Chat Header */}
          <div className="border-b border-cyan-400/30 p-6 bg-gradient-to-r from-cyan-400/10 via-transparent to-blue-400/10">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-gradient-to-br from-cyan-400 to-blue-500 flex items-center justify-center shadow-lg">
                  <Bot className="w-6 h-6 text-white" />
                </div>
                <div>
                  <h3 className="font-bold text-white">{botName}</h3>
                  <div className="flex items-center gap-2 text-sm text-cyan-400">
                    <div className="w-2 h-2 bg-green-400 rounded-full animate-pulse" />
                    Online & Ready
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-4">
                <div className="px-3 py-1.5 rounded-full bg-cyan-400/20 border border-cyan-400/30">
                  <span className="text-cyan-400 text-xs font-medium">LIVE TEST</span>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setMessages([]);
                    setMessageCount(0);
                    addWelcomeMessage();
                  }}
                  className="text-cyan-400 hover:text-white hover:bg-cyan-400/20"
                >
                  <Rocket className="w-4 h-4 mr-2" />
                  Reset
                </Button>
              </div>
            </div>
          </div>

          {/* Messages Area */}
          <div className="flex-1 overflow-y-auto p-6 space-y-6 custom-scrollbar">
            {messages.length === 0 && (
              <div className="text-center py-16">
                <div className="relative mb-8">
                  <div className="w-20 h-20 mx-auto rounded-full bg-gradient-to-br from-cyan-400 to-blue-500 flex items-center justify-center shadow-2xl shadow-cyan-400/30">
                    <MessageSquare className="w-10 h-10 text-white" />
                  </div>
                  <div className="absolute inset-0 rounded-full border-4 border-cyan-400/30 animate-ping" />
                </div>
                <h3 className="text-2xl font-bold text-white mb-4">Start Testing Your AI Bot</h3>
                <p className="text-cyan-400/80 text-lg max-w-md mx-auto">
                  Begin a conversation to test your bot's responses and capabilities
                </p>
              </div>
            )}

            {messages.map((msg, idx) => (
              <div
                key={idx}
                className={`flex gap-4 ${
                  msg.role === "user" ? "justify-end" : "justify-start"
                } animate-fade-in`}
                style={{ animationDelay: `${idx * 0.1}s` }}
              >
                {msg.role === "assistant" && (
                  <div className="w-10 h-10 rounded-full bg-gradient-to-br from-cyan-400 to-blue-500 flex items-center justify-center flex-shrink-0 shadow-lg shadow-cyan-400/30">
                    <Bot className="w-6 h-6 text-white" />
                  </div>
                )}

                <div
                  className={`max-w-[75%] rounded-2xl px-6 py-4 shadow-lg ${
                    msg.role === "user"
                      ? "bg-gradient-to-br from-cyan-400 to-blue-500 text-white shadow-cyan-400/30"
                      : "bg-gray-800/80 text-cyan-100 border border-cyan-400/20 shadow-gray-900/50"
                  }`}
                >
                  <p className="whitespace-pre-wrap break-words leading-relaxed">{msg.content}</p>
                  <div className={`text-xs mt-2 opacity-70 ${
                    msg.role === "user" ? "text-cyan-100" : "text-cyan-400"
                  }`}>
                    {msg.timestamp.toLocaleTimeString()}
                  </div>
                </div>

                {msg.role === "user" && (
                  <div className="w-10 h-10 rounded-full bg-gradient-to-br from-gray-600 to-gray-700 flex items-center justify-center flex-shrink-0 border-2 border-cyan-400/30 shadow-lg">
                    <User className="w-6 h-6 text-cyan-400" />
                  </div>
                )}
              </div>
            ))}

            {/* Typing Indicator */}
            {isTyping && (
              <div className="flex gap-4 justify-start animate-fade-in">
                <div className="w-10 h-10 rounded-full bg-gradient-to-br from-cyan-400 to-blue-500 flex items-center justify-center flex-shrink-0 shadow-lg shadow-cyan-400/30">
                  <Bot className="w-6 h-6 text-white" />
                </div>
                <div className="bg-gray-800/80 border border-cyan-400/20 rounded-2xl px-6 py-4 shadow-lg">
                  <div className="flex items-center gap-2">
                    <div className="flex gap-1">
                      <div className="w-2 h-2 bg-cyan-400 rounded-full animate-bounce" />
                      <div className="w-2 h-2 bg-cyan-400 rounded-full animate-bounce" style={{ animationDelay: '0.1s' }} />
                      <div className="w-2 h-2 bg-cyan-400 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }} />
                    </div>
                    <span className="text-cyan-400 text-sm ml-2">AI is thinking...</span>
                  </div>
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* Input Form */}
          <form onSubmit={sendMessage} className="border-t border-cyan-400/30 p-6 bg-gradient-to-r from-gray-900/50 via-gray-900/80 to-gray-900/50">
            <div className="flex gap-4 items-end max-w-4xl mx-auto">
              <div className="flex-1 relative">
                <Input
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder="Type your message to test the AI bot..."
                  disabled={loading}
                  className="h-14 text-lg bg-gray-800/80 border-cyan-400/30 text-white placeholder:text-cyan-400/60 focus:border-cyan-400 focus:ring-cyan-400/30 rounded-xl shadow-lg pr-24"
                />
                <div className="absolute right-4 top-1/2 -translate-y-1/2 flex items-center gap-2">
                  {loading && <Cpu className="w-5 h-5 text-cyan-400 animate-spin" />}
                  <span className="text-xs text-cyan-400/60">{input.length}/500</span>
                </div>
              </div>

              <Button
                type="submit"
                disabled={loading || !input.trim()}
                className={`h-14 px-8 rounded-xl font-semibold transition-all duration-300 shadow-lg ${
                  loading || !input.trim()
                    ? 'bg-gray-700 text-gray-400 shadow-none'
                    : 'bg-gradient-to-r from-cyan-400 to-blue-500 hover:from-cyan-300 hover:to-blue-400 text-white shadow-cyan-400/30 hover:shadow-cyan-400/50 hover:scale-105'
                }`}
              >
                {loading ? (
                  <>
                    <Network className="w-5 h-5 mr-2 animate-spin" />
                    Sending
                  </>
                ) : (
                  <>
                    <Send className="w-5 h-5 mr-2" />
                    Send
                  </>
                )}
              </Button>
            </div>
          </form>
        </Card>
      </main>

      <style>{`
        .custom-scrollbar::-webkit-scrollbar {
          width: 8px;
        }
        .custom-scrollbar::-webkit-scrollbar-track {
          background: rgba(0, 0, 0, 0.3);
          border-radius: 4px;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb {
          background: rgba(34, 211, 238, 0.4);
          border-radius: 4px;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover {
          background: rgba(34, 211, 238, 0.6);
        }

        @keyframes fade-in {
          from { opacity: 0; transform: translateY(10px); }
          to { opacity: 1; transform: translateY(0); }
        }

        .animate-fade-in {
          animation: fade-in 0.3s ease-out forwards;
        }
      `}</style>
    </div>
  );
}