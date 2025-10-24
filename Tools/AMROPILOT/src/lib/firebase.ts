import { initializeApp } from 'firebase/app';
import { getAuth, connectAuthEmulator } from 'firebase/auth';
import { getFirestore, connectFirestoreEmulator } from 'firebase/firestore';
import { getFunctions, connectFunctionsEmulator } from 'firebase/functions';
import { getStorage } from 'firebase/storage';
import { getAnalytics } from 'firebase/analytics';

// Your web app's Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyCDTAkvwyzqu6ibbY3SBXa9Img4xtACpnc",
  authDomain: "amropilot-ai.firebaseapp.com",
  projectId: "amropilot-ai",
  storageBucket: "amropilot-ai.firebasestorage.app",
  messagingSenderId: "335311701337",
  appId: "1:335311701337:web:7d2f17e87a1139fb407848",
  measurementId: "G-QNSFC1KL3M"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Initialize services
export const auth = getAuth(app);
export const db = getFirestore(app);
export const functions = getFunctions(app, 'us-central1');
export const storage = getStorage(app);
export const analytics = getAnalytics(app);

// Configure Firebase Functions to prevent HTTP fallbacks
// Force use of Firebase Functions protocol only
if (typeof window !== 'undefined') {
  // Client-side only - ensure Functions use Firebase protocol
  console.log('🔥 Configuring Firebase Functions client for region:', functions.region);

  // Set custom domain to force Firebase Functions protocol
  functions.customDomain = null; // Ensure no custom domain fallback
}

// Handle auth token refresh errors
auth.onAuthStateChanged((user) => {
  if (!user) {
    // Clear any corrupted auth state when no user is present
    try {
      localStorage.removeItem('firebase:authUser:' + firebaseConfig.apiKey + ':[DEFAULT]');
      sessionStorage.removeItem('firebase:authUser:' + firebaseConfig.apiKey + ':[DEFAULT]');
    } catch (error) {
      console.warn('Unable to clear auth storage:', error);
    }
  }
});

// Connect to emulators in development (optional)
if (import.meta.env.DEV && typeof window !== 'undefined') {
  try {
    // Uncomment these lines when you want to use Firebase emulators for local development
    // connectAuthEmulator(auth, "http://localhost:9099");
    // connectFirestoreEmulator(db, 'localhost', 8080);
    // connectFunctionsEmulator(functions, "localhost", 5001);
  } catch (error) {
    console.log('Firebase emulators not connected:', error);
  }
}

export default app;