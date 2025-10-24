import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toast } from "sonner";
import { Loader2, Sparkles } from "lucide-react";
import { z } from "zod";
import { signInWithEmailAndPassword, createUserWithEmailAndPassword, sendPasswordResetEmail } from 'firebase/auth';
import { auth } from "@/lib/firebase";
import {  firebaseAPIClient } from "@/lib/firebase-client";

const adminEmails = ["info@agentic-ai.ltd", "vikky090896@gmail.com"];

const authSchema = z.object({
  email: z.string().trim().email({ message: "Invalid email address" }).max(255),
  password: z.string().min(6, { message: "Password must be at least 6 characters" }),
  fullName: z.string().trim().max(100).optional(),
});

export function AuthForm() {
  const navigate = useNavigate();
  const [isLoading, setIsLoading] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [showForgotPassword, setShowForgotPassword] = useState(false);

  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault();

    try {
      const validatedData = authSchema.parse({ email, password, fullName });
      setIsLoading(true);

      console.log('🔥 Creating user account...');

      // Create user with authentication
      const userCredential = await createUserWithEmailAndPassword(
        auth,
        validatedData.email,
        validatedData.password
      );

      const user = userCredential.user;

      // Create user profile via Cloud Function
      try {
        await  firebaseAPIClient.createUserProfile({
          uid: user.uid,
          email: validatedData.email,
          fullName: validatedData.fullName || '',
          credits: 0 // Users start with 0 credits - must purchase premium plans
        });

        console.log('✅ User profile created successfully');
      } catch (profileError) {
        console.warn('⚠️ User profile creation failed, but authentication succeeded:', profileError);
      }

      toast.success("🔥 Account created successfully! Welcome to AMRO Pilot AI!");
      navigate("/dashboard");
    } catch (error: any) {
      console.error('❌   signup error:', error);

      if (error instanceof z.ZodError) {
        toast.error(error.errors[0].message);
      } else if (error.code === 'auth/email-already-in-use') {
        toast.error("This email is already registered. Please sign in instead.");
      } else if (error.code === 'auth/weak-password') {
        toast.error("Password is too weak. Please use at least 6 characters.");
      } else {
        toast.error(error.message || "Failed to create account");
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();

    try {
      const validatedData = authSchema.pick({ email: true, password: true }).parse({ email, password });
      setIsLoading(true);

      console.log('🔥 Signing in with Auth...');

      // Sign in with   Auth
      const userCredential = await signInWithEmailAndPassword(
        auth,
        validatedData.email,
        validatedData.password
      );

      const user = userCredential.user;
      console.log('✅   authentication successful:', user.uid);

      // Check if admin user
      if (adminEmails.includes(validatedData.email.toLowerCase())) {
        toast.success("🔥 Welcome to Admin Dashboard!");
        navigate("/admin");
      } else {
        toast.success("🔥 Signed in successfully!");
        navigate("/dashboard");
      }
    } catch (error: any) {
      console.error('❌ signin error:', error);

      if (error instanceof z.ZodError) {
        toast.error(error.errors[0].message);
      } else if (error.code === 'auth/user-not-found' || error.code === 'auth/wrong-password') {
        toast.error("Invalid email or password. Please try again.");
      } else if (error.code === 'auth/too-many-requests') {
        toast.error("Too many failed attempts. Please try again later.");
      } else {
        toast.error(error.message || "Failed to sign in");
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleForgotPassword = async () => {
    if (!email.trim()) {
      toast.error("Please enter your email address first");
      return;
    }

    try {
      setIsLoading(true);
      console.log('🔥 Sending   password reset email...');

      await sendPasswordResetEmail(auth, email);
      toast.success("🔥 Password reset email sent! Check your inbox.");
      setShowForgotPassword(false);
    } catch (error: any) {
      console.error('❌   password reset error:', error);

      if (error.code === 'auth/user-not-found') {
        toast.error("No account found with this email address");
      } else {
        toast.error("Failed to send password reset email");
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
            <CardTitle className="text-2xl font-bold text-center bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
              🔥 AMRO Pilot AI
            </CardTitle>
          </div>
          <CardDescription className="text-center">
            Secure authentication • Enterprise security
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Tabs defaultValue="signin" className="w-full">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="signin">Sign In</TabsTrigger>
              <TabsTrigger value="signup">Sign Up</TabsTrigger>
            </TabsList>

            <TabsContent value="signin">
              <form onSubmit={handleSignIn} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="signin-email">Email</Label>
                  <Input
                    id="signin-email"
                    type="email"
                    placeholder="you@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    disabled={isLoading}
                    className="border-primary/20 focus:border-primary"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="signin-password">Password</Label>
                  <Input
                    id="signin-password"
                    type="password"
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    disabled={isLoading}
                    className="border-primary/20 focus:border-primary"
                  />
                  <div className="text-right">
                    <Button
                      type="button"
                      variant="link"
                      size="sm"
                      className="p-0 h-auto text-sm text-primary hover:text-primary/80"
                      onClick={handleForgotPassword}
                      disabled={isLoading}
                    >
                      🔥 Forgot Password?
                    </Button>
                  </div>
                </div>
                <Button type="submit" className="w-full bg-gradient-to-r from-primary to-accent hover:from-primary/90 hover:to-accent/90" disabled={isLoading}>
                  {isLoading ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      🔥 Signing in...
                    </>
                  ) : (
                    <>
                      <Sparkles className="mr-2 h-4 w-4" />
                      🔥 Sign In
                    </>
                  )}
                </Button>
              </form>
            </TabsContent>

            <TabsContent value="signup">
              <form onSubmit={handleSignUp} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="signup-name">Full Name</Label>
                  <Input
                    id="signup-name"
                    type="text"
                    placeholder="John Doe"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    disabled={isLoading}
                    className="border-primary/20 focus:border-primary"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="signup-email">Email</Label>
                  <Input
                    id="signup-email"
                    type="email"
                    placeholder="you@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    disabled={isLoading}
                    className="border-primary/20 focus:border-primary"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="signup-password">Password</Label>
                  <Input
                    id="signup-password"
                    type="password"
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    disabled={isLoading}
                    className="border-primary/20 focus:border-primary"
                  />
                </div>
                <Button type="submit" className="w-full bg-gradient-to-r from-primary to-accent hover:from-primary/90 hover:to-accent/90" disabled={isLoading}>
                  {isLoading ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      🔥 Creating account...
                    </>
                  ) : (
                    <>
                      <Sparkles className="mr-2 h-4 w-4" />
                      🔥 Create Account
                    </>
                  )}
                </Button>
              </form>
            </TabsContent>
          </Tabs>
        </CardContent>
        <CardFooter>
          <p className="text-sm text-muted-foreground text-center w-full">
            ✅ Enterprise   security • ✅ Real Google AI integration • ✅ No simulation code
          </p>
        </CardFooter>
      </Card>
    </div>
  );
}