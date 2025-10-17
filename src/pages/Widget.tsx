import { useState, useEffect, useRef } from "react";
import { useParams } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { Bot, Send, User, X, Minimize2 } from "lucide-react";

type Message = {
  role: "user" | "assistant";
  content: string;
};

export default function Widget() {
  const { id } = useParams();
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const [settings, setSettings] = useState<any>(null);
  const [conversationId, setConversationId] = useState<string>("");
  const [sessionId] = useState(() => `session_${Date.now()}_${Math.random()}`);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fetchSettings();
    trackEvent("widget_loaded");
  }, [id]);

  useEffect(() => {
    if (isOpen && messages.length === 0 && settings?.welcome_message) {
      setMessages([{ role: "assistant", content: settings.welcome_message }]);
    }
  }, [isOpen, settings]);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const fetchSettings = async () => {
    try {
      const { data, error } = await supabase
        .from("chatbot_settings")
        .select("*")
        .eq("chatbot_id", id)
        .single();

      if (!error && data) {
        setSettings(data);
      } else {
        // Use defaults if no settings
        setSettings({
          theme_color: "#3b82f6",
          position: "bottom-right",
          welcome_message: "Hi! How can I help you today?",
          placeholder_text: "Type your message...",
          bot_name_display: "AI Assistant",
          show_branding: true,
        });
      }
    } catch (error) {
      console.error("Error fetching settings:", error);
    }
  };

  const trackEvent = async (eventType: string, metadata = {}) => {
    try {
      const TRACK_URL = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/track-event`;
      
      await fetch(TRACK_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          chatbotId: id,
          eventType,
          sessionId,
          metadata,
        }),
      });
    } catch (error) {
      console.error("Error tracking event:", error);
    }
  };

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  const handleOpen = () => {
    setIsOpen(true);
    trackEvent("chat_opened");
  };

  const handleClose = () => {
    setIsOpen(false);
    trackEvent("chat_closed");
  };

  const sendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || loading) return;

    const userMessage: Message = { role: "user", content: input };
    setMessages((prev) => [...prev, userMessage]);
    setInput("");
    setLoading(true);

    trackEvent("message_sent", { message_length: input.length });

    // Create or use existing conversation
    if (!conversationId) {
      const { data: conv } = await supabase
        .from("conversations")
        .insert({
          chatbot_id: id,
          session_id: sessionId,
        })
        .select()
        .single();
      
      if (conv) {
        setConversationId(conv.id);
        await supabase.from("messages").insert({
          conversation_id: conv.id,
          role: "user",
          content: input,
        });
      }
    } else {
      await supabase.from("messages").insert({
        conversation_id: conversationId,
        role: "user",
        content: input,
      });
    }

    try {
      const CHAT_URL = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/chat`;

      const resp = await fetch(CHAT_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}`,
        },
        body: JSON.stringify({
          messages: [...messages, userMessage],
          chatbotId: id,
          conversationId,
        }),
      });

      if (!resp.ok) {
        if (resp.status === 402) {
          throw new Error("AI credits exhausted. Please contact the site owner.");
        }
        if (resp.status === 429) {
          throw new Error("Too many requests. Please try again later.");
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

      const upsertAssistant = (chunk: string) => {
        assistantContent += chunk;
        setMessages((prev) => {
          const last = prev[prev.length - 1];
          if (last?.role === "assistant") {
            return prev.map((m, i) =>
              i === prev.length - 1 ? { ...m, content: assistantContent } : m
            );
          }
          return [...prev, { role: "assistant", content: assistantContent }];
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

      // Save assistant message to DB
      if (conversationId && assistantContent) {
        await supabase.from("messages").insert({
          conversation_id: conversationId,
          role: "assistant",
          content: assistantContent,
        });
      }

      trackEvent("message_received", { response_length: assistantContent.length });
    } catch (error: any) {
      console.error("Error:", error);
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content: "Sorry, I encountered an error. Please try again.",
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  if (!settings) return null;

  const positionClasses = {
    "bottom-right": "bottom-4 right-4",
    "bottom-left": "bottom-4 left-4",
    "top-right": "top-4 right-4",
    "top-left": "top-4 left-4",
  };

  return (
    <div className={`fixed ${positionClasses[settings.position as keyof typeof positionClasses]} z-50`}>
      {!isOpen ? (
        <Button
          onClick={handleOpen}
          size="lg"
          className="w-16 h-16 rounded-full shadow-lg"
          style={{ backgroundColor: settings.theme_color }}
        >
          <Bot className="w-8 h-8 text-white" />
        </Button>
      ) : (
        <Card className="w-96 h-[600px] flex flex-col shadow-2xl">
          {/* Header */}
          <div
            className="p-4 flex items-center justify-between text-white rounded-t-lg"
            style={{ backgroundColor: settings.theme_color }}
          >
            <div className="flex items-center gap-2">
              {settings.avatar_url ? (
                <img
                  src={settings.avatar_url}
                  alt="Bot"
                  className="w-10 h-10 rounded-full"
                />
              ) : (
                <div className="w-10 h-10 rounded-full bg-white/20 flex items-center justify-center">
                  <Bot className="w-6 h-6" />
                </div>
              )}
              <span className="font-semibold">{settings.bot_name_display}</span>
            </div>
            <div className="flex gap-2">
              <Button
                variant="ghost"
                size="icon"
                className="text-white hover:bg-white/20"
                onClick={handleClose}
              >
                <Minimize2 className="w-4 h-4" />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                className="text-white hover:bg-white/20"
                onClick={handleClose}
              >
                <X className="w-4 h-4" />
              </Button>
            </div>
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-gray-50">
            {messages.map((msg, idx) => (
              <div
                key={idx}
                className={`flex gap-2 ${
                  msg.role === "user" ? "justify-end" : "justify-start"
                }`}
              >
                {msg.role === "assistant" && (
                  <div
                    className="w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0"
                    style={{ backgroundColor: settings.theme_color }}
                  >
                    <Bot className="w-5 h-5 text-white" />
                  </div>
                )}
                <div
                  className={`max-w-[75%] rounded-2xl px-4 py-2 ${
                    msg.role === "user"
                      ? "text-white"
                      : "bg-white text-gray-800"
                  }`}
                  style={
                    msg.role === "user"
                      ? { backgroundColor: settings.theme_color }
                      : {}
                  }
                >
                  <p className="text-sm whitespace-pre-wrap break-words">{msg.content}</p>
                </div>
                {msg.role === "user" && (
                  <div className="w-8 h-8 rounded-full bg-gray-300 flex items-center justify-center flex-shrink-0">
                    <User className="w-5 h-5 text-gray-600" />
                  </div>
                )}
              </div>
            ))}
            <div ref={messagesEndRef} />
          </div>

          {/* Branding */}
          {settings.show_branding && (
            <div className="px-4 py-2 text-center border-t bg-white">
              <a
                href={window.location.origin}
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs text-gray-500 hover:text-gray-700"
              >
                built using <span className="font-semibold text-blue-600">AmroBOT</span>
              </a>
            </div>
          )}

          {/* Input */}
          <form onSubmit={sendMessage} className="border-t p-4 bg-white rounded-b-lg">
            <div className="flex gap-2">
              <Input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder={settings.placeholder_text}
                disabled={loading}
                className="flex-1"
              />
              <Button
                type="submit"
                size="icon"
                disabled={loading || !input.trim()}
                style={{ backgroundColor: settings.theme_color }}
              >
                <Send className="w-4 h-4 text-white" />
              </Button>
            </div>
          </form>
        </Card>
      )}
    </div>
  );
}