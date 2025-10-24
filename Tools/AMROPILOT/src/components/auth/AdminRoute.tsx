import { useEffect, useState } from "react";
import { Navigate } from "react-router-dom";
import { onAuthStateChanged, User } from 'firebase/auth';
import { auth } from "@/lib/firebase";
import { Loader2, Sparkles } from "lucide-react";

const adminEmails = ["info@agentic-ai.ltd", "vikky090896@gmail.com"];

interface AdminRouteProps {
  children: React.ReactNode;
}

export function AdminRoute({ children }: AdminRouteProps) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [isAdmin, setIsAdmin] = useState(false);

  useEffect(() => {
    console.log('🔥 Setting up  admin route auth listener...');

    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setLoading(false);

      if (currentUser) {
        console.log('🔥 Checking  admin access for:', currentUser.email);

        const userIsAdmin = adminEmails.includes(currentUser.email?.toLowerCase() || '');
        setIsAdmin(userIsAdmin);

        if (userIsAdmin) {
          console.log('✅ Admin access granted via ');
        } else {
          console.log('❌ Admin access denied - not in admin email list');
        }
      } else {
        console.log('❌ No  user authenticated');
        setIsAdmin(false);
      }
    });

    return () => unsubscribe();
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-primary/5 to-accent/5">
        <div className="flex flex-col items-center space-y-4">
          <div className="p-4 rounded-full bg-gradient-to-br from-primary/20 to-accent/20">
            <Sparkles className="h-8 w-8 text-primary animate-pulse" />
          </div>
          <div className="flex items-center space-x-2">
            <Loader2 className="h-6 w-6 animate-spin text-primary" />
            <span className="text-lg font-medium bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
              🔥 Verifying  Admin Access...
            </span>
          </div>
        </div>
      </div>
    );
  }

  if (!user) {
    console.log('❌ No  user authenticated - redirecting to auth');
    return <Navigate to="/auth" replace />;
  }

  if (!isAdmin) {
    console.log('❌  user not in admin list - redirecting to dashboard');
    return <Navigate to="/dashboard" replace />;
  }

  return <>{children}</>;
}