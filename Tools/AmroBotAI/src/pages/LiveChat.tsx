/**
 * LIVE CHAT - PROFESSIONAL REAL-TIME INTERFACE
 * Rebuilt from scratch with guaranteed real-time message updates
 */

import { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import {
  Send, UserPlus, X, MessageCircle, Clock, User,
  Mail, Phone, CheckCircle2, Users as UsersIcon, Timer, TimerOff
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useToast } from '@/hooks/use-toast';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

interface Message {
  id: string;
  content: string;
  sender_type: 'customer' | 'human' | 'system';
  sender_name?: string;
  created_at: string;
}

interface LiveChatSession {
  id: string;
  chatbot_id: string;
  customer_name?: string;
  customer_email?: string;
  customer_phone?: string;
  escalation_reason?: string;
  ai_summary?: string;
  session_status: 'waiting' | 'active' | 'ended';
  human_joined: boolean;
  created_at: string;
}

export default function LiveChat() {
  const { sessionId } = useParams<{ sessionId: string }>();
  const navigate = useNavigate();
  const { toast } = useToast();

  const [session, setSession] = useState<LiveChatSession | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [teamMembers, setTeamMembers] = useState<any[]>([]);
  const [isInviteDialogOpen, setIsInviteDialogOpen] = useState(false);
  const [selectedTeamMember, setSelectedTeamMember] = useState('');

  // Inactivity timer state
  const [inactivityTimerActive, setInactivityTimerActive] = useState(false);
  const [timeRemaining, setTimeRemaining] = useState(300); // 5 minutes in seconds
  const inactivityTimerRef = useRef<NodeJS.Timeout | null>(null);
  const lastCustomerMessageRef = useRef<string | null>(null);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const realtimeChannelRef = useRef<any>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  useEffect(() => {
    if (!sessionId) return;
    initializeChat();

    return () => {
      if (realtimeChannelRef.current) {
        supabase.removeChannel(realtimeChannelRef.current);
      }
    };
  }, [sessionId]);

  const initializeChat = async () => {
    try {
      setLoading(true);

      // Get user
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        navigate('/auth');
        return;
      }

      // Load session
      const { data: sessionData, error: sessionError } = await supabase
        .from('live_chat_sessions')
        .select('*')
        .eq('id', sessionId)
        .single();

      if (sessionError || !sessionData) {
        toast({
          variant: 'destructive',
          title: 'Chat not found',
          description: 'This chat session does not exist.',
        });
        return;
      }

      // Check access (owner or team member)
      const { data: chatbot } = await supabase
        .from('chatbots')
        .select('user_id')
        .eq('id', sessionData.chatbot_id)
        .maybeSingle();

      const isOwner = chatbot && chatbot.user_id === user.id;

      const { data: teamMember } = await supabase
        .from('team_members')
        .select('id')
        .eq('chatbot_id', sessionData.chatbot_id)
        .eq('email', user.email)
        .eq('is_active', true)
        .maybeSingle();

      if (!isOwner && !teamMember) {
        toast({
          variant: 'destructive',
          title: 'Access denied',
          description: 'You do not have permission to access this chat.',
        });
        navigate('/dashboard');
        return;
      }

      setSession(sessionData);

      // Auto-join if needed
      if (!sessionData.human_joined && sessionData.session_status === 'waiting') {
        await supabase
          .from('live_chat_sessions')
          .update({
            human_joined: true,
            human_joined_at: new Date().toISOString(),
            session_status: 'active',
            agent_name: user.email?.split('@')[0] || 'Agent',
            owner_id: user.id
          })
          .eq('id', sessionId);

        await supabase
          .from('live_chat_messages')
          .insert({
            session_id: sessionId,
            content: '✅ Agent has joined the chat',
            sender_type: 'system',
            sender_name: 'System',
          });
      }

      // Load messages
      await loadMessages();

      // Load team members
      await loadTeamMembers(sessionData.chatbot_id);

      // Setup realtime
      setupRealtime();

    } catch (error: any) {
      console.error('Error:', error);
      toast({
        variant: 'destructive',
        title: 'Error',
        description: error.message,
      });
    } finally {
      setLoading(false);
    }
  };

  const loadMessages = async () => {
    const { data: msgs } = await supabase
      .from('live_chat_messages')
      .select('*')
      .eq('session_id', sessionId)
      .order('created_at', { ascending: true });

    if (msgs) {
      setMessages(msgs.map(m => ({
        id: m.id,
        content: m.content,
        sender_type: m.sender_type,
        sender_name: m.sender_name,
        created_at: m.created_at
      })));
    }
  };

  const loadTeamMembers = async (chatbotId: string) => {
    const { data } = await supabase
      .from('team_members')
      .select('*')
      .eq('chatbot_id', chatbotId)
      .eq('is_active', true);

    setTeamMembers(data || []);
  };

  const setupRealtime = () => {
    console.log('🔄 Setting up realtime for session:', sessionId);

    // Remove old channel
    if (realtimeChannelRef.current) {
      supabase.removeChannel(realtimeChannelRef.current);
    }

    // Create new channel
    const channel = supabase
      .channel(`live-chat-${sessionId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'live_chat_messages',
          filter: `session_id=eq.${sessionId}`
        },
        (payload) => {
          console.log('🔥 NEW MESSAGE RECEIVED:', payload.new);

          const newMsg = payload.new as any;

          // Add message IMMEDIATELY
          setMessages(current => {
            // Check duplicate
            if (current.some(m => m.id === newMsg.id)) {
              console.log('⚠️ Duplicate, skipping');
              return current;
            }

            console.log('✅ ADDING MESSAGE TO STATE');
            return [...current, {
              id: newMsg.id,
              content: newMsg.content,
              sender_type: newMsg.sender_type,
              sender_name: newMsg.sender_name || 'Unknown',
              created_at: newMsg.created_at
            }];
          });
        }
      )
      .subscribe((status) => {
        console.log('📡 Subscription status:', status);
      });

    realtimeChannelRef.current = channel;
  };

  const sendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMessage.trim() || sending) return;

    const content = newMessage.trim();
    setNewMessage('');
    setSending(true);

    try {
      const { error } = await supabase
        .from('live_chat_messages')
        .insert({
          session_id: sessionId,
          content,
          sender_type: 'human',
          sender_name: 'Agent'
        });

      if (error) throw error;
      inputRef.current?.focus();
    } catch (error: any) {
      console.error('Send error:', error);
      setNewMessage(content);
      toast({
        variant: 'destructive',
        title: 'Failed to send message',
        description: 'Please try again',
      });
    } finally {
      setSending(false);
    }
  };

  const inviteTeammate = async () => {
    if (!selectedTeamMember) return;

    try {
      const member = teamMembers.find(m => m.id === selectedTeamMember);
      if (!member) return;

      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      await supabase
        .from('live_chat_participants')
        .insert({
          session_id: sessionId,
          team_member_id: member.id,
          agent_name: member.name,
          agent_email: member.email,
          invited_by: user.id,
          is_active: true
        });

      await supabase.functions.invoke('send-team-invite', {
        body: {
          sessionId,
          teamMemberEmail: member.email,
          teamMemberName: member.name,
          invitedBy: user.email
        }
      });

      toast({
        title: 'Teammate invited',
        description: `${member.name} has been notified`,
      });

      setIsInviteDialogOpen(false);
      setSelectedTeamMember('');
    } catch (error: any) {
      console.error('Invite error:', error);
      toast({
        variant: 'destructive',
        title: 'Failed to invite',
        description: error.message,
      });
    }
  };

  // Inactivity timer functions
  const startInactivityTimer = () => {
    // Stop any existing timer
    stopInactivityTimer();

    setInactivityTimerActive(true);
    setTimeRemaining(300); // Reset to 5 minutes

    // Start countdown
    inactivityTimerRef.current = setInterval(() => {
      setTimeRemaining((prev) => {
        if (prev <= 1) {
          // Time's up - auto end session
          autoEndSession();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    toast({
      title: 'Inactivity Timer Started',
      description: 'Session will auto-close if customer is inactive for 5 minutes',
    });
  };

  const stopInactivityTimer = () => {
    if (inactivityTimerRef.current) {
      clearInterval(inactivityTimerRef.current);
      inactivityTimerRef.current = null;
    }
    setInactivityTimerActive(false);
    setTimeRemaining(300);
  };

  const autoEndSession = async () => {
    stopInactivityTimer();

    // Send system message
    await supabase
      .from('live_chat_messages')
      .insert({
        session_id: sessionId,
        content: '⏱️ Session ended due to customer inactivity (5 minutes)',
        sender_type: 'system',
        sender_name: 'System',
      });

    // End session
    await supabase
      .from('live_chat_sessions')
      .update({
        session_status: 'ended',
        session_ended_at: new Date().toISOString(),
      })
      .eq('id', sessionId);

    toast({
      title: 'Session Auto-Ended',
      description: 'Customer was inactive for 5 minutes',
    });

    setTimeout(() => navigate('/live-chat-dashboard'), 2000);
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  // Monitor customer messages - stop timer if customer replies
  useEffect(() => {
    if (!inactivityTimerActive || messages.length === 0) return;

    const lastMessage = messages[messages.length - 1];

    // If customer sent a message, stop the timer
    if (lastMessage.sender_type === 'customer' && lastMessage.id !== lastCustomerMessageRef.current) {
      lastCustomerMessageRef.current = lastMessage.id;
      stopInactivityTimer();

      toast({
        title: 'Timer Stopped',
        description: 'Customer replied - inactivity timer reset',
      });
    }
  }, [messages, inactivityTimerActive]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      stopInactivityTimer();
    };
  }, []);

  const endSession = async () => {
    if (!window.confirm('End this chat session?')) return;

    stopInactivityTimer();

    await supabase
      .from('live_chat_sessions')
      .update({
        session_status: 'ended',
        session_ended_at: new Date().toISOString(),
      })
      .eq('id', sessionId);

    toast({ title: 'Session ended' });
    setTimeout(() => navigate('/live-chat-dashboard'), 2000);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-cyan-500 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-cyan-400 text-lg font-semibold">Loading chat...</p>
        </div>
      </div>
    );
  }

  if (!session) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 flex items-center justify-center">
        <div className="text-center">
          <X className="w-16 h-16 text-red-500 mx-auto mb-4" />
          <h2 className="text-2xl font-bold text-white mb-2">Chat Not Found</h2>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900">
      {/* Header */}
      <div className="bg-slate-800/50 backdrop-blur-sm border-b border-cyan-500/20 sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <MessageCircle className="w-8 h-8 text-cyan-400" />
              <div>
                <h1 className="text-xl font-bold text-white">Live Chat</h1>
                <p className="text-sm text-gray-400">
                  {session.customer_name || 'Customer'} • {session.session_status}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              {session.session_status !== 'ended' && (
                <>
                  {/* Inactivity Timer Button */}
                  {inactivityTimerActive ? (
                    <div className="flex items-center gap-2">
                      <div className="bg-orange-500/20 border border-orange-500/30 px-3 py-2 rounded-lg flex items-center gap-2">
                        <Timer className="w-4 h-4 text-orange-400 animate-pulse" />
                        <span className="text-orange-400 font-mono font-bold">{formatTime(timeRemaining)}</span>
                      </div>
                      <Button
                        onClick={stopInactivityTimer}
                        variant="outline"
                        size="sm"
                        className="border-orange-500/30 text-orange-400 hover:bg-orange-500/10"
                      >
                        <TimerOff className="w-4 h-4 mr-2" />
                        Stop Timer
                      </Button>
                    </div>
                  ) : (
                    <Button
                      onClick={startInactivityTimer}
                      className="bg-green-500 hover:bg-green-600 text-white"
                    >
                      <Timer className="w-4 h-4 mr-2" />
                      Start Timer
                    </Button>
                  )}

                  <Dialog open={isInviteDialogOpen} onOpenChange={setIsInviteDialogOpen}>
                    <DialogTrigger asChild>
                      <Button className="bg-cyan-500 hover:bg-cyan-600 text-white">
                        <UserPlus className="w-4 h-4 mr-2" />
                        Invite Team
                      </Button>
                    </DialogTrigger>
                    <DialogContent className="bg-slate-800 border-cyan-500/30">
                      <DialogHeader>
                        <DialogTitle className="text-cyan-400">Invite Team Member</DialogTitle>
                        <DialogDescription className="text-gray-400">
                          Invite a team member to join this chat
                        </DialogDescription>
                      </DialogHeader>
                      <div className="space-y-4">
                        {teamMembers.length === 0 ? (
                          <div className="text-center py-8">
                            <UsersIcon className="w-16 h-16 text-gray-600 mx-auto mb-4" />
                            <p className="text-gray-400">No team members available</p>
                            <Button
                              onClick={() => navigate('/team-management')}
                              className="mt-4 bg-cyan-500 hover:bg-cyan-600"
                            >
                              Go to Team Management
                            </Button>
                          </div>
                        ) : (
                          <>
                            <Select value={selectedTeamMember} onValueChange={setSelectedTeamMember}>
                              <SelectTrigger className="bg-slate-900 border-cyan-500/30">
                                <SelectValue placeholder="Select team member" />
                              </SelectTrigger>
                              <SelectContent className="bg-slate-900 border-cyan-500/30">
                                {teamMembers.map((member) => (
                                  <SelectItem key={member.id} value={member.id}>
                                    {member.name} ({member.email})
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                            <Button
                              onClick={inviteTeammate}
                              disabled={!selectedTeamMember}
                              className="w-full bg-cyan-500 hover:bg-cyan-600"
                            >
                              Send Invitation
                            </Button>
                          </>
                        )}
                      </div>
                    </DialogContent>
                  </Dialog>

                  <Button
                    onClick={endSession}
                    variant="destructive"
                    className="bg-red-500/20 hover:bg-red-500/30 text-red-400"
                  >
                    End Chat
                  </Button>
                </>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 py-6">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Chat Area */}
          <div className="lg:col-span-2">
            <div className="bg-slate-800/50 backdrop-blur-sm rounded-xl border border-cyan-500/20 shadow-xl flex flex-col h-[calc(100vh-200px)]">
              {/* Messages */}
              <div className="flex-1 overflow-y-auto p-6 space-y-4">
                {messages.map((msg) => {
                  // Determine message styling based on sender
                  const isCustomer = msg.sender_type === 'customer';
                  const isSystem = msg.sender_type === 'system';
                  const isAgent = msg.sender_type === 'human' && msg.sender_name === 'Agent';
                  const isTeamMember = msg.sender_type === 'human' && msg.sender_name !== 'Agent';

                  let bgColor = 'bg-cyan-500'; // Default agent
                  let textColor = 'text-white';
                  let alignment = 'justify-end';

                  if (isCustomer) {
                    bgColor = 'bg-slate-700';
                    textColor = 'text-white';
                    alignment = 'justify-start';
                  } else if (isSystem) {
                    bgColor = 'bg-cyan-500/20';
                    textColor = 'text-cyan-300';
                    alignment = 'justify-center';
                  } else if (isTeamMember) {
                    bgColor = 'bg-purple-600';
                    textColor = 'text-white';
                    alignment = 'justify-end';
                  }

                  return (
                    <div key={msg.id} className={`flex ${alignment}`}>
                      <div className={`${isSystem ? 'w-full' : 'max-w-[70%]'} rounded-2xl px-4 py-3 ${bgColor} ${textColor}`}>
                        {!isSystem && (
                          <div className="flex items-center gap-2 mb-1">
                            <p className="text-xs font-semibold opacity-90">
                              {msg.sender_name || 'Unknown'}
                            </p>
                            {isTeamMember && (
                              <span className="text-[10px] bg-purple-800/50 px-2 py-0.5 rounded-full">
                                Team Member
                              </span>
                            )}
                            {isCustomer && (
                              <span className="text-[10px] bg-slate-600/50 px-2 py-0.5 rounded-full">
                                Customer
                              </span>
                            )}
                          </div>
                        )}
                        <p className="text-sm leading-relaxed">{msg.content}</p>
                        <p className="text-xs opacity-50 mt-1">
                          {new Date(msg.created_at).toLocaleTimeString()}
                        </p>
                      </div>
                    </div>
                  );
                })}
                <div ref={messagesEndRef} />
              </div>

              {/* Input */}
              {session.session_status !== 'ended' && (
                <form onSubmit={sendMessage} className="p-4 border-t border-cyan-500/20">
                  <div className="flex gap-3">
                    <Input
                      ref={inputRef}
                      value={newMessage}
                      onChange={(e) => setNewMessage(e.target.value)}
                      placeholder="Type your message..."
                      className="flex-1 bg-slate-900 border-cyan-500/30 text-white focus:border-cyan-500"
                      disabled={sending}
                    />
                    <Button
                      type="submit"
                      disabled={!newMessage.trim() || sending}
                      className="bg-cyan-500 hover:bg-cyan-600 px-6"
                    >
                      <Send className="w-5 h-5" />
                    </Button>
                  </div>
                </form>
              )}
            </div>
          </div>

          {/* Customer Info */}
          <div className="space-y-4">
            <div className="bg-slate-800/50 backdrop-blur-sm rounded-xl border border-cyan-500/20 p-6">
              <h3 className="text-lg font-bold text-cyan-400 mb-4 flex items-center gap-2">
                <User className="w-5 h-5" />
                Customer Info
              </h3>
              <div className="space-y-3">
                <div>
                  <p className="text-xs text-gray-400">Name</p>
                  <p className="text-white font-medium">{session.customer_name || 'Unknown'}</p>
                </div>
                {session.customer_email && (
                  <div>
                    <p className="text-xs text-gray-400">Email</p>
                    <p className="text-white font-medium flex items-center gap-2">
                      <Mail className="w-4 h-4 text-cyan-400" />
                      {session.customer_email}
                    </p>
                  </div>
                )}
                {session.customer_phone && (
                  <div>
                    <p className="text-xs text-gray-400">Phone</p>
                    <p className="text-white font-medium flex items-center gap-2">
                      <Phone className="w-4 h-4 text-cyan-400" />
                      {session.customer_phone}
                    </p>
                  </div>
                )}
              </div>
            </div>

            {session.ai_summary && (
              <div className="bg-slate-800/50 backdrop-blur-sm rounded-xl border border-cyan-500/20 p-6">
                <h3 className="text-lg font-bold text-cyan-400 mb-4">AI Summary</h3>
                <p className="text-gray-300 text-sm">{session.ai_summary}</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
