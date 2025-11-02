import { useState, useEffect } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { Users, Lock, Mail, User as UserIcon } from "lucide-react";

export default function TeamMemberSignup() {
  const [searchParams] = useSearchParams();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [loading, setLoading] = useState(false);
  const [invitationToken, setInvitationToken] = useState("");
  const navigate = useNavigate();
  const { toast } = useToast();

  useEffect(() => {
    // Get email and token from URL
    const emailParam = searchParams.get('email');
    const tokenParam = searchParams.get('token');
    const nameParam = searchParams.get('name');

    if (emailParam) setEmail(emailParam);
    if (nameParam) setFullName(nameParam);
    if (tokenParam) setInvitationToken(tokenParam);

    // Check if already logged in
    checkExistingSession();
  }, [searchParams]);

  const checkExistingSession = async () => {
    const { data: { session } } = await supabase.auth.getSession();
    if (session) {
      // Already logged in, try to accept invitation
      if (invitationToken) {
        handleInvitationAcceptance(session.user.id);
      } else {
        navigate('/team-dashboard');
      }
    }
  };

  const handleInvitationAcceptance = async (userId: string) => {
    try {
      console.log('🔄 Accepting invitation with token:', invitationToken, 'userId:', userId);

      const { data, error } = await supabase.rpc('accept_team_invitation', {
        invitation_token_param: invitationToken,
        user_id_param: userId
      });

      console.log('📩 Accept invitation response:', { data, error });

      if (error) throw error;

      if (data?.success) {
        console.log('✅ Invitation accepted! Redirecting to team dashboard...');
        toast({
          title: "Welcome to the team!",
          description: "Your account has been set up successfully",
        });
        navigate('/team-dashboard');
      } else {
        console.error('❌ Accept invitation failed:', data?.error);
        throw new Error(data?.error || 'Failed to accept invitation');
      }
    } catch (error: any) {
      console.error('❌ Error accepting invitation:', error);
      toast({
        variant: "destructive",
        title: "Error",
        description: error.message,
      });
    }
  };

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      // Validation
      if (!email || !password || !confirmPassword || !fullName) {
        throw new Error("Please fill all fields");
      }

      if (password !== confirmPassword) {
        throw new Error("Passwords do not match");
      }

      if (password.length < 6) {
        throw new Error("Password must be at least 6 characters");
      }

      console.log('🔐 Creating auth account for:', email);

      // Create auth account
      const { data: authData, error: authError } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: {
            full_name: fullName,
            role: 'team_member'
          }
        }
      });

      console.log('📩 Auth signup response:', { user: authData.user?.id, error: authError });

      if (authError) throw authError;

      if (!authData.user) {
        throw new Error("Failed to create account");
      }

      toast({
        title: "Account created!",
        description: "Setting up your team member access...",
      });

      // Accept the invitation now that we have a user
      if (invitationToken) {
        console.log('🎫 Have invitation token, accepting now...');
        await handleInvitationAcceptance(authData.user.id);
      } else {
        console.log('⚠️ No invitation token, redirecting to team dashboard');
        navigate('/team-dashboard');
      }

    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Signup failed",
        description: error.message,
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900 flex items-center justify-center p-4">
      <Card className="w-full max-w-md bg-gray-800 border-cyan-500/30 shadow-2xl shadow-cyan-500/20">
        <div className="p-8">
          {/* Header */}
          <div className="text-center mb-8">
            <div className="w-16 h-16 bg-gradient-to-br from-cyan-400 to-cyan-600 rounded-full flex items-center justify-center mx-auto mb-4 shadow-lg shadow-cyan-500/50">
              <Users className="w-8 h-8 text-white" />
            </div>
            <h1 className="text-3xl font-bold text-cyan-400 mb-2">Team Member Signup</h1>
            <p className="text-gray-400">Create your account to join the team</p>
          </div>

          {/* Form */}
          <form onSubmit={handleSignup} className="space-y-4">
            {/* Full Name */}
            <div>
              <Label htmlFor="fullName" className="text-gray-300 flex items-center gap-2">
                <UserIcon className="w-4 h-4 text-cyan-400" />
                Full Name
              </Label>
              <Input
                id="fullName"
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="John Doe"
                required
                className="mt-1 bg-gray-900 border-cyan-500/30 text-white focus:border-cyan-500"
              />
            </div>

            {/* Email */}
            <div>
              <Label htmlFor="email" className="text-gray-300 flex items-center gap-2">
                <Mail className="w-4 h-4 text-cyan-400" />
                Email
              </Label>
              <Input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                required
                disabled={!!searchParams.get('email')}
                className="mt-1 bg-gray-900 border-cyan-500/30 text-white focus:border-cyan-500 disabled:opacity-70"
              />
              {searchParams.get('email') && (
                <p className="text-xs text-cyan-400 mt-1">This email is pre-filled from your invitation</p>
              )}
            </div>

            {/* Password */}
            <div>
              <Label htmlFor="password" className="text-gray-300 flex items-center gap-2">
                <Lock className="w-4 h-4 text-cyan-400" />
                Password
              </Label>
              <Input
                id="password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                required
                minLength={6}
                className="mt-1 bg-gray-900 border-cyan-500/30 text-white focus:border-cyan-500"
              />
              <p className="text-xs text-gray-500 mt-1">Minimum 6 characters</p>
            </div>

            {/* Confirm Password */}
            <div>
              <Label htmlFor="confirmPassword" className="text-gray-300 flex items-center gap-2">
                <Lock className="w-4 h-4 text-cyan-400" />
                Confirm Password
              </Label>
              <Input
                id="confirmPassword"
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="••••••••"
                required
                minLength={6}
                className="mt-1 bg-gray-900 border-cyan-500/30 text-white focus:border-cyan-500"
              />
            </div>

            {/* Submit Button */}
            <Button
              type="submit"
              disabled={loading}
              className="w-full bg-gradient-to-r from-cyan-500 to-cyan-600 hover:from-cyan-600 hover:to-cyan-700 text-white font-bold py-6 shadow-lg shadow-cyan-500/30"
            >
              {loading ? "Creating Account..." : "Create Account & Join Team"}
            </Button>
          </form>

          {/* Footer */}
          <div className="mt-6 text-center">
            <p className="text-sm text-gray-400">
              Already have an account?{" "}
              <button
                onClick={() => navigate('/team-login')}
                className="text-cyan-400 hover:text-cyan-300 font-semibold"
              >
                Login here
              </button>
            </p>
          </div>
        </div>
      </Card>
    </div>
  );
}
