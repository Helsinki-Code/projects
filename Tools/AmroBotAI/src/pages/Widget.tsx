// src/pages/widget.tsx
import { useState, useEffect, useRef, useMemo } from "react";
import { useParams } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { Bot, Send, User, X, Minimize2, Ticket, Calendar } from "lucide-react";
import LiveChatWidget from "@/components/LiveChatWidget";
import TicketForm from "@/components/TicketForm";
import CalendlyWidget from "@/components/CalendlyWidget";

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
  const [error, setError] = useState<string | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Detect if we're in an iframe (loaded via widget-loader) - memoized to prevent re-renders
  const isInIframe = useMemo(() => {
    return typeof window !== 'undefined' && window.self !== window.top;
  }, []); // Empty dependency array - this value never changes

  // Detect mobile device - use media query for reliable detection
  const [isMobile, setIsMobile] = useState(false);
  const [windowWidth, setWindowWidth] = useState(1024);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    
    // Initial check
    const checkMobile = () => {
      const width = window.innerWidth;
      const isMobileDevice = width <= 768 || 
        /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent) ||
        (window.matchMedia && window.matchMedia('(max-width: 768px)').matches);
      
      setWindowWidth(width);
      setIsMobile(isMobileDevice);
    };

    // Check immediately
    checkMobile();

    // Listen for resize
    window.addEventListener('resize', checkMobile);
    
    // Also listen to media query changes
    const mediaQuery = window.matchMedia('(max-width: 768px)');
    const handleMediaChange = (e: MediaQueryListEvent) => {
      setIsMobile(e.matches || window.innerWidth <= 768);
      setWindowWidth(window.innerWidth);
    };
    
    if (mediaQuery.addEventListener) {
      mediaQuery.addEventListener('change', handleMediaChange);
    } else {
      // Fallback for older browsers
      mediaQuery.addListener(handleMediaChange);
    }

    return () => {
      window.removeEventListener('resize', checkMobile);
      if (mediaQuery.removeEventListener) {
        mediaQuery.removeEventListener('change', handleMediaChange);
      } else if (mediaQuery.removeListener) {
        mediaQuery.removeListener(handleMediaChange);
      }
    };
  }, []);

  // Live chat state
  const [liveChatMode, setLiveChatMode] = useState(false);
  const [liveChatSessionId, setLiveChatSessionId] = useState<string | null>(null);

  // Ticket mode state
  const [ticketMode, setTicketMode] = useState(false);

  // Calendly widget state
  const [showCalendlyWidget, setShowCalendlyWidget] = useState(false);
  const [customerName, setCustomerName] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");

  // Track if we've already auto-opened to prevent re-renders
  // MUST be declared before any early returns (React Rules of Hooks)
  const hasAutoOpenedRef = useRef(false);

  // Set meta tags for iframe embedding support and detect iframe context
  // Run only once on mount to avoid infinite loops
  useEffect(() => {
    // If in iframe, make sure we fill it completely and remove any constraints
    if (isInIframe) {
      // Ensure body and html fill the iframe
      document.documentElement.style.margin = '0';
      document.documentElement.style.padding = '0';
      document.documentElement.style.height = '100%';
      document.documentElement.style.width = '100%';
      document.documentElement.style.overflow = 'hidden';
      document.body.style.margin = '0';
      document.body.style.padding = '0';
      document.body.style.height = '100%';
      document.body.style.width = '100%';
      document.body.style.overflow = 'hidden';
      document.body.style.position = 'relative';
      
      // Prevent viewport scaling issues on mobile
      const viewport = document.querySelector('meta[name="viewport"]');
      if (!viewport) {
        const meta = document.createElement('meta');
        meta.name = 'viewport';
        meta.content = 'width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no';
        document.head.appendChild(meta);
      }
    }

    // Remove any existing X-Frame-Options meta tag
    const existingFrameOptions = document.querySelector('meta[http-equiv="X-Frame-Options"]');
    if (existingFrameOptions) {
      existingFrameOptions.remove();
    }

    // Note: CSP meta tag is ignored by browsers - only HTTP headers work
    // Removing this to avoid console warnings
    // CSP must be set via HTTP headers (_headers or .htaccess files)
  }, []); // Empty dependency array - only run once on mount

  useEffect(() => {
    if (!id) {
      setError("Bot ID is missing");
      return;
    }

    // Initialize with defaults immediately to prevent loading state issues
    setSettings({
      theme_color: "#3b82f6",
      position: "bottom-right",
      welcome_message: "Hi! How can I help you today?",
      placeholder_text: "Type your message...",
      bot_name_display: "AI Assistant",
      show_branding: true,
    });

    // Then fetch actual settings
    fetchSettings().catch((err) => {
      console.error("Failed to fetch settings:", err);
      // Widget will use defaults already set above
    });

    // Track load (non-blocking)
    try {
      const loadStartTime = performance.now();
      trackEvent("widget_loaded", {
        load_time: loadStartTime,
        page_url: window.location.href,
        viewport: { width: window.innerWidth, height: window.innerHeight },
        referrer: document.referrer,
      });
    } catch (err) {
      // Ignore tracking errors
    }
  }, [id]);

  // -----------------------------
  // PostMessage handshake with loader
  // - Listen for parent 'amrobot-settings' and override local settings
  // - Reply with 'amrobot-ready' so loader hides its toggle (prevents duplicate UI)
  // - Listen for parent 'amrobot-close' and close widget when requested
  // -----------------------------
  useEffect(() => {
    function onMessage(event: MessageEvent) {
      try {
        const payload = event.data || {};
        if (!payload || typeof payload !== 'object') return;

        // Parent provided settings to ensure exact parity with host toggle
        if (payload.type === 'amrobot-settings' && payload.botId === id) {
          // Merge and override local settings (parent precedence)
          setSettings((prev: any) => ({
            ...(prev || {}),
            ...(payload.settings || {}),
          }));

          // Acknowledge readiness so loader hides host toggle
          try {
            window.parent?.postMessage?.({ type: 'amrobot-ready', botId: id }, '*');
          } catch (e) {
            // ignore
          }
        }

        // Parent requests the widget to close (hide overlay)
        if (payload.type === 'amrobot-close' && payload.botId === id) {
          setIsOpen(false);
        }

        // Parent asks iframe to perform other actions in future (noop for now)
      } catch (err) {
        // Defensive: ignore malformed messages
      }
    }

    window.addEventListener('message', onMessage);

    // Fallback: if widget is embedded and no settings from parent arrive quickly,
    // still send a ready ping to reduce likelihood of duplicate toggles on slow loaders.
    const fallbackPing = setTimeout(() => {
      if (isInIframe) {
        try {
          window.parent?.postMessage?.({ type: 'amrobot-ready', botId: id }, '*');
        } catch (e) {
          // ignore
        }
      }
    }, 900);

    return () => {
      window.removeEventListener('message', onMessage);
      clearTimeout(fallbackPing);
    };
  }, [id, isInIframe]);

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
      if (!conversationId || !id) {
        return; // Can't check without conversation ID
      }

      try {
        console.log('🔎 Checking for existing live chat session...');

        // First, check if session already exists (with error handling for type issues)
        const { data, error } = await (supabase as any)
          .from('live_chat_sessions')
          .select('id, session_status, conversation_id')
          .eq('conversation_id', conversationId)
          .eq('chatbot_id', id)
          .order('created_at', { ascending: false })
          .limit(1)
          .maybeSingle();

        if (error) {
          console.warn('⚠️ Live chat session query error (non-critical):', error);
          return; // Don't break widget if live chat table has issues
        }

        console.log('📊 Session query result:', { data, conversationId, chatbotId: id });

        if (data && (data as any).session_status !== 'ended') {
          console.log('✅ HANDOFF DETECTED! Switching to live chat mode:', (data as any).id);
          setLiveChatMode(true);
          setLiveChatSessionId((data as any).id);
          return;
        } else {
          console.log('❌ No active session found');
        }

        // Subscribe to realtime changes for this conversation (only if conversationId exists)
        if (conversationId) {
          try {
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
                  try {
                    const newSession = payload.new;
                    if (newSession && newSession.chatbot_id === id && newSession.session_status !== 'ended') {
                      console.log('✨ Realtime handoff detected! Session:', newSession.id);
                      setLiveChatMode(true);
                      setLiveChatSessionId(newSession.id);
                      if (subscription) {
                        subscription.unsubscribe();
                      }
                    }
                  } catch (realtimeError) {
                    console.warn('⚠️ Error processing realtime handoff (non-critical):', realtimeError);
                  }
                }
              )
              .subscribe();
          } catch (subscribeError) {
            console.warn('⚠️ Error setting up realtime subscription (non-critical):', subscribeError);
          }
        }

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

  // Auto-open when in iframe mode (widget-loader controls visibility)
  // MUST be declared before any early returns (React Rules of Hooks)
  // Only depend on isInIframe since that's what determines if we should auto-open
  useEffect(() => {
    if (isInIframe && !hasAutoOpenedRef.current) {
      hasAutoOpenedRef.current = true;
      setIsOpen(true);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isInIframe]); // Only depend on isInIframe - ref prevents multiple calls

  const fetchSettings = async () => {
    if (!id) return;

    try {
      // Try to fetch settings from database (non-blocking)
      const { data, error } = await supabase
        .from("chatbot_settings")
        .select("*")
        .eq("chatbot_id", id)
        .maybeSingle(); // Use maybeSingle to avoid error when no settings exist

      if (!error && data) {
        // Also get chatbot name and calendar_settings for bot_name_display fallback
        const { data: chatbotData } = await supabase
          .from("chatbots")
          .select("name, calendar_settings")
          .eq("id", id)
          .maybeSingle();

        setSettings({
          ...data,
          bot_name_display: data.bot_name_display || chatbotData?.name || "AI Assistant",
          calendar_settings: chatbotData?.calendar_settings || null,
        });
      } else {
        // Fetch chatbot name and calendar_settings even if settings don't exist
        const { data: chatbotData } = await supabase
          .from("chatbots")
          .select("name, calendar_settings")
          .eq("id", id)
          .maybeSingle();

        setSettings({
          theme_color: "#3b82f6",
          position: "bottom-right",
          welcome_message: "Hi! How can I help you today?",
          placeholder_text: "Type your message...",
          bot_name_display: chatbotData?.name || "AI Assistant",
          show_branding: true,
          avatar_url: null,
          calendar_settings: chatbotData?.calendar_settings || null,
        });
      }
    } catch (error) {
      console.error("Error fetching settings:", error);
      // Don't throw - widget should still work with defaults
      // Defaults already set in useEffect
    }
  };

  const trackEvent = async (eventType: string, metadata = {}, durationMs?: number) => {
    try {
      const TRACK_URL = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/track-event`;
      const SUPABASE_KEY = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;
      
      await fetch(TRACK_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "apikey": SUPABASE_KEY || "",
          "Authorization": `Bearer ${SUPABASE_KEY || ""}`,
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
      // Silently fail - analytics should never break the widget
      console.error("Error tracking event:", error);
    }
  };

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  const extractCustomerInfo = () => {
    let name = "";
    let email = "";

    // Extract from conversation history
    for (const msg of messages) {
      if (msg.role === 'user') {
        const content = msg.content;

        // Try to find name
        if (!name) {
          const nameMatch = content.match(/(?:i'm|i am|my name is|call me)\s+([a-zA-Z]+(?:\s+[a-zA-Z]+)?)/i);
          if (nameMatch) name = nameMatch[1];
        }

        // Try to find email
        if (!email) {
          const emailMatch = content.match(/\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b/);
          if (emailMatch) email = emailMatch[0];
        }
      }
    }

    return { name, email };
  };

  const handleOpen = () => {
    console.log('🔵 Opening chatbot, current state:', isOpen);
    setIsOpen(true);
    const openTime = Date.now();
    setChatOpenTime(openTime);
    trackEvent("chat_opened", {
      time_on_page: openTime - sessionStartTime,
    });
    console.log('✅ Chatbot opened, new state:', true);
  };

  const handleClose = () => {
    setIsOpen(false);
    setChatOpenTime(null);
    if (chatOpenTime) {
      trackEvent("session_ended", {
        message_count: messages.length,
      }, Date.now() - chatOpenTime);
    }
    
    // If in iframe, notify parent window to close/hide the widget
    if (isInIframe && window.parent) {
      try {
        window.parent.postMessage({ type: 'amrobot-close', botId: id }, '*');
      } catch (e) {
        console.warn('Could not notify parent window:', e);
      }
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

  // Ensure settings are initialized with defaults if not loaded yet
  if (!settings) {
    return (
      <div className="fixed bottom-4 right-4 z-[9999]">
        <div className="w-16 h-16 bg-gray-200 rounded-full animate-pulse opacity-50"></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="fixed bottom-4 right-4 z-[9999] p-4 bg-red-500 text-white rounded-lg shadow-lg max-w-xs">
        <p className="text-sm font-semibold">Error: {error}</p>
      </div>
    );
  }

  // Early returns - AFTER all hooks
  if (!id) {
    return null;
  }

  if (error) {
    return (
      <div className="fixed bottom-4 right-4 z-[9999] p-4 bg-red-500 text-white rounded-lg shadow-lg max-w-xs">
        <p className="text-sm font-semibold">Error: {error}</p>
      </div>
    );
  }

  // Ensure settings are initialized with defaults if not loaded yet
  if (!settings) {
    return (
      <div className="fixed bottom-4 right-4 z-[9999]">
        <div className="w-16 h-16 bg-gray-200 rounded-full animate-pulse opacity-50"></div>
      </div>
    );
  }

  const positionClasses = {
    "bottom-right": "bottom-4 right-4",
    "bottom-left": "bottom-4 left-4",
    "top-right": "top-4 right-4",
    "top-left": "top-4 left-4",
  };

  // When in iframe, always render full screen - no button, widget-loader handles that
  // When standalone (preview), show button and floating window
  if (isInIframe) {
    // MOBILE UI - Completely revamped, clean and simple
    // Check mobile using multiple methods for reliability
    const isMobileView = isMobile || windowWidth <= 768 || (typeof window !== 'undefined' && window.innerWidth <= 768);
    
    if (isMobileView) {
      return (
        <>
          {/* Mobile UI - Full Screen, Clean Design */}
          <div 
            className="absolute inset-0 z-[99999] flex flex-col bg-white dark:bg-gray-900"
            style={{ 
              margin: 0, 
              padding: 0, 
              width: '100%', 
              height: '100%', 
              position: 'absolute', 
              top: 0, 
              left: 0, 
              right: 0, 
              bottom: 0,
              overflow: 'hidden',
              maxWidth: '100%',
              maxHeight: '100%'
            }}
          >
            {/* Mobile Header - Simple and Clean */}
            <div
              className="flex items-center justify-between px-4 py-3 text-white"
              style={{ 
                background: settings.theme_color,
                minHeight: '56px'
              }}
            >
              <div className="flex items-center gap-3 flex-1">
                {settings.avatar_url ? (
                  <img
                    src={settings.avatar_url}
                    alt="Bot"
                    className="w-10 h-10 rounded-full border-2 border-white/30"
                  />
                ) : (
                  <div className="w-10 h-10 rounded-full bg-white/20 flex items-center justify-center border-2 border-white/30">
                    <Bot className="w-6 h-6" />
                  </div>
                )}
                <div className="flex-1 min-w-0">
                  <div className="font-semibold text-base truncate">{settings.bot_name_display}</div>
                  <div className="flex items-center gap-1.5">
                    <div className="w-1.5 h-1.5 rounded-full bg-green-300"></div>
                    <span className="text-xs text-white/90">Online</span>
                  </div>
                </div>
              </div>
              <Button
                variant="ghost"
                size="icon"
                className="text-white hover:bg-white/20 h-10 w-10 flex-shrink-0"
                onClick={handleClose}
              >
                <X className="w-5 h-5" />
              </Button>
            </div>

            {/* Mobile Messages Area - Simplified */}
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
              <LiveChatWidget sessionId={liveChatSessionId} />
            ) : (
              <>
                <div 
                  className="flex-1 overflow-y-auto px-4 py-4 space-y-3 bg-gray-50 dark:bg-gray-800"
                  style={{ flex: 1, minHeight: 0 }}
                >
                  {messages.map((msg, idx) => (
                    <div
                      key={idx}
                      className={`flex gap-2 ${msg.role === "user" ? "justify-end" : "justify-start"}`}
                    >
                      {msg.role === "assistant" && (
                        <div className="w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0" style={{ background: settings.theme_color }}>
                          <Bot className="w-4 h-4 text-white" />
                        </div>
                      )}
                      <div
                        className={`max-w-[80%] rounded-2xl px-4 py-2.5 shadow-sm ${
                          msg.role === "user"
                            ? "text-white"
                            : "bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100"
                        }`}
                        style={msg.role === "user" ? {
                          background: settings.theme_color,
                          color: '#ffffff'
                        } : {}}
                      >
                        <p className="text-sm leading-relaxed whitespace-pre-wrap break-words">{msg.content}</p>
                      </div>
                      {msg.role === "user" && (
                        <div className="w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0" style={{ background: settings.theme_color + '40' }}>
                          <User className="w-4 h-4" style={{ color: settings.theme_color }} />
                        </div>
                      )}
                    </div>
                  ))}
                  {isTyping && (
                    <div className="flex gap-2 items-center">
                      <div className="w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0" style={{ background: settings.theme_color }}>
                        <Bot className="w-4 h-4 text-white" />
                      </div>
                      <div className="bg-white dark:bg-gray-700 rounded-2xl px-4 py-2.5">
                        <div className="flex gap-1">
                          <div className="w-2 h-2 rounded-full bg-gray-400 animate-bounce" style={{ animationDelay: "0ms" }}></div>
                          <div className="w-2 h-2 rounded-full bg-gray-400 animate-bounce" style={{ animationDelay: "150ms" }}></div>
                          <div className="w-2 h-2 rounded-full bg-gray-400 animate-bounce" style={{ animationDelay: "300ms" }}></div>
                        </div>
                      </div>
                    </div>
                  )}
                  <div ref={messagesEndRef} />
                </div>

                {/* Mobile Input - Bottom Fixed, Touch-Friendly */}
                <div className="border-t border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 p-3 pb-6 safe-area-inset-bottom" style={{ paddingBottom: 'max(24px, env(safe-area-inset-bottom))' }}>
                  <form onSubmit={sendMessage} className="flex gap-2">
                    <Input
                      value={input}
                      onChange={(e) => setInput(e.target.value)}
                      placeholder={settings.placeholder_text}
                      disabled={loading}
                      className="flex-1 h-12 text-base rounded-xl border-gray-300 dark:border-gray-600"
                    />
                    <Button
                      type="submit"
                      disabled={loading || !input.trim()}
                      className="h-12 w-12 rounded-xl flex-shrink-0 text-white"
                      style={{
                        backgroundColor: settings.theme_color,
                        opacity: input.trim() ? 1 : 0.5,
                        color: '#ffffff'
                      }}
                    >
                      <Send className="w-5 h-5" style={{ color: '#ffffff' }} />
                    </Button>
                  </form>
                  {/* Mobile Quick Actions */}
                  <div className="flex gap-2 mt-3">
                    <Button
                      onClick={async () => {
                        if (loading) return;

                        setLoading(true);
                        try {
                          // Create conversation if it doesn't exist
                          let currentConversationId = conversationId;

                          if (!currentConversationId) {
                            console.log("📝 Creating conversation for live chat handoff...");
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
                              console.log("✅ Conversation created:", conv.id);
                            } else {
                              throw new Error("Failed to create conversation");
                            }
                          }

                          // Extract customer info from messages
                          const extractedInfo = extractCustomerInfo();

                          // Call live-chat-handoff Edge Function
                          const HANDOFF_URL = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/live-chat-handoff`;

                          console.log("📞 Calling live-chat-handoff with conversationId:", currentConversationId);

                          const response = await fetch(HANDOFF_URL, {
                            method: "POST",
                            headers: {
                              "Content-Type": "application/json",
                              "Authorization": `Bearer ${import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}`,
                            },
                            body: JSON.stringify({
                              action: "trigger-handoff",
                              chatbotId: id,
                              conversationId: currentConversationId,
                              customerName: extractedInfo.name,
                              customerEmail: extractedInfo.email,
                              escalationReason: "Customer requested human agent",
                              aiSummary: messages.length > 0 ? messages.slice(-5).map(m => `${m.role}: ${m.content}`).join("\n") : "Customer requested agent immediately",
                              messageHistory: messages,
                              isVIP: false
                            }),
                          });

                          if (response.ok) {
                            const data = await response.json();
                            console.log("✅ Live chat handoff triggered:", data);
                            console.log("📧 Email sent, Session ID:", data.sessionId);

                            // IMMEDIATELY switch to live chat mode with the session ID from response
                            if (data.sessionId) {
                              console.log("🎯 INSTANTLY switching to live chat mode:", data.sessionId);
                              setLiveChatSessionId(data.sessionId);
                              setLiveChatMode(true);

                              // Add confirmation message
                              setMessages((prev) => [...prev, {
                                role: "assistant",
                                content: "🔴 **LIVE CHAT ACTIVE!**\n\nYou're now connected to a human agent. They can see your messages in real-time and will respond shortly.\n\n_Agent has been notified via email..._",
                                timestamp: new Date()
                              }]);
                            } else {
                              setMessages((prev) => [...prev, {
                                role: "assistant",
                                content: "🔄 Connecting you to a human agent... Please wait while we notify them.",
                                timestamp: new Date()
                              }]);
                            }

                            trackEvent("live_chat_requested");
                          } else {
                            const errorText = await response.text();
                            console.error("❌ Handoff failed:", response.status, errorText);
                            throw new Error("Failed to trigger handoff");
                          }
                        } catch (error) {
                          console.error("❌ Live chat handoff error:", error);
                          setMessages((prev) => [...prev, {
                            role: "assistant",
                            content: "Sorry, I couldn't connect you to an agent right now. Please try the Ticket option instead.",
                            timestamp: new Date()
                          }]);
                        } finally {
                          setLoading(false);
                        }
                      }}
                      size="sm"
                      className="flex-1 h-11 text-sm font-semibold bg-gradient-to-r from-cyan-500 to-cyan-600 hover:from-cyan-600 hover:to-cyan-700 text-white shadow-lg rounded-lg"
                      disabled={loading}
                    >
                      <User className="w-4 h-4 mr-1" />
                      Agent
                    </Button>
                    <Button
                      onClick={() => {
                        setTicketMode(true);
                        trackEvent("ticket_form_opened");
                      }}
                      size="sm"
                      className="flex-1 h-11 text-sm font-semibold bg-gradient-to-r from-orange-500 to-orange-600 hover:from-orange-600 hover:to-orange-700 text-white shadow-lg rounded-lg"
                      disabled={loading}
                    >
                      <Ticket className="w-4 h-4 mr-1" />
                      Ticket
                    </Button>
                    <Button
                      onClick={() => {
                        if (!settings?.calendar_settings?.provider) {
                          setMessages((prev) => [...prev, {
                            role: "assistant",
                            content: "Sorry, booking appointments is not available yet. Please contact us via the Ticket option or talk to an Agent.",
                            timestamp: new Date()
                          }]);
                          trackEvent("calendly_not_configured");
                          return;
                        }

                        const extractedInfo = extractCustomerInfo();
                        setCustomerName(extractedInfo.name);
                        setCustomerEmail(extractedInfo.email);
                        setShowCalendlyWidget(true);
                        trackEvent("calendly_widget_opened");
                      }}
                      size="sm"
                      className="flex-1 h-11 text-sm font-semibold bg-gradient-to-r from-green-500 to-green-600 hover:from-green-600 hover:to-green-700 text-white shadow-lg rounded-lg"
                      disabled={loading}
                    >
                      <Calendar className="w-4 h-4 mr-1" />
                      Book
                    </Button>
                  </div>
                </div>
              </>
            )}
          </div>

          {/* Calendly Widget for Mobile */}
          {showCalendlyWidget && settings?.calendar_settings?.provider === 'calendly' && (
            <CalendlyWidget
              schedulingUrl={settings.calendar_settings.scheduling_url}
              prefillName={customerName}
              prefillEmail={customerEmail}
              onClose={() => {
                setShowCalendlyWidget(false);
                trackEvent("calendly_widget_closed");
              }}
            />
          )}
        </>
      );
    }

    // DESKTOP IFRAME MODE - Keep existing design
    return (
      <>
        <Card className="absolute inset-0 z-[9999] flex flex-col bg-background overflow-hidden" style={{ margin: 0, borderRadius: 0, width: '100%', height: '100%', position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, border: 'none', boxShadow: 'none' }}>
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
                  // Extract customer info from messages if available
                  const extractedInfo = extractCustomerInfo();
                  setCustomerName(extractedInfo.name);
                  setCustomerEmail(extractedInfo.email);
                  setShowCalendlyWidget(true);
                  trackEvent("calendly_widget_opened");
                }}
                size="sm"
                className="flex-1 bg-gradient-to-r from-green-500 to-green-600 hover:from-green-600 hover:to-green-700 text-white text-xs font-semibold shadow-md hover:shadow-lg transition-all duration-200"
                disabled={loading || !settings?.calendar_settings?.provider}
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
        
        {/* Calendly Widget Popup for iframe mode */}
        {showCalendlyWidget && settings?.calendar_settings?.provider === 'calendly' && (
          <CalendlyWidget
            schedulingUrl={settings.calendar_settings.scheduling_url}
            prefillName={customerName}
            prefillEmail={customerEmail}
            onClose={() => {
              setShowCalendlyWidget(false);
              trackEvent("calendly_widget_closed");
            }}
          />
        )}
      </>
    );
  }

  // Standalone mode (preview) - show button and floating window
  return (
    <>
      {/* Chat Button */}
      {!isOpen && (
        <div className={`fixed ${positionClasses[settings.position as keyof typeof positionClasses]} z-[9999]`}>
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
        </div>
      )}

      {/* Chat Window - FULL SCREEN on mobile, floating on desktop */}
      {isOpen && (
        <Card className="fixed inset-0 md:inset-auto md:bottom-4 md:right-4 md:w-[420px] md:h-[680px] z-[9999] animate-in fade-in slide-in-from-bottom-8 duration-300 flex flex-col shadow-2xl bg-background border-0 md:border md:rounded-2xl overflow-hidden">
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
                  // Extract customer info from messages if available
                  const extractedInfo = extractCustomerInfo();
                  setCustomerName(extractedInfo.name);
                  setCustomerEmail(extractedInfo.email);
                  setShowCalendlyWidget(true);
                  trackEvent("calendly_widget_opened");
                }}
                size="sm"
                className="flex-1 bg-gradient-to-r from-green-500 to-green-600 hover:from-green-600 hover:to-green-700 text-white text-xs font-semibold shadow-md hover:shadow-lg transition-all duration-200"
                disabled={loading || !settings?.calendar_settings?.provider}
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

      {/* Calendly Widget Popup */}
      {showCalendlyWidget && settings?.calendar_settings?.provider === 'calendly' && (
        <CalendlyWidget
          schedulingUrl={settings.calendar_settings.scheduling_url}
          prefillName={customerName}
          prefillEmail={customerEmail}
          onClose={() => {
            setShowCalendlyWidget(false);
            trackEvent("calendly_widget_closed");
          }}
        />
      )}
    </>
  );
}
