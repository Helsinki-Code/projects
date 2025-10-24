import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { Sparkles } from "lucide-react";

interface OTPModalProps {
  isOpen: boolean;
  onClose: () => void;
  email: string;
  userId?: string;
  onVerifySuccess: (role: string) => void;
}

export function OTPModal({ isOpen, onClose, email, userId, onVerifySuccess }: OTPModalProps) {
  const handleComingSoonClick = () => {
    toast.info('🔥  2FA with OTP is coming soon! Currently using direct  authentication.');
    onClose();
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-primary" />
            🔥  2FA Coming Soon
          </DialogTitle>
          <DialogDescription>
            Two-factor authentication via 
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 text-center py-6">
          <div className="p-4 rounded-full bg-gradient-to-br from-primary/20 to-accent/20 w-fit mx-auto">
            <Sparkles className="h-8 w-8 text-primary" />
          </div>

          <div className="space-y-2">
            <h3 className="font-semibold text-primary">🚧  2FA Integration in Progress</h3>
            <p className="text-sm text-muted-foreground">
              Two-factor authentication is being rebuilt with  to provide:
            </p>
            <ul className="text-xs text-muted-foreground space-y-1 text-left">
              <li>✅ Real  SMS/Email OTP verification</li>
              <li>✅ Enterprise-grade  security</li>
              <li>✅ Multi-factor authentication support</li>
              <li>✅ No simulation code - 100% real 2FA</li>
            </ul>
          </div>

          <Button
            onClick={handleComingSoonClick}
            className="bg-gradient-to-r from-primary to-accent hover:from-primary/90 hover:to-accent/90 transition-all duration-200"
          >
            <Sparkles className="h-4 w-4 mr-2" />
            🔥 Coming Soon with 
          </Button>

          <p className="text-xs text-muted-foreground">
            Currently using direct  authentication for admin access
          </p>
        </div>
      </DialogContent>
    </Dialog>
  );
}