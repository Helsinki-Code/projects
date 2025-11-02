/**
 * SUPPORT TICKETS MANAGEMENT DASHBOARD
 * Complete ticket management with real-time updates, assignments, and workflow
 */

import { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Card } from '@/components/ui/card';
import { useToast } from '@/hooks/use-toast';
import {
  Ticket, ArrowLeft, Search, Filter, Clock, User, Mail, Phone,
  MessageSquare, AlertCircle, CheckCircle, XCircle, Users, Send,
  Loader2, Calendar, Edit3, Trash2
} from 'lucide-react';
import {
  Dialog,
  DialogContent,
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
import { Slider } from '@/components/ui/slider';
import { Checkbox } from '@/components/ui/checkbox';

interface SupportTicket {
  id: string;
  ticket_number: string;
  chatbot_id: string;
  customer_name: string;
  customer_email: string;
  customer_phone?: string;
  subject: string;
  description: string;
  priority: number;
  status: 'open' | 'in_progress' | 'on_hold' | 'resolved' | 'closed';
  category?: string;
  assigned_to?: string;
  assigned_team_member_id?: string;
  assigned_at?: string;
  conversation_id?: string;
  ai_summary?: string;
  internal_notes?: string;
  created_at: string;
  updated_at: string;
  resolved_at?: string;
  closed_at?: string;
}

interface TicketComment {
  id: string;
  ticket_id: string;
  author_id?: string;
  author_name: string;
  author_email?: string;
  comment_type: 'comment' | 'internal_note' | 'status_change';
  content: string;
  is_internal: boolean;
  created_at: string;
}

interface TeamMember {
  id: string;
  name: string;
  email: string;
  role: string;
  is_active: boolean;
}

export default function BotTickets() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { toast } = useToast();

  // State
  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [filteredTickets, setFilteredTickets] = useState<SupportTicket[]>([]);
  const [selectedTicket, setSelectedTicket] = useState<SupportTicket | null>(null);
  const [comments, setComments] = useState<TicketComment[]>([]);
  const [teamMembers, setTeamMembers] = useState<TeamMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [priorityFilter, setPriorityFilter] = useState<string>('all');
  const [assignmentFilter, setAssignmentFilter] = useState<string>('all');

  // Comment form
  const [newComment, setNewComment] = useState('');
  const [isInternalNote, setIsInternalNote] = useState(false);
  const [submittingComment, setSubmittingComment] = useState(false);

  // Assignment dialog
  const [isAssignDialogOpen, setIsAssignDialogOpen] = useState(false);
  const [selectedAssignee, setSelectedAssignee] = useState<string>('');

  // Realtime subscriptions
  const ticketsChannelRef = useRef<any>(null);
  const commentsChannelRef = useRef<any>(null);

  useEffect(() => {
    loadInitialData();
    setupRealtimeSubscriptions();

    return () => {
      // Cleanup subscriptions
      if (ticketsChannelRef.current) {
        supabase.removeChannel(ticketsChannelRef.current);
      }
      if (commentsChannelRef.current) {
        supabase.removeChannel(commentsChannelRef.current);
      }
    };
  }, [id]);

  useEffect(() => {
    applyFilters();
  }, [tickets, searchQuery, statusFilter, priorityFilter, assignmentFilter]);

  useEffect(() => {
    if (selectedTicket) {
      loadComments(selectedTicket.id);
    }
  }, [selectedTicket]);

  const loadInitialData = async () => {
    try {
      setLoading(true);
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        navigate('/login');
        return;
      }

      // Load tickets
      const { data: ticketsData, error: ticketsError } = await supabase
        .from('support_tickets')
        .select('*')
        .eq('chatbot_id', id)
        .order('created_at', { ascending: false });

      if (ticketsError) throw ticketsError;
      setTickets(ticketsData || []);

      // Load team members
      const { data: teamData, error: teamError } = await supabase
        .from('team_members')
        .select('*')
        .eq('chatbot_id', id)
        .eq('is_active', true);

      if (teamError) throw teamError;
      setTeamMembers(teamData || []);
    } catch (error: any) {
      console.error('Error loading data:', error);
      toast({
        variant: 'destructive',
        title: 'Error',
        description: error.message,
      });
    } finally {
      setLoading(false);
    }
  };

  const setupRealtimeSubscriptions = () => {
    console.log('🔄 Setting up realtime subscriptions for tickets');

    // Subscribe to tickets changes
    ticketsChannelRef.current = supabase
      .channel(`tickets:${id}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'support_tickets',
          filter: `chatbot_id=eq.${id}`,
        },
        (payload) => {
          console.log('📩 Ticket change:', payload);

          if (payload.eventType === 'INSERT') {
            setTickets((prev) => [payload.new as SupportTicket, ...prev]);
            toast({
              title: 'New Ticket',
              description: `Ticket ${(payload.new as SupportTicket).ticket_number} created`,
            });
          } else if (payload.eventType === 'UPDATE') {
            setTickets((prev) =>
              prev.map((t) => (t.id === payload.new.id ? (payload.new as SupportTicket) : t))
            );
            if (selectedTicket?.id === payload.new.id) {
              setSelectedTicket(payload.new as SupportTicket);
            }
          } else if (payload.eventType === 'DELETE') {
            setTickets((prev) => prev.filter((t) => t.id !== payload.old.id));
            if (selectedTicket?.id === payload.old.id) {
              setSelectedTicket(null);
            }
          }
        }
      )
      .subscribe();
  };

  const loadComments = async (ticketId: string) => {
    try {
      const { data, error } = await supabase
        .from('ticket_comments')
        .select('*')
        .eq('ticket_id', ticketId)
        .order('created_at', { ascending: true });

      if (error) throw error;
      setComments(data || []);

      // Subscribe to comments for this ticket
      if (commentsChannelRef.current) {
        supabase.removeChannel(commentsChannelRef.current);
      }

      commentsChannelRef.current = supabase
        .channel(`comments:${ticketId}`)
        .on(
          'postgres_changes',
          {
            event: 'INSERT',
            schema: 'public',
            table: 'ticket_comments',
            filter: `ticket_id=eq.${ticketId}`,
          },
          (payload) => {
            console.log('💬 New comment:', payload);
            const exists = comments.some((c) => c.id === payload.new.id);
            if (!exists) {
              setComments((prev) => [...prev, payload.new as TicketComment]);
            }
          }
        )
        .subscribe();
    } catch (error: any) {
      console.error('Error loading comments:', error);
    }
  };

  const applyFilters = () => {
    let filtered = [...tickets];

    // Search filter
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(
        (t) =>
          t.ticket_number.toLowerCase().includes(query) ||
          t.subject.toLowerCase().includes(query) ||
          t.customer_name.toLowerCase().includes(query) ||
          t.customer_email.toLowerCase().includes(query)
      );
    }

    // Status filter
    if (statusFilter !== 'all') {
      filtered = filtered.filter((t) => t.status === statusFilter);
    }

    // Priority filter
    if (priorityFilter !== 'all') {
      const priority = parseInt(priorityFilter);
      filtered = filtered.filter((t) => t.priority === priority);
    }

    // Assignment filter
    if (assignmentFilter !== 'all') {
      if (assignmentFilter === 'unassigned') {
        filtered = filtered.filter((t) => !t.assigned_team_member_id && !t.assigned_to);
      } else {
        filtered = filtered.filter((t) => t.assigned_team_member_id === assignmentFilter);
      }
    }

    setFilteredTickets(filtered);
  };

  const updateTicketStatus = async (ticketId: string, newStatus: string) => {
    try {
      const { error } = await supabase
        .from('support_tickets')
        .update({ status: newStatus })
        .eq('id', ticketId);

      if (error) throw error;

      // Add status change comment
      const { data: { user } } = await supabase.auth.getUser();
      await supabase.from('ticket_comments').insert({
        ticket_id: ticketId,
        author_name: user?.email?.split('@')[0] || 'System',
        author_email: user?.email,
        comment_type: 'status_change',
        content: `Status changed to: ${newStatus}`,
        is_internal: true,
      });

      toast({
        title: 'Status Updated',
        description: `Ticket status changed to ${newStatus}`,
      });
    } catch (error: any) {
      console.error('Error updating status:', error);
      toast({
        variant: 'destructive',
        title: 'Error',
        description: error.message,
      });
    }
  };

  const updateTicketPriority = async (ticketId: string, newPriority: number) => {
    try {
      const { error } = await supabase
        .from('support_tickets')
        .update({ priority: newPriority })
        .eq('id', ticketId);

      if (error) throw error;

      toast({
        title: 'Priority Updated',
        description: `Priority changed to ${newPriority}`,
      });
    } catch (error: any) {
      console.error('Error updating priority:', error);
      toast({
        variant: 'destructive',
        title: 'Error',
        description: error.message,
      });
    }
  };

  const assignTicket = async () => {
    if (!selectedTicket || !selectedAssignee) return;

    try {
      const { data: { user } } = await supabase.auth.getUser();

      const { error } = await supabase
        .from('support_tickets')
        .update({
          assigned_team_member_id: selectedAssignee,
          assigned_at: new Date().toISOString(),
          assigned_by: user?.id,
        })
        .eq('id', selectedTicket.id);

      if (error) throw error;

      const assignedMember = teamMembers.find((m) => m.id === selectedAssignee);

      // Add assignment comment
      await supabase.from('ticket_comments').insert({
        ticket_id: selectedTicket.id,
        author_name: user?.email?.split('@')[0] || 'System',
        author_email: user?.email,
        comment_type: 'status_change',
        content: `Ticket assigned to ${assignedMember?.name || 'team member'}`,
        is_internal: true,
      });

      toast({
        title: 'Ticket Assigned',
        description: `Assigned to ${assignedMember?.name}`,
      });

      setIsAssignDialogOpen(false);
      setSelectedAssignee('');
    } catch (error: any) {
      console.error('Error assigning ticket:', error);
      toast({
        variant: 'destructive',
        title: 'Error',
        description: error.message,
      });
    }
  };

  const addComment = async () => {
    if (!selectedTicket || !newComment.trim()) return;

    setSubmittingComment(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();

      const { error } = await supabase.from('ticket_comments').insert({
        ticket_id: selectedTicket.id,
        author_name: user?.email?.split('@')[0] || 'Agent',
        author_email: user?.email,
        comment_type: isInternalNote ? 'internal_note' : 'comment',
        content: newComment,
        is_internal: isInternalNote,
      });

      if (error) throw error;

      setNewComment('');
      setIsInternalNote(false);

      toast({
        title: 'Comment Added',
        description: isInternalNote ? 'Internal note added' : 'Comment posted',
      });
    } catch (error: any) {
      console.error('Error adding comment:', error);
      toast({
        variant: 'destructive',
        title: 'Error',
        description: error.message,
      });
    } finally {
      setSubmittingComment(false);
    }
  };

  const getStatusBadge = (status: string) => {
    const badges = {
      open: 'bg-blue-500/20 text-blue-400 border-blue-500/30',
      in_progress: 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30',
      on_hold: 'bg-purple-500/20 text-purple-400 border-purple-500/30',
      resolved: 'bg-green-500/20 text-green-400 border-green-500/30',
      closed: 'bg-gray-500/20 text-gray-400 border-gray-500/30',
    };
    return badges[status as keyof typeof badges] || badges.open;
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'open': return <AlertCircle className="w-4 h-4" />;
      case 'in_progress': return <Clock className="w-4 h-4" />;
      case 'on_hold': return <MessageSquare className="w-4 h-4" />;
      case 'resolved': return <CheckCircle className="w-4 h-4" />;
      case 'closed': return <XCircle className="w-4 h-4" />;
      default: return <Ticket className="w-4 h-4" />;
    }
  };

  const getPriorityColor = (priority: number) => {
    const colors = {
      1: 'text-gray-400',
      2: 'text-blue-400',
      3: 'text-yellow-400',
      4: 'text-orange-400',
      5: 'text-red-400',
    };
    return colors[priority as keyof typeof colors] || colors[3];
  };

  const getPriorityLabel = (priority: number) => {
    const labels = {
      1: 'Very Low',
      2: 'Low',
      3: 'Medium',
      4: 'High',
      5: 'Critical',
    };
    return labels[priority as keyof typeof labels] || 'Medium';
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-950 flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="w-16 h-16 text-orange-500 animate-spin mx-auto mb-4" />
          <p className="text-orange-400 text-lg font-semibold">Loading tickets...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-950">
      {/* HEADER */}
      <div className="bg-gray-900 border-b border-orange-500/30 shadow-lg">
        <div className="max-w-7xl mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <Button
                variant="ghost"
                onClick={() => navigate(`/bot/${id}`)}
                className="text-orange-400 hover:bg-orange-500/10"
              >
                <ArrowLeft className="w-4 h-4 mr-2" />
                Back to Dashboard
              </Button>
              <div className="flex items-center space-x-3">
                <div className="w-12 h-12 bg-gradient-to-br from-orange-500 to-orange-600 rounded-lg flex items-center justify-center shadow-lg">
                  <Ticket className="w-6 h-6 text-white" />
                </div>
                <div>
                  <h1 className="text-2xl font-bold text-white">Support Tickets</h1>
                  <p className="text-sm text-gray-400">{filteredTickets.length} tickets</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 py-6">
        <div className="grid grid-cols-12 gap-6">
          {/* LEFT PANEL - Ticket List */}
          <div className="col-span-5">
            <Card className="bg-gray-900 border-orange-500/30 shadow-lg">
              <div className="p-4 border-b border-gray-800">
                {/* Search */}
                <div className="relative mb-4">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-500" />
                  <Input
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search tickets..."
                    className="pl-10 bg-gray-950 border-gray-700 text-white"
                  />
                </div>

                {/* Filters */}
                <div className="grid grid-cols-3 gap-2">
                  <Select value={statusFilter} onValueChange={setStatusFilter}>
                    <SelectTrigger className="bg-gray-950 border-gray-700 text-white text-xs">
                      <SelectValue placeholder="Status" />
                    </SelectTrigger>
                    <SelectContent className="bg-gray-900 border-gray-700">
                      <SelectItem value="all">All Status</SelectItem>
                      <SelectItem value="open">Open</SelectItem>
                      <SelectItem value="in_progress">In Progress</SelectItem>
                      <SelectItem value="on_hold">On Hold</SelectItem>
                      <SelectItem value="resolved">Resolved</SelectItem>
                      <SelectItem value="closed">Closed</SelectItem>
                    </SelectContent>
                  </Select>

                  <Select value={priorityFilter} onValueChange={setPriorityFilter}>
                    <SelectTrigger className="bg-gray-950 border-gray-700 text-white text-xs">
                      <SelectValue placeholder="Priority" />
                    </SelectTrigger>
                    <SelectContent className="bg-gray-900 border-gray-700">
                      <SelectItem value="all">All Priority</SelectItem>
                      <SelectItem value="5">Critical</SelectItem>
                      <SelectItem value="4">High</SelectItem>
                      <SelectItem value="3">Medium</SelectItem>
                      <SelectItem value="2">Low</SelectItem>
                      <SelectItem value="1">Very Low</SelectItem>
                    </SelectContent>
                  </Select>

                  <Select value={assignmentFilter} onValueChange={setAssignmentFilter}>
                    <SelectTrigger className="bg-gray-950 border-gray-700 text-white text-xs">
                      <SelectValue placeholder="Assigned" />
                    </SelectTrigger>
                    <SelectContent className="bg-gray-900 border-gray-700">
                      <SelectItem value="all">All Tickets</SelectItem>
                      <SelectItem value="unassigned">Unassigned</SelectItem>
                      {teamMembers.map((member) => (
                        <SelectItem key={member.id} value={member.id}>
                          {member.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {/* Ticket List */}
              <div className="overflow-y-auto" style={{ maxHeight: 'calc(100vh - 300px)' }}>
                {filteredTickets.length === 0 ? (
                  <div className="text-center py-12">
                    <Ticket className="w-16 h-16 text-gray-700 mx-auto mb-4" />
                    <p className="text-gray-500">No tickets found</p>
                  </div>
                ) : (
                  <div className="divide-y divide-gray-800">
                    {filteredTickets.map((ticket) => (
                      <div
                        key={ticket.id}
                        onClick={() => setSelectedTicket(ticket)}
                        className={`p-4 cursor-pointer hover:bg-gray-800/50 transition-colors ${
                          selectedTicket?.id === ticket.id ? 'bg-gray-800 border-l-4 border-orange-500' : ''
                        }`}
                      >
                        <div className="flex items-start justify-between mb-2">
                          <div className="flex-1">
                            <div className="flex items-center space-x-2 mb-1">
                              <span className="text-xs font-mono text-orange-400">{ticket.ticket_number}</span>
                              <span className={`px-2 py-0.5 rounded-full text-xs font-semibold border flex items-center space-x-1 ${getStatusBadge(ticket.status)}`}>
                                {getStatusIcon(ticket.status)}
                                <span>{ticket.status.replace('_', ' ')}</span>
                              </span>
                            </div>
                            <h3 className="text-sm font-semibold text-white mb-1 line-clamp-1">{ticket.subject}</h3>
                            <p className="text-xs text-gray-400 line-clamp-1">{ticket.customer_name}</p>
                          </div>
                          <div className={`text-lg font-bold ${getPriorityColor(ticket.priority)}`}>
                            {ticket.priority}
                          </div>
                        </div>
                        <div className="flex items-center justify-between text-xs text-gray-500">
                          <span>{new Date(ticket.created_at).toLocaleDateString()}</span>
                          {ticket.assigned_team_member_id && (
                            <span className="flex items-center">
                              <Users className="w-3 h-3 mr-1" />
                              Assigned
                            </span>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </Card>
          </div>

          {/* RIGHT PANEL - Ticket Details */}
          <div className="col-span-7">
            {selectedTicket ? (
              <Card className="bg-gray-900 border-orange-500/30 shadow-lg">
                {/* Ticket Header */}
                <div className="p-6 border-b border-gray-800">
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex-1">
                      <div className="flex items-center space-x-2 mb-2">
                        <span className="text-sm font-mono text-orange-400">{selectedTicket.ticket_number}</span>
                        <span className={`px-3 py-1 rounded-full text-xs font-semibold border flex items-center space-x-1 ${getStatusBadge(selectedTicket.status)}`}>
                          {getStatusIcon(selectedTicket.status)}
                          <span>{selectedTicket.status.replace('_', ' ').toUpperCase()}</span>
                        </span>
                        {selectedTicket.category && (
                          <span className="px-3 py-1 rounded-full text-xs font-semibold bg-gray-800 text-gray-400 border border-gray-700">
                            {selectedTicket.category}
                          </span>
                        )}
                      </div>
                      <h2 className="text-2xl font-bold text-white mb-2">{selectedTicket.subject}</h2>
                      <p className="text-sm text-gray-400">Created {new Date(selectedTicket.created_at).toLocaleString()}</p>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="grid grid-cols-3 gap-3">
                    <div>
                      <label className="text-xs text-gray-500 mb-1 block">Status</label>
                      <Select value={selectedTicket.status} onValueChange={(val) => updateTicketStatus(selectedTicket.id, val)}>
                        <SelectTrigger className="bg-gray-950 border-gray-700 text-white">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent className="bg-gray-900 border-gray-700">
                          <SelectItem value="open">Open</SelectItem>
                          <SelectItem value="in_progress">In Progress</SelectItem>
                          <SelectItem value="on_hold">On Hold</SelectItem>
                          <SelectItem value="resolved">Resolved</SelectItem>
                          <SelectItem value="closed">Closed</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <div>
                      <label className="text-xs text-gray-500 mb-1 block">
                        Priority: <span className={`font-bold ${getPriorityColor(selectedTicket.priority)}`}>{getPriorityLabel(selectedTicket.priority)}</span>
                      </label>
                      <Slider
                        value={[selectedTicket.priority]}
                        onValueChange={(val) => updateTicketPriority(selectedTicket.id, val[0])}
                        min={1}
                        max={5}
                        step={1}
                        className="mt-2"
                      />
                    </div>

                    <div>
                      <label className="text-xs text-gray-500 mb-1 block">Assignment</label>
                      <Dialog open={isAssignDialogOpen} onOpenChange={setIsAssignDialogOpen}>
                        <DialogTrigger asChild>
                          <Button variant="outline" className="w-full bg-gray-950 border-gray-700 text-white">
                            <Users className="w-4 h-4 mr-2" />
                            {selectedTicket.assigned_team_member_id ? 'Reassign' : 'Assign'}
                          </Button>
                        </DialogTrigger>
                        <DialogContent className="bg-gray-900 border-orange-500/30">
                          <DialogHeader>
                            <DialogTitle className="text-white">Assign Ticket</DialogTitle>
                          </DialogHeader>
                          <div className="space-y-4 mt-4">
                            <Select value={selectedAssignee} onValueChange={setSelectedAssignee}>
                              <SelectTrigger className="bg-gray-950 border-gray-700 text-white">
                                <SelectValue placeholder="Select team member" />
                              </SelectTrigger>
                              <SelectContent className="bg-gray-900 border-gray-700">
                                {teamMembers.map((member) => (
                                  <SelectItem key={member.id} value={member.id}>
                                    {member.name} ({member.role})
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                            <Button onClick={assignTicket} className="w-full bg-orange-500 hover:bg-orange-600 text-white">
                              Assign Ticket
                            </Button>
                          </div>
                        </DialogContent>
                      </Dialog>
                    </div>
                  </div>
                </div>

                {/* Customer Info */}
                <div className="p-6 border-b border-gray-800 bg-gray-950/50">
                  <h3 className="text-sm font-bold text-gray-400 mb-3">Customer Information</h3>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="flex items-center space-x-2">
                      <User className="w-4 h-4 text-gray-500" />
                      <div>
                        <p className="text-xs text-gray-500">Name</p>
                        <p className="text-sm text-white font-semibold">{selectedTicket.customer_name}</p>
                      </div>
                    </div>
                    <div className="flex items-center space-x-2">
                      <Mail className="w-4 h-4 text-gray-500" />
                      <div>
                        <p className="text-xs text-gray-500">Email</p>
                        <p className="text-sm text-white font-semibold">{selectedTicket.customer_email}</p>
                      </div>
                    </div>
                    {selectedTicket.customer_phone && (
                      <div className="flex items-center space-x-2">
                        <Phone className="w-4 h-4 text-gray-500" />
                        <div>
                          <p className="text-xs text-gray-500">Phone</p>
                          <p className="text-sm text-white font-semibold">{selectedTicket.customer_phone}</p>
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                {/* Description */}
                <div className="p-6 border-b border-gray-800">
                  <h3 className="text-sm font-bold text-gray-400 mb-2">Description</h3>
                  <p className="text-white whitespace-pre-wrap">{selectedTicket.description}</p>
                  {selectedTicket.ai_summary && (
                    <div className="mt-4 p-3 bg-blue-500/10 border border-blue-500/30 rounded-lg">
                      <p className="text-xs text-blue-400 font-semibold mb-1">AI Summary</p>
                      <p className="text-sm text-blue-300 whitespace-pre-wrap">{selectedTicket.ai_summary}</p>
                    </div>
                  )}
                </div>

                {/* Comments & Activity */}
                <div className="p-6">
                  <h3 className="text-sm font-bold text-gray-400 mb-4">Activity & Comments</h3>

                  {/* Comments List */}
                  <div className="space-y-3 mb-4 max-h-96 overflow-y-auto">
                    {comments.length === 0 ? (
                      <p className="text-sm text-gray-500 text-center py-8">No comments yet</p>
                    ) : (
                      comments.map((comment) => (
                        <div
                          key={comment.id}
                          className={`p-3 rounded-lg ${
                            comment.is_internal ? 'bg-yellow-500/10 border border-yellow-500/30' : 'bg-gray-950 border border-gray-800'
                          }`}
                        >
                          <div className="flex items-center justify-between mb-2">
                            <div className="flex items-center space-x-2">
                              <span className="text-sm font-semibold text-white">{comment.author_name}</span>
                              {comment.is_internal && (
                                <span className="px-2 py-0.5 bg-yellow-500/20 text-yellow-400 text-xs rounded-full">Internal</span>
                              )}
                            </div>
                            <span className="text-xs text-gray-500">{new Date(comment.created_at).toLocaleString()}</span>
                          </div>
                          <p className="text-sm text-gray-300 whitespace-pre-wrap">{comment.content}</p>
                        </div>
                      ))
                    )}
                  </div>

                  {/* Add Comment Form */}
                  <div className="border-t border-gray-800 pt-4">
                    <Textarea
                      value={newComment}
                      onChange={(e) => setNewComment(e.target.value)}
                      placeholder="Add a comment or update..."
                      className="bg-gray-950 border-gray-700 text-white mb-3 resize-none"
                      rows={3}
                    />
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-2">
                        <Checkbox
                          id="internal"
                          checked={isInternalNote}
                          onCheckedChange={(checked) => setIsInternalNote(checked as boolean)}
                        />
                        <label htmlFor="internal" className="text-sm text-gray-400 cursor-pointer">
                          Internal note (not visible to customer)
                        </label>
                      </div>
                      <Button
                        onClick={addComment}
                        disabled={!newComment.trim() || submittingComment}
                        className="bg-orange-500 hover:bg-orange-600 text-white"
                      >
                        {submittingComment ? (
                          <>
                            <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                            Posting...
                          </>
                        ) : (
                          <>
                            <Send className="w-4 h-4 mr-2" />
                            Post Comment
                          </>
                        )}
                      </Button>
                    </div>
                  </div>
                </div>
              </Card>
            ) : (
              <Card className="bg-gray-900 border-orange-500/30 shadow-lg h-full flex items-center justify-center">
                <div className="text-center py-12">
                  <Ticket className="w-16 h-16 text-gray-700 mx-auto mb-4" />
                  <p className="text-gray-500">Select a ticket to view details</p>
                </div>
              </Card>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
