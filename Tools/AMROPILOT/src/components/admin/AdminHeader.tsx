import { useNavigate } from "react-router-dom";
import { signOut } from 'firebase/auth';
import { auth } from '@/lib/firebase';
import { Button } from "@/components/ui/button";
import { LogOut, User, Bell, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { useState, useEffect } from "react";

export function AdminHeader() {
  const navigate = useNavigate();
  const [userEmail, setUserEmail] = useState("");

  useEffect(() => {
    loadUserData();
  }, []);

  const loadUserData = async () => {
    try {
      console.log('🔥 Loading user data...');
      const user = auth.currentUser;
      if (user) {
        setUserEmail(user.email || "");
        console.log('✅ User loaded:', user.email);
      }
    } catch (error) {
      console.error('❌ Error loading user data:', error);
    }
  };

  const handleSignOut = async () => {
    try {
      console.log('🔥 Signing out...');
      await signOut(auth);
      console.log('✅ Sign out successful');
      toast.success("🔥 Signed out successfully!");
      navigate("/");
    } catch (error) {
      console.error('❌ Sign out error:', error);
      toast.error("Failed to sign out");
    }
  };

  return (
    <header className="bg-card border-b border-border px-6 py-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
            🔥 Admin Dashboard
          </h1>
          <p className="text-sm text-muted-foreground">
            Manage your AI platform with enterprise control
          </p>
        </div>

        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon">
            <Bell className="h-5 w-5" />
          </Button>
          
          <div className="flex items-center gap-2 px-3 py-2 bg-secondary/50 rounded-lg">
            <User className="h-4 w-4 text-primary" />
            <span className="text-sm font-medium">{userEmail}</span>
          </div>

          <Button
            variant="outline"
            onClick={handleSignOut}
            className="flex items-center gap-2 border-primary/20 hover:bg-primary/5"
          >
            <Sparkles className="h-4 w-4" />
            🔥 Sign Out
          </Button>
        </div>
      </div>
    </header>
  );
}