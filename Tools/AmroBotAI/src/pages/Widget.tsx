import { useState, useEffect, useRef } from "react";
import { useParams } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { Bot, Send, User, X, Minimize2, Ticket, Calendar } from "lucide-react";
import LiveChatWidget from "@/components/LiveChatWidget";
import TicketForm from "@/components/TicketForm";

type Message = {
  role: "user" | "assistant";
  content: string;
  timestamp?: Date;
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
  const [isTyping, setIsTyping] = useState(false);
  const [sessionStartTime] = useState(Date.now());
  const [chatOpenTime, setChatOpenTime] = useState<number | null>(null);
  const [lastMessageTime, setLastMessageTime] = useState<number | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Live chat state
  const [liveChatMode, setLiveChatMode] = useState(false);
  const [liveChatSessionId, setLiveChatSessionId] = useState<string | null>(null);

  // Ticket mode state
  const [ticketMode, setTicketMode] = useState(false);

  useEffect(() => {
    fetchSettings();
    const loadStartTime = performance.now();
    trackEvent("widget_loaded", {
      load_time: loadStartTime,
      page_url: window.location.href,
      viewport: { width: window.innerWidth, height: window.innerHeight },
      referrer: document.referrer,
    });
  }, [id]);

  useEffect(() => {
    if (isOpen && messages.length === 0 && settings?.welcome_message) {
      setTimeout(() => {
        setMessages([{ 
          role: "assistant", 
          content: settings.welcome_message,
          timestamp: new Date()
        }]);
      }, 300);
    }
  }, [isOpen, settings]);

  useEffect(() => {
    scrollToBottom();
  }, [messages, isTyping]);

  // Check for live chat handoff using Realtime (no polling!)
  useEffect(() => {
    console.log('🔍 Handoff listener check - conversationId:', conversationId, 'liveChatMode:', liveChatMode);

    if (!conversationId || liveChatMode) {
      console.log('⏭️ Skipping handoff listener setup');
      return;
    }

    let subscription: any = null;
    let sessionCheckTimeout: NodeJS.Timeout | null = null;

    const setupHandoffListener = async () => {
      try {
        console.log('🔎 Checking for existing live chat session...');

        // First, check if session already exists
        const { data, error } = await supabase
          .from('live_chat_sessions')
          .select('id, session_status, conversation_id')
          .eq('conversation_id', conversationId)
          .eq('chatbot_id', id)
          .order('created_at', { ascending: false })
          .limit(1)
          .maybeSingle();

        console.log('📊 Session query result:', { data, error, conversationId, chatbotId: id });

        if (data && data.session_status !== 'ended') {
          console.log('✅ HANDOFF DETECTED! Switching to live chat mode:', data.id);
          setLiveChatMode(true);
          setLiveChatSessionId(data.id);
          return;
        } else {
          console.log('❌ No active session found');
        }

        // Subscribe to realtime changes for this conversation
        subscription = supabase
          .channel(`handoff-listener-${conversationId}`)
          .on(
            'postgres_changes',
            {
              event: 'INSERT',
              schema: 'public',
              table: 'live_chat_sessions',
              filter: `conversation_id=eq.${conversationId}`,
            },
            (payload: any) => {
              const newSession = payload.new;
              if (newSession.chatbot_id === id && newSession.session_status !== 'ended') {
                console.log('✨ Realtime handoff detected! Session:', newSession.id);
                setLiveChatMode(true);
                setLiveChatSessionId(newSession.id);
                if (subscription) {
                  subscription.unsubscribe();
                }
              }
            }
          )
          .subscribe();

      } catch (error) {
        console.error('Error setting up handoff listener:', error);
      }
    };

    setupHandoffListener();

    return () => {
      if (subscription) {
        subscription.unsubscribe();
      }
      if (sessionCheckTimeout) {
        clearTimeout(sessionCheckTimeout);
      }
    };
  }, [conversationId, id, liveChatMode]);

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

  const trackEvent = async (eventType: string, metadata = {}, durationMs?: number) => {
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
          durationMs,
          pageUrl: window.location.href,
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
    const openTime = Date.now();
    setChatOpenTime(openTime);
    trackEvent("chat_opened", {
      time_on_page: openTime - sessionStartTime,
    });
  };

  const handleClose = () => {
    setIsOpen(false);
    if (chatOpenTime) {
      trackEvent("session_ended", {
        message_count: messages.length,
      }, Date.now() - chatOpenTime);
    }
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

    const messageSentTime = Date.now();
    const isFirstMessage = messages.filter(m => m.role === 'user').length === 0;
    
    trackEvent(isFirstMessage ? "first_message" : "message_sent", { 
      message_length: input.length,
      time_to_send: chatOpenTime ? messageSentTime - chatOpenTime : 0,
    });

    // Create or use existing conversation
    let currentConversationId = conversationId;

    if (!currentConversationId) {
      const { data: conv } = await supabase
        .from("conversations")
        .insert({
          chatbot_id: id,
          session_id: sessionId,
        })
        .select()
        .single();

      if (conv) {
        currentConversationId = conv.id;
        setConversationId(conv.id);
        await supabase.from("messages").insert({
          conversation_id: conv.id,
          role: "user",
          content: input,
        });
      }
    } else {
      await supabase.from("messages").insert({
        conversation_id: currentConversationId,
        role: "user",
        content: input,
      });
    }

    try {
      const CHAT_URL = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/chat`;

      console.log('📤 Sending to chat function:', {
        conversationId: currentConversationId,
        messagesCount: messages.length + 1,
        chatbotId: id
      });

      const resp = await fetch(CHAT_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}`,
        },
        body: JSON.stringify({
          messages: [...messages, userMessage],
          chatbotId: id,
          conversationId: currentConversationId,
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
          return [...prev, { 
            role: "assistant", 
            content: assistantContent,
            timestamp: new Date()
          }];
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
            if (content) {
              setIsTyping(false);
              upsertAssistant(content);
            }
          } catch {
            textBuffer = line + "\n" + textBuffer;
            break;
          }
        }
      }

      // Save assistant message to DB
      if (currentConversationId && assistantContent) {
        await supabase.from("messages").insert({
          conversation_id: currentConversationId,
          role: "assistant",
          content: assistantContent,
        });
      }

      const responseTime = Date.now() - messageSentTime;
      trackEvent("bot_response_time", { 
        response_length: assistantContent.length 
      }, responseTime);
    } catch (error: any) {
      console.error("Error:", error);
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content: "Sorry, I encountered an error. Please try again.",
          timestamp: new Date()
        },
      ]);
    } finally {
      setLoading(false);
      setIsTyping(false);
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
    <div className={`fixed ${positionClasses[settings.position as keyof typeof positionClasses]} z-[9999]`}>
      {!isOpen ? (
        <Button
          onClick={handleOpen}
          size="lg"
          className="w-16 h-16 rounded-full shadow-2xl transition-all duration-300 hover:scale-110 animate-pulse hover:animate-none"
          style={{ 
            backgroundColor: settings.theme_color,
            boxShadow: `0 8px 32px ${settings.theme_color}40`
          }}
        >
          <Bot className="w-8 h-8 text-white" />
        </Button>
      ) : (
        <Card className="w-[400px] h-[650px] flex flex-col shadow-2xl backdrop-blur-xl bg-background/95 border-border/50 animate-in slide-in-from-bottom-8 duration-300">
          {/* Header with glassmorphism */}
          <div
            className="p-4 flex items-center justify-between text-white rounded-t-xl relative overflow-hidden"
            style={{ 
              background: `linear-gradient(135deg, ${settings.theme_color} 0%, ${settings.theme_color}dd 100%)`,
            }}
          >
            <div className="absolute inset-0 bg-white/10 backdrop-blur-sm"></div>
            <div className="flex items-center gap-3 relative z-10">
              {settings.avatar_url ? (
                <img
                  src={settings.avatar_url}
                  alt="Bot"
                  className="w-12 h-12 rounded-full border-2 border-white/30 shadow-lg"
                />
              ) : (
                <div className="w-12 h-12 rounded-full bg-white/20 backdrop-blur-sm flex items-center justify-center border-2 border-white/30 shadow-lg">
                  <Bot className="w-7 h-7" />
                </div>
              )}
              <div>
                <span className="font-semibold text-lg">{settings.bot_name_display}</span>
                <div className="flex items-center gap-1.5">
                  <div className="w-2 h-2 rounded-full bg-green-400 animate-pulse shadow-lg shadow-green-400/50"></div>
                  <span className="text-xs text-white/90">Online</span>
                </div>
              </div>
            </div>
            <div className="flex gap-1 relative z-10">
              <Button
                variant="ghost"
                size="icon"
                className="text-white hover:bg-white/20 transition-all duration-200"
                onClick={handleClose}
              >
                <Minimize2 className="w-4 h-4" />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                className="text-white hover:bg-white/20 transition-all duration-200"
                onClick={handleClose}
              >
                <X className="w-4 h-4" />
              </Button>
            </div>
          </div>

          {/* Conditional rendering: Ticket Form, Live Chat, or AI Chat */}
          {ticketMode ? (
            <TicketForm
              chatbotId={id!}
              conversationId={conversationId}
              initialMessages={messages}
              onSuccess={() => {
                setTicketMode(false);
                setMessages([]);
              }}
              onBack={() => setTicketMode(false)}
            />
          ) : liveChatMode && liveChatSessionId ? (
            <>
              {console.log('🟢 LIVE CHAT MODE ACTIVE - AI is disabled, session:', liveChatSessionId)}
              <LiveChatWidget sessionId={liveChatSessionId} />
            </>
          ) : (
            <>
              {/* Messages with custom scrollbar */}
              <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-gradient-to-b from-muted/30 to-background scrollbar-thin scrollbar-thumb-primary/20 scrollbar-track-transparent">
                {messages.map((msg, idx) => (
              <div
                key={idx}
                className={`flex gap-3 animate-in fade-in slide-in-from-bottom-2 duration-300 ${
                  msg.role === "user" ? "justify-end" : "justify-start"
                }`}
                style={{ animationDelay: `${idx * 50}ms` }}
              >
                {msg.role === "assistant" && (
                  <div
                    className="w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 shadow-lg"
                    style={{ 
                      background: `linear-gradient(135deg, ${settings.theme_color} 0%, ${settings.theme_color}dd 100%)`
                    }}
                  >
                    <Bot className="w-5 h-5 text-white" />
                  </div>
                )}
                <div className="flex flex-col gap-1 max-w-[75%]">
                  <div
                    className={`rounded-2xl px-4 py-3 shadow-md transition-all duration-200 hover:shadow-lg ${
                      msg.role === "user"
                        ? "text-white backdrop-blur-sm"
                        : "bg-card text-card-foreground border border-border/50"
                    }`}
                    style={
                      msg.role === "user"
                        ? { 
                            background: `linear-gradient(135deg, ${settings.theme_color} 0%, ${settings.theme_color}dd 100%)`
                          }
                        : {}
                    }
                  >
                    <p className="text-sm whitespace-pre-wrap break-words leading-relaxed">{msg.content}</p>
                  </div>
                  {msg.timestamp && (
                    <span className={`text-xs text-muted-foreground px-2 ${msg.role === "user" ? "text-right" : "text-left"}`}>
                      {msg.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  )}
                </div>
                {msg.role === "user" && (
                  <div className="w-8 h-8 rounded-full bg-gradient-to-br from-primary to-primary/70 flex items-center justify-center flex-shrink-0 shadow-lg">
                    <User className="w-5 h-5 text-primary-foreground" />
                  </div>
                )}
              </div>
            ))}
            
            {/* Typing indicator */}
            {isTyping && (
              <div className="flex gap-3 animate-in fade-in slide-in-from-bottom-2 duration-300">
                <div
                  className="w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 shadow-lg"
                  style={{ 
                    background: `linear-gradient(135deg, ${settings.theme_color} 0%, ${settings.theme_color}dd 100%)`
                  }}
                >
                  <Bot className="w-5 h-5 text-white" />
                </div>
                <div className="bg-card text-card-foreground rounded-2xl px-4 py-3 shadow-md border border-border/50">
                  <div className="flex gap-1">
                    <div className="w-2 h-2 rounded-full bg-primary animate-bounce" style={{ animationDelay: "0ms" }}></div>
                    <div className="w-2 h-2 rounded-full bg-primary animate-bounce" style={{ animationDelay: "150ms" }}></div>
                    <div className="w-2 h-2 rounded-full bg-primary animate-bounce" style={{ animationDelay: "300ms" }}></div>
                  </div>
                </div>
              </div>
            )}
            
            <div ref={messagesEndRef} />
          </div>

          {/* Branding */}
          {settings.show_branding && (
            <div className="px-4 py-2 text-center border-t border-border/50 bg-card/50 backdrop-blur-sm">
              <a
                href={window.location.origin}
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs text-muted-foreground hover:text-foreground transition-colors duration-200"
              >
                powered by <span className="font-semibold bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">AmroBOT</span>
              </a>
            </div>
          )}

          {/* Quick Action Buttons - Compact */}
          <div className="px-3 py-2 border-t border-border/50 bg-gradient-to-r from-purple-50/50 to-blue-50/50 dark:from-purple-950/20 dark:to-blue-950/20">
            <div className="flex gap-2">
              {/* Human Agent Button */}
              <Button
                onClick={() => {
                  setInput("I want to talk to a human agent");
                  setTimeout(() => {
                    const form = document.querySelector('form');
                    form?.dispatchEvent(new Event('submit', { cancelable: true, bubbles: true }));
                  }, 100);
                }}
                size="sm"
                className="flex-1 bg-gradient-to-r from-cyan-500 to-cyan-600 hover:from-cyan-600 hover:to-cyan-700 text-white text-xs font-semibold shadow-md hover:shadow-lg transition-all duration-200"
                disabled={loading}
              >
                <User className="w-3 h-3 mr-1" />
                Agent
              </Button>

              {/* Support Ticket Button */}
              <Button
                onClick={() => {
                  setTicketMode(true);
                  trackEvent("ticket_form_opened");
                }}
                size="sm"
                className="flex-1 bg-gradient-to-r from-orange-500 to-orange-600 hover:from-orange-600 hover:to-orange-700 text-white text-xs font-semibold shadow-md hover:shadow-lg transition-all duration-200"
                disabled={loading}
              >
                <Ticket className="w-3 h-3 mr-1" />
                Ticket
              </Button>

              {/* Appointment Button */}
              <Button
                onClick={() => {
                  setInput("__ACTION__:BOOK_APPOINTMENT");
                  setTimeout(() => {
                    const form = document.querySelector('form');
                    form?.dispatchEvent(new Event('submit', { cancelable: true, bubbles: true }));
                  }, 100);
                }}
                size="sm"
                className="flex-1 bg-gradient-to-r from-green-500 to-green-600 hover:from-green-600 hover:to-green-700 text-white text-xs font-semibold shadow-md hover:shadow-lg transition-all duration-200"
                disabled={loading}
              >
                <Calendar className="w-3 h-3 mr-1" />
                Book
              </Button>
            </div>
          </div>

          {/* Input with modern styling */}
          <form onSubmit={sendMessage} className="border-t border-border/50 p-4 bg-card/50 backdrop-blur-sm rounded-b-xl">
            <div className="flex gap-2">
              <Input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder={settings.placeholder_text}
                disabled={loading}
                className="flex-1 bg-background border-border/50 focus:border-primary transition-all duration-200 rounded-xl"
              />
              <Button
                type="submit"
                size="icon"
                disabled={loading || !input.trim()}
                className="rounded-xl transition-all duration-200 hover:scale-105 shadow-lg disabled:opacity-50"
                style={{
                  backgroundColor: settings.theme_color,
                  boxShadow: input.trim() ? `0 4px 16px ${settings.theme_color}40` : 'none'
                }}
              >
                <Send className="w-4 h-4 text-white" />
              </Button>
            </div>
          </form>
            </>
          )}
        </Card>
      )}
    </div>
  );
}
