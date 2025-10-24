# 🚀 AMRO Pilot Firebase Migration Guide

**Complete step-by-step migration from Express.js + PostgreSQL to Firebase**

## 📋 Table of Contents
- [Prerequisites](#prerequisites)
- [Phase 1: Firebase Project Setup](#phase-1-firebase-project-setup)
- [Phase 2: Authentication Migration](#phase-2-authentication-migration)
- [Phase 3: Database Migration (Firestore)](#phase-3-database-migration-firestore)
- [Phase 4: Cloud Functions Setup](#phase-4-cloud-functions-setup)
- [Phase 5: Frontend Integration](#phase-5-frontend-integration)
- [Phase 6: Deployment](#phase-6-deployment)
- [Phase 7: Testing & Verification](#phase-7-testing--verification)
- [Rollback Plan](#rollback-plan)

## Prerequisites

### 1. Install Required Tools
```bash
# Install Firebase CLI
npm install -g firebase-tools

# Install Node.js 18+ if not already installed
# Download from: https://nodejs.org/

# Verify installations
firebase --version
node --version
npm --version
```

### 2. Create Google Cloud Account
- Go to [Firebase Console](https://console.firebase.google.com)
- Sign in with Google account
- Ensure billing is enabled for Cloud Functions

---

## Phase 1: Firebase Project Setup

### Step 1.1: Create Firebase Project

1. **Go to Firebase Console**: https://console.firebase.google.com
2. **Click "Create a project"**
3. **Project name**: `amro-pilot-ai`
4. **Enable Google Analytics**: Yes (recommended)
5. **Wait for project creation**

### Step 1.2: Enable Firebase Services

In Firebase Console, enable these services:
- ✅ **Authentication** (Sign-in method)
- ✅ **Firestore Database** (Production mode)
- ✅ **Functions** (Cloud Functions)
- ✅ **Storage** (for file uploads)
- ✅ **Hosting** (for static hosting)

### Step 1.3: Initialize Firebase in Your Project

```bash
# Navigate to your project directory
cd "C:\Users\info\Desktop\clone-amropilot-magic-main\clone-amropilot-magic-main\clone-amropilot-magic-main"

# Login to Firebase
firebase login

# Initialize Firebase project
firebase init

# Select these options:
# ◉ Firestore: Configure security rules and indexes
# ◉ Functions: Configure a Cloud Functions directory
# ◉ Hosting: Configure files for Firebase Hosting
# ◉ Storage: Configure a security rules file for Cloud Storage

# Choose existing project: amro-pilot-ai
# Accept all default file names
# Install dependencies: Yes
# Language for Functions: TypeScript
# Use ESLint: Yes
# Install npm dependencies: Yes
```

### Step 1.4: Project Structure After Init
```
your-project/
├── src/                     # Your React app
├── functions/              # Firebase Cloud Functions
├── firestore.rules        # Firestore security rules
├── firestore.indexes.json # Database indexes
├── firebase.json          # Firebase configuration
└── .firebaserc           # Project aliases
```

---

## Phase 2: Authentication Migration

### Step 2.1: Configure Authentication Methods

1. **Go to Firebase Console → Authentication → Sign-in method**
2. **Enable Email/Password**
3. **Save configuration**

### Step 2.2: Install Firebase SDK

```bash
# Install Firebase SDK for React
npm install firebase
```

### Step 2.3: Create Firebase Configuration

Create `src/lib/firebase.ts`:

```typescript
import { initializeApp } from 'firebase/app';
import { getAuth, connectAuthEmulator } from 'firebase/auth';
import { getFirestore, connectFirestoreEmulator } from 'firebase/firestore';
import { getFunctions, connectFunctionsEmulator } from 'firebase/functions';
import { getStorage } from 'firebase/storage';

const firebaseConfig = {
  apiKey: "your-api-key",
  authDomain: "amro-pilot-ai.firebaseapp.com",
  projectId: "amro-pilot-ai",
  storageBucket: "amro-pilot-ai.appspot.com",
  messagingSenderId: "your-sender-id",
  appId: "your-app-id"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Initialize services
export const auth = getAuth(app);
export const db = getFirestore(app);
export const functions = getFunctions(app);
export const storage = getStorage(app);

// Connect to emulators in development
if (import.meta.env.DEV) {
  connectAuthEmulator(auth, "http://localhost:9099");
  connectFirestoreEmulator(db, 'localhost', 8080);
  connectFunctionsEmulator(functions, "localhost", 5001);
}

export default app;
```

### Step 2.4: Get Your Firebase Config

1. **Firebase Console → Project Settings → General**
2. **Scroll down to "Your apps"**
3. **Click "Add app" → Web**
4. **App nickname**: `AMRO Pilot Web`
5. **Copy the config object and paste into `firebase.ts`**

### Step 2.5: Replace Authentication Logic

Create `src/lib/firebase-auth.ts`:

```typescript
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  User
} from 'firebase/auth';
import { doc, setDoc, getDoc } from 'firebase/firestore';
import { auth, db } from './firebase';

export interface UserProfile {
  id: string;
  email: string;
  fullName: string;
  credits: number;
  isAdmin: boolean;
  createdAt: Date;
}

// Register new user
export const registerUser = async (email: string, password: string, fullName: string) => {
  const userCredential = await createUserWithEmailAndPassword(auth, email, password);
  const user = userCredential.user;

  // Create user profile in Firestore
  const userProfile: UserProfile = {
    id: user.uid,
    email: user.email!,
    fullName,
    credits: 10, // Starting credits
    isAdmin: false,
    createdAt: new Date()
  };

  await setDoc(doc(db, 'users', user.uid), userProfile);
  return userProfile;
};

// Sign in user
export const signInUser = async (email: string, password: string) => {
  const userCredential = await signInWithEmailAndPassword(auth, email, password);
  return userCredential.user;
};

// Sign out user
export const signOutUser = () => signOut(auth);

// Get user profile
export const getUserProfile = async (userId: string): Promise<UserProfile | null> => {
  const docRef = doc(db, 'users', userId);
  const docSnap = await getDoc(docRef);
  return docSnap.exists() ? docSnap.data() as UserProfile : null;
};

// Auth state observer
export const onAuthChange = (callback: (user: User | null) => void) => {
  return onAuthStateChanged(auth, callback);
};
```

---

## Phase 3: Database Migration (Firestore)

### Step 3.1: Design Firestore Collections

```typescript
// Firestore Data Structure
interface Collections {
  users: {
    [userId: string]: {
      email: string;
      fullName: string;
      credits: number;
      isAdmin: boolean;
      createdAt: Timestamp;
      updatedAt: Timestamp;
    }
  };

  crawls: {
    [crawlId: string]: {
      userId: string;
      url: string;
      domain: string;
      status: 'crawling' | 'completed' | 'failed';
      pagesCrawled: number;
      results?: any;
      createdAt: Timestamp;
      updatedAt: Timestamp;
    }
  };

  keywords: {
    [keywordId: string]: {
      crawlId: string;
      keyword: string;
      frequency: number;
      relevanceScore: number;
      searchVolume: number;
      competition: 'LOW' | 'MEDIUM' | 'HIGH';
      cpc: number;
      type: string;
    }
  };

  articles: {
    [articleId: string]: {
      userId: string;
      batchId: string;
      keyword: string;
      title: string;
      content: string;
      status: 'queued' | 'generating' | 'completed' | 'failed';
      createdAt: Timestamp;
      updatedAt: Timestamp;
    }
  };

  creditUsage: {
    [usageId: string]: {
      userId: string;
      creditsUsed: number;
      operationType: string;
      relatedId?: string;
      createdAt: Timestamp;
    }
  };
}
```

### Step 3.2: Create Database Helper Functions

Create `src/lib/firebase-db.ts`:

```typescript
import {
  collection,
  doc,
  addDoc,
  getDoc,
  getDocs,
  setDoc,
  updateDoc,
  query,
  where,
  orderBy,
  limit,
  runTransaction,
  Timestamp
} from 'firebase/firestore';
import { db } from './firebase';

// Users
export const createUserProfile = async (userId: string, userData: any) => {
  await setDoc(doc(db, 'users', userId), {
    ...userData,
    createdAt: Timestamp.now(),
    updatedAt: Timestamp.now()
  });
};

export const getUserProfile = async (userId: string) => {
  const docRef = doc(db, 'users', userId);
  const docSnap = await getDoc(docRef);
  return docSnap.exists() ? { id: docSnap.id, ...docSnap.data() } : null;
};

export const updateUserCredits = async (userId: string, creditChange: number, operationType: string, relatedId?: string) => {
  return runTransaction(db, async (transaction) => {
    const userRef = doc(db, 'users', userId);
    const userDoc = await transaction.get(userRef);

    if (!userDoc.exists()) {
      throw new Error('User not found');
    }

    const currentCredits = userDoc.data().credits;
    const newCredits = currentCredits + creditChange;

    if (newCredits < 0) {
      throw new Error('Insufficient credits');
    }

    // Update user credits
    transaction.update(userRef, {
      credits: newCredits,
      updatedAt: Timestamp.now()
    });

    // Log credit usage
    const usageRef = doc(collection(db, 'creditUsage'));
    transaction.set(usageRef, {
      userId,
      creditsUsed: Math.abs(creditChange),
      operationType,
      relatedId,
      createdAt: Timestamp.now()
    });

    return newCredits;
  });
};

// Website Crawls
export const createWebsiteCrawl = async (userId: string, url: string, domain: string) => {
  const crawlData = {
    userId,
    url,
    domain,
    status: 'crawling',
    pagesCrawled: 0,
    createdAt: Timestamp.now(),
    updatedAt: Timestamp.now()
  };

  const docRef = await addDoc(collection(db, 'crawls'), crawlData);
  return { id: docRef.id, ...crawlData };
};

export const updateCrawlStatus = async (crawlId: string, status: string, pagesCount?: number, results?: any) => {
  const updateData: any = {
    status,
    updatedAt: Timestamp.now()
  };

  if (pagesCount !== undefined) updateData.pagesCrawled = pagesCount;
  if (results !== undefined) updateData.results = results;

  await updateDoc(doc(db, 'crawls', crawlId), updateData);
};

// Keywords
export const saveKeywords = async (crawlId: string, keywords: any[]) => {
  const batch = keywords.map(keyword =>
    addDoc(collection(db, 'keywords'), {
      crawlId,
      ...keyword,
      createdAt: Timestamp.now()
    })
  );

  await Promise.all(batch);
};

export const getKeywordsByCrawl = async (crawlId: string) => {
  const q = query(
    collection(db, 'keywords'),
    where('crawlId', '==', crawlId),
    orderBy('relevanceScore', 'desc')
  );

  const querySnapshot = await getDocs(q);
  return querySnapshot.docs.map(doc => ({
    id: doc.id,
    ...doc.data()
  }));
};
```

### Step 3.3: Set Firestore Security Rules

Update `firestore.rules`:

```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    // Users can only access their own profile
    match /users/{userId} {
      allow read, write: if request.auth != null && request.auth.uid == userId;
    }

    // Users can only access their own crawls
    match /crawls/{crawlId} {
      allow read, write: if request.auth != null && resource.data.userId == request.auth.uid;
    }

    // Users can only access keywords for their crawls
    match /keywords/{keywordId} {
      allow read: if request.auth != null &&
        exists(/databases/$(database)/documents/crawls/$(resource.data.crawlId)) &&
        get(/databases/$(database)/documents/crawls/$(resource.data.crawlId)).data.userId == request.auth.uid;
    }

    // Users can only access their own articles
    match /articles/{articleId} {
      allow read, write: if request.auth != null && resource.data.userId == request.auth.uid;
    }

    // Users can only access their own credit usage
    match /creditUsage/{usageId} {
      allow read: if request.auth != null && resource.data.userId == request.auth.uid;
    }

    // Admin access (add admin checking logic)
    match /{document=**} {
      allow read, write: if request.auth != null &&
        get(/databases/$(database)/documents/users/$(request.auth.uid)).data.isAdmin == true;
    }
  }
}
```

---

## Phase 4: Cloud Functions Setup

### Step 4.1: Navigate to Functions Directory

```bash
cd functions
npm install axios dotenv
```

### Step 4.2: Create Environment Variables

Create `functions/.env`:
```
FIRECRAWL_API_KEY=fc-65821eab84e84920b4ffc63ead77143d
GOOGLE_AI_API_KEY=AIzaSyA2NCjX1cHo95QA_WUpvHqWKDb3rEetlqk
STRIPE_SECRET_KEY=your_stripe_secret_key
```

### Step 4.3: Create Website Crawler Function

Create `functions/src/crawl.ts`:

```typescript
import { onCall, HttpsError } from 'firebase-functions/v2/https';
import { getFirestore } from 'firebase-admin/firestore';
import axios from 'axios';

const db = getFirestore();

export const crawlWebsite = onCall(async (request) => {
  // Verify authentication
  if (!request.auth) {
    throw new HttpsError('unauthenticated', 'Must be authenticated');
  }

  const { url } = request.data;
  const userId = request.auth.uid;

  if (!url) {
    throw new HttpsError('invalid-argument', 'URL is required');
  }

  try {
    // Check user credits
    const userDoc = await db.collection('users').doc(userId).get();
    const userData = userDoc.data();

    if (!userData || userData.credits < 1) {
      throw new HttpsError('failed-precondition', 'Insufficient credits');
    }

    // Extract domain
    const urlObj = new URL(url);
    const domain = urlObj.hostname;

    // Create crawl record
    const crawlRef = await db.collection('crawls').add({
      userId,
      url,
      domain,
      status: 'crawling',
      pagesCrawled: 0,
      createdAt: new Date(),
      updatedAt: new Date()
    });

    // Deduct credit
    await db.collection('users').doc(userId).update({
      credits: userData.credits - 1,
      updatedAt: new Date()
    });

    // Log credit usage
    await db.collection('creditUsage').add({
      userId,
      creditsUsed: 1,
      operationType: 'website_crawl',
      relatedId: crawlRef.id,
      createdAt: new Date()
    });

    // Start Firecrawl job
    const firecrawlResponse = await axios.post('https://api.firecrawl.dev/v1/crawl', {
      url: url,
      crawlerOptions: {
        includes: [`${domain}/*`],
        excludes: [
          `${domain}/wp-admin/*`,
          `${domain}/admin/*`,
          `${domain}/*.pdf`,
          `${domain}/*.zip`
        ],
        maxCrawlPages: 50,
        limit: 50
      },
      pageOptions: {
        onlyMainContent: true,
        includeHtml: false,
        includeMarkdown: true,
        includeLinks: true
      }
    }, {
      headers: {
        'Authorization': `Bearer ${process.env.FIRECRAWL_API_KEY}`,
        'Content-Type': 'application/json'
      },
      timeout: 30000
    });

    if (!firecrawlResponse.data.success) {
      throw new Error(`Firecrawl API error: ${firecrawlResponse.data.error}`);
    }

    const jobId = firecrawlResponse.data.jobId;

    // Update crawl with job ID
    await crawlRef.update({
      jobId,
      status: 'crawling',
      updatedAt: new Date()
    });

    return {
      crawlId: crawlRef.id,
      jobId,
      status: 'crawling',
      message: 'Crawl job started successfully'
    };

  } catch (error) {
    console.error('Crawl error:', error);
    throw new HttpsError('internal', 'Failed to start crawl job');
  }
});
```

### Step 4.4: Create Article Generation Function

Create `functions/src/articles.ts`:

```typescript
import { onCall, HttpsError } from 'firebase-functions/v2/https';
import { getFirestore } from 'firebase-admin/firestore';
import { GoogleGenerativeAI } from '@google/generative-ai';

const db = getFirestore();
const genAI = new GoogleGenerativeAI(process.env.GOOGLE_AI_API_KEY!);

export const generateArticle = onCall(async (request) => {
  if (!request.auth) {
    throw new HttpsError('unauthenticated', 'Must be authenticated');
  }

  const { keyword, instructions } = request.data;
  const userId = request.auth.uid;

  try {
    // Check credits
    const userDoc = await db.collection('users').doc(userId).get();
    const userData = userDoc.data();

    if (!userData || userData.credits < 1) {
      throw new HttpsError('failed-precondition', 'Insufficient credits');
    }

    // Create article job
    const articleRef = await db.collection('articles').add({
      userId,
      keyword,
      instructions: instructions || '',
      status: 'generating',
      createdAt: new Date(),
      updatedAt: new Date()
    });

    // Deduct credit
    await db.collection('users').doc(userId).update({
      credits: userData.credits - 1,
      updatedAt: new Date()
    });

    // Generate article using Gemini
    const model = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });

    const prompt = `
      Write a comprehensive, SEO-optimized article about "${keyword}".

      Requirements:
      - 800-1200 words
      - Include H2 and H3 headings
      - Use the keyword naturally throughout
      - Write in a professional, informative tone
      - Include a compelling introduction and conclusion

      Additional instructions: ${instructions}
    `;

    const result = await model.generateContent(prompt);
    const articleContent = result.response.text();

    // Update article with generated content
    await articleRef.update({
      content: articleContent,
      status: 'completed',
      updatedAt: new Date()
    });

    return {
      articleId: articleRef.id,
      status: 'completed',
      message: 'Article generated successfully'
    };

  } catch (error) {
    console.error('Article generation error:', error);
    throw new HttpsError('internal', 'Failed to generate article');
  }
});
```

### Step 4.5: Update Functions Index

Update `functions/src/index.ts`:

```typescript
import { initializeApp } from 'firebase-admin/app';
import { crawlWebsite } from './crawl';
import { generateArticle } from './articles';

initializeApp();

export { crawlWebsite, generateArticle };
```

---

## Phase 5: Frontend Integration

### Step 5.1: Update API Client

Replace `src/lib/api-client.ts` with `src/lib/firebase-client.ts`:

```typescript
import { httpsCallable } from 'firebase/functions';
import { functions } from './firebase';

// Cloud Function calls
export const crawlWebsite = httpsCallable(functions, 'crawlWebsite');
export const generateArticle = httpsCallable(functions, 'generateArticle');

// Usage example:
export const startWebsiteCrawl = async (url: string) => {
  try {
    const result = await crawlWebsite({ url });
    return result.data;
  } catch (error) {
    console.error('Crawl error:', error);
    throw error;
  }
};
```

### Step 5.2: Update Authentication Components

Update `src/components/auth/AuthForm.tsx`:

```typescript
import { useState } from 'react';
import { signInUser, registerUser } from '@/lib/firebase-auth';
import { toast } from 'sonner';

export function AuthForm() {
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      if (isLogin) {
        await signInUser(email, password);
        toast.success('Successfully signed in!');
      } else {
        await registerUser(email, password, fullName);
        toast.success('Account created successfully!');
      }
    } catch (error: any) {
      toast.error(error.message);
    } finally {
      setIsLoading(false);
    }
  };

  // ... rest of your component JSX
}
```

### Step 5.3: Update Website Analysis Service

Replace website analysis logic in `src/lib/website-analysis-service.ts`:

```typescript
import { startWebsiteCrawl } from './firebase-client';
import { db } from './firebase';
import { doc, onSnapshot } from 'firebase/firestore';

export class FirebaseWebsiteAnalysisService {
  async analyzeWebsite(url: string): Promise<{ crawlId: string }> {
    try {
      const result = await startWebsiteCrawl(url);
      return { crawlId: result.crawlId };
    } catch (error) {
      console.error('Analysis failed:', error);
      throw new Error('Failed to start website analysis');
    }
  }

  // Real-time crawl status monitoring
  onCrawlStatusChange(crawlId: string, callback: (status: any) => void) {
    const crawlRef = doc(db, 'crawls', crawlId);
    return onSnapshot(crawlRef, (doc) => {
      if (doc.exists()) {
        callback({ id: doc.id, ...doc.data() });
      }
    });
  }
}

export const websiteAnalysisService = new FirebaseWebsiteAnalysisService();
```

---

## Phase 6: Deployment

### Step 6.1: Deploy Firebase Functions

```bash
# Deploy functions
firebase deploy --only functions

# Deploy Firestore rules
firebase deploy --only firestore:rules

# Deploy everything
firebase deploy
```

### Step 6.2: Update Frontend Environment Variables

Update your `.env` file:

```env
VITE_FIREBASE_API_KEY=your_api_key
VITE_FIREBASE_AUTH_DOMAIN=amro-pilot-ai.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=amro-pilot-ai
VITE_FIREBASE_STORAGE_BUCKET=amro-pilot-ai.appspot.com
VITE_FIREBASE_MESSAGING_SENDER_ID=your_sender_id
VITE_FIREBASE_APP_ID=your_app_id
```

### Step 6.3: Build and Deploy Frontend

```bash
# Build React app
npm run build

# Deploy to Firebase Hosting
firebase deploy --only hosting
```

---

## Phase 7: Testing & Verification

### Step 7.1: Test Authentication

```bash
# Test user registration
# Test user login
# Test protected routes
```

### Step 7.2: Test Website Crawling

```bash
# Test crawl initiation
# Verify credit deduction
# Check real-time status updates
```

### Step 7.3: Test Article Generation

```bash
# Test article generation
# Verify content quality
# Check credit usage
```

---

## 🚨 Rollback Plan

If anything goes wrong:

1. **Keep your current server running** as backup
2. **Use feature flags** to switch between systems:

```typescript
const USE_FIREBASE = import.meta.env.VITE_USE_FIREBASE === 'true';

const analysisService = USE_FIREBASE
  ? firebaseWebsiteAnalysisService
  : originalWebsiteAnalysisService;
```

3. **Gradual migration**: Start with new users only
4. **Database sync**: Keep both databases in sync during transition

---

## 📈 Success Metrics

After migration, you should see:

- ✅ **Zero server management**: No more SSH, PM2, deployment issues
- ✅ **Better performance**: Auto-scaling, global CDN
- ✅ **Real-time updates**: Instant UI updates without polling
- ✅ **Reduced costs**: Pay only for what you use
- ✅ **Better reliability**: 99.99% uptime SLA

---

## 🎯 Quick Start Commands

**Today (30 minutes):**
```bash
firebase login
firebase init
# Configure project
```

**This Weekend (2-3 hours):**
```bash
# Deploy basic functions
firebase deploy --only functions

# Test authentication
# Test basic crawling
```

**Next Week (full migration):**
- Complete all phases
- Migrate existing data
- Switch DNS to Firebase Hosting

---

**Ready to start? Let's begin with Phase 1 right now!** 🚀