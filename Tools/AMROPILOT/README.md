# 🚀 AMRO Pilot AI - Intelligent Content Creation Platform

> **AI That Writes Like Humans Think** - Transform your content strategy with AI that understands search intent, creates engaging articles, and optimizes for maximum visibility.

![AMRO Pilot AI](https://storage.googleapis.com/gpt-engineer-file-uploads/peqUhA5UdlfTtYdjWB9RMii2U463/social-images/social-1759380836075-amro-pilot-logo.png)

## 📋 Table of Contents

- [🎯 Overview](#overview)
- [✨ Key Features](#key-features)
- [🔄 Complete Workflow](#complete-workflow)
- [🛠️ Technology Stack](#technology-stack)
- [⚡ Quick Start](#quick-start)
- [🔧 Installation & Setup](#installation--setup)
- [🌍 Environment Variables](#environment-variables)
- [📖 Usage Guide](#usage-guide)
- [🏗️ Architecture](#architecture)
- [🔌 API Integration](#api-integration)
- [📊 Database Schema](#database-schema)
- [🎨 UI Components](#ui-components)
- [🔐 Authentication](#authentication)
- [💳 Payment Integration](#payment-integration)
- [📈 Analytics & Tracking](#analytics--tracking)
- [🧪 Testing](#testing)
- [🚀 Deployment](#deployment)
- [🤝 Contributing](#contributing)
- [📜 License](#license)

## 🎯 Overview

**AMRO Pilot AI** is a revolutionary content creation platform that combines the power of artificial intelligence with human creativity to generate high-quality, SEO-optimized articles. Built for content creators, marketers, and businesses who need to scale their content production without compromising quality.

### What Makes AMRO Pilot AI Special?

- **🔍 Intelligent URL Analysis**: Extracts valuable keywords and content insights from any website
- **🎯 Strategic Keyword Selection**: Choose up to 6 target keywords for parallel article generation
- **🤖 Advanced AI Models**: Powered by Google's latest AI (Gemini 2.5 Flash + Imagen 4.0)
- **🔗 Real-time Research**: Google Search grounding ensures current, accurate information
- **🖼️ AI-Generated Images**: Professional, contextual images embedded in every article
- **📄 Professional PDFs**: Download articles with preserved images and clickable links
- **⚡ Parallel Processing**: Generate multiple articles simultaneously for maximum efficiency

## ✨ Key Features

### 🎨 Content Creation
- **SEO-Optimized Articles**: 3000+ word comprehensive articles with proper HTML structure
- **AI Image Generation**: Contextual, high-quality images using Imagen 4.0
- **External Link Integration**: High-authority backlinks (DA 90+) embedded naturally
- **Multi-format Export**: HTML, PDF with preserved formatting and interactivity

### 🔍 Research & Analysis
- **Website Crawling**: Deep analysis of competitor content and structure
- **Keyword Extraction**: Advanced NLP-based keyword identification and scoring
- **Search Volume Data**: Real-time keyword metrics via DataForSEO integration
- **Competition Analysis**: Difficulty scoring and competitive landscape insights

### ⚡ Performance & Efficiency
- **Parallel Generation**: Process up to 6 articles simultaneously
- **Real-time Progress**: Live status updates and progress tracking
- **Database Persistence**: Articles saved permanently for future access
- **Client-side Processing**: Secure, fast processing using environment-based API keys

### 💼 Business Features
- **Credit System**: Flexible pay-per-use model with Stripe integration
- **User Management**: Comprehensive authentication and profile management
- **Admin Dashboard**: Advanced analytics and platform management tools
- **Ranking Tracker**: Monitor SEO performance over time

## 🔄 Complete Workflow

### 1. **🔍 URL Analysis Phase**
```
Input: Any Website URL
↓
Process: Deep content crawling and analysis
↓
Output: Extracted keywords with relevance scores
```

### 2. **🎯 Keyword Selection Phase**
```
Available Keywords: Frequency + Search Volume + Competition
↓
User Selection: Up to 6 keywords for parallel processing
↓
Strategy: Balanced mix of high-volume and long-tail keywords
```

### 3. **🤖 AI Generation Phase**
```
Parallel Processing: 6 simultaneous article generations
↓
Content: Gemini 2.5 Flash + Google Search grounding
↓
Images: Imagen 4.0 contextual image generation
↓
Structure: SEO-optimized HTML with proper hierarchy
```

### 4. **💾 Storage & Delivery Phase**
```
Database: Automatic Firestore persistence
↓
Access: "My Articles" dashboard integration
↓
Export: PDF download with preserved interactivity
```

## 🛠️ Technology Stack

### **Frontend**
- **React 18** - Modern UI framework with hooks
- **TypeScript** - Type-safe development
- **Vite** - Fast build tool and dev server
- **Tailwind CSS** - Utility-first CSS framework
- **shadcn/ui** - High-quality React components
- **Radix UI** - Accessible component primitives

### **Backend & Services**
- **Firebase** - Authentication, Firestore database, hosting
- **Google AI** - Gemini 2.5 Flash for content, Imagen 4.0 for images
- **Supabase** - Alternative backend with PostgreSQL
- **Stripe** - Payment processing and subscription management

### **APIs & Integrations**
- **DataForSEO** - Keyword research and SEO metrics
- **SerpAPI** - Search result analysis
- **Google Search** - Real-time content grounding
- **OpenAI** - Alternative AI processing (fallback)

### **Development Tools**
- **ESLint** - Code linting and quality
- **Prettier** - Code formatting
- **React Query** - Server state management
- **React Router** - Client-side routing

## ⚡ Quick Start

### Prerequisites
- **Node.js** (v18 or higher)
- **npm** or **yarn**
- **Git**

### 1-Minute Setup
```bash
# Clone the repository
git clone https://github.com/your-username/amro-pilot-ai.git
cd amro-pilot-ai

# Install dependencies
npm install

# Set up environment variables
cp .env.example .env

# Start development server
npm run dev
```

## 🔧 Installation & Setup

### Step 1: Clone and Install
```bash
git clone https://github.com/your-username/amro-pilot-ai.git
cd amro-pilot-ai
npm install
```

### Step 2: Configure Environment
Create `.env` file with required variables:
```bash
# Copy example environment file
cp .env.example .env
```

### Step 3: Database Setup
```bash
# Initialize Firebase (if using Firebase)
npm install -g firebase-tools
firebase login
firebase init

# Or initialize Supabase (if using Supabase)
npx supabase init
npx supabase start
```

### Step 4: Run Development Server
```bash
npm run dev
```

### Step 5: Build for Production
```bash
npm run build
npm run preview
```

## 🌍 Environment Variables

### **Required Variables**

#### **Google AI Configuration**
```env
VITE_GEMINI_API_KEY=your_gemini_api_key_here
VITE_API_KEY=your_google_ai_api_key_here
```

#### **Database Configuration (Firebase)**
```env
VITE_FIREBASE_API_KEY=your_firebase_api_key
VITE_FIREBASE_AUTH_DOMAIN=your_project.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=your_project_id
VITE_FIREBASE_STORAGE_BUCKET=your_project.appspot.com
VITE_FIREBASE_MESSAGING_SENDER_ID=123456789
VITE_FIREBASE_APP_ID=your_app_id
```

#### **Database Configuration (Alternative - Supabase)**
```env
VITE_SUPABASE_URL=your_supabase_project_url
VITE_SUPABASE_PUBLISHABLE_KEY=your_supabase_anon_key
```

#### **Payment Processing**
```env
VITE_STRIPE_PUBLISHABLE_KEY=pk_test_your_stripe_publishable_key
STRIPE_SECRET_KEY=sk_test_your_stripe_secret_key
STRIPE_WEBHOOK_SECRET=whsec_your_webhook_secret
```

#### **SEO & Research APIs**
```env
VITE_DATAFORSEO_LOGIN=your_dataforseo_email
VITE_DATAFORSEO_PASSWORD=your_dataforseo_password
VITE_SERPAPI_KEY=your_serpapi_key
```

### **Optional Variables**

#### **Alternative AI Provider**
```env
VITE_OPENAI_API_KEY=sk-your_openai_api_key
OPENAI_API_KEY=sk-your_openai_api_key
```

#### **PostgreSQL (for advanced deployments)**
```env
POSTGRES_HOST=your_postgres_host
POSTGRES_PORT=5432
POSTGRES_USER=your_postgres_user
POSTGRES_PASSWORD=your_postgres_password
POSTGRES_DATABASE=your_database_name
POSTGRES_SSL=true
```

### **How to Get API Keys**

1. **Google AI Studio**: Visit [https://ai.google.dev/aistudio](https://ai.google.dev/aistudio)
2. **Firebase**: Visit [https://console.firebase.google.com](https://console.firebase.google.com)
3. **Stripe**: Visit [https://dashboard.stripe.com](https://dashboard.stripe.com)
4. **DataForSEO**: Visit [https://dataforseo.com](https://dataforseo.com)
5. **SerpAPI**: Visit [https://serpapi.com](https://serpapi.com)

## 📖 Usage Guide

### **For End Users**

#### **1. Getting Started**
1. Sign up for an account using email/password
2. Purchase credits via the integrated Stripe checkout
3. Navigate to the Dashboard to begin content creation

#### **2. Creating Your First Article**
1. **Analyze URL**: Enter competitor or reference website URL
2. **Select Keywords**: Choose up to 6 keywords from extracted list
3. **Generate Content**: Click "Generate Articles" for parallel processing
4. **Access Results**: View completed articles in "My Articles" section

#### **3. Managing Your Content**
- **View Articles**: Browse all generated content with search/filter
- **Download PDFs**: Professional PDFs with working images and links
- **Track Credits**: Monitor usage and purchase additional credits
- **Export Data**: Download articles in various formats

### **For Developers**

#### **Project Structure**
```
src/
├── components/          # React components
│   ├── ui/             # shadcn/ui components
│   ├── auth/           # Authentication components
│   ├── dashboard/      # Main application components
│   └── admin/          # Admin panel components
├── pages/              # Route components
├── lib/                # Utility functions and API clients
├── contexts/           # React contexts
├── hooks/              # Custom React hooks
├── types/              # TypeScript type definitions
└── styles/             # CSS and styling files
```

#### **Key Components**

**Main Application Flow**:
- `Dashboard.tsx` - Main dashboard container
- `ArticleGeneratorWorkflow.tsx` - Complete generation workflow
- `ClientSideArticleGenerator.tsx` - AI article generation
- `ArticleList.tsx` - Generated content management
- `UrlAnalyzer.tsx` - Website analysis component

**Authentication**:
- `AuthPage.tsx` - Login/signup interface
- `ProtectedRoute.tsx` - Route protection
- `AdminRoute.tsx` - Admin-only route protection

#### **API Integration**
```typescript
// Firebase API Client
import { firebaseAPIClient } from '@/lib/firebase-client';

// Generate article
const article = await firebaseAPIClient.generateArticle(keyword);

// Save to database
await firebaseAPIClient.saveArticle(articleData);

// Fetch user articles
const articles = await firebaseAPIClient.getUserArticles();
```

#### **State Management**
```typescript
// React Query for server state
import { useQuery, useMutation } from '@tanstack/react-query';

// Context for global state
import { useGenerationContext } from '@/contexts/GenerationProvider';
```

## 🏗️ Architecture

### **System Architecture Diagram**
```
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   React Client  │    │   Firebase      │    │   Google AI     │
│                 │◄──►│                 │◄──►│                 │
│ - UI Components │    │ - Authentication│    │ - Gemini 2.5    │
│ - State Mgmt    │    │ - Firestore DB  │    │ - Imagen 4.0    │
│ - API Calls     │    │ - Functions     │    │ - Search API    │
└─────────────────┘    └─────────────────┘    └─────────────────┘
         │                       │                       │
         │              ┌─────────────────┐              │
         └──────────────►│   External APIs │◄─────────────┘
                         │                 │
                         │ - DataForSEO    │
                         │ - SerpAPI       │
                         │ - Stripe        │
                         └─────────────────┘
```

### **Data Flow**
1. **User Input** → React Components
2. **API Calls** → Firebase Functions
3. **AI Processing** → Google AI Services
4. **Data Storage** → Firestore Database
5. **Real-time Updates** → React UI

### **Security Model**
- **Authentication**: Firebase Auth with JWT tokens
- **Authorization**: Role-based access control (RBAC)
- **Data Validation**: Client and server-side validation
- **API Security**: Environment-based API key management

## 🔌 API Integration

### **Google AI Services**

#### **Article Generation**
```typescript
import { GoogleGenAI } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: import.meta.env.VITE_GEMINI_API_KEY });

// Generate content with search grounding
const response = await ai.models.generateContent({
  model: 'gemini-2.5-flash',
  contents: prompt,
  config: {
    tools: [{ googleSearch: {} }],
  },
});
```

#### **Image Generation**
```typescript
// Generate contextual images
const response = await ai.models.generateImages({
  model: 'imagen-4.0-generate-001',
  prompt: imagePrompt,
  config: {
    numberOfImages: 1,
    outputMimeType: 'image/jpeg',
    aspectRatio: '16:9',
  },
});
```

### **DataForSEO Integration**

#### **Keyword Research**
```typescript
const keywordData = await fetch('https://api.dataforseo.com/v3/keywords_data/google_ads/search_volume/live', {
  method: 'POST',
  headers: {
    'Authorization': `Basic ${btoa(`${login}:${password}`)}`,
    'Content-Type': 'application/json'
  },
  body: JSON.stringify([{
    location_code: 2840, // USA
    language_code: 'en',
    keywords: selectedKeywords
  }])
});
```

### **Stripe Payment Integration**

#### **Checkout Session**
```typescript
const session = await stripe.checkout.sessions.create({
  payment_method_types: ['card'],
  line_items: [{
    price: priceId,
    quantity: 1,
  }],
  mode: 'payment',
  success_url: `${origin}/dashboard?payment=success`,
  cancel_url: `${origin}/dashboard?payment=cancelled`,
});
```

## 📊 Database Schema

### **Firestore Collections**

#### **Users Collection**
```typescript
interface User {
  id: string;                    // Firebase Auth UID
  email: string;                 // User email
  fullName: string | null;       // Display name
  credits: number;               // Available credits
  totalCreditsPurchased: number; // Lifetime credits bought
  isAdmin: boolean;              // Admin privileges
  createdAt: Timestamp;          // Account creation
  updatedAt: Timestamp;          // Last profile update
}
```

#### **Articles Collection**
```typescript
interface Article {
  id: string;                    // Document ID
  userId: string;                // Owner reference
  title: string;                 // Generated title
  keyword: string;               // Target keyword
  content: string;               // HTML content
  sources: Source[];             // External references
  status: 'pending' | 'completed' | 'failed';
  wordCount: number;             // Content length
  imageCount: number;            // Number of images
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

interface Source {
  uri: string;                   // External URL
  title: string;                 // Link title
}
```

#### **Keywords Collection**
```typescript
interface Keyword {
  id: string;                    // Document ID
  userId: string;                // Owner reference
  crawlId?: string;              // Optional crawl reference
  keyword: string;               // Keyword text
  frequency: number;             // Occurrence count
  relevanceScore: number;        // AI relevance score
  searchVolume?: number;         // Monthly searches
  difficulty?: number;           // SEO difficulty (0-100)
  cpc?: number;                  // Cost per click
  competitionLevel?: 'low' | 'medium' | 'high';
  type?: string;                 // Keyword category
  createdAt: Timestamp;
}
```

#### **Crawls Collection**
```typescript
interface Crawl {
  id: string;                    // Document ID
  userId: string;                // Owner reference
  url: string;                   // Target URL
  status: 'pending' | 'processing' | 'completed' | 'failed';
  keywordCount: number;          // Extracted keywords
  processingTime: number;        // Duration in ms
  metadata: {
    title?: string;              // Page title
    description?: string;        // Meta description
    wordCount: number;           // Content length
  };
  createdAt: Timestamp;
  completedAt?: Timestamp;
}
```

#### **Transactions Collection**
```typescript
interface Transaction {
  id: string;                    // Document ID
  userId: string;                // Buyer reference
  sessionId: string;             // Stripe session ID
  creditsAmount: number;         // Credits purchased
  baseCredits: number;           // Base package credits
  bonusCredits: number;          // Bonus credits
  packageName: string;           // Package identifier
  status: 'pending' | 'completed' | 'failed';
  createdAt: Timestamp;
  completedAt?: Timestamp;
}
```

### **Database Indexes**
```javascript
// Composite indexes for efficient queries
db.collection('articles').createIndex({
  userId: 1,
  createdAt: -1
});

db.collection('keywords').createIndex({
  userId: 1,
  crawlId: 1
});

db.collection('transactions').createIndex({
  userId: 1,
  status: 1,
  createdAt: -1
});
```

## 🎨 UI Components

### **Design System**

#### **Color Palette**
```css
:root {
  --primary: 222.2 84% 4.9%;      /* Dark blue */
  --secondary: 210 40% 98%;       /* Light gray */
  --accent: 210 40% 90%;          /* Accent gray */
  --muted: 210 40% 96%;          /* Muted background */
  --border: 214.3 31.8% 91.4%;   /* Border color */
  --destructive: 0 84.2% 60.2%;   /* Error red */
}
```

#### **Typography Scale**
```css
/* Heading sizes */
.text-4xl { font-size: 2.25rem; }  /* 36px */
.text-3xl { font-size: 1.875rem; } /* 30px */
.text-2xl { font-size: 1.5rem; }   /* 24px */
.text-xl { font-size: 1.25rem; }   /* 20px */
.text-lg { font-size: 1.125rem; }  /* 18px */

/* Body text */
.text-base { font-size: 1rem; }    /* 16px */
.text-sm { font-size: 0.875rem; }  /* 14px */
.text-xs { font-size: 0.75rem; }   /* 12px */
```

### **Component Library**

#### **Core Components**
- **Button** - Primary, secondary, outline, ghost variants
- **Card** - Content containers with header, body, footer
- **Dialog** - Modal dialogs with overlay
- **Form** - Form inputs with validation
- **Table** - Data tables with sorting, pagination
- **Badge** - Status indicators and labels

#### **Custom Components**
- **ArticleGenerator** - Complete article creation workflow
- **KeywordSelector** - Multi-select keyword interface
- **ProgressTracker** - Real-time generation progress
- **CreditPurchase** - Stripe checkout integration
- **AdminDashboard** - Platform management interface

### **Responsive Design**
```css
/* Breakpoint system */
sm: '640px'    /* Small devices */
md: '768px'    /* Medium devices */
lg: '1024px'   /* Large devices */
xl: '1280px'   /* Extra large */
2xl: '1536px'  /* 2X large */
```

## 🔐 Authentication

### **Firebase Authentication**

#### **Sign Up Flow**
```typescript
import { createUserWithEmailAndPassword, updateProfile } from 'firebase/auth';

const signUp = async (email: string, password: string, fullName: string) => {
  const userCredential = await createUserWithEmailAndPassword(auth, email, password);
  await updateProfile(userCredential.user, { displayName: fullName });

  // Create user profile in Firestore
  await firebaseAPIClient.createUserProfile({
    email,
    fullName,
    credits: 10 // Welcome credits
  });
};
```

#### **Sign In Flow**
```typescript
import { signInWithEmailAndPassword } from 'firebase/auth';

const signIn = async (email: string, password: string) => {
  const userCredential = await signInWithEmailAndPassword(auth, email, password);
  return userCredential.user;
};
```

#### **Protected Routes**
```typescript
import { ProtectedRoute } from '@/components/auth/ProtectedRoute';

<Route path="/dashboard" element={
  <ProtectedRoute>
    <Dashboard />
  </ProtectedRoute>
} />
```

### **Role-Based Access Control**

#### **User Roles**
- **User** - Standard content creation access
- **Admin** - Platform management and analytics
- **SuperAdmin** - Full system access

#### **Permission Middleware**
```typescript
const AdminRoute = ({ children }: { children: React.ReactNode }) => {
  const { user, profile } = useAuth();

  if (!user || !profile?.isAdmin) {
    return <Navigate to="/dashboard" replace />;
  }

  return <>{children}</>;
};
```

## 💳 Payment Integration

### **Stripe Integration**

#### **Credit Packages**
```typescript
const CREDIT_PACKAGES = [
  {
    id: 'starter',
    name: 'Starter Pack',
    credits: 25,
    bonusCredits: 5,
    price: '$9.99',
    stripePrice: 'price_starter_pack'
  },
  {
    id: 'professional',
    name: 'Professional Pack',
    credits: 100,
    bonusCredits: 25,
    price: '$29.99',
    stripePrice: 'price_professional_pack'
  },
  {
    id: 'enterprise',
    name: 'Enterprise Pack',
    credits: 500,
    bonusCredits: 150,
    price: '$99.99',
    stripePrice: 'price_enterprise_pack'
  }
];
```

#### **Checkout Process**
```typescript
const initiateCheckout = async (packageId: string) => {
  const pkg = CREDIT_PACKAGES.find(p => p.id === packageId);

  const session = await firebaseAPIClient.createStripeCheckout(pkg.stripePrice);
  window.location.href = session.url;
};
```

#### **Webhook Handling**
```typescript
// Firebase Function for webhook processing
export const stripeWebhook = functions.https.onRequest(async (req, res) => {
  const sig = req.headers['stripe-signature'];
  let event;

  try {
    event = stripe.webhooks.constructEvent(req.body, sig, endpointSecret);
  } catch (err) {
    res.status(400).send(`Webhook Error: ${err.message}`);
    return;
  }

  if (event.type === 'checkout.session.completed') {
    await processSuccessfulPayment(event.data.object);
  }

  res.json({ received: true });
});
```

## 📈 Analytics & Tracking

### **User Analytics**
- **Article Generation Stats** - Success rates, average time
- **Keyword Performance** - Most used keywords, success metrics
- **Credit Usage** - Consumption patterns, conversion rates
- **User Engagement** - Session duration, feature usage

### **Platform Analytics**
- **Revenue Metrics** - Monthly recurring revenue, lifetime value
- **System Performance** - API response times, error rates
- **User Growth** - Signups, retention, churn analysis
- **Content Quality** - Word counts, image usage, source quality

### **Implementation**
```typescript
// Analytics service
class AnalyticsService {
  trackArticleGeneration(keyword: string, success: boolean) {
    // Track generation events
  }

  trackUserAction(action: string, metadata?: any) {
    // Track user interactions
  }

  trackError(error: Error, context?: string) {
    // Track and report errors
  }
}
```

## 🧪 Testing

### **Testing Strategy**

#### **Unit Tests**
```typescript
// Component testing with React Testing Library
import { render, screen } from '@testing-library/react';
import { ArticleGenerator } from '@/components/dashboard/ArticleGenerator';

describe('ArticleGenerator', () => {
  test('renders keyword selection interface', () => {
    render(<ArticleGenerator selectedKeywords={[]} />);
    expect(screen.getByText(/select keywords/i)).toBeInTheDocument();
  });
});
```

#### **Integration Tests**
```typescript
// API integration tests
describe('Firebase API Client', () => {
  test('generates article successfully', async () => {
    const article = await firebaseAPIClient.generateArticle('test keyword');
    expect(article).toHaveProperty('title');
    expect(article).toHaveProperty('content');
  });
});
```

#### **E2E Tests**
```typescript
// Playwright end-to-end tests
test('complete article generation flow', async ({ page }) => {
  await page.goto('/dashboard');
  await page.click('[data-testid="url-input"]');
  await page.fill('[data-testid="url-input"]', 'https://example.com');
  await page.click('[data-testid="analyze-button"]');

  // Wait for keywords to load
  await page.waitForSelector('[data-testid="keyword-list"]');

  // Select first keyword
  await page.click('[data-testid="keyword-0"]');

  // Generate article
  await page.click('[data-testid="generate-button"]');

  // Wait for completion
  await page.waitForSelector('[data-testid="article-result"]');
});
```

### **Test Commands**
```bash
# Unit tests
npm run test

# Integration tests
npm run test:integration

# E2E tests
npm run test:e2e

# Coverage report
npm run test:coverage
```

## 🚀 Deployment

### **Environment Setup**

#### **Development**
```bash
npm run dev          # Start development server
npm run build:dev    # Development build
```

#### **Staging**
```bash
npm run build        # Production build
npm run preview      # Preview production build
```

#### **Production**
```bash
npm run build        # Production build
firebase deploy      # Deploy to Firebase Hosting
```

### **Firebase Deployment**

#### **Firebase Configuration**
```json
{
  "hosting": {
    "public": "dist",
    "ignore": ["firebase.json", "**/.*", "**/node_modules/**"],
    "rewrites": [{
      "source": "**",
      "destination": "/index.html"
    }]
  },
  "functions": {
    "source": "functions",
    "runtime": "nodejs18"
  }
}
```

#### **Deploy Commands**
```bash
# Deploy all services
firebase deploy

# Deploy only hosting
firebase deploy --only hosting

# Deploy only functions
firebase deploy --only functions
```

### **Alternative Deployment Options**

#### **Vercel**
```bash
npm install -g vercel
vercel --prod
```

#### **Netlify**
```bash
npm run build
# Upload dist/ folder to Netlify dashboard
```

#### **Docker**
```dockerfile
FROM node:18-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production
COPY . .
RUN npm run build
EXPOSE 3000
CMD ["npm", "run", "preview"]
```

### **CI/CD Pipeline**

#### **GitHub Actions**
```yaml
name: Deploy to Firebase
on:
  push:
    branches: [ main ]

jobs:
  deploy:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v2
      - name: Setup Node.js
        uses: actions/setup-node@v2
        with:
          node-version: '18'
      - name: Install dependencies
        run: npm ci
      - name: Build
        run: npm run build
      - name: Deploy to Firebase
        uses: FirebaseExtended/action-hosting-deploy@v0
        with:
          repoToken: '${{ secrets.GITHUB_TOKEN }}'
          firebaseServiceAccount: '${{ secrets.FIREBASE_SERVICE_ACCOUNT }}'
          projectId: your-project-id
```

## 🤝 Contributing

### **Development Workflow**

1. **Fork the repository**
2. **Create feature branch**: `git checkout -b feature/amazing-feature`
3. **Commit changes**: `git commit -m 'Add amazing feature'`
4. **Push to branch**: `git push origin feature/amazing-feature`
5. **Open Pull Request**

### **Code Standards**

#### **TypeScript Guidelines**
- Use strict TypeScript configuration
- Define interfaces for all data structures
- Prefer type inference over explicit types where clear

#### **React Best Practices**
- Use functional components with hooks
- Implement proper error boundaries
- Follow React Query patterns for server state

#### **Styling Guidelines**
- Use Tailwind CSS utility classes
- Follow mobile-first responsive design
- Maintain consistent component structure

### **Commit Message Format**
```
type(scope): description

feat(auth): add OAuth login integration
fix(api): resolve article generation timeout
docs(readme): update installation instructions
test(components): add ArticleGenerator unit tests
```

### **Pull Request Template**
```markdown
## Description
Brief description of changes

## Type of Change
- [ ] Bug fix
- [ ] New feature
- [ ] Breaking change
- [ ] Documentation update

## Testing
- [ ] Unit tests pass
- [ ] Integration tests pass
- [ ] Manual testing completed

## Checklist
- [ ] Code follows style guidelines
- [ ] Self-review completed
- [ ] Documentation updated
```

## 📞 Support

### **Getting Help**
- **Documentation**: This README and inline code comments
- **Issues**: GitHub Issues for bug reports and feature requests
- **Discussions**: GitHub Discussions for general questions
- **Email**: support@amropilot.com

### **Reporting Bugs**
1. Check existing issues first
2. Use the bug report template
3. Include steps to reproduce
4. Attach relevant logs/screenshots

### **Feature Requests**
1. Check existing feature requests
2. Use the feature request template
3. Explain the use case clearly
4. Consider implementation complexity

## 📜 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

### **MIT License Summary**
- ✅ Commercial use
- ✅ Modification
- ✅ Distribution
- ✅ Private use
- ❌ Warranty
- ❌ Liability

---

## 🎉 Conclusion

**AMRO Pilot AI** represents the future of content creation - where artificial intelligence meets human creativity to produce exceptional results. Whether you're a solo content creator, marketing team, or enterprise organization, AMRO Pilot AI scales with your needs while maintaining the highest quality standards.

### **What's Next?**
- 🔮 **Advanced AI Models**: Integration with latest AI developments
- 🌍 **Multi-language Support**: Global content creation capabilities
- 📊 **Enhanced Analytics**: Deeper insights into content performance
- 🤖 **API Platform**: Programmatic access for developers
- 🎯 **Industry Templates**: Specialized content for different verticals

### **Join the Revolution**
Ready to transform your content strategy? Get started with AMRO Pilot AI today and experience the power of AI-driven content creation.

**[Start Creating →](https://amropilot.com/dashboard)**

---

*Built with ❤️ by the AMRO Pilot AI team*