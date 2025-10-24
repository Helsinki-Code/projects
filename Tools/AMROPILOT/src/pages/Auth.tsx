import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { onAuthStateChanged } from 'firebase/auth';
import { auth } from "@/lib/firebase";
import { AuthForm } from "@/components/auth/AuthForm";

export default function Auth() {
  const navigate = useNavigate();

  useEffect(() => {
    console.log('🔥 Setting up Firebase auth redirect listener...');

    const unsubscribe = onAuthStateChanged(auth, (user) => {
      if (user) {
        console.log('✅ Firebase user already authenticated, redirecting to dashboard');
        navigate("/dashboard");
      } else {
        console.log('❌ No Firebase user authenticated, staying on auth page');
      }
    });

    return () => {
      console.log('🔥 Cleaning up Firebase auth redirect listener');
      unsubscribe();
    };
  }, [navigate]);

  return <AuthForm />;
}