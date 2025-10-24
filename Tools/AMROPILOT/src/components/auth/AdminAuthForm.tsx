import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { signInWithEmailAndPassword } from 'firebase/auth';
import { auth } from "@/lib/firebase";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { toast } from "sonner";
import { Loader2, Sparkles } from "lucide-react";
import { z } from "zod";

const adminEmails = ["info@agentic-ai.ltd", "vikky090896@gmail.com"];

const authSchema = z.object({
  email: z.string().trim().email({ message: "Invalid email address" }).max(255),
  password: z.string().min(6, { message: "Password must be at least 6 characters" }),
});

export function AdminAuthForm() {
  const navigate = useNavigate();
  const [isLoading, setIsLoading] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();

    try {
      const validatedData = authSchema.parse({ email, password });

      // Check if it's an admin email
      if (!adminEmails.includes(validatedData.email.toLowerCase())) {
        toast.error("🔥 This is for  admin access only");
        return;
      }

      setIsLoading(true);
      console.log('🔥  admin authentication attempt for:', validatedData.email);

      try {
        // Sign in with  Auth
        const userCredential = await signInWithEmailAndPassword(
          auth,
          validatedData.email,
          validatedData.password
        );

        const user = userCredential.user;
        console.log('✅  admin authentication successful:', user.uid);

        toast.success("🔥 Welcome to  Admin Dashboard!");
        navigate("/admin");

      } catch (Error: any) {
        console.error('❌  admin authentication failed:', Error);

        if (Error.code === 'auth/user-not-found') {
          toast.error("Admin account not found. Please contact the system administrator.");
        } else if (Error.code === 'auth/wrong-password') {
          toast.error("Invalid admin password. Please try again.");
        } else if (Error.code === 'auth/too-many-requests') {
          toast.error("Too many failed attempts. Please try again later.");
        } else {
          toast.error("Authentication failed: " + (Error.message || "Unknown error"));
        }
        return;
      }
    } catch (error) {
      console.error('❌ Admin form validation error:', error);
      if (error instanceof z.ZodError) {
        toast.error(error.errors[0].message);
      } else {
        toast.error("An unexpected error occurred");
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-radial px-4">
      <Card className="w-full max-w-md bg-card/95 backdrop-blur-sm border-border/50">
        <CardHeader className="space-y-1">
          <div className="flex items-center justify-center gap-2 mb-2">
            <Sparkles className="h-6 w-6 text-primary" />
          </div>
          <CardTitle className="text-2xl font-bold text-center bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
            🔥  Admin Portal
          </CardTitle>
          <CardDescription className="text-center">
            Enterprise  authentication • Admin access only
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSignIn} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="admin-email">Admin Email</Label>
              <Input
                id="admin-email"
                type="email"
                placeholder="admin@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                disabled={isLoading}
                className="border-primary/20 focus:border-primary"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="admin-password">Password</Label>
              <Input
                id="admin-password"
                type="password"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                disabled={isLoading}
                className="border-primary/20 focus:border-primary"
              />
            </div>
            <Button
              type="submit"
              className="w-full bg-gradient-to-r from-primary to-accent hover:from-primary/90 hover:to-accent/90"
              disabled={isLoading}
            >
              {isLoading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  🔥 Authenticating with ...
                </>
              ) : (
                <>
                  <Sparkles className="mr-2 h-4 w-4" />
                  🔥 Sign In as  Admin
                </>
              )}
            </Button>
          </form>

          <div className="mt-6 pt-4 border-t border-border/50">
            <p className="text-xs text-muted-foreground text-center">
              ✅ Enterprise  security • ✅ Real authentication • ✅ No hardcoded passwords
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}