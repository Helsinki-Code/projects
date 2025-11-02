/**
 * LiveChat Debug/Test Page - STANDALONE FUNCTIONAL TEST
 * This page works WITHOUT Supabase for testing purposes
 * Route: /live-chat-debug
 */

import React, { useState, useEffect, useRef } from 'react';
import { User, MessageCircle, Send, CheckCircle2, Clock, AlertCircle, X, Phone, Mail, Users } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

interface Message {
  id: string;
  content: string;
  sender_type: 'customer' | 'human' | 'system';
  sender_name?: string;
  created_at: string;
}

interface Session {
  id: string;
  customer_name: string;
  customer_email: string;
  customer_phone: string;
  is_vip: boolean;
  escalation_reason: string;
  ai_summary: string;
  session_status: 'waiting' | 'active' | 'ended';
  human_joined: boolean;
  created_at: string;
}

export default function LiveChatDebug() {
  const [session, setSession] = useState<Session>({
    id: '0d8b16bb-2dd1-4049-8a00-1f0e978955e5',
    customer_name: 'John Doe',
    customer_email: 'john@example.com',
    customer_phone: '+1 (555) 123-4567',
    is_vip: true,
    escalation_reason: 'Needs help with subscription upgrade',
    ai_summary: 'Customer asked about upgrading their subscription plan and needs features available in the Professional tier. AI determined human assistance required for custom pricing options.',
    session_status: 'waiting',
    human_joined: false,
    created_at: new Date(Date.now() - 5 * 60000).toISOString(),
  });

  const [messages, setMessages] = useState<Message[]>([
    {
      id: '1',
      content: 'Hi there! I need help with my subscription',
      sender_type: 'customer',
      sender_name: 'Customer',
      created_at: new Date(Date.now() - 4 * 60000).toISOString(),
    },
    {
      id: '2',
      content: 'Thank you for contacting us! I\'m connecting you with a human agent who can help with subscription upgrades.',
      sender_type: 'system',
      sender_name: 'AI Assistant',
      created_at: new Date(Date.now() - 3 * 60000).toISOString(),
    },
    {
      id: '3',
      content: 'I\'m looking for the Professional plan but want to know about custom pricing',
      sender_type: 'customer',
      sender_name: 'Customer',
      created_at: new Date(Date.now() - 2 * 60000).toISOString(),
    },
  ]);

  const [newMessage, setNewMessage] = useState('');
  const [isAgent, setIsAgent] = useState(false);
  const [sending, setSending] = useState(false);
  const [isConnected, setIsConnected] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    setTimeout(() => {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, 100);
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const joinAsAgent = () => {
    setIsAgent(true);
    setIsConnected(true);
    setSession(prev => ({ ...prev, human_joined: true, session_status: 'active' }));

    const joinMsg: Message = {
      id: `system-${Date.now()}`,
      content: '✅ Agent has joined the chat!',
      sender_type: 'system',
      sender_name: 'System',
      created_at: new Date().toISOString(),
    };
    setMessages(prev => [...prev, joinMsg]);
  };

  const sendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMessage.trim() || !isAgent) return;

    const messageContent = newMessage.trim();
    setNewMessage('');
    setSending(true);

    // Add message immediately
    const newMsg: Message = {
      id: `msg-${Date.now()}`,
      content: messageContent,
      sender_type: 'human',
      sender_name: 'Support Agent',
      created_at: new Date().toISOString(),
    };

    setMessages(prev => [...prev, newMsg]);
    scrollToBottom();

    // Simulate response
    setTimeout(() => {
      setSending(false);
      const responseMsg: Message = {
        id: `msg-${Date.now()}-response`,
        content: `Great question! Our Professional plan includes custom pricing options. Let me get you the details...`,
        sender_type: 'human',
        sender_name: 'Support Agent',
        created_at: new Date().toISOString(),
      };
      setMessages(prev => [...prev, responseMsg]);
    }, 500);
  };

  const endSession = () => {
    setSession(prev => ({ ...prev, session_status: 'ended' }));
    const endMsg: Message = {
      id: `system-end-${Date.now()}`,
      content: '🏁 Chat session has ended. Thank you for your support!',
      sender_type: 'system',
      sender_name: 'System',
      created_at: new Date().toISOString(),
    };
    setMessages(prev => [...prev, endMsg]);
    setIsAgent(false);
  };

  const formatTime = (timestamp: string) => {
    return new Date(timestamp).toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const getWaitTime = () => {
    const created = new Date(session.created_at).getTime();
    const now = Date.now();
    const minutes = Math.floor((now - created) / 60000);
    return `${minutes} min`;
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 flex flex-col">
      {/* Header */}
      <div className="bg-white border-b border-slate-200 shadow-md sticky top-0 z-10">
        <div className="max-w-6xl mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <div className="w-12 h-12 bg-gradient-to-br from-indigo-600 to-blue-600 rounded-full flex items-center justify-center">
                <MessageCircle className="w-6 h-6 text-white" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-gray-900">Live Chat Support [DEBUG]</h1>
                <div className="flex items-center space-x-2">
                  <Clock className="w-4 h-4 text-yellow-500" />
                  <span className="text-sm text-gray-600 font-medium">Waiting {getWaitTime()}</span>
                </div>
              </div>
            </div>

            <div className="flex items-center space-x-3">
              {session.is_vip && (
                <div className="bg-amber-100 text-amber-800 px-4 py-2 rounded-full text-sm font-semibold">
                  👑 VIP Customer
                </div>
              )}

              {!isConnected && session.session_status === 'waiting' && (
                <Button
                  onClick={joinAsAgent}
                  className="bg-green-600 hover:bg-green-700 text-white font-semibold px-6 py-2 rounded-lg"
                >
                  <User className="w-4 h-4 mr-2" />
                  Join as Agent
                </Button>
              )}

              {isAgent && session.session_status !== 'ended' && (
                <Button
                  onClick={endSession}
                  variant="destructive"
                  className="px-6 py-2 rounded-lg"
                >
                  End Chat
                </Button>
              )}

              {isAgent && (
                <div className="bg-green-100 text-green-800 px-4 py-2 rounded-full text-sm font-semibold flex items-center gap-2">
                  <div className="w-2 h-2 rounded-full bg-green-600 animate-pulse"></div>
                  <span>You're Online</span>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Customer Info Panel */}
      <div className="max-w-6xl mx-auto w-full px-4 py-4">
        <div className="bg-white rounded-lg shadow-md p-4 border border-slate-200">
          <h3 className="text-lg font-bold text-gray-900 mb-3">Customer Information</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <p className="text-sm text-gray-600 font-semibold">Name</p>
              <p className="text-gray-900 font-medium">{session.customer_name}</p>
            </div>
            <div className="flex items-center gap-2">
              <Mail className="w-4 h-4 text-gray-500" />
              <div>
                <p className="text-sm text-gray-600 font-semibold">Email</p>
                <p className="text-gray-900 font-medium text-sm">{session.customer_email}</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Phone className="w-4 h-4 text-gray-500" />
              <div>
                <p className="text-sm text-gray-600 font-semibold">Phone</p>
                <p className="text-gray-900 font-medium text-sm">{session.customer_phone}</p>
              </div>
            </div>
          </div>
          {session.escalation_reason && (
            <div className="mt-4 bg-amber-50 border border-amber-200 rounded-lg p-3">
              <p className="text-sm text-amber-700 font-semibold">📌 Reason for Escalation</p>
              <p className="text-gray-800 text-sm mt-1">{session.escalation_reason}</p>
            </div>
          )}
          {session.ai_summary && (
            <div className="mt-3 bg-blue-50 border border-blue-200 rounded-lg p-3">
              <p className="text-sm text-blue-700 font-semibold">📋 AI Summary</p>
              <p className="text-gray-800 text-sm mt-1">{session.ai_summary}</p>
            </div>
          )}
        </div>
      </div>

      {/* Messages Container */}
      <div className="flex-1 max-w-6xl mx-auto w-full px-4 py-4 overflow-hidden flex flex-col">
        <div className="bg-white rounded-lg shadow-md border border-slate-200 flex-1 overflow-y-auto p-6 space-y-4">
          {messages.map((message) => (
            <div
              key={message.id}
              className={`flex ${
                message.sender_type === 'customer' ? 'justify-end' : 'justify-start'
              } animate-in fade-in slide-in-from-bottom-2 duration-300`}
            >
              <div className="flex items-start space-x-3 max-w-xl lg:max-w-2xl">
                {message.sender_type !== 'customer' && (
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 ${
                    message.sender_type === 'system'
                      ? 'bg-slate-200'
                      : 'bg-green-100'
                  }`}>
                    {message.sender_type === 'system' ? (
                      <MessageCircle className="w-5 h-5 text-slate-600" />
                    ) : (
                      <User className="w-5 h-5 text-green-600" />
                    )}
                  </div>
                )}
                <div className={message.sender_type === 'customer' ? 'order-2' : 'order-1'}>
                  <div
                    className={`rounded-lg px-4 py-3 ${
                      message.sender_type === 'customer'
                        ? 'bg-indigo-600 text-white'
                        : message.sender_type === 'system'
                          ? 'bg-slate-100 text-gray-900'
                          : 'bg-green-100 text-gray-900'
                    }`}
                  >
                    <p className="text-sm font-medium whitespace-pre-wrap break-words">{message.content}</p>
                    <p className={`text-xs mt-2 font-medium ${
                      message.sender_type === 'customer'
                        ? 'text-indigo-100'
                        : message.sender_type === 'system'
                          ? 'text-gray-500'
                          : 'text-green-700'
                    }`}>
                      {formatTime(message.created_at)}
                    </p>
                  </div>
                </div>
                {message.sender_type === 'customer' && (
                  <div className="w-8 h-8 bg-indigo-100 rounded-full flex items-center justify-center flex-shrink-0 order-1">
                    <User className="w-5 h-5 text-indigo-600" />
                  </div>
                )}
              </div>
            </div>
          ))}
          <div ref={messagesEndRef} />
        </div>
      </div>

      {/* Input Area */}
      <div className="max-w-6xl mx-auto w-full px-4 py-4">
        {!isConnected && session.session_status === 'waiting' && (
          <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 mb-4">
            <p className="text-sm text-yellow-800 font-semibold">
              💡 Click "Join as Agent" above to start chatting with the customer.
            </p>
          </div>
        )}

        {session.session_status === 'ended' && (
          <div className="bg-gray-50 border border-gray-200 rounded-lg p-4 mb-4">
            <p className="text-sm text-gray-800 font-semibold">
              ✓ Chat session has ended.
            </p>
          </div>
        )}

        <form onSubmit={sendMessage} className="bg-white rounded-lg shadow-md border border-slate-200 p-4">
          <div className="flex gap-3">
            <Input
              type="text"
              value={newMessage}
              onChange={(e) => setNewMessage(e.target.value)}
              placeholder={
                session.session_status === 'ended'
                  ? 'Chat has ended'
                  : isConnected && isAgent
                    ? 'Type your message...'
                    : 'Join the chat to respond'
              }
              disabled={session.session_status === 'ended' || !isConnected || !isAgent || sending}
              className="flex-1 border border-slate-300 rounded-lg px-4 py-2.5 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 disabled:bg-gray-100 disabled:cursor-not-allowed"
              autoFocus
            />
            <Button
              type="submit"
              disabled={!newMessage.trim() || session.session_status === 'ended' || !isConnected || !isAgent || sending}
              className="bg-gradient-to-r from-indigo-600 to-blue-600 hover:from-indigo-700 hover:to-blue-700 text-white px-6 py-2.5 rounded-lg font-semibold"
            >
              {sending ? (
                <div className="animate-spin rounded-full h-5 w-5 border-2 border-white border-t-transparent"></div>
              ) : (
                <Send className="w-5 h-5" />
              )}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
