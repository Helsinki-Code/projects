/**
 * TEAM MANAGEMENT DASHBOARD
 * Manage team members for multi-agent support
 * Modern, responsive, neon cyan dark theme
 */

import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card } from '@/components/ui/card';
import { useToast } from '@/hooks/use-toast';
import {
  Users, Plus, Trash2, Edit, ArrowLeft, Mail, Shield, UserCheck, Clock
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

interface TeamMember {
  id: string;
  name: string;
  email: string;
  role: 'agent' | 'manager' | 'admin';
  is_active: boolean;
  invitation_status?: 'pending' | 'active' | 'rejected';
  created_at: string;
}

interface TeamInvitation {
  id: string;
  email: string;
  name: string;
  role: string;
  status: 'pending' | 'accepted' | 'rejected' | 'expired';
  invited_at: string;
  responded_at?: string;
  expires_at: string;
}

export default function TeamManagement() {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [teamMembers, setTeamMembers] = useState<TeamMember[]>([]);
  const [invitations, setInvitations] = useState<TeamInvitation[]>([]);
  const [loading, setLoading] = useState(true);
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [currentChatbotId, setCurrentChatbotId] = useState<string | null>(null);

  // Form state
  const [newMember, setNewMember] = useState({
    name: '',
    email: '',
    role: 'agent' as 'agent' | 'manager' | 'admin'
  });

  useEffect(() => {
    loadTeamMembers();
    setupRealtimeSubscriptions();

    return () => {
      supabase.channel('team-invitations-realtime').unsubscribe();
      supabase.channel('team-members-realtime').unsubscribe();
    };
  }, [currentChatbotId]);

  const setupRealtimeSubscriptions = () => {
    if (!currentChatbotId) return;

    // Subscribe to invitations changes
    supabase
      .channel('team-invitations-realtime')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'team_invitations',
          filter: `chatbot_id=eq.${currentChatbotId}`,
        },
        (payload) => {
          console.log('📩 Invitation change:', payload);

          if (payload.eventType === 'INSERT') {
            setInvitations((prev) => [payload.new as TeamInvitation, ...prev]);
          } else if (payload.eventType === 'UPDATE') {
            setInvitations((prev) =>
              prev.map((inv) => (inv.id === payload.new.id ? (payload.new as TeamInvitation) : inv))
            );

            // Show toast when invitation is accepted/rejected
            const updatedInv = payload.new as TeamInvitation;
            if (updatedInv.status === 'accepted') {
              toast({
                title: 'Invitation Accepted',
                description: `${updatedInv.name} has accepted the invitation`,
              });
            } else if (updatedInv.status === 'rejected') {
              toast({
                variant: 'destructive',
                title: 'Invitation Rejected',
                description: `${updatedInv.name} has declined the invitation`,
              });
            }
          } else if (payload.eventType === 'DELETE') {
            setInvitations((prev) => prev.filter((inv) => inv.id !== payload.old.id));
          }
        }
      )
      .subscribe();

    // Subscribe to team members changes
    supabase
      .channel('team-members-realtime')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'team_members',
          filter: `chatbot_id=eq.${currentChatbotId}`,
        },
        (payload) => {
          console.log('👥 Team member change:', payload);

          if (payload.eventType === 'INSERT') {
            setTeamMembers((prev) => [payload.new as TeamMember, ...prev]);
            toast({
              title: 'New Team Member',
              description: `${(payload.new as TeamMember).name} has joined the team`,
            });
          } else if (payload.eventType === 'UPDATE') {
            setTeamMembers((prev) =>
              prev.map((m) => (m.id === payload.new.id ? (payload.new as TeamMember) : m))
            );
          } else if (payload.eventType === 'DELETE') {
            setTeamMembers((prev) => prev.filter((m) => m.id !== payload.old.id));
          }
        }
      )
      .subscribe();
  };

  const loadTeamMembers = async () => {
    try {
      setLoading(true);
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        navigate('/login');
        return;
      }

      // Get user's first chatbot
      const { data: chatbots } = await supabase
        .from('chatbots')
        .select('id')
        .eq('user_id', user.id)
        .limit(1);

      if (!chatbots || chatbots.length === 0) {
        toast({
          variant: "destructive",
          title: "No chatbot found",
          description: "Please create a chatbot first.",
        });
        return;
      }

      setCurrentChatbotId(chatbots[0].id);

      // Load team members
      const { data, error } = await supabase
        .from('team_members')
        .select('*')
        .eq('chatbot_id', chatbots[0].id)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setTeamMembers(data || []);

      // Load invitations
      const { data: invData, error: invError } = await supabase
        .from('team_invitations')
        .select('*')
        .eq('chatbot_id', chatbots[0].id)
        .order('invited_at', { ascending: false });

      if (invError) throw invError;
      setInvitations(invData || []);
    } catch (error: any) {
      console.error('Error loading team:', error);
      toast({
        variant: "destructive",
        title: "Error",
        description: error.message,
      });
    } finally {
      setLoading(false);
    }
  };

  const addTeamMember = async () => {
    if (!newMember.name || !newMember.email || !currentChatbotId) {
      toast({
        variant: "destructive",
        title: "Missing fields",
        description: "Please fill all fields",
      });
      return;
    }

    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      // Create invitation instead of directly adding team member
      const { data: invitation, error } = await supabase
        .from('team_invitations')
        .insert({
          chatbot_id: currentChatbotId,
          owner_id: user.id,
          name: newMember.name,
          email: newMember.email,
          role: newMember.role,
          status: 'pending'
        })
        .select()
        .single();

      if (error) throw error;

      // Send onboarding email with invitation token
      let emailSent = false;
      const { error: emailError } = await supabase.functions.invoke('send-team-onboarding', {
        body: {
          teamMemberEmail: newMember.email,
          teamMemberName: newMember.name,
          ownerName: user.email?.split('@')[0] || 'Team Owner',
          ownerEmail: user.email,
          role: newMember.role,
          invitationId: invitation.id,
          invitationToken: invitation.invitation_token
        }
      });

      if (emailError) {
        console.error('Failed to send onboarding email:', emailError);
      } else {
        console.log('✅ Onboarding email sent to:', newMember.email);
        emailSent = true;
      }

      toast({
        title: "Invitation sent",
        description: emailSent
          ? `Invitation email sent to ${newMember.name}`
          : `Invitation created but email failed to send`,
      });

      setNewMember({ name: '', email: '', role: 'agent' });
      setIsAddDialogOpen(false);
      loadTeamMembers();
    } catch (error: any) {
      console.error('Error sending invitation:', error);
      toast({
        variant: "destructive",
        title: "Error",
        description: error.message,
      });
    }
  };

  const deleteTeamMember = async (id: string, name: string) => {
    if (!window.confirm(`Remove ${name} from your team?`)) return;

    try {
      const { error } = await supabase
        .from('team_members')
        .delete()
        .eq('id', id);

      if (error) throw error;

      toast({
        title: "Member removed",
        description: `${name} has been removed from your team`,
      });

      loadTeamMembers();
    } catch (error: any) {
      console.error('Error deleting member:', error);
      toast({
        variant: "destructive",
        title: "Error",
        description: error.message,
      });
    }
  };

  const toggleMemberStatus = async (id: string, currentStatus: boolean) => {
    try {
      const { error } = await supabase
        .from('team_members')
        .update({ is_active: !currentStatus })
        .eq('id', id);

      if (error) throw error;

      toast({
        title: "Status updated",
        description: !currentStatus ? "Member activated" : "Member deactivated",
      });

      loadTeamMembers();
    } catch (error: any) {
      console.error('Error updating status:', error);
      toast({
        variant: "destructive",
        title: "Error",
        description: error.message,
      });
    }
  };

  const resendInvitation = async (invitation: TeamInvitation) => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      // Resend the onboarding email
      const { error: emailError } = await supabase.functions.invoke('send-team-onboarding', {
        body: {
          teamMemberEmail: invitation.email,
          teamMemberName: invitation.name,
          ownerName: user.email?.split('@')[0] || 'Team Owner',
          ownerEmail: user.email,
          role: invitation.role,
          invitationId: invitation.id,
          invitationToken: (invitation as any).invitation_token
        }
      });

      if (emailError) {
        console.error('Failed to resend email:', emailError);
        throw emailError;
      }

      toast({
        title: "Invitation resent",
        description: `Invitation email sent again to ${invitation.name}`,
      });

    } catch (error: any) {
      console.error('Error resending invitation:', error);
      toast({
        variant: "destructive",
        title: "Failed to resend",
        description: error.message,
      });
    }
  };

  const getRoleIcon = (role: string) => {
    switch (role) {
      case 'admin': return <Shield className="w-4 h-4 text-red-400" />;
      case 'manager': return <UserCheck className="w-4 h-4 text-yellow-400" />;
      default: return <Users className="w-4 h-4 text-cyan-400" />;
    }
  };

  const getRoleBadge = (role: string) => {
    const colors = {
      admin: 'bg-red-500/20 text-red-400 border-red-500/30',
      manager: 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30',
      agent: 'bg-cyan-500/20 text-cyan-400 border-cyan-500/30'
    };
    return colors[role as keyof typeof colors] || colors.agent;
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-900 flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-cyan-400 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-cyan-400 text-lg font-semibold">Loading team...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-900">
      {/* HEADER */}
      <div className="bg-gray-800 border-b-2 border-cyan-400 shadow-lg shadow-cyan-500/20">
        <div className="max-w-7xl mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <Button
                variant="ghost"
                onClick={() => navigate('/dashboard')}
                className="text-cyan-400 hover:bg-cyan-500/10"
              >
                <ArrowLeft className="w-4 h-4 mr-2" />
                Back
              </Button>
              <div className="flex items-center space-x-3">
                <div className="w-12 h-12 bg-gradient-to-br from-cyan-400 to-cyan-600 rounded-full flex items-center justify-center shadow-lg shadow-cyan-500/50">
                  <Users className="w-6 h-6 text-gray-900" />
                </div>
                <div>
                  <h1 className="text-2xl font-bold text-cyan-400">Team Management</h1>
                  <p className="text-sm text-gray-400">Manage your support team members</p>
                </div>
              </div>
            </div>

            <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
              <DialogTrigger asChild>
                <Button className="bg-gradient-to-r from-cyan-500 to-cyan-600 hover:from-cyan-600 hover:to-cyan-700 text-gray-900 font-bold shadow-lg shadow-cyan-500/30">
                  <Plus className="w-4 h-4 mr-2" />
                  Add Team Member
                </Button>
              </DialogTrigger>
              <DialogContent className="bg-gray-800 border-cyan-500/30">
                <DialogHeader>
                  <DialogTitle className="text-cyan-400 text-xl">Add New Team Member</DialogTitle>
                </DialogHeader>
                <div className="space-y-4 mt-4">
                  <div>
                    <label className="text-sm text-gray-400 font-semibold mb-2 block">Name</label>
                    <Input
                      value={newMember.name}
                      onChange={(e) => setNewMember({ ...newMember, name: e.target.value })}
                      placeholder="John Doe"
                      className="bg-gray-900 border-cyan-500/30 text-white"
                    />
                  </div>
                  <div>
                    <label className="text-sm text-gray-400 font-semibold mb-2 block">Email</label>
                    <Input
                      type="email"
                      value={newMember.email}
                      onChange={(e) => setNewMember({ ...newMember, email: e.target.value })}
                      placeholder="john@example.com"
                      className="bg-gray-900 border-cyan-500/30 text-white"
                    />
                  </div>
                  <div>
                    <label className="text-sm text-gray-400 font-semibold mb-2 block">Role</label>
                    <Select
                      value={newMember.role}
                      onValueChange={(value: any) => setNewMember({ ...newMember, role: value })}
                    >
                      <SelectTrigger className="bg-gray-900 border-cyan-500/30 text-white">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent className="bg-gray-800 border-cyan-500/30">
                        <SelectItem value="agent">Agent</SelectItem>
                        <SelectItem value="manager">Manager</SelectItem>
                        <SelectItem value="admin">Admin</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <Button
                    onClick={addTeamMember}
                    className="w-full bg-gradient-to-r from-cyan-500 to-cyan-600 hover:from-cyan-600 hover:to-cyan-700 text-gray-900 font-bold"
                  >
                    Add Member
                  </Button>
                </div>
              </DialogContent>
            </Dialog>
          </div>
        </div>
      </div>

      {/* CONTENT */}
      <div className="max-w-7xl mx-auto px-4 py-8 space-y-6">
        {/* Pending Invitations */}
        {invitations.filter(inv => inv.status === 'pending').length > 0 && (
          <Card className="bg-gray-800 border-yellow-500/30 shadow-lg">
            <div className="p-6">
              <h2 className="text-xl font-bold text-yellow-400 mb-4">
                Pending Invitations ({invitations.filter(inv => inv.status === 'pending').length})
              </h2>
              <div className="space-y-3">
                {invitations.filter(inv => inv.status === 'pending').map((invitation) => (
                  <div
                    key={invitation.id}
                    className="bg-gray-900 border border-yellow-500/20 rounded-lg p-4 flex items-center justify-between hover:border-yellow-500/40 transition-all"
                  >
                    <div className="flex items-center space-x-4 flex-1">
                      <div className="w-12 h-12 bg-gradient-to-br from-yellow-400 to-yellow-600 rounded-full flex items-center justify-center shadow-lg">
                        <Clock className="w-6 h-6 text-gray-900" />
                      </div>
                      <div className="flex-1">
                        <div className="flex items-center space-x-3">
                          <h3 className="text-lg font-bold text-white">{invitation.name}</h3>
                          <span className="px-3 py-1 rounded-full text-xs font-semibold bg-yellow-500/20 text-yellow-400 border border-yellow-500/30">
                            INVITE SENT
                          </span>
                          <span className="px-2 py-0.5 rounded text-xs bg-gray-700 text-gray-300">
                            {invitation.role.toUpperCase()}
                          </span>
                        </div>
                        <div className="flex items-center space-x-2 mt-1">
                          <Mail className="w-4 h-4 text-gray-500" />
                          <p className="text-sm text-gray-400">{invitation.email}</p>
                        </div>
                        <div className="flex items-center space-x-2 mt-1">
                          <Clock className="w-4 h-4 text-gray-500" />
                          <p className="text-xs text-gray-500">
                            Sent {new Date(invitation.invited_at).toLocaleDateString()} •
                            Expires {new Date(invitation.expires_at).toLocaleDateString()}
                          </p>
                        </div>
                      </div>
                    </div>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => resendInvitation(invitation)}
                      className="border-yellow-500/30 text-yellow-400 hover:bg-yellow-500/10"
                    >
                      Resend Invite
                    </Button>
                  </div>
                ))}
              </div>
            </div>
          </Card>
        )}

        {/* Active Team Members */}
        <Card className="bg-gray-800 border-cyan-500/30 shadow-lg">
          <div className="p-6">
            <h2 className="text-xl font-bold text-cyan-400 mb-4">Active Team Members ({teamMembers.filter(m => m.is_active).length})</h2>

            {teamMembers.filter(m => m.is_active).length === 0 ? (
              <div className="text-center py-12">
                <Users className="w-16 h-16 text-gray-600 mx-auto mb-4" />
                <p className="text-gray-400 mb-2">No active team members</p>
                <p className="text-sm text-gray-500">Invite team members above to get started</p>
              </div>
            ) : (
              <div className="space-y-3">
                {teamMembers.filter(m => m.is_active).map((member) => (
                  <div
                    key={member.id}
                    className="bg-gray-900 border border-cyan-500/20 rounded-lg p-4 flex items-center justify-between hover:border-cyan-500/40 transition-all"
                  >
                    <div className="flex items-center space-x-4 flex-1">
                      <div className="w-12 h-12 bg-gradient-to-br from-cyan-400 to-cyan-600 rounded-full flex items-center justify-center shadow-lg">
                        {getRoleIcon(member.role)}
                      </div>
                      <div className="flex-1">
                        <div className="flex items-center space-x-3">
                          <h3 className="text-lg font-bold text-white">{member.name}</h3>
                          <span className={`px-3 py-1 rounded-full text-xs font-semibold border ${getRoleBadge(member.role)}`}>
                            {member.role.toUpperCase()}
                          </span>
                          {member.is_active ? (
                            <span className="px-3 py-1 rounded-full text-xs font-semibold bg-green-500/20 text-green-400 border border-green-500/30">
                              ACTIVE
                            </span>
                          ) : (
                            <span className="px-3 py-1 rounded-full text-xs font-semibold bg-gray-700 text-gray-400 border border-gray-600">
                              INACTIVE
                            </span>
                          )}
                        </div>
                        <div className="flex items-center space-x-2 mt-1">
                          <Mail className="w-4 h-4 text-gray-500" />
                          <p className="text-sm text-gray-400">{member.email}</p>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center space-x-2">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => toggleMemberStatus(member.id, member.is_active)}
                        className="border-cyan-500/30 text-cyan-400 hover:bg-cyan-500/10"
                      >
                        {member.is_active ? 'Deactivate' : 'Activate'}
                      </Button>
                      <Button
                        size="sm"
                        variant="destructive"
                        onClick={() => deleteTeamMember(member.id, member.name)}
                        className="bg-red-600 hover:bg-red-700"
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </Card>
      </div>
    </div>
  );
}
