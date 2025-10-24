import React, { useState, useEffect, useRef } from 'react';
import { useParams } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { User, MessageCircle, Send, CheckCircle2, Clock, AlertCircle } from 'lucide-react';

interface LiveChatSession {
  id: string;
  chatbot_id: string;
  customer_name?: string;
  customer_email?: string;
  is_vip: boolean;
  escalation_reason: string;
  ai_summary: string;
  session_status: 'waiting' | 'active' | 'ended' | 'abandoned';
  human_joined: boolean;
  human_joined_at?: string;
  created_at: string;
  session_ended_at?: string;
}

interface Message {
  id: string;
  content: string;
  sender_type: 'customer' | 'human' | 'system';
  created_at: string;
}

export default function LiveChat() {
  const { sessionId } = useParams<{ sessionId: string }>();
  const [session, setSession] = useState<LiveChatSession | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isConnected, setIsConnected] = useState(false);
  const [isAgent, setIsAgent] = useState(false);
  const [joiningAsAgent, setJoiningAsAgent] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Auto-scroll to bottom when new messages arrive
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  // Load session data
  useEffect(() => {
    if (!sessionId) return;

    const loadSession = async () => {
      try {
        const { data, error } = await supabase
          .from('live_chat_sessions')
          .select('*')
          .eq('id', sessionId)
          .single();

        if (error || !data) {
          setError('Chat session not found or has expired.');
          return;
        }

        setSession(data);
        setIsConnected(data.human_joined);

        // Load existing messages from database
        const { data: existingMessages, error: messagesError } = await supabase
          .from('live_chat_messages')
          .select('*')
          .eq('session_id', sessionId)
          .order('created_at', { ascending: true });

        if (messagesError) {
          console.error('Failed to load messages:', messagesError);
          // Still continue with initial message if loading fails
        }

        if (existingMessages && existingMessages.length > 0) {
          // Use existing messages from database
          const messages = existingMessages.map(msg => ({
            id: msg.id,
            content: msg.content,
            sender_type: msg.sender_type,
            created_at: msg.created_at
          }));
          setMessages(messages);
        } else {
          // Create initial system messages if none exist
          const welcomeMessage = {
            session_id: sessionId,
            content: `Welcome to live chat support! ${data.human_joined
              ? 'A human agent has joined the chat.'
              : 'Please wait while we connect you with a human agent.'}`,
            sender_type: 'system',
            sender_name: 'System'
          };

          const messagesToInsert = [welcomeMessage];

          if (data.ai_summary) {
            messagesToInsert.push({
              session_id: sessionId,
              content: `Context: ${data.ai_summary}`,
              sender_type: 'system',
              sender_name: 'System'
            });
          }

          // Insert initial messages to database
          const { data: insertedMessages, error: insertError } = await supabase
            .from('live_chat_messages')
            .insert(messagesToInsert)
            .select();

          if (insertError) {
            console.error('Failed to save initial messages:', insertError);
          }

          // Set messages in state (real-time subscription will also pick these up)
          if (insertedMessages) {
            const messages = insertedMessages.map(msg => ({
              id: msg.id,
              content: msg.content,
              sender_type: msg.sender_type,
              created_at: msg.created_at
            }));
            setMessages(messages);
          }
        }
      } catch (err) {
        setError('Failed to load chat session.');
        console.error('Session load error:', err);
      } finally {
        setLoading(false);
      }
    };

    loadSession();
  }, [sessionId]);

  // Function for agent to join the chat
  const joinAsAgent = async () => {
    if (!sessionId || !session) return;

    setJoiningAsAgent(true);
    try {
      const { error } = await supabase
        .from('live_chat_sessions')
        .update({
          human_joined: true,
          human_joined_at: new Date().toISOString(),
          session_status: 'active'
        })
        .eq('id', sessionId);

      if (error) {
        console.error('Failed to join as agent:', error);
        alert('Failed to join chat. Please try again.');
        return;
      }

      setIsAgent(true);
      setIsConnected(true);

      // Add system message about agent joining
      const joinMessage = {
        id: `system-agent-joined-${Date.now()}`,
        content: 'Agent has joined the chat and will assist you now.',
        sender_type: 'system' as const,
        created_at: new Date().toISOString()
      };
      setMessages(prev => [...prev, joinMessage]);

    } catch (err) {
      console.error('Error joining as agent:', err);
      alert('Failed to join chat. Please try again.');
    } finally {
      setJoiningAsAgent(false);
    }
  };

  // Set up real-time subscription for session updates
  useEffect(() => {
    if (!sessionId) return;

    const sessionSubscription = supabase
      .channel(`live-chat-session-${sessionId}`)
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'live_chat_sessions',
          filter: `id=eq.${sessionId}`
        },
        (payload) => {
          const updatedSession = payload.new as LiveChatSession;
          setSession(updatedSession);

          // Notify when human joins
          if (updatedSession.human_joined && !isConnected) {
            setIsConnected(true);
            const joinMessage = {
              id: `system-human-joined-${Date.now()}`,
              content: 'A human agent has joined the chat! They will assist you now.',
              sender_type: 'system' as const,
              created_at: new Date().toISOString()
            };
            setMessages(prev => [...prev, joinMessage]);
          }

          // Notify when session ends
          if (updatedSession.session_status === 'ended') {
            const endMessage = {
              id: `system-session-ended-${Date.now()}`,
              content: 'This chat session has been ended. Thank you for contacting us!',
              sender_type: 'system' as const,
              created_at: new Date().toISOString()
            };
            setMessages(prev => [...prev, endMessage]);
          }
        }
      )
      .subscribe();

    // Set up real-time subscription for new messages
    const messagesSubscription = supabase
      .channel(`live-chat-messages-${sessionId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'live_chat_messages',
          filter: `session_id=eq.${sessionId}`
        },
        (payload) => {
          const newMessage = payload.new;
          console.log('New message received:', newMessage);

          // Add the new message to the messages state
          setMessages(prev => [
            ...prev,
            {
              id: newMessage.id,
              content: newMessage.content,
              sender_type: newMessage.sender_type,
              created_at: newMessage.created_at
            }
          ]);
        }
      )
      .subscribe();

    return () => {
      sessionSubscription.unsubscribe();
      messagesSubscription.unsubscribe();
    };
  }, [sessionId, isConnected]);

  const sendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMessage.trim() || !session) return;

    const messageContent = newMessage.trim();
    const senderType = isAgent ? 'human' : 'customer';

    setNewMessage('');
    // Focus back on input
    setTimeout(() => inputRef.current?.focus(), 100);

    try {
      // Save message to database
      const { data, error } = await supabase
        .from('live_chat_messages')
        .insert({
          session_id: sessionId,
          content: messageContent,
          sender_type: senderType,
          sender_name: isAgent ? 'Agent' : 'Customer'
        })
        .select()
        .single();

      if (error) {
        console.error('Failed to send message:', error);
        alert('Failed to send message. Please try again.');
        setNewMessage(messageContent); // Restore message
        return;
      }

      console.log('Message sent successfully:', data);

    } catch (err) {
      console.error('Error sending message:', err);
      alert('Failed to send message. Please try again.');
      setNewMessage(messageContent); // Restore message
    }
  };

  const formatTime = (timestamp: string) => {
    return new Date(timestamp).toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const getStatusIcon = () => {
    if (!session) return null;

    switch (session.session_status) {
      case 'waiting':
        return <Clock className="w-4 h-4 text-yellow-500" />;
      case 'active':
        return <CheckCircle2 className="w-4 h-4 text-green-500" />;
      case 'ended':
        return <CheckCircle2 className="w-4 h-4 text-gray-500" />;
      case 'abandoned':
        return <AlertCircle className="w-4 h-4 text-red-500" />;
      default:
        return null;
    }
  };

  const getStatusText = () => {
    if (!session) return '';

    switch (session.session_status) {
      case 'waiting':
        return 'Waiting for agent...';
      case 'active':
        return isConnected ? 'Connected with agent' : 'Agent joining...';
      case 'ended':
        return 'Chat ended';
      case 'abandoned':
        return 'No agents available';
      default:
        return '';
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="bg-white rounded-lg shadow-lg p-8 max-w-md w-full mx-4">
          <div className="animate-pulse">
            <div className="flex items-center space-x-3 mb-6">
              <div className="w-12 h-12 bg-gray-200 rounded-full"></div>
              <div>
                <div className="h-4 bg-gray-200 rounded w-32 mb-2"></div>
                <div className="h-3 bg-gray-200 rounded w-24"></div>
              </div>
            </div>
            <div className="space-y-3">
              <div className="h-4 bg-gray-200 rounded w-full"></div>
              <div className="h-4 bg-gray-200 rounded w-3/4"></div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="bg-white rounded-lg shadow-lg p-8 max-w-md w-full mx-4 text-center">
          <AlertCircle className="w-12 h-12 text-red-500 mx-auto mb-4" />
          <h2 className="text-xl font-semibold text-gray-900 mb-2">Chat Unavailable</h2>
          <p className="text-gray-600">{error}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b shadow-sm">
        <div className="max-w-4xl mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center">
                <MessageCircle className="w-5 h-5 text-blue-600" />
              </div>
              <div>
                <h1 className="text-lg font-semibold text-gray-900">Live Chat Support</h1>
                <div className="flex items-center space-x-2 text-sm text-gray-600">
                  {getStatusIcon()}
                  <span>{getStatusText()}</span>
                </div>
              </div>
            </div>
            <div className="flex items-center space-x-3">
              {session?.is_vip && (
                <div className="bg-amber-100 text-amber-800 px-3 py-1 rounded-full text-sm font-medium">
                  VIP Customer
                </div>
              )}
              {!isConnected && !isAgent && session?.session_status === 'waiting' && (
                <button
                  onClick={joinAsAgent}
                  disabled={joiningAsAgent}
                  className="bg-green-600 hover:bg-green-700 disabled:bg-green-400 text-white px-4 py-2 rounded-lg text-sm font-medium flex items-center space-x-2 transition-colors"
                >
                  {joiningAsAgent ? (
                    <>
                      <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent"></div>
                      <span>Joining...</span>
                    </>
                  ) : (
                    <>
                      <User className="w-4 h-4" />
                      <span>Join as Agent</span>
                    </>
                  )}
                </button>
              )}
              {isAgent && (
                <div className="bg-green-100 text-green-800 px-3 py-1 rounded-full text-sm font-medium flex items-center space-x-1">
                  <CheckCircle2 className="w-4 h-4" />
                  <span>You're the Agent</span>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Chat Container */}
      <div className="max-w-4xl mx-auto h-[calc(100vh-120px)] flex flex-col">
        {/* Messages */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {messages.map((message) => (
            <div
              key={message.id}
              className={`flex ${
                message.sender_type === 'customer' ? 'justify-end' : 'justify-start'
              }`}
            >
              <div className="flex items-end space-x-2 max-w-xs lg:max-w-md">
                {message.sender_type !== 'customer' && (
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center ${
                    message.sender_type === 'system'
                      ? 'bg-gray-100'
                      : 'bg-green-100'
                  }`}>
                    {message.sender_type === 'system' ? (
                      <MessageCircle className="w-4 h-4 text-gray-600" />
                    ) : (
                      <User className="w-4 h-4 text-green-600" />
                    )}
                  </div>
                )}
                <div
                  className={`rounded-lg px-4 py-2 ${
                    message.sender_type === 'customer'
                      ? 'bg-blue-600 text-white'
                      : message.sender_type === 'system'
                      ? 'bg-gray-100 text-gray-800'
                      : 'bg-green-500 text-white'
                  }`}
                >
                  <p className="text-sm">{message.content}</p>
                  <p className={`text-xs mt-1 ${
                    message.sender_type === 'customer'
                      ? 'text-blue-200'
                      : message.sender_type === 'system'
                      ? 'text-gray-500'
                      : 'text-green-200'
                  }`}>
                    {formatTime(message.created_at)}
                  </p>
                </div>
                {message.sender_type === 'customer' && (
                  <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center">
                    <User className="w-4 h-4 text-blue-600" />
                  </div>
                )}
              </div>
            </div>
          ))}
          <div ref={messagesEndRef} />
        </div>

        {/* Input Area */}
        <div className="border-t bg-white p-4">
          <form onSubmit={sendMessage} className="flex space-x-2">
            <input
              ref={inputRef}
              type="text"
              value={newMessage}
              onChange={(e) => setNewMessage(e.target.value)}
              placeholder={
                session?.session_status === 'ended'
                  ? 'Chat has ended'
                  : isConnected
                  ? 'Type your message...'
                  : 'Waiting for agent to join...'
              }
              disabled={session?.session_status === 'ended' || !isConnected}
              className="flex-1 border border-gray-300 rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent disabled:bg-gray-100 disabled:cursor-not-allowed"
            />
            <button
              type="submit"
              disabled={!newMessage.trim() || session?.session_status === 'ended' || !isConnected}
              className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:bg-gray-300 disabled:cursor-not-allowed transition-colors"
            >
              <Send className="w-5 h-5" />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}