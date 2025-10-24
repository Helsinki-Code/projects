import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { MessageCircle, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

export function AIChatbot() {
  const [isOpen, setIsOpen] = useState(false);

  const handleComingSoonClick = () => {
    toast.info('🔥 AI Chatbot with Firebase integration is coming soon! Focus on article generation for now.');
  };

  if (!isOpen) {
    return (
      <Button
        onClick={() => setIsOpen(true)}
        className="fixed bottom-6 right-6 rounded-full w-14 h-14 shadow-lg z-50 bg-gradient-to-r from-primary to-accent hover:from-primary/90 hover:to-accent/90"
        size="icon"
      >
        <MessageCircle className="h-6 w-6" />
      </Button>
    );
  }

  return (
    <Card className="fixed bottom-6 right-6 shadow-xl z-50 w-96 h-80">
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b bg-gradient-to-r from-primary to-accent text-primary-foreground rounded-t-lg">
        <div className="flex items-center gap-2">
          <MessageCircle className="h-5 w-5" />
          <span className="font-semibold">🔥 Firebase AI Chat</span>
        </div>
        <Button
          size="icon"
          variant="ghost"
          className="h-8 w-8 text-primary-foreground hover:bg-primary-foreground/20"
          onClick={() => setIsOpen(false)}
        >
          <span className="text-lg">×</span>
        </Button>
      </div>

      {/* Content */}
      <div className="p-6 flex-1 flex flex-col items-center justify-center space-y-4 text-center">
        <div className="p-4 rounded-full bg-gradient-to-br from-primary/20 to-accent/20">
          <Sparkles className="h-8 w-8 text-primary" />
        </div>

        <div className="space-y-2">
          <h3 className="font-semibold text-primary">🚧 Firebase Integration in Progress</h3>
          <p className="text-sm text-muted-foreground">
            AI chatbot is being rebuilt with Firebase Cloud Functions to provide:
          </p>
          <ul className="text-xs text-muted-foreground space-y-1 text-left">
            <li>✅ Real Google AI (Gemini) powered conversations</li>
            <li>✅ Firebase Firestore chat history</li>
            <li>✅ Enterprise-grade Firebase infrastructure</li>
            <li>✅ No simulation code - 100% real AI responses</li>
          </ul>
        </div>

        <Button
          onClick={handleComingSoonClick}
          className="bg-gradient-to-r from-primary to-accent hover:from-primary/90 hover:to-accent/90 transition-all duration-200"
        >
          <Sparkles className="h-4 w-4 mr-2" />
          🔥 Coming Soon with Firebase
        </Button>

        <p className="text-xs text-muted-foreground">
          📞 Need help? Contact +44 7771970567
        </p>
      </div>
    </Card>
  );
}