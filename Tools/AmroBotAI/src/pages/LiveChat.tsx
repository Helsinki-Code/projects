/**
 * LIVE CHAT AGENT INTERFACE - COMPLETELY REBUILT
 * Neon Cyan Dark Theme | Auto-Join | Real-Time | Full Chat History
 */

import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { User, MessageCircle, Send, Clock, Phone, Mail, X, UserPlus, Users as UsersIcon } from 'lucide-react';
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

interface LiveChatSession {
  id: string;
  chatbot_id: string;
  conversation_id: string;
  customer_name?: string;
  customer_email?: string;
  customer_phone?: string;
  escalation_reason: string;
  ai_summary: string;
  session_status: 'waiting' | 'active' | 'ended';
  human_joined: boolean;
  owner_id?: string;
  created_at: string;
}

interface Message {
  id: string;
  content: string;
  sender_type: 'customer' | 'human' | 'system';
  sender_name?: string;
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
  const [isAgent, setIsAgent] = useState(false);
  const [teamMembers, setTeamMembers] = useState<any[]>([]);
  const [activeParticipants, setActiveParticipants] = useState<any[]>([]);
  const [isInviteDialogOpen, setIsInviteDialogOpen] = useState(false);
  const [selectedTeamMember, setSelectedTeamMember] = useState<string>('');
  const [forceUpdate, setForceUpdate] = useState(0);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const channelRef = useRef<any>(null);
  const messagesRef = useRef<Message[]>([]);

  // Auto-scroll to bottom
  const scrollToBottom = () => {
    setTimeout(() => {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, 100);
  };

  // Sync messages to ref
  useEffect(() => {
    messagesRef.current = messages;
    scrollToBottom();
  }, [messages]);

  // Load session and auto-join
  useEffect(() => {
    if (!sessionId) return;
    loadSessionAndJoin();

    return () => {
      if (channelRef.current) {
        channelRef.current.unsubscribe();
      }
    };
  }, [sessionId]);

  const loadSessionAndJoin = async () => {
    try {
      setLoading(true);

      // Get current user
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        toast({
          variant: "destructive",
          title: "Authentication required",
          description: "Please log in to access this chat.",
        });
        navigate('/login');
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
          variant: "destructive",
          title: "Chat not found",
          description: "This chat session does not exist or has expired.",
        });
        return;
      }

      // Check if user is owner OR team member
      const { data: chatbot } = await supabase
        .from('chatbots')
        .select('user_id')
        .eq('id', sessionData.chatbot_id)
        .maybeSingle();

      const isOwner = chatbot && chatbot.user_id === user.id;

      // Check if user is a team member for this chatbot
      const { data: teamMember } = await supabase
        .from('team_members')
        .select('id')
        .eq('chatbot_id', sessionData.chatbot_id)
        .eq('email', user.email)
        .eq('is_active', true)
        .maybeSingle();

      if (!isOwner && !teamMember) {
        toast({
          variant: "destructive",
          title: "Access denied",
          description: "You don't have permission to access this chat.",
        });
        navigate('/dashboard');
        return;
      }

      console.log('✅ Access granted:', isOwner ? 'Owner' : 'Team Member');
      setSession(sessionData);
      setIsAgent(true);

      // AUTO-JOIN if not already joined
      if (!sessionData.human_joined && sessionData.session_status === 'waiting') {
        console.log('🤖 AUTO-JOINING as agent...');

        const { error: updateError } = await supabase
          .from('live_chat_sessions')
          .update({
            human_joined: true,
            human_joined_at: new Date().toISOString(),
            session_status: 'active',
            agent_name: user.email?.split('@')[0] || 'Agent',
            owner_id: user.id
          })
          .eq('id', sessionId);

        if (updateError) {
          console.error('Failed to join:', updateError);
        } else {
          // Add join message
          await supabase
            .from('live_chat_messages')
            .insert({
              session_id: sessionId,
              content: '✅ Agent has joined the chat and is ready to help you!',
              sender_type: 'system',
              sender_name: 'System',
            });
        }
      }

      // Load messages
      await loadMessages();

      // Load team members - PASS sessionData directly to avoid state timing issue
      await loadTeamMembers(sessionData);

      // Load active participants
      await loadActiveParticipants();

      // Setup real-time
      setupRealtime();

    } catch (error: any) {
      console.error('Error loading session:', error);
      toast({
        variant: "destructive",
        title: "Error",
        description: error.message || "Failed to load chat session",
      });
    } finally {
      setLoading(false);
    }
  };

  const loadMessages = async () => {
    const { data: msgs, error } = await supabase
      .from('live_chat_messages')
      .select('*')
      .eq('session_id', sessionId)
      .order('created_at', { ascending: true });

    if (error) {
      console.error('Failed to load messages:', error);
      return;
    }

    if (msgs && msgs.length > 0) {
      const mappedMessages = msgs.map(m => ({
        id: m.id,
        content: m.content,
        sender_type: m.sender_type,
        sender_name: m.sender_name,
        created_at: m.created_at
      }));
      messagesRef.current = mappedMessages;
      setMessages(mappedMessages);
    }
  };

  const loadTeamMembers = async (sessionData?: LiveChatSession) => {
    // Use passed sessionData or fall back to state
    const currentSession = sessionData || session;
    if (!currentSession) {
      console.log('⚠️ No session available to load team members');
      return;
    }

    console.log('🔍 Loading team members for chatbot:', currentSession.chatbot_id);

    const { data, error } = await supabase
      .from('team_members')
      .select('*')
      .eq('chatbot_id', currentSession.chatbot_id)
      .eq('is_active', true);

    console.log('👥 Team members loaded:', { data, error, count: data?.length || 0 });

    if (error) {
      console.error('❌ Failed to load team:', error);
      return;
    }

    setTeamMembers(data || []);
  };

  const loadActiveParticipants = async () => {
    const { data, error } = await supabase
      .from('live_chat_participants')
      .select('*')
      .eq('session_id', sessionId)
      .eq('is_active', true);

    if (error) {
      console.error('Failed to load participants:', error);
      return;
    }

    setActiveParticipants(data || []);
  };

  const inviteTeammate = async () => {
    if (!selectedTeamMember) {
      toast({
        variant: "destructive",
        title: "Select a team member",
        description: "Please choose someone to invite",
      });
      return;
    }

    try {
      const member = teamMembers.find(m => m.id === selectedTeamMember);
      if (!member) return;

      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      // Add participant
      const { error } = await supabase
        .from('live_chat_participants')
        .insert({
          session_id: sessionId,
          team_member_id: member.id,
          agent_name: member.name,
          agent_email: member.email,
          invited_by: user.id,
          is_active: true
        });

      if (error) throw error;

      // Send detailed invitation email with chat history
      const { error: emailError } = await supabase.functions.invoke('send-team-invite', {
        body: {
          sessionId: sessionId,
          teamMemberEmail: member.email,
          teamMemberName: member.name,
          invitedBy: user.email
        }
      });

      if (emailError) {
        console.error('Failed to send invite email:', emailError);
      } else {
        console.log('✅ Team invite email sent to:', member.email);
      }

      toast({
        title: "Teammate invited",
        description: `${member.name} has been notified and can join the chat`,
      });

      setIsInviteDialogOpen(false);
      setSelectedTeamMember('');
      loadActiveParticipants();
    } catch (error: any) {
      console.error('Failed to invite:', error);
      toast({
        variant: "destructive",
        title: "Failed to invite",
        description: error.message,
      });
    }
  };

  const setupRealtime = () => {
    console.log('🔄 Setting up realtime subscriptions for session:', sessionId);
    console.log('🔄 Removing any existing channel subscriptions...');

    // Remove any existing subscriptions first
    if (channelRef.current) {
      supabase.removeChannel(channelRef.current);
    }

    const channel = supabase
      .channel(`live-chat-${sessionId}`, {
        config: {
          broadcast: { self: true },
          presence: { key: sessionId }
        }
      })
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'live_chat_messages',
          filter: `session_id=eq.${sessionId}`
        },
        (payload) => {
          console.log('🔥🔥🔥 REALTIME CALLBACK TRIGGERED! 🔥🔥🔥');
          console.log('📨 Full payload:', JSON.stringify(payload, null, 2));
          console.log('📨 Message data:', payload.new);

          const newMsg = payload.new as any;
          console.log('📨 Message ID:', newMsg.id);
          console.log('📨 Message content:', newMsg.content);

          // Get current messages from ref (always up to date)
          const currentMessages = messagesRef.current;
          console.log('📨 Current messages in REF:', currentMessages.length);
          console.log('📨 Current messages IDs:', currentMessages.map(m => m.id));

          // Check if message already exists
          const exists = currentMessages.some(m => m.id === newMsg.id);
          console.log('📨 Does message exist?', exists);

          if (exists) {
            console.log('⚠️⚠️⚠️ DUPLICATE - SKIPPING!');
            return;
          }

          console.log('✅✅✅ ADDING MESSAGE NOW!');
          const newMessage: Message = {
            id: newMsg.id,
            content: newMsg.content,
            sender_type: newMsg.sender_type,
            sender_name: newMsg.sender_name || 'Unknown',
            created_at: newMsg.created_at
          };

          console.log('📨 New message object:', newMessage);

          // Update both state and ref
          const updated = [...currentMessages, newMessage];
          console.log('📨 Updated array length:', updated.length);

          messagesRef.current = updated;
          console.log('📨 Ref updated!');

          setMessages(updated);
          console.log('📨 State updated!');

          console.log('✅ FINAL COUNT:', updated.length);

          // Trigger scroll and force re-render
          setTimeout(scrollToBottom, 100);
          setForceUpdate(prev => {
            console.log('🔄 Force update triggered, prev:', prev);
            return prev + 1;
          });

          console.log('🎉🎉🎉 MESSAGE PROCESSING COMPLETE! 🎉🎉🎉');
        }
      )
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'live_chat_sessions',
          filter: `id=eq.${sessionId}`
        },
        (payload) => {
          const updated = payload.new as LiveChatSession;
          setSession(updated);
        }
      )
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'live_chat_participants',
          filter: `session_id=eq.${sessionId}`
        },
        (payload) => {
          const newParticipant = payload.new;
          console.log('🔔 New team member joined:', newParticipant);

          // Add system message about team member joining
          const joinMsg = {
            id: `system-join-${Date.now()}`,
            content: `🎉 ${newParticipant.agent_name} has joined the chat to assist!`,
            sender_type: 'system',
            sender_name: 'System',
            created_at: new Date().toISOString()
          };

          setMessages(prev => [...prev, joinMsg]);

          // Reload active participants
          loadActiveParticipants();

          // Show toast notification
          toast({
            title: "Team member joined",
            description: `${newParticipant.agent_name} is now in the chat`,
          });
        }
      )
      .subscribe((status, err) => {
        console.log('📡 Realtime subscription status:', status);
        if (err) {
          console.error('❌ Subscription error:', err);
        }
        if (status === 'SUBSCRIBED') {
          console.log('✅ Successfully subscribed to live chat channel!');
        } else if (status === 'CHANNEL_ERROR') {
          console.error('❌ Channel error - subscription failed!');
          toast({
            variant: 'destructive',
            title: 'Connection Error',
            description: 'Real-time updates may not work. Try refreshing the page.',
          });
        } else if (status === 'TIMED_OUT') {
          console.error('⏱️ Subscription timed out!');
        } else if (status === 'CLOSED') {
          console.log('🔌 Channel closed');
        }
      });

    channelRef.current = channel;
    console.log('✅ Realtime channel setup complete');
  };

  const sendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMessage.trim() || !isAgent || sending) return;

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

      setTimeout(() => inputRef.current?.focus(), 100);
    } catch (error: any) {
      console.error('Failed to send:', error);
      setNewMessage(content);
      toast({
        variant: "destructive",
        title: "Failed to send message",
        description: "Please try again",
      });
    } finally {
      setSending(false);
    }
  };

  const endSession = async () => {
    if (!window.confirm('End this chat session?')) return;

    try {
      await supabase
        .from('live_chat_sessions')
        .update({
          session_status: 'ended',
          session_ended_at: new Date().toISOString(),
        })
        .eq('id', sessionId);

      await supabase
        .from('live_chat_messages')
        .insert({
          session_id: sessionId,
          content: '🏁 Chat session ended. Thank you!',
          sender_type: 'system',
          sender_name: 'System',
        });

      toast({
        title: "Session ended",
        description: "Redirecting to dashboard...",
      });

      setTimeout(() => navigate('/live-chat-dashboard'), 2000);
    } catch (error) {
      console.error('Failed to end session:', error);
    }
  };

  const formatTime = (timestamp: string) => {
    return new Date(timestamp).toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-900 flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-cyan-400 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-cyan-400 text-lg font-semibold">Loading chat...</p>
        </div>
      </div>
    );
  }

  if (!session) {
    return (
      <div className="min-h-screen bg-gray-900 flex items-center justify-center">
        <div className="text-center">
          <X className="w-16 h-16 text-red-500 mx-auto mb-4" />
          <h2 className="text-2xl font-bold text-white mb-2">Chat Not Found</h2>
          <p className="text-gray-400 mb-6">This chat session does not exist.</p>
          <Button onClick={() => navigate('/dashboard')} className="bg-cyan-500 hover:bg-cyan-600">
            Go to Dashboard
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-900 flex flex-col">
      {/* HEADER - NEON CYAN */}
      <div className="bg-gray-800 border-b-2 border-cyan-400 shadow-lg shadow-cyan-500/20">
        <div className="max-w-7xl mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <div className="w-12 h-12 bg-gradient-to-br from-cyan-400 to-cyan-600 rounded-full flex items-center justify-center shadow-lg shadow-cyan-500/50">
                <MessageCircle className="w-6 h-6 text-gray-900" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-cyan-400">Live Chat Support</h1>
                <div className="flex items-center space-x-2">
                  <div className="w-2 h-2 rounded-full bg-green-400 animate-pulse"></div>
                  <span className="text-sm text-green-400 font-semibold">
                    {session.session_status === 'active' ? 'Active' : session.session_status === 'ended' ? 'Ended' : 'Waiting'}
                  </span>
                </div>
              </div>
            </div>

            <div className="flex items-center space-x-3">
              <div className="bg-cyan-500/20 text-cyan-400 px-4 py-2 rounded-lg text-sm font-semibold border border-cyan-500/30">
                You're the Agent
              </div>

              {/* Active Participants */}
              {activeParticipants.length > 0 && (
                <div className="flex items-center space-x-2 bg-gray-700/50 px-3 py-2 rounded-lg border border-cyan-500/20">
                  <UsersIcon className="w-4 h-4 text-cyan-400" />
                  <span className="text-sm text-cyan-400 font-semibold">
                    +{activeParticipants.length} teammate{activeParticipants.length !== 1 ? 's' : ''}
                  </span>
                </div>
              )}

              {/* Invite Teammate Dialog - ALWAYS SHOW */}
              {session.session_status !== 'ended' && (
                <Dialog open={isInviteDialogOpen} onOpenChange={setIsInviteDialogOpen}>
                  <DialogTrigger asChild>
                    <Button
                      className="bg-gradient-to-r from-cyan-500 to-cyan-600 hover:from-cyan-600 hover:to-cyan-700 text-white font-bold shadow-lg"
                    >
                      <UserPlus className="w-5 h-5 mr-2" />
                      Invite Team Member
                    </Button>
                  </DialogTrigger>
                  <DialogContent className="bg-gray-800 border-cyan-500/30">
                    <DialogHeader>
                      <DialogTitle className="text-cyan-400 text-xl">Invite Team Member</DialogTitle>
                      <DialogDescription className="text-gray-400">
                        Invite a team member to join this live chat session
                      </DialogDescription>
                    </DialogHeader>
                    <div className="space-y-4 mt-4">
                      {teamMembers.length === 0 ? (
                        <div className="text-center py-8">
                          <UsersIcon className="w-16 h-16 text-gray-600 mx-auto mb-4" />
                          <p className="text-gray-400 mb-2">No team members available</p>
                          <p className="text-sm text-gray-500 mb-4">Add team members in Team Management first</p>
                          <Button
                            onClick={() => navigate('/team-management')}
                            className="bg-cyan-500 hover:bg-cyan-600 text-white"
                          >
                            Go to Team Management
                          </Button>
                        </div>
                      ) : (
                        <>
                          <div>
                            <label className="text-sm text-gray-400 font-semibold mb-2 block">
                              Select Team Member
                            </label>
                            <Select value={selectedTeamMember} onValueChange={setSelectedTeamMember}>
                              <SelectTrigger className="bg-gray-900 border-cyan-500/30 text-white">
                                <SelectValue placeholder="Choose a team member" />
                              </SelectTrigger>
                              <SelectContent className="bg-gray-800 border-cyan-500/30">
                                {teamMembers.map((member) => (
                                  <SelectItem key={member.id} value={member.id}>
                                    {member.name} ({member.email})
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          </div>
                          <Button
                            onClick={inviteTeammate}
                            disabled={!selectedTeamMember}
                            className="w-full bg-gradient-to-r from-cyan-500 to-cyan-600 hover:from-cyan-600 hover:to-cyan-700 text-white font-bold disabled:opacity-50"
                          >
                            <UserPlus className="w-4 h-4 mr-2" />
                            Send Invitation
                          </Button>
                        </>
                      )}
                    </div>
                  </DialogContent>
                </Dialog>
              )}

              {session.session_status !== 'ended' && (
                <Button
                  onClick={endSession}
                  variant="destructive"
                  className="bg-red-600 hover:bg-red-700"
                >
                  End Chat
                </Button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* CUSTOMER INFO PANEL - DARK WITH CYAN ACCENTS */}
      <div className="max-w-7xl mx-auto w-full px-4 py-4">
        <div className="bg-gray-800 rounded-lg border border-cyan-500/30 p-4 shadow-lg">
          <h3 className="text-lg font-bold text-cyan-400 mb-3">Customer Information</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <p className="text-sm text-gray-400 font-semibold">Name</p>
              <p className="text-white font-medium">{session.customer_name || 'Anonymous'}</p>
            </div>
            <div className="flex items-center gap-2">
              <Mail className="w-4 h-4 text-cyan-400" />
              <div>
                <p className="text-sm text-gray-400 font-semibold">Email</p>
                <p className="text-white font-medium text-sm">{session.customer_email || 'Not provided'}</p>
              </div>
            </div>
            {session.customer_phone && (
              <div className="flex items-center gap-2">
                <Phone className="w-4 h-4 text-cyan-400" />
                <div>
                  <p className="text-sm text-gray-400 font-semibold">Phone</p>
                  <p className="text-white font-medium text-sm">{session.customer_phone}</p>
                </div>
              </div>
            )}
          </div>
          {session.escalation_reason && (
            <div className="mt-4 bg-cyan-500/10 border border-cyan-500/30 rounded-lg p-3">
              <p className="text-sm text-cyan-400 font-semibold">📌 Reason</p>
              <p className="text-white text-sm mt-1">{session.escalation_reason}</p>
            </div>
          )}
          {session.ai_summary && (
            <div className="mt-3 bg-cyan-500/10 border border-cyan-500/30 rounded-lg p-3">
              <p className="text-sm text-cyan-400 font-semibold">📋 Chat History Summary</p>
              <p className="text-white text-sm mt-1 whitespace-pre-wrap">{session.ai_summary}</p>
            </div>
          )}
        </div>
      </div>

      {/* MESSAGES - DARK WITH NEON CYAN */}
      <div className="flex-1 max-w-7xl mx-auto w-full px-4 py-4 overflow-hidden flex flex-col">
        <div className="bg-gray-950 rounded-lg border-2 border-cyan-500/30 flex-1 overflow-y-auto p-6 space-y-4 shadow-inner">
          {messages.map((message) => (
            <div
              key={message.id}
              className={`flex ${message.sender_type === 'customer' ? 'justify-end' : 'justify-start'} animate-in fade-in slide-in-from-bottom-2 duration-300`}
            >
              <div className="flex items-start space-x-3 max-w-xl lg:max-w-2xl">
                {message.sender_type !== 'customer' && (
                  <div className={`w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0 shadow-lg ${
                    message.sender_type === 'system'
                      ? 'bg-yellow-500 border-2 border-yellow-400'
                      : 'bg-gradient-to-br from-cyan-400 to-cyan-600 border-2 border-cyan-300'
                  }`}>
                    {message.sender_type === 'system' ? (
                      <MessageCircle className="w-5 h-5 text-gray-900" />
                    ) : (
                      <User className="w-5 h-5 text-gray-900" />
                    )}
                  </div>
                )}
                <div className={message.sender_type === 'customer' ? 'order-2' : 'order-1'}>
                  <div className={`rounded-xl px-5 py-4 shadow-lg border-2 ${
                      message.sender_type === 'customer'
                        ? 'bg-blue-600 text-white border-blue-500' // Customer: blue
                        : message.sender_type === 'system'
                          ? 'bg-yellow-500/20 text-yellow-200 border-yellow-500/50' // System: yellow
                          : 'bg-cyan-500 text-gray-900 border-cyan-400 font-bold' // Agent: NEON CYAN!
                    }`}>
                    {message.sender_type === 'human' && (
                      <p className="text-xs font-bold text-gray-900 mb-1.5">You (Agent)</p>
                    )}
                    <p className={`text-base leading-relaxed whitespace-pre-wrap break-words font-semibold ${
                      message.sender_type === 'customer'
                        ? 'text-white'
                        : message.sender_type === 'system'
                          ? 'text-yellow-200'
                          : 'text-gray-900' // Agent text: DARK on NEON CYAN
                    }`}>
                      {message.content}
                    </p>
                    <p className={`text-xs mt-2.5 font-medium ${
                      message.sender_type === 'customer'
                        ? 'text-blue-200'
                        : message.sender_type === 'system'
                          ? 'text-yellow-300'
                          : 'text-gray-800'
                    }`}>
                      {formatTime(message.created_at)}
                    </p>
                  </div>
                </div>
                {message.sender_type === 'customer' && (
                  <div className="w-10 h-10 bg-blue-600 rounded-full flex items-center justify-center flex-shrink-0 order-1 shadow-lg border-2 border-blue-500">
                    <User className="w-5 h-5 text-white" />
                  </div>
                )}
              </div>
            </div>
          ))}
          <div ref={messagesEndRef} />
        </div>
      </div>

      {/* INPUT AREA - NEON CYAN */}
      <div className="max-w-7xl mx-auto w-full px-4 py-4">
        {session.session_status === 'ended' ? (
          <div className="bg-gray-800 border border-gray-700 rounded-lg p-4">
            <p className="text-gray-400 text-center font-semibold">Chat session has ended.</p>
          </div>
        ) : (
          <form onSubmit={sendMessage} className="bg-gray-800 rounded-lg border-2 border-cyan-500/50 p-4 shadow-lg shadow-cyan-500/10">
            <div className="flex gap-3">
              <Input
                ref={inputRef}
                type="text"
                value={newMessage}
                onChange={(e) => setNewMessage(e.target.value)}
                placeholder="Type your message to the customer..."
                disabled={sending}
                className="flex-1 bg-gray-900 border-2 border-cyan-500/30 rounded-xl px-5 py-3 text-base font-semibold focus:border-cyan-400 focus:ring-2 focus:ring-cyan-500/50 text-white placeholder-gray-500"
                autoFocus
              />
              <Button
                type="submit"
                disabled={!newMessage.trim() || sending}
                className="bg-gradient-to-r from-cyan-500 to-cyan-600 hover:from-cyan-600 hover:to-cyan-700 text-gray-900 px-8 py-3 rounded-xl font-bold text-base shadow-lg shadow-cyan-500/30 border-2 border-cyan-400"
              >
                {sending ? (
                  <div className="animate-spin rounded-full h-5 w-5 border-2 border-gray-900 border-t-transparent"></div>
                ) : (
                  <Send className="w-5 h-5" />
                )}
              </Button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
