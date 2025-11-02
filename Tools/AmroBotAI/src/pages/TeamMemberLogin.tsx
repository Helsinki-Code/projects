import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { Users, Lock, Mail } from "lucide-react";

export default function TeamMemberLogin() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const { toast } = useToast();

  useEffect(() => {
    checkExistingSession();
  }, []);

  const checkExistingSession = async () => {
    const { data: { session } } = await supabase.auth.getSession();
    if (session) {
      // Check if they're a team member
      const { data: teamMember } = await supabase
        .from('team_members')
        .select('id')
        .eq('email', session.user.email)
        .eq('is_active', true)
        .maybeSingle();

      if (teamMember) {
        navigate('/team-dashboard');
      } else {
        toast({
          variant: "destructive",
          title: "Access Denied",
          description: "You are not registered as a team member",
        });
        await supabase.auth.signOut();
      }
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (error) throw error;

      // Verify they're a team member
      const { data: teamMember } = await supabase
        .from('team_members')
        .select('id, name')
        .eq('email', email)
        .eq('is_active', true)
        .maybeSingle();

      if (!teamMember) {
        await supabase.auth.signOut();
        throw new Error("You are not registered as a team member. Please contact your team administrator.");
      }

      toast({
        title: "Welcome back!",
        description: `Logged in as ${teamMember.name}`,
      });

      navigate('/team-dashboard');

    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Login failed",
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
            <h1 className="text-3xl font-bold text-cyan-400 mb-2">Team Member Login</h1>
            <p className="text-gray-400">Access your team dashboard</p>
          </div>

          {/* Form */}
          <form onSubmit={handleLogin} className="space-y-4">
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
                className="mt-1 bg-gray-900 border-cyan-500/30 text-white focus:border-cyan-500"
              />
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
                className="mt-1 bg-gray-900 border-cyan-500/30 text-white focus:border-cyan-500"
              />
            </div>

            {/* Submit Button */}
            <Button
              type="submit"
              disabled={loading}
              className="w-full bg-gradient-to-r from-cyan-500 to-cyan-600 hover:from-cyan-600 hover:to-cyan-700 text-white font-bold py-6 shadow-lg shadow-cyan-500/30"
            >
              {loading ? "Logging in..." : "Login to Team Dashboard"}
            </Button>
          </form>

          {/* Footer */}
          <div className="mt-6 text-center space-y-2">
            <p className="text-sm text-gray-400">
              Don't have an account yet?{" "}
              <span className="text-cyan-400">Check your email for the invitation link</span>
            </p>
            <p className="text-xs text-gray-500">
              Team members only • Not a team owner?{" "}
              <button
                onClick={() => navigate('/auth')}
                className="text-cyan-400 hover:text-cyan-300"
              >
                Owner login here
              </button>
            </p>
          </div>
        </div>
      </Card>
    </div>
  );
}
