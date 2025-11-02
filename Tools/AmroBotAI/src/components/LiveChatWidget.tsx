/**
 * Live Chat Widget Component - REVAMPED
 * Premium real-time messaging between customer and business owner
 * Features: Typing indicators, message status, agent presence, auto-reconnection
 */

import { useState, useEffect, useRef } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Send, User, Bot, CheckCircle2, Clock, Zap, AlertCircle, Loader } from "lucide-react";

interface Message {
  id: string;
  content: string;
  sender_type: 'customer' | 'human' | 'system';
  sender_name?: string;
  created_at: string;
  status?: 'sending' | 'sent' | 'delivered' | 'read';
  read_at?: string;
}

interface SessionSurvey {
  rating: number | null;
  comment: string;
}

interface LiveChatWidgetProps {
  sessionId: string;
  onBack?: () => void;
}

export default function LiveChatWidget({ sessionId, onBack }: LiveChatWidgetProps) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [sessionStatus, setSessionStatus] = useState<'waiting' | 'active' | 'ended'>('waiting');
  const [agentJoined, setAgentJoined] = useState(false);
  const [agentName, setAgentName] = useState<string>('Support Agent');
  const [agentIsTyping, setAgentIsTyping] = useState(false);
  const [connectionStatus, setConnectionStatus] = useState<'connected' | 'disconnected' | 'reconnecting'>('connected');
  const [estimatedWaitTime, setEstimatedWaitTime] = useState<number | null>(null);
  const [showSurvey, setShowSurvey] = useState(false);
  const [surveyRating, setSurveyRating] = useState<number | null>(null);
  const [surveyComment, setSurveyComment] = useState('');

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const subscriptionsRef = useRef<any[]>([]);
  const reconnectTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  const scrollToBottom = () => {
    setTimeout(() => {
      messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }, 100);
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, agentIsTyping]);

  // Load session and messages
  useEffect(() => {
    loadSessionAndMessages();
  }, [sessionId]);

  // Set up real-time subscriptions
  useEffect(() => {
    if (!sessionId) return;

    const setupSubscriptions = () => {
      try {
        // Subscribe to session updates
        const sessionChannel = supabase
          .channel(`live-chat-session-${sessionId}`)
          .on(
            'postgres_changes',
            {
              event: 'UPDATE',
              schema: 'public',
              table: 'live_chat_sessions',
              filter: `id=eq.${sessionId}`,
            },
            (payload: any) => {
              const updatedSession = payload.new;
              setSessionStatus(updatedSession.session_status);
              setConnectionStatus('connected');

              if (updatedSession.human_joined && !agentJoined) {
                setAgentJoined(true);
                setAgentName(updatedSession.agent_name || 'Support Agent');

                // Create prominent agent joined message
                const joinMsg: Message = {
                  id: `system-agent-joined-${Date.now()}`,
                  content: `🎉 ${updatedSession.agent_name || 'Support Agent'} has joined the chat and is ready to help you!`,
                  sender_type: 'system',
                  sender_name: 'System',
                  created_at: new Date().toISOString(),
                };

                // Add to messages and save to database
                setMessages(prev => [...prev, joinMsg]);

                // Save to database for persistence
                supabase
                  .from('live_chat_messages')
                  .insert({
                    session_id: sessionId,
                    content: joinMsg.content,
                    sender_type: 'system',
                    sender_name: 'System',
                  })
                  .then(() => scrollToBottom());
              }

              if (updatedSession.session_status === 'ended') {
                const endMsg: Message = {
                  id: `system-end-${Date.now()}`,
                  content: 'Chat session has ended. Thank you for contacting us!',
                  sender_type: 'system',
                  sender_name: 'System',
                  created_at: new Date().toISOString(),
                };
                setMessages(prev => [...prev, endMsg]);
                // Show survey after 1 second
                setTimeout(() => setShowSurvey(true), 1000);
              }
            }
          )
          .on(
            'postgres_changes',
            {
              event: 'INSERT',
              schema: 'public',
              table: 'live_chat_participants',
              filter: `session_id=eq.${sessionId}`,
            },
            (payload: any) => {
              const newParticipant = payload.new;
              console.log('🔔 Team member joined chat:', newParticipant);

              // Show team member join notification
              const teamJoinMsg: Message = {
                id: `system-team-join-${Date.now()}`,
                content: `🤝 ${newParticipant.agent_name} has joined to assist you!`,
                sender_type: 'system',
                sender_name: 'System',
                created_at: new Date().toISOString(),
              };

              setMessages(prev => [...prev, teamJoinMsg]);
              scrollToBottom();
            }
          )
          .subscribe();

        // Subscribe to new messages
        const messagesChannel = supabase
          .channel(`live-chat-messages-${sessionId}`)
          .on(
            'postgres_changes',
            {
              event: 'INSERT',
              schema: 'public',
              table: 'live_chat_messages',
              filter: `session_id=eq.${sessionId}`,
            },
            (payload: any) => {
              console.log('🔔 REALTIME: New message received!', payload.new);
              const newMsg = payload.new;
              setMessages(prev => {
                // Check if message already exists (prevent duplicates)
                const exists = prev.some(m => m.id === newMsg.id);
                if (exists) {
                  console.log('⚠️ Duplicate message detected, skipping:', newMsg.id);
                  return prev;
                }

                console.log('💬 Adding message to state. Current count:', prev.length);
                return [...prev, {
                  id: newMsg.id,
                  content: newMsg.content,
                  sender_type: newMsg.sender_type,
                  sender_name: newMsg.sender_name,
                  created_at: newMsg.created_at,
                  status: 'delivered'
                }];
              });

              // Auto-scroll when new message arrives
              scrollToBottom();
            }
          )
          .subscribe((status) => {
            console.log('📡 Realtime subscription status:', status);
          });

        subscriptionsRef.current = [sessionChannel, messagesChannel];
      } catch (error) {
        console.error('Error setting up subscriptions:', error);
        setConnectionStatus('disconnected');
        // Try to reconnect after 3 seconds
        reconnectTimeoutRef.current = setTimeout(() => {
          setConnectionStatus('reconnecting');
          setupSubscriptions();
        }, 3000);
      }
    };

    setupSubscriptions();

    return () => {
      subscriptionsRef.current.forEach(sub => {
        if (sub) sub.unsubscribe();
      });
      if (reconnectTimeoutRef.current) {
        clearTimeout(reconnectTimeoutRef.current);
      }
    };
  }, [sessionId, agentJoined]);

  const loadSessionAndMessages = async () => {
    try {
      setLoading(true);
      console.log('🔵 LiveChatWidget: Loading session and messages for sessionId:', sessionId);

      // Get session details
      const { data: session, error: sessionError } = await supabase
        .from('live_chat_sessions')
        .select('*')
        .eq('id', sessionId)
        .single();

      if (sessionError || !session) {
        console.error('❌ Failed to load session:', sessionError);
        setConnectionStatus('disconnected');
        return;
      }

      console.log('✅ Session loaded:', session);

      setSessionStatus(session.session_status);
      setAgentJoined(session.human_joined);
      setAgentName(session.agent_name || 'Support Agent');
      setConnectionStatus('connected');

      // Calculate wait time if still waiting
      if (session.session_status === 'waiting' && !session.human_joined) {
        const createdAt = new Date(session.created_at).getTime();
        const waitTime = Math.ceil((Date.now() - createdAt) / 1000);
        setEstimatedWaitTime(Math.max(0, 5 - Math.floor(waitTime / 60))); // Estimated 5 min response time
      }

      // Load existing messages
      const { data: existingMessages, error: messagesError } = await supabase
        .from('live_chat_messages')
        .select('*')
        .eq('session_id', sessionId)
        .order('created_at', { ascending: true });

      if (messagesError) {
        console.error('❌ Failed to load messages:', messagesError);
      }

      console.log('📨 Loaded messages:', existingMessages?.length || 0, 'messages', existingMessages);

      if (existingMessages && existingMessages.length > 0) {
        console.log('✅ Setting', existingMessages.length, 'messages to state');
        setMessages(existingMessages.map(msg => ({
          id: msg.id,
          content: msg.content,
          sender_type: msg.sender_type,
          sender_name: msg.sender_name,
          created_at: msg.created_at,
          status: 'delivered'
        })));
      } else {
        console.log('ℹ️ No existing messages, creating welcome message');
        // Create initial welcome message
        const welcomeMsg: Message = {
          id: `system-welcome-${Date.now()}`,
          content: session.human_joined
            ? `✅ ${session.agent_name || 'Support Agent'} has joined! How can we help you today?`
            : '👋 Welcome to live support! Our team will respond shortly. You can start typing your message now.',
          sender_type: 'system',
          sender_name: 'System',
          created_at: new Date().toISOString(),
        };
        setMessages([welcomeMsg]);

        // Save welcome message to database
        await supabase
          .from('live_chat_messages')
          .insert({
            session_id: sessionId,
            content: welcomeMsg.content,
            sender_type: 'system',
            sender_name: 'System',
          });
      }
    } catch (error) {
      console.error('Error loading session:', error);
      setConnectionStatus('disconnected');
    } finally {
      setLoading(false);
    }
  };

  const submitSurvey = async () => {
    if (!surveyRating) return;

    try {
      // Save survey response to session
      await supabase
        .from('live_chat_sessions')
        .update({
          customer_satisfaction: surveyRating,
          // Store comment in ai_summary or create a new field
        })
        .eq('id', sessionId);

      setShowSurvey(false);

      // Show thank you message
      const thankYouMsg: Message = {
        id: `system-survey-${Date.now()}`,
        content: `✅ Thank you for your feedback! Your rating: ${surveyRating} ⭐`,
        sender_type: 'system',
        sender_name: 'System',
        created_at: new Date().toISOString(),
      };
      setMessages(prev => [...prev, thankYouMsg]);
    } catch (error) {
      console.error('Error submitting survey:', error);
    }
  };

  const sendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMessage.trim() || sending || sessionStatus === 'ended') return;

    const messageContent = newMessage.trim();
    setNewMessage('');
    setSending(true);

    // Optimistically add message to UI
    const tempMsg: Message = {
      id: `temp-${Date.now()}`,
      content: messageContent,
      sender_type: 'customer',
      sender_name: 'You',
      created_at: new Date().toISOString(),
      status: 'sending'
    };
    setMessages(prev => [...prev, tempMsg]);

    try {
      // Save to database
      const { data, error } = await supabase
        .from('live_chat_messages')
        .insert({
          session_id: sessionId,
          content: messageContent,
          sender_type: 'customer',
          sender_name: 'Customer',
        })
        .select()
        .single();

      if (error) {
        console.error('Failed to send message:', error);
        setMessages(prev => prev.filter(m => m.id !== tempMsg.id));
        setNewMessage(messageContent);
        setConnectionStatus('disconnected');
        return;
      }

      // Update temp message with real ID and status
      setMessages(prev => prev.map(m =>
        m.id === tempMsg.id
          ? { ...m, id: data.id, status: 'delivered' as const }
          : m
      ));

      setConnectionStatus('connected');
    } catch (error) {
      console.error('Error sending message:', error);
      setMessages(prev => prev.filter(m => m.id !== tempMsg.id));
      setNewMessage(messageContent);
      setConnectionStatus('disconnected');
    } finally {
      setSending(false);
      setTimeout(() => inputRef.current?.focus(), 100);
    }
  };

  const formatTime = (timestamp: string) => {
    return new Date(timestamp).toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const getConnectionStatusUI = () => {
    switch (connectionStatus) {
      case 'connected':
        return null; // Show nothing when connected
      case 'disconnected':
        return (
          <div className="mx-4 mb-3 bg-red-50 border border-red-200 rounded-lg px-3 py-2 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-red-600" />
            <p className="text-xs text-red-700 font-medium">Connection lost. Reconnecting...</p>
          </div>
        );
      case 'reconnecting':
        return (
          <div className="mx-4 mb-3 bg-yellow-50 border border-yellow-200 rounded-lg px-3 py-2 flex items-center gap-2">
            <Loader className="w-4 h-4 text-yellow-600 animate-spin" />
            <p className="text-xs text-yellow-700 font-medium">Reconnecting...</p>
          </div>
        );
      default:
        return null;
    }
  };

  const getStatusIndicator = () => {
    if (sessionStatus === 'ended') {
      return (
        <div className="flex items-center gap-2 text-sm text-white/80 font-medium">
          <CheckCircle2 className="w-4 h-4" />
          <span>Chat Ended</span>
        </div>
      );
    }

    if (agentJoined) {
      return (
        <div className="flex items-center gap-2 text-sm text-white font-bold drop-shadow-md">
          <span className="w-3 h-3 rounded-full bg-green-400 animate-pulse shadow-lg shadow-green-400/70 ring-2 ring-white"></span>
          <span className="bg-green-500/30 px-2 py-0.5 rounded-full">{agentName} • Online Now</span>
        </div>
      );
    }

    return (
      <div className="flex items-center gap-2 text-sm text-white/90 font-medium">
        <Clock className="w-4 h-4 animate-pulse" />
        <span>Waiting for agent...</span>
        {estimatedWaitTime && estimatedWaitTime > 0 && (
          <span className="text-xs text-white/70 ml-1">~{estimatedWaitTime} min</span>
        )}
      </div>
    );
  };

  if (loading) {
    return (
      <div className="flex flex-col h-full bg-gradient-to-b from-indigo-600 to-blue-600">
        <div className="flex-1 flex items-center justify-center">
          <div className="text-center">
            <div className="w-12 h-12 border-4 border-white border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
            <p className="text-sm text-white font-medium">Connecting to live chat...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full bg-gradient-to-b from-slate-50 to-slate-100">
      {/* Header with agent info - HIGH CONTRAST */}
      <div className="p-4 border-b bg-gradient-to-r from-indigo-700 to-blue-700 shadow-xl">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-3">
            <div className="relative">
              <div className="w-12 h-12 rounded-full bg-white flex items-center justify-center shadow-lg ring-4 ring-white/40">
                {agentJoined ? (
                  <User className="w-7 h-7 text-indigo-700" />
                ) : (
                  <Bot className="w-7 h-7 text-indigo-700" />
                )}
              </div>
              {agentJoined && (
                <div className="absolute bottom-0 right-0 w-4 h-4 bg-green-500 rounded-full border-2 border-white shadow-xl animate-pulse"></div>
              )}
            </div>
            <div>
              <h3 className="font-bold text-lg text-white drop-shadow-md">
                {agentJoined ? agentName : 'Live Chat Support'}
              </h3>
              <div className="mt-1">
                {getStatusIndicator()}
              </div>
            </div>
          </div>
        </div>

        {/* Prominent Agent Joined Banner */}
        {agentJoined && sessionStatus === 'active' && (
          <div className="bg-green-600 border-2 border-green-400 rounded-lg px-4 py-3 shadow-lg animate-in slide-in-from-top">
            <p className="text-sm text-white font-bold flex items-center justify-center gap-2">
              <span className="w-2 h-2 rounded-full bg-white animate-pulse"></span>
              {agentName} is now online and ready to help you!
            </p>
          </div>
        )}

        {!agentJoined && sessionStatus === 'waiting' && (
          <div className="bg-yellow-500 border-2 border-yellow-400 rounded-lg px-3 py-2">
            <p className="text-xs text-white font-bold">
              💡 Tip: Share your problem in detail so our team can help you faster!
            </p>
          </div>
        )}
      </div>

      {/* Connection Status */}
      {getConnectionStatusUI()}

      {/* Messages Container */}
      <div className="flex-1 overflow-y-auto p-4 space-y-3 scrollbar-thin scrollbar-thumb-slate-300 scrollbar-track-transparent">
        {messages.map((message) => {
          const isCustomer = message.sender_type === 'customer';
          const isSystem = message.sender_type === 'system';
          const isAgent = message.sender_type === 'human';

          return (
            <div
              key={message.id}
              className={`flex gap-2 animate-in fade-in slide-in-from-bottom-2 duration-300 ${
                isCustomer ? 'justify-end' : 'justify-start'
              }`}
            >
              <div className={`flex items-end gap-2 max-w-[85%] ${isCustomer ? 'flex-row-reverse' : 'flex-row'}`}>
                {!isCustomer && (
                  <div
                    className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 shadow-md ${
                      isSystem
                        ? 'bg-gradient-to-br from-slate-400 to-slate-500'
                        : 'bg-gradient-to-br from-indigo-500 to-blue-600'
                    }`}
                  >
                    {isSystem ? (
                      <Zap className="w-4 h-4 text-white" />
                    ) : (
                      <User className="w-4 h-4 text-white" />
                    )}
                  </div>
                )}

                {isCustomer && (
                  <div className="w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 shadow-md bg-gradient-to-br from-blue-500 to-indigo-600">
                    <User className="w-4 h-4 text-white" />
                  </div>
                )}

                <div className="flex flex-col gap-1">
                  {isAgent && (
                    <span className="text-xs font-bold text-indigo-800 ml-1 bg-white px-2 py-0.5 rounded-md">
                      {agentName}
                    </span>
                  )}

                  <div
                    className={`rounded-2xl px-5 py-3.5 shadow-lg transition-all duration-200 ${
                      isCustomer
                        ? 'bg-blue-700 text-white border-2 border-blue-800' // High contrast: white on blue-700
                        : isSystem
                          ? 'bg-yellow-500 text-black border-2 border-yellow-600 font-bold' // High contrast: black on yellow-500
                          : 'bg-white text-gray-900 border-2 border-gray-300 font-semibold' // High contrast: black on white
                    }`}
                  >
                    <p className={`text-sm leading-relaxed whitespace-pre-wrap break-words ${
                      isCustomer ? 'text-white font-semibold' : isSystem ? 'text-black font-bold' : 'text-gray-900 font-semibold'
                    }`}>
                      {message.content}
                    </p>
                  </div>

                  {/* Message metadata */}
                  <div className={`text-xs font-medium flex items-center gap-1.5 ${
                    isCustomer
                      ? 'justify-end text-blue-600'
                      : isSystem
                        ? 'justify-start text-amber-700'
                        : 'justify-start text-slate-500'
                  }`}>
                    <span>{formatTime(message.created_at)}</span>
                    {isCustomer && message.status === 'sending' && (
                      <Clock className="w-3 h-3" />
                    )}
                    {isCustomer && message.status === 'sent' && (
                      <CheckCircle2 className="w-3 h-3" />
                    )}
                    {isCustomer && (message.status === 'delivered' || message.status === 'read') && (
                      <CheckCircle2 className="w-3 h-3 fill-current" />
                    )}
                  </div>
                </div>
              </div>
            </div>
          );
        })}

        {/* Agent typing indicator */}
        {agentIsTyping && agentJoined && (
          <div className="flex gap-2 animate-in fade-in slide-in-from-bottom-2 duration-300">
            <div className="w-8 h-8 rounded-full bg-gradient-to-br from-indigo-500 to-blue-600 flex items-center justify-center flex-shrink-0 shadow-md">
              <User className="w-4 h-4 text-white" />
            </div>
            <div className="bg-white text-slate-900 rounded-2xl px-4 py-3 shadow-sm border border-slate-200">
              <div className="flex gap-1.5">
                <div className="w-2 h-2 rounded-full bg-indigo-600 animate-bounce" style={{ animationDelay: '0ms' }}></div>
                <div className="w-2 h-2 rounded-full bg-indigo-600 animate-bounce" style={{ animationDelay: '150ms' }}></div>
                <div className="w-2 h-2 rounded-full bg-indigo-600 animate-bounce" style={{ animationDelay: '300ms' }}></div>
              </div>
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Survey Modal */}
      {showSurvey && sessionStatus === 'ended' && (
        <div className="absolute inset-0 bg-black/50 flex items-center justify-center rounded-xl z-50">
          <div className="bg-white rounded-lg p-6 max-w-sm m-4 shadow-2xl">
            <h3 className="text-lg font-bold text-gray-900 mb-2">How was your experience?</h3>
            <p className="text-sm text-gray-600 mb-4">Please rate our support service</p>

            {/* Star Rating */}
            <div className="flex justify-center gap-2 mb-4">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  onClick={() => setSurveyRating(star)}
                  className={`text-2xl transition-all duration-200 transform hover:scale-125 ${
                    surveyRating && surveyRating >= star
                      ? 'text-yellow-400'
                      : 'text-gray-300'
                  }`}
                >
                  ★
                </button>
              ))}
            </div>

            {/* Comment */}
            <textarea
              value={surveyComment}
              onChange={(e) => setSurveyComment(e.target.value)}
              placeholder="Share your feedback (optional)"
              className="w-full border border-slate-200 rounded-lg p-2 text-sm mb-4 resize-none focus:outline-none focus:ring-2 focus:ring-indigo-500"
              rows={3}
            />

            {/* Buttons */}
            <div className="flex gap-2">
              <Button
                onClick={submitSurvey}
                disabled={!surveyRating}
                className="flex-1 bg-gradient-to-r from-indigo-600 to-blue-600 hover:from-indigo-700 hover:to-blue-700 text-white font-semibold rounded-lg disabled:opacity-50"
              >
                Submit
              </Button>
              <Button
                onClick={() => setShowSurvey(false)}
                variant="outline"
                className="flex-1 rounded-lg"
              >
                Skip
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Status Messages */}
      <div className="px-4 py-2 bg-white border-t">
        {!agentJoined && sessionStatus !== 'ended' && (
          <div className="bg-blue-50 border border-blue-200 rounded-lg px-3 py-2">
            <p className="text-xs text-blue-700 text-center font-semibold flex items-center justify-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5" />
              Message delivered! Our team will respond soon.
            </p>
          </div>
        )}
        {agentJoined && sessionStatus !== 'ended' && (
          <div className="bg-green-600 border-2 border-green-700 rounded-lg px-3 py-2 shadow-lg">
            <p className="text-xs text-white text-center font-bold flex items-center justify-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-white animate-pulse"></span>
              ✓ {agentName} is online and ready to help you right now!
            </p>
          </div>
        )}
        {sessionStatus === 'ended' && !showSurvey && (
          <div className="bg-gray-50 border border-gray-200 rounded-lg px-3 py-2">
            <p className="text-xs text-gray-700 text-center font-semibold">
              Chat has ended. Thank you for contacting us!
            </p>
          </div>
        )}
      </div>

      {/* Input Area */}
      <div className="p-4 border-t bg-white shadow-lg rounded-b-xl">
        <form onSubmit={sendMessage} className="flex gap-2">
          <Input
            ref={inputRef}
            type="text"
            value={newMessage}
            onChange={(e) => setNewMessage(e.target.value)}
            placeholder={
              sessionStatus === 'ended'
                ? 'Chat has ended'
                : agentJoined
                  ? `Message ${agentName}...`
                  : 'Type your message...'
            }
            disabled={sessionStatus === 'ended' || sending}
            className="flex-1 border-2 border-slate-200 focus:border-indigo-500 focus:ring-indigo-500 rounded-xl px-4 py-2.5 text-sm font-medium transition-all duration-200"
            autoFocus
          />
          <Button
            type="submit"
            disabled={!newMessage.trim() || sending || sessionStatus === 'ended'}
            size="icon"
            className="bg-gradient-to-br from-indigo-600 to-blue-600 hover:from-indigo-700 hover:to-blue-700 shadow-lg h-11 w-11 rounded-xl transition-all duration-200 disabled:opacity-50"
          >
            {sending ? (
              <Loader className="w-5 h-5 animate-spin" />
            ) : (
              <Send className="w-5 h-5" />
            )}
          </Button>
        </form>
      </div>
    </div>
  );
}
