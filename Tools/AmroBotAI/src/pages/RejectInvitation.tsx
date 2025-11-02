import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Loader2, XCircle, Users } from 'lucide-react';

export default function RejectInvitation() {
  const { token } = useParams();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    handleRejection();
  }, [token]);

  const handleRejection = async () => {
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

      // Check if already responded
      if (invData.status !== 'pending') {
        setError(`This invitation has already been ${invData.status}`);
        setLoading(false);
        return;
      }

      // Call reject function
      const { data: rejectData, error: rejectError } = await supabase
        .rpc('reject_team_invitation', {
          invitation_token_param: token
        });

      if (rejectError) {
        console.error('Error rejecting invitation:', rejectError);
        setError('Failed to reject invitation');
        setLoading(false);
        return;
      }

      if (!rejectData.success) {
        setError(rejectData.error || 'Failed to reject invitation');
        setLoading(false);
        return;
      }

      setSuccess(true);
      setLoading(false);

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
          <Loader2 className="w-16 h-16 text-red-500 animate-spin mx-auto mb-4" />
          <p className="text-red-400 text-lg font-semibold">Processing your response...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-950 flex items-center justify-center p-4">
      <Card className="bg-gray-900 border-red-500/30 shadow-lg max-w-md w-full p-8">
        {success ? (
          <div className="text-center">
            <div className="w-20 h-20 bg-orange-500/20 rounded-full flex items-center justify-center mx-auto mb-4">
              <XCircle className="w-12 h-12 text-orange-500" />
            </div>
            <h1 className="text-2xl font-bold text-white mb-2">Invitation Declined</h1>
            <p className="text-gray-400 mb-6">
              You've declined this team invitation. The team owner has been notified.
            </p>
            <Button
              onClick={() => navigate('/')}
              variant="outline"
              className="border-gray-600 text-gray-300 hover:bg-gray-800"
            >
              Return to Home
            </Button>
          </div>
        ) : error ? (
          <div className="text-center">
            <div className="w-20 h-20 bg-red-500/20 rounded-full flex items-center justify-center mx-auto mb-4">
              <XCircle className="w-12 h-12 text-red-500" />
            </div>
            <h1 className="text-2xl font-bold text-white mb-2">Error</h1>
            <p className="text-gray-400 mb-6">{error}</p>
            <Button
              onClick={() => navigate('/')}
              variant="outline"
              className="border-gray-600 text-gray-300 hover:bg-gray-800"
            >
              Return to Home
            </Button>
          </div>
        ) : (
          <div className="text-center">
            <Users className="w-16 h-16 text-red-400 mx-auto mb-4" />
            <h1 className="text-2xl font-bold text-white mb-2">Declining Invitation</h1>
            <p className="text-gray-400">Processing...</p>
          </div>
        )}
      </Card>
    </div>
  );
}
