import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Card } from "@/components/ui/card";
import { CheckCircle2, XCircle, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import logo from "@/assets/amrobot-logo.png";

export default function CalendarOAuthCallback() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [status, setStatus] = useState<'loading' | 'success' | 'error'>('loading');
  const [message, setMessage] = useState('Connecting your Calendly account...');

  useEffect(() => {
    handleOAuthCallback();
  }, []);

  const handleOAuthCallback = async () => {
    try {
      const code = searchParams.get('code');
      const state = searchParams.get('state');
      const error = searchParams.get('error');

      if (error) {
        throw new Error(`OAuth error: ${error}`);
      }

      if (!code || !state) {
        throw new Error('Missing authorization code or state parameter');
      }

      // Extract chatbotId from state (format: "chatbotId|calendly")
      const chatbotId = state.split('|')[0];

      console.log('📅 Exchanging Calendly code for tokens...', { chatbotId });

      // Call the calendly-oauth edge function to exchange code for tokens
      const { data, error: functionError } = await supabase.functions.invoke('calendly-oauth', {
        body: {
          action: 'exchange_code',
          code,
          chatbotId
        },
      });

      if (functionError) {
        console.error('Function error:', functionError);
        throw functionError;
      }

      if (!data?.success) {
        throw new Error(data?.error || 'Failed to connect Calendly');
      }

      console.log('✅ Calendly connected!', data);

      setStatus('success');
      setMessage('Calendly connected successfully! You can now accept appointment bookings.');

      // Redirect back to appointments page after 2 seconds
      setTimeout(() => {
        navigate(`/bot/${chatbotId}/appointments`);
      }, 2000);

    } catch (error: any) {
      console.error('OAuth callback error:', error);
      setStatus('error');
      setMessage(error.message || 'Failed to connect Calendly');
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-background to-primary/5 flex items-center justify-center p-4">
      <Card className="p-8 max-w-md w-full text-center">
        <div className="flex justify-center mb-6">
          <img src={logo} alt="AmroBot Logo" className="w-16 h-16" />
        </div>

        {status === 'loading' && (
          <>
            <Loader2 className="w-16 h-16 mx-auto mb-4 text-purple-500 animate-spin" />
            <h2 className="text-2xl font-bold mb-2 text-gray-900 dark:text-white">Connecting Calendly...</h2>
            <p className="text-gray-600 dark:text-gray-400">{message}</p>
          </>
        )}

        {status === 'success' && (
          <>
            <CheckCircle2 className="w-16 h-16 mx-auto mb-4 text-green-500" />
            <h2 className="text-2xl font-bold mb-2 text-green-600 dark:text-green-400">Success!</h2>
            <p className="text-gray-700 dark:text-gray-300 mb-4">{message}</p>
            <p className="text-sm text-gray-600 dark:text-gray-400">Redirecting you back...</p>
          </>
        )}

        {status === 'error' && (
          <>
            <XCircle className="w-16 h-16 mx-auto mb-4 text-red-500" />
            <h2 className="text-2xl font-bold mb-2 text-red-600 dark:text-red-400">Connection Failed</h2>
            <p className="text-gray-700 dark:text-gray-300 mb-6">{message}</p>
            <Button onClick={() => navigate('/dashboard')} className="text-white">
              Return to Dashboard
            </Button>
          </>
        )}
      </Card>
    </div>
  );
}
