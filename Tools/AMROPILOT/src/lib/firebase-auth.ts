import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  User,
  updateProfile
} from 'firebase/auth';
import { doc, setDoc, getDoc, updateDoc, increment } from 'firebase/firestore';
import { auth, db } from './firebase';

export interface UserProfile {
  id: string;
  email: string;
  fullName: string;
  credits: number;
  isAdmin: boolean;
  createdAt: Date;
  updatedAt: Date;
}

// Register new user
export const registerUser = async (email: string, password: string, fullName: string) => {
  try {
    const userCredential = await createUserWithEmailAndPassword(auth, email, password);
    const user = userCredential.user;

    // Update user profile
    await updateProfile(user, {
      displayName: fullName
    });

    // Create user profile in Firestore
    const userProfile: UserProfile = {
      id: user.uid,
      email: user.email!,
      fullName,
      credits: 10, // Starting credits
      isAdmin: false,
      createdAt: new Date(),
      updatedAt: new Date()
    };

    await setDoc(doc(db, 'users', user.uid), userProfile);

    console.log('✅ User registered successfully:', userProfile);
    return userProfile;
  } catch (error) {
    console.error('❌ Registration error:', error);
    throw error;
  }
};

// Sign in user
export const signInUser = async (email: string, password: string) => {
  try {
    const userCredential = await signInWithEmailAndPassword(auth, email, password);
    console.log('✅ User signed in successfully:', userCredential.user.email);
    return userCredential.user;
  } catch (error) {
    console.error('❌ Sign in error:', error);
    throw error;
  }
};

// Sign out user
export const signOutUser = async () => {
  try {
    await signOut(auth);
    console.log('✅ User signed out successfully');
  } catch (error) {
    console.error('❌ Sign out error:', error);
    throw error;
  }
};

// Get user profile
export const getUserProfile = async (userId: string): Promise<UserProfile | null> => {
  try {
    const docRef = doc(db, 'users', userId);
    const docSnap = await getDoc(docRef);

    if (docSnap.exists()) {
      const data = docSnap.data();
      return {
        id: docSnap.id,
        ...data,
        createdAt: data.createdAt?.toDate() || new Date(),
        updatedAt: data.updatedAt?.toDate() || new Date()
      } as UserProfile;
    }

    return null;
  } catch (error) {
    console.error('❌ Error getting user profile:', error);
    throw error;
  }
};

// Update user credits
export const updateUserCredits = async (userId: string, creditChange: number) => {
  try {
    const userRef = doc(db, 'users', userId);
    await updateDoc(userRef, {
      credits: increment(creditChange),
      updatedAt: new Date()
    });

    console.log(`✅ Updated credits for user ${userId}: ${creditChange > 0 ? '+' : ''}${creditChange}`);
  } catch (error) {
    console.error('❌ Error updating credits:', error);
    throw error;
  }
};

// Auth state observer
export const onAuthChange = (callback: (user: User | null) => void) => {
  return onAuthStateChanged(auth, callback);
};

// Get current user
export const getCurrentUser = () => auth.currentUser;