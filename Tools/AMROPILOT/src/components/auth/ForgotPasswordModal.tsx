import { useState } from "react";
import { sendPasswordResetEmail } from 'firebase/auth';
import { auth } from "@/lib/firebase";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { toast } from "sonner";
import { Loader2, Mail, Sparkles } from "lucide-react";
import { z } from "zod";

interface ForgotPasswordModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const emailSchema = z.string().trim().email({ message: "Invalid email address" }).max(255);

export function ForgotPasswordModal({ isOpen, onClose }: ForgotPasswordModalProps) {
  const [isLoading, setIsLoading] = useState(false);
  const [email, setEmail] = useState("");

  const resetForm = () => {
    setEmail("");
  };

  const handleClose = () => {
    resetForm();
    onClose();
  };

  const handleSendResetEmail = async (e: React.FormEvent) => {
    e.preventDefault();

    try {
      const validatedEmail = emailSchema.parse(email);
      setIsLoading(true);

      console.log('🔥 Sending  password reset email to:', validatedEmail);

      // Send password reset email via 
      await sendPasswordResetEmail(auth, validatedEmail);

      console.log('✅  password reset email sent successfully');
      toast.success("🔥 Password reset email sent! Check your inbox and follow the instructions to reset your password.");
      handleClose();

    } catch (error: any) {
      console.error('❌  password reset failed:', error);

      if (error instanceof z.ZodError) {
        toast.error(error.errors[0].message);
      } else if (error.code === 'auth/user-not-found') {
        toast.error("No account found with this email address");
      } else if (error.code === 'auth/too-many-requests') {
        toast.error("Too many requests. Please wait before trying again.");
      } else {
        toast.error("Failed to send reset email: " + (error.message || "Unknown error"));
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader className="pb-4">
          <DialogTitle className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-primary" />
            🔥  Password Reset
          </DialogTitle>
          <DialogDescription>
            Reset your password using  authentication
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSendResetEmail} className="space-y-4 py-4">
          <div className="flex justify-center mb-4">
            <div className="w-12 h-12 bg-gradient-to-br from-primary/20 to-accent/20 rounded-full flex items-center justify-center">
              <Mail className="w-6 h-6 text-primary" />
            </div>
          </div>

          <div className="text-center mb-6">
            <h3 className="text-lg font-semibold mb-2">Reset Your Password</h3>
            <p className="text-sm text-muted-foreground">
              Enter your email address and  will send you a secure link to reset your password.
            </p>
          </div>

          <div className="space-y-2">
            <Label htmlFor="reset-email">Email Address</Label>
            <Input
              id="reset-email"
              type="email"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              disabled={isLoading}
              className="h-11 border-primary/20 focus:border-primary"
            />
          </div>

          <Button
            type="submit"
            className="w-full h-11 bg-gradient-to-r from-primary to-accent hover:from-primary/90 hover:to-accent/90"
            disabled={isLoading}
          >
            {isLoading ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                🔥 Sending via ...
              </>
            ) : (
              <>
                <Sparkles className="mr-2 h-4 w-4" />
                🔥 Send Reset Link
              </>
            )}
          </Button>

          <div className="mt-4 p-3 bg-gradient-to-r from-primary/5 to-accent/5 rounded-lg">
            <p className="text-xs text-muted-foreground text-center">
              ✅ Enterprise  security • ✅ Secure password reset • ✅ No complex OTP flow
            </p>
          </div>
        </form>

        <DialogFooter className="pt-4">
          <Button
            type="button"
            variant="ghost"
            onClick={handleClose}
            disabled={isLoading}
          >
            Cancel
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}