/**
 * Live Chat Dashboard - COMPLETELY REBUILT
 * Professional agent queue/dashboard with real-time updates
 * Features: Priority queue, agent presence, quick stats, notifications
 */

import { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import {
  ArrowLeft, MessageSquare, User, Clock, AlertCircle, CheckCircle2, Bell,
  Zap, TrendingUp, Users, Phone, Mail, Eye, EyeOff
} from "lucide-react";
import logo from "@/assets/amrobot-logo.png";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

interface LiveChatSession {
  id: string;
  chatbot_id: string;
  customer_name?: string;
  customer_email?: string;
  customer_phone?: string;
  is_vip: boolean;
  escalation_reason: string;
  ai_summary: string;
  session_status: 'waiting' | 'active' | 'ended' | 'abandoned';
  human_joined: boolean;
  human_joined_at?: string;
  created_at: string;
  session_ended_at?: string;
  live_chat_url?: string;
  total_messages?: number;
  agent_name?: string;
}

interface AgentPresence {
  agent_id: string;
  agent_name: string;
  status: 'online' | 'away' | 'offline';
  last_seen: string;
  active_chats: number;
}

export default function LiveChatDashboard() {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [sessions, setSessions] = useState<LiveChatSession[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'all' | 'waiting' | 'active' | 'ended'>('waiting');
  const [agentPresence, setAgentPresence] = useState<AgentPresence | null>(null);
  const [agentStatus, setAgentStatus] = useState<'online' | 'away' | 'offline'>('online');
  const [isStatusDropdownOpen, setIsStatusDropdownOpen] = useState(false);

  const subscriptionsRef = useRef<any[]>([]);
  const presenceTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  // Initialize agent presence and fetch sessions
  useEffect(() => {
    initializeAgent();
    fetchSessions();
    setupRealTimeSubscription();

    return () => {
      subscriptionsRef.current.forEach(sub => {
        if (sub) sub.unsubscribe();
      });
      if (presenceTimeoutRef.current) {
        clearTimeout(presenceTimeoutRef.current);
      }
    };
  }, []);

  // Refresh sessions when filter changes
  useEffect(() => {
    fetchSessions();
  }, [filter]);

  // Update agent presence periodically
  useEffect(() => {
    const heartbeatInterval = setInterval(() => {
      if (agentStatus === 'online') {
        updateAgentPresence('online');
      }
    }, 30000); // Every 30 seconds

    return () => clearInterval(heartbeatInterval);
  }, [agentStatus]);

  // Initialize agent presence
  const initializeAgent = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Not authenticated');

      // Create or update agent presence record
      await updateAgentPresence('online');

      // Set offline when tab closes
      window.addEventListener('beforeunload', () => {
        updateAgentPresence('offline');
      });
    } catch (error) {
      console.error('Error initializing agent:', error);
    }
  };

  // Update agent presence in database
  const updateAgentPresence = async (status: 'online' | 'away' | 'offline') => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      // For now, we'll store presence in a simple way
      // In production, you'd want a dedicated presence table
      const presenceKey = `agent_presence_${user.id}`;
      localStorage.setItem(presenceKey, JSON.stringify({
        status,
        last_seen: new Date().toISOString(),
        user_id: user.id
      }));

      setAgentStatus(status);
    } catch (error) {
      console.error('Error updating presence:', error);
    }
  };

  // Change agent status
  const changeAgentStatus = async (newStatus: 'online' | 'away' | 'offline') => {
    setAgentStatus(newStatus);
    await updateAgentPresence(newStatus);
    setIsStatusDropdownOpen(false);

    toast({
      title: `Status updated`,
      description: `You are now ${newStatus}`,
      duration: 2000,
    });
  };

  const fetchSessions = async () => {
    setLoading(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Not authenticated');

      // Get user's chatbots
      const { data: chatbots } = await supabase
        .from('chatbots')
        .select('id')
        .eq('user_id', user.id);

      if (!chatbots || chatbots.length === 0) {
        setSessions([]);
        return;
      }

      const chatbotIds = chatbots.map(c => c.id);

      // Get live chat sessions with proper ordering
      let query = supabase
        .from('live_chat_sessions')
        .select('*')
        .in('chatbot_id', chatbotIds)
        .order('created_at', { ascending: false });

      if (filter !== 'all') {
        query = query.eq('session_status', filter);
      }

      const { data, error } = await query;

      if (error) throw error;

      // Sort by priority: VIP waiting > regular waiting > active > ended
      const sortedSessions = (data || []).sort((a, b) => {
        // Priority scoring
        const scoreA = getSessionPriority(a);
        const scoreB = getSessionPriority(b);
        return scoreB - scoreA;
      });

      setSessions(sortedSessions);
    } catch (error: any) {
      console.error('Error fetching sessions:', error);
      toast({
        variant: "destructive",
        title: "Error loading chat sessions",
        description: error.message,
      });
    } finally {
      setLoading(false);
    }
  };

  // Calculate session priority for queue ordering
  const getSessionPriority = (session: LiveChatSession): number => {
    let score = 0;

    // VIP priority
    if (session.is_vip) score += 100;

    // Status priority
    switch (session.session_status) {
      case 'waiting':
        score += 50;
        break;
      case 'active':
        score += 25;
        break;
      case 'ended':
        score += 0;
        break;
      case 'abandoned':
        score -= 50;
        break;
    }

    // Time waiting (older = higher priority)
    const minutesWaiting = (Date.now() - new Date(session.created_at).getTime()) / 60000;
    score += Math.min(minutesWaiting, 30);

    return score;
  };

  const setupRealTimeSubscription = () => {
    try {
      const channel = supabase
        .channel('live-chat-sessions-dashboard')
        .on(
          'postgres_changes',
          {
            event: '*',
            schema: 'public',
            table: 'live_chat_sessions',
          },
          (payload) => {
            console.log('Live chat session update:', payload.eventType);
            fetchSessions();

            // Notify on new waiting session
            if (payload.eventType === 'INSERT' && payload.new.session_status === 'waiting') {
              toast({
                title: "New chat incoming! 🔔",
                description: `${payload.new.customer_name || 'Customer'} needs support`,
                duration: 5000,
              });
            }
          }
        )
        .subscribe();

      subscriptionsRef.current.push(channel);
    } catch (error) {
      console.error('Error setting up subscription:', error);
    }
  };

  const joinChat = (sessionId: string) => {
    // Open in new tab so agent can see multiple chats
    window.open(`/live-chat/${sessionId}`, '_blank');
  };

  const getStatusBadge = (status: string, humanJoined: boolean) => {
    const variants: Record<string, any> = {
      waiting: {
        icon: Clock,
        color: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-100',
        text: 'Waiting for Agent',
        pulse: true
      },
      active: {
        icon: CheckCircle2,
        color: 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-100',
        text: humanJoined ? 'Agent Connected' : 'Customer Connected',
        pulse: false
      },
      ended: {
        icon: CheckCircle2,
        color: 'bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-100',
        text: 'Ended',
        pulse: false
      },
      abandoned: {
        icon: AlertCircle,
        color: 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-100',
        text: 'Abandoned',
        pulse: false
      },
    };

    const config = variants[status] || variants.waiting;
    const Icon = config.icon;

    return (
      <Badge className={`${config.color} border-0 gap-1 ${config.pulse ? 'animate-pulse' : ''}`}>
        <Icon className="w-3 h-3" />
        {config.text}
      </Badge>
    );
  };

  const getWaitTime = (createdAt: string): string => {
    const date = new Date(createdAt);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);

    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins}m`;

    const diffHours = Math.floor(diffMins / 60);
    if (diffHours < 24) return `${diffHours}h`;

    const diffDays = Math.floor(diffHours / 24);
    return `${diffDays}d`;
  };

  const formatTime = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  // Calculate stats
  const stats = {
    waiting: sessions.filter(s => s.session_status === 'waiting').length,
    active: sessions.filter(s => s.session_status === 'active').length,
    ended: sessions.filter(s => s.session_status === 'ended').length,
    vipWaiting: sessions.filter(s => s.session_status === 'waiting' && s.is_vip).length,
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100">
      {/* Header */}
      <header className="border-b border-slate-200 bg-white shadow-sm sticky top-0 z-50">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <img src={logo} alt="AmroBot Logo" className="w-8 h-8" />
            <Button variant="ghost" onClick={() => navigate("/dashboard")} className="hover:bg-slate-100">
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back to Dashboard
            </Button>
          </div>

          <div className="flex items-center gap-4">
            {/* Agent Status Dropdown */}
            <div className="relative">
              <Button
                variant="outline"
                onClick={() => setIsStatusDropdownOpen(!isStatusDropdownOpen)}
                className={`rounded-full px-4 py-2 flex items-center gap-2 transition-all duration-200 ${
                  agentStatus === 'online'
                    ? 'bg-green-50 border-green-200 text-green-800'
                    : agentStatus === 'away'
                      ? 'bg-yellow-50 border-yellow-200 text-yellow-800'
                      : 'bg-gray-50 border-gray-200 text-gray-800'
                }`}
              >
                <span
                  className={`w-2 h-2 rounded-full ${
                    agentStatus === 'online'
                      ? 'bg-green-600 animate-pulse'
                      : agentStatus === 'away'
                        ? 'bg-yellow-600'
                        : 'bg-gray-600'
                  }`}
                ></span>
                <span className="font-semibold capitalize">{agentStatus}</span>
              </Button>

              {/* Dropdown Menu */}
              {isStatusDropdownOpen && (
                <div className="absolute right-0 mt-2 bg-white border border-slate-200 rounded-lg shadow-lg z-10 min-w-[150px]">
                  <button
                    onClick={() => changeAgentStatus('online')}
                    className={`w-full px-4 py-2 text-left text-sm font-medium hover:bg-slate-50 flex items-center gap-2 ${
                      agentStatus === 'online' ? 'bg-green-50 text-green-700' : 'text-gray-700'
                    }`}
                  >
                    <span className="w-2 h-2 rounded-full bg-green-600"></span>
                    Online
                  </button>
                  <button
                    onClick={() => changeAgentStatus('away')}
                    className={`w-full px-4 py-2 text-left text-sm font-medium hover:bg-slate-50 flex items-center gap-2 ${
                      agentStatus === 'away' ? 'bg-yellow-50 text-yellow-700' : 'text-gray-700'
                    }`}
                  >
                    <span className="w-2 h-2 rounded-full bg-yellow-600"></span>
                    Away
                  </button>
                  <button
                    onClick={() => changeAgentStatus('offline')}
                    className={`w-full px-4 py-2 text-left text-sm font-medium hover:bg-slate-50 flex items-center gap-2 ${
                      agentStatus === 'offline' ? 'bg-gray-50 text-gray-700' : 'text-gray-700'
                    }`}
                  >
                    <span className="w-2 h-2 rounded-full bg-gray-600"></span>
                    Offline
                  </button>
                </div>
              )}
            </div>

            {/* Live Badge */}
            <Badge className="bg-red-500/10 text-red-600 border-red-200/50 animate-pulse">
              <span className="w-2 h-2 rounded-full bg-red-600 animate-pulse mr-2"></span>
              Live
            </Badge>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-4 py-8 max-w-7xl">
        {/* Title & Description */}
        <div className="mb-8">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h1 className="text-4xl font-bold text-gray-900 mb-2 flex items-center gap-3">
                <MessageSquare className="w-8 h-8 text-indigo-600" />
                Live Chat Queue
              </h1>
              <p className="text-gray-600 text-lg">
                Manage and respond to customer support requests in real-time
              </p>
            </div>
          </div>

          {/* Quick Stats */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mt-6">
            <Card className="p-4 bg-gradient-to-br from-yellow-50 to-orange-50 border-yellow-200/50">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-yellow-700 font-semibold">Waiting</p>
                  <p className="text-3xl font-bold text-yellow-900 mt-1">{stats.waiting}</p>
                  {stats.vipWaiting > 0 && (
                    <p className="text-xs text-yellow-700 mt-1">👑 {stats.vipWaiting} VIP</p>
                  )}
                </div>
                <Clock className="w-8 h-8 text-yellow-600 opacity-50" />
              </div>
            </Card>

            <Card className="p-4 bg-gradient-to-br from-green-50 to-emerald-50 border-green-200/50">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-green-700 font-semibold">Active</p>
                  <p className="text-3xl font-bold text-green-900 mt-1">{stats.active}</p>
                </div>
                <CheckCircle2 className="w-8 h-8 text-green-600 opacity-50" />
              </div>
            </Card>

            <Card className="p-4 bg-gradient-to-br from-blue-50 to-indigo-50 border-blue-200/50">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-blue-700 font-semibold">Ended Today</p>
                  <p className="text-3xl font-bold text-blue-900 mt-1">{stats.ended}</p>
                </div>
                <CheckCircle2 className="w-8 h-8 text-blue-600 opacity-50" />
              </div>
            </Card>

            <Card className="p-4 bg-gradient-to-br from-purple-50 to-pink-50 border-purple-200/50">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-purple-700 font-semibold">Status</p>
                  <p className="text-lg font-bold text-purple-900 mt-1 capitalize">{agentStatus}</p>
                  <p className="text-xs text-purple-700 mt-1">Ready to chat</p>
                </div>
                {agentStatus === 'online' ? (
                  <Eye className="w-8 h-8 text-green-600 opacity-50" />
                ) : (
                  <EyeOff className="w-8 h-8 text-gray-400 opacity-50" />
                )}
              </div>
            </Card>
          </div>
        </div>

        {/* Filter Buttons */}
        <div className="flex gap-2 mb-6 flex-wrap">
          <Button
            variant={filter === 'waiting' ? 'default' : 'outline'}
            onClick={() => setFilter('waiting')}
            className={`rounded-lg font-semibold ${
              filter === 'waiting'
                ? 'bg-yellow-600 hover:bg-yellow-700 text-white'
                : 'border-slate-200 hover:bg-slate-50'
            }`}
          >
            <Clock className="w-4 h-4 mr-2" />
            Waiting ({stats.waiting})
          </Button>
          <Button
            variant={filter === 'active' ? 'default' : 'outline'}
            onClick={() => setFilter('active')}
            className={`rounded-lg font-semibold ${
              filter === 'active'
                ? 'bg-green-600 hover:bg-green-700 text-white'
                : 'border-slate-200 hover:bg-slate-50'
            }`}
          >
            <CheckCircle2 className="w-4 h-4 mr-2" />
            Active ({stats.active})
          </Button>
          <Button
            variant={filter === 'all' ? 'default' : 'outline'}
            onClick={() => setFilter('all')}
            className={`rounded-lg font-semibold ${
              filter === 'all'
                ? 'bg-indigo-600 hover:bg-indigo-700 text-white'
                : 'border-slate-200 hover:bg-slate-50'
            }`}
          >
            <Zap className="w-4 h-4 mr-2" />
            All
          </Button>
        </div>

        {/* Sessions Table */}
        <Card className="shadow-lg border-slate-200">
          <div className="rounded-lg border border-slate-200 overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow className="bg-gradient-to-r from-slate-50 to-slate-100 border-b border-slate-200">
                  <TableHead className="font-bold text-gray-900">Customer</TableHead>
                  <TableHead className="font-bold text-gray-900">Issue</TableHead>
                  <TableHead className="font-bold text-gray-900">Status</TableHead>
                  <TableHead className="font-bold text-gray-900">Waiting</TableHead>
                  <TableHead className="font-bold text-gray-900 text-right">Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading ? (
                  <TableRow>
                    <TableCell colSpan={5} className="text-center py-12">
                      <div className="flex justify-center items-center gap-2">
                        <div className="w-3 h-3 rounded-full bg-indigo-600 animate-bounce" style={{ animationDelay: '0ms' }}></div>
                        <div className="w-3 h-3 rounded-full bg-indigo-600 animate-bounce" style={{ animationDelay: '150ms' }}></div>
                        <div className="w-3 h-3 rounded-full bg-indigo-600 animate-bounce" style={{ animationDelay: '300ms' }}></div>
                        <span className="text-gray-600 font-medium ml-2">Loading sessions...</span>
                      </div>
                    </TableCell>
                  </TableRow>
                ) : sessions.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={5} className="text-center py-12">
                      <div className="flex flex-col items-center justify-center">
                        <MessageSquare className="w-12 h-12 text-gray-300 mb-3" />
                        <p className="text-gray-600 font-medium">No chat sessions yet</p>
                        <p className="text-gray-500 text-sm">Customers will appear here when they request live chat support</p>
                      </div>
                    </TableCell>
                  </TableRow>
                ) : (
                  sessions.map((session) => (
                    <TableRow key={session.id} className="hover:bg-slate-50 border-b border-slate-100 transition-colors duration-150">
                      <TableCell>
                        <div className="flex items-center gap-3">
                          <div className="relative">
                            <div className="w-10 h-10 rounded-full bg-gradient-to-br from-indigo-500 to-blue-600 flex items-center justify-center flex-shrink-0">
                              <User className="w-5 h-5 text-white" />
                            </div>
                            {session.is_vip && (
                              <span className="absolute -top-1 -right-1 text-lg">👑</span>
                            )}
                          </div>
                          <div>
                            <div className="font-bold text-gray-900">
                              {session.customer_name || "Anonymous"}
                            </div>
                            {session.customer_email && (
                              <div className="text-xs text-gray-600 flex items-center gap-1 mt-1">
                                <Mail className="w-3 h-3" />
                                {session.customer_email}
                              </div>
                            )}
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="max-w-sm">
                          <p className="text-sm font-medium text-gray-900 line-clamp-2">
                            {session.escalation_reason || session.ai_summary || 'Support request'}
                          </p>
                        </div>
                      </TableCell>
                      <TableCell>
                        {getStatusBadge(session.session_status, session.human_joined)}
                      </TableCell>
                      <TableCell>
                        <span className={`text-sm font-bold ${
                          session.session_status === 'waiting'
                            ? 'text-yellow-700'
                            : 'text-gray-600'
                        }`}>
                          {getWaitTime(session.created_at)}
                        </span>
                      </TableCell>
                      <TableCell className="text-right">
                        {session.session_status === 'waiting' || session.session_status === 'active' ? (
                          <Button
                            size="sm"
                            onClick={() => joinChat(session.id)}
                            className={`rounded-lg font-semibold ${
                              session.session_status === 'waiting'
                                ? 'bg-gradient-to-r from-indigo-600 to-blue-600 hover:from-indigo-700 hover:to-blue-700 text-white'
                                : 'bg-green-600 hover:bg-green-700 text-white'
                            }`}
                          >
                            <MessageSquare className="w-4 h-4 mr-2" />
                            {session.human_joined ? 'Continue' : 'Join'}
                          </Button>
                        ) : (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => joinChat(session.id)}
                            className="rounded-lg"
                          >
                            View
                          </Button>
                        )}
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </Card>

        {/* Help Card */}
        {stats.waiting > 0 && (
          <Card className="p-6 mt-6 bg-gradient-to-r from-indigo-50 to-blue-50 dark:from-indigo-950/20 dark:to-blue-950/20 border-indigo-200 dark:border-indigo-800">
            <div className="flex items-start gap-4">
              <Zap className="w-6 h-6 text-indigo-600 flex-shrink-0 mt-1 animate-pulse" />
              <div>
                <h3 className="font-bold text-lg text-gray-900 mb-2">
                  ⚡ {stats.waiting} Customer{stats.waiting !== 1 ? 's' : ''} Waiting
                </h3>
                <p className="text-sm text-gray-700 mb-3">
                  Your customers are ready to chat! Click "Join" to start helping them in real-time.
                </p>
                <ul className="text-sm text-gray-700 space-y-1">
                  <li>✓ Messages arrive instantly</li>
                  <li>✓ Full conversation context provided</li>
                  <li>✓ Customer sees you're online</li>
                  {stats.vipWaiting > 0 && (
                    <li className="font-semibold text-yellow-700">👑 {stats.vipWaiting} VIP customer{stats.vipWaiting !== 1 ? 's' : ''} waiting!</li>
                  )}
                </ul>
              </div>
            </div>
          </Card>
        )}
      </main>
    </div>
  );
}
