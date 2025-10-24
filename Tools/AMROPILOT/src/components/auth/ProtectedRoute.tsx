import { useEffect, useState } from "react";
import { Navigate, useLocation } from "react-router-dom";
import { onAuthStateChanged, User, signOut } from 'firebase/auth';
import { auth } from "@/lib/firebase";
import { Loader2, Sparkles, AlertTriangle } from "lucide-react";
import { toast } from "sonner";

interface ProtectedRouteProps {
  children: React.ReactNode;
}

export function ProtectedRoute({ children }: ProtectedRouteProps) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState<string | null>(null);
  const location = useLocation();

  const clearAuthState = async () => {
    try {
      console.log('🔒 Clearing corrupted auth state...');

      // Sign out to clear any invalid tokens
      await signOut(auth);

      // Clear localStorage and sessionStorage
      const authKeys = Object.keys(localStorage).filter(key => key.includes('firebase'));
      authKeys.forEach(key => localStorage.removeItem(key));

      const sessionKeys = Object.keys(sessionStorage).filter(key => key.includes('firebase'));
      sessionKeys.forEach(key => sessionStorage.removeItem(key));

      toast.success('Authentication state cleared. Please sign in again.');
      setAuthError(null);
    } catch (error) {
      console.error('Error clearing auth state:', error);
    }
  };

  useEffect(() => {
    console.log('🔒 Setting up protected route auth listener...');

    // Listen for global authentication errors
    const handleAuthError = (event: ErrorEvent) => {
      if (event.error && event.error.message && event.error.message.includes('400')) {
        console.error('🔒 auth token refresh error detected:', event.error);
        setAuthError('Authentication token expired. Please sign in again.');
        clearAuthState();
      }
    };

    window.addEventListener('error', handleAuthError);

    const unsubscribe = onAuthStateChanged(auth,
      (currentUser) => {
        console.log('🔒 Auth state changed:', currentUser ? `User: ${currentUser.email}` : 'No user');
        setUser(currentUser);
        setLoading(false);
        setAuthError(null); // Clear any previous errors when auth succeeds
      },
      (error) => {
        console.error('🔒 Auth state change error:', error);
        setAuthError('Authentication error occurred. Please sign in again.');
        setLoading(false);
        clearAuthState();
      }
    );

    return () => {
      console.log('🔒 Cleaning up auth listener');
      window.removeEventListener('error', handleAuthError);
      unsubscribe();
    };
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
              🔒 Verifying Authentication...
            </span>
          </div>
        </div>
      </div>
    );
  }

  if (authError) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-primary/5 to-accent/5">
        <div className="flex flex-col items-center space-y-4 max-w-md text-center">
          <div className="p-4 rounded-full bg-gradient-to-br from-red-100 to-red-200">
            <AlertTriangle className="h-8 w-8 text-red-600" />
          </div>
          <div className="space-y-2">
            <h3 className="text-lg font-medium text-red-600">Authentication Error</h3>
            <p className="text-muted-foreground">{authError}</p>
            <button
              onClick={clearAuthState}
              className="mt-4 px-4 py-2 bg-primary text-white rounded-md hover:bg-primary/90 transition-colors"
            >
              Clear Auth & Sign In Again
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (!user) {
    console.log('❌ No user authenticated - redirecting to auth');
    return <Navigate to="/auth" state={{ from: location }} replace />;
  }

  console.log('✅ User authenticated - allowing access');
  return <>{children}</>;
}