import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Loader2, CheckCircle, XCircle, Users } from 'lucide-react';

export default function AcceptInvitation() {
  const { token } = useParams();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [invitation, setInvitation] = useState<any>(null);

  useEffect(() => {
    handleAcceptance();
  }, [token]);

  const handleAcceptance = async () => {
    try {
      setLoading(true);

      // Get invitation details
      const { data: invData, error: invError } = await supabase
        .from('team_invitations')
        .select('*')
        .eq('invitation_token', token)
        .single();

      if (invError || !invData) {
        setError('Invalid or expired invitation');
        setLoading(false);
        return;
      }

      setInvitation(invData);

      // Check if already responded
      if (invData.status !== 'pending') {
        setError(`This invitation has already been ${invData.status}`);
        setLoading(false);
        return;
      }

      // Check if expired
      if (new Date(invData.expires_at) < new Date()) {
        setError('This invitation has expired');
        setLoading(false);
        return;
      }

      // Check if user is logged in
      const { data: { user } } = await supabase.auth.getUser();

      if (!user) {
        // User not logged in - redirect to team member signup
        console.log('👤 No user logged in, redirecting to team signup');
        navigate(`/team-signup?email=${encodeURIComponent(invData.email)}&name=${encodeURIComponent(invData.name)}&token=${token}`);
        return;
      }

      // Check if user email matches invitation email
      if (user.email !== invData.email) {
        setError(`This invitation is for ${invData.email}. Please log out and create an account with that email.`);
        setLoading(false);
        return;
      }

      // Call accept function
      console.log('🔄 Calling accept_team_invitation with:', { token, userId: user.id });

      const { data: acceptData, error: acceptError } = await supabase
        .rpc('accept_team_invitation', {
          invitation_token_param: token,
          user_id_param: user.id
        });

      console.log('📩 Accept response:', { acceptData, acceptError });

      if (acceptError) {
        console.error('❌ Error accepting invitation:', acceptError);
        setError(`Failed to accept invitation: ${acceptError.message}`);
        setLoading(false);
        return;
      }

      if (!acceptData || !acceptData.success) {
        const errorMsg = acceptData?.error || 'Failed to accept invitation';
        console.error('❌ Accept failed:', errorMsg);
        setError(errorMsg);
        setLoading(false);
        return;
      }

      console.log('✅ Invitation accepted successfully!');

      setSuccess(true);
      setLoading(false);

      // Redirect to team member dashboard after 2 seconds
      setTimeout(() => {
        navigate('/team-dashboard');
      }, 2000);

    } catch (err: any) {
      console.error('Error:', err);
      setError(err.message || 'An error occurred');
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-950 flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="w-16 h-16 text-cyan-500 animate-spin mx-auto mb-4" />
          <p className="text-cyan-400 text-lg font-semibold">Processing your invitation...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-950 flex items-center justify-center p-4">
      <Card className="bg-gray-900 border-cyan-500/30 shadow-lg max-w-md w-full p-8">
        {success ? (
          <div className="text-center">
            <div className="w-20 h-20 bg-green-500/20 rounded-full flex items-center justify-center mx-auto mb-4">
              <CheckCircle className="w-12 h-12 text-green-500" />
            </div>
            <h1 className="text-2xl font-bold text-white mb-2">Invitation Accepted!</h1>
            <p className="text-gray-400 mb-6">
              You've successfully joined the team. Redirecting to your dashboard...
            </p>
          </div>
        ) : error ? (
          <div className="text-center">
            <div className="w-20 h-20 bg-red-500/20 rounded-full flex items-center justify-center mx-auto mb-4">
              <XCircle className="w-12 h-12 text-red-500" />
            </div>
            <h1 className="text-2xl font-bold text-white mb-2">Invalid Invitation</h1>
            <p className="text-gray-400 mb-6">{error}</p>
            <Button
              onClick={() => navigate('/auth')}
              className="bg-cyan-500 hover:bg-cyan-600 text-white"
            >
              Go to Login
            </Button>
          </div>
        ) : (
          <div className="text-center">
            <Users className="w-16 h-16 text-cyan-400 mx-auto mb-4" />
            <h1 className="text-2xl font-bold text-white mb-2">Team Invitation</h1>
            <p className="text-gray-400">Processing...</p>
          </div>
        )}
      </Card>
    </div>
  );
}
