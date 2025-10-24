# 🤖 AmroBot AI - Advanced AI Chatbot Platform

[![Live Demo](https://img.shields.io/badge/Live-Demo-blue?style=for-the-badge)](https://test.amrobotai.com)
[![Version](https://img.shields.io/badge/Version-2.0.0-green?style=for-the-badge)]()
[![License](https://img.shields.io/badge/License-MIT-yellow?style=for-the-badge)]()

**Deploy AI powered chatbots with custom knowledge bases, real-time analytics, and professional customization.**

AmroBot AI is a cutting-edge chatbot platform that enables businesses to create intelligent, AI-powered customer service solutions. Built with modern web technologies and powered by advanced AI models, it offers seamless integration, real-time analytics, and enterprise-grade features.

---

## ✨ Key Features

### 🚀 **Core Functionality**
- **🏢 Deploy Professional Chatbots AI Driven** - Create sophisticated AI chatbots tailored to your business
- **📈 Seamless Conversation** - Natural, context-aware conversations that feel human-like
- **⚡ Update Regularly** - Continuous improvements and feature updates

### 💬 **Live Chat Handoff System**
- **Real-time Agent Notifications** - Instant email alerts when customers request human assistance
- **Professional Email Templates** - Branded notifications via verified domain (`alerts@agentic-ai.ltd`)
- **Agent Interface** - One-click join system for business owners to connect with customers
- **Live Chat Sessions** - Persistent conversation history with real-time messaging
- **Database-backed Messaging** - Secure, scalable message storage with real-time sync

### 🎯 **Business Intelligence**
- **Advanced Analytics** - Comprehensive conversation analytics and performance metrics
- **Custom Knowledge Bases** - Upload and train on your specific business content
- **Multi-channel Integration** - Website embedding, API access, and third-party integrations
- **Professional Customization** - Brand colors, logos, and conversation flows

### 🔐 **Enterprise Security**
- **Row Level Security (RLS)** - Secure data access with Supabase authentication
- **Email Delivery Tracking** - Monitor notification delivery with Resend API integration
- **Session Management** - Secure user sessions with automatic timeout handling
- **Data Protection** - GDPR-compliant data handling and storage

---

## 🏗️ **Technical Architecture**

### **Frontend Stack**
- **⚛️ React 18** - Modern React with functional components and hooks
- **🎨 TypeScript** - Type-safe development with excellent IDE support
- **🎭 Tailwind CSS** - Utility-first CSS framework for responsive design
- **🧩 Shadcn/ui** - High-quality, accessible component library
- **⚡ Vite** - Lightning-fast build tool and development server

### **Backend Infrastructure**
- **🐘 Supabase** - Complete backend-as-a-service platform
- **🔄 Edge Functions** - Serverless TypeScript functions for business logic
- **📊 PostgreSQL** - Robust relational database with real-time subscriptions
- **🔑 Row Level Security** - Database-level security policies
- **📡 Real-time Subscriptions** - Live data updates across all clients

### **AI & Communication**
- **🤖 Google Gemini AI** - Advanced language model for intelligent responses
- **📧 Resend API** - Reliable email delivery with tracking
- **🔍 Jina AI Embeddings** - Semantic search and document understanding
- **💾 Vector Storage** - Efficient similarity search for knowledge bases

---

## 🚀 **Quick Start**

### **Prerequisites**
- Node.js 18+
- npm or yarn
- Supabase account
- Resend account (for email notifications)

### **Installation**

```bash
# Clone the repository
git clone https://github.com/vikram-agentic/agentsai.git
cd agentsai/Tools/AmroBotAI

# Install dependencies
npm install

# Set up environment variables
cp .env.example .env
```

### **Environment Configuration**

Create a `.env` file with the following variables:

```env
# Supabase Configuration
VITE_SUPABASE_URL=your_supabase_project_url
VITE_SUPABASE_ANON_KEY=your_supabase_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_service_role_key

# AI Services
GEMINI_API_KEY=your_gemini_api_key
JINA_API_KEY=your_jina_api_key

# Email Service
RESEND_API_KEY=your_resend_api_key

# Site Configuration
SITE_URL=https://test.amrobotai.com
```

### **Database Setup**

```bash
# Initialize Supabase locally
npx supabase init

# Start local development
npx supabase start

# Run database migrations
npx supabase db push

# Deploy Edge Functions
npx supabase functions deploy
```

### **Development**

```bash
# Start development server
npm run dev

# Build for production
npm run build

# Preview production build
npm run preview
```

---

## 📋 **Pricing Plans**

### 💼 **Small Business** - £199 setup + £99/month
- 1 AI Chatbot
- Unlimited Conversations
- Basic Knowledge Base
- Website Integration
- Email Support
- Analytics Dashboard
- Basic Customization
- 99% Uptime SLA

### 🏆 **Professional** - £499 setup + £299/month ⭐
- 5 AI Chatbots
- Unlimited Conversations
- Advanced Knowledge Base
- Multi-platform Integration
- Priority Support
- Advanced Analytics
- Custom Branding
- Live Chat Handoff
- 99.9% Uptime SLA

### 🏢 **Enterprise** - Custom Pricing
- Unlimited Chatbots
- Unlimited Conversations
- Enterprise Knowledge Management
- API Access & Webhooks
- Dedicated Account Manager
- Custom Integrations
- White-label Solutions
- 99.99% Uptime SLA

---

## 🔧 **Key Components**

### **Live Chat System** (`src/pages/LiveChat.tsx`)
- Real-time messaging interface
- Agent join functionality
- Session management
- Message persistence

### **Email Notifications** (`supabase/functions/send-agent-notification/`)
- Professional email templates
- Resend API integration
- Delivery tracking
- Domain verification

### **Navigation** (`src/components/Navigation.tsx`)
- Responsive mobile sidebar
- Smooth animations
- Accessibility features

### **Pricing** (`src/pages/Pricing.tsx`)
- Mobile-optimized layout
- Interactive plan selection
- FAQ section
- Contact integration

---

## 📱 **Mobile Responsiveness**

AmroBot AI is built mobile-first with:
- **📱 Responsive Design** - Optimized for all device sizes
- **🍔 Mobile Navigation** - Slide-out sidebar with smooth animations
- **👆 Touch-friendly Interface** - Large tap targets and intuitive gestures
- **⚡ Fast Loading** - Optimized images and code splitting
- **🎨 Adaptive Layouts** - Content reflows beautifully on any screen

---

## 🔄 **Live Chat Workflow**

1. **Customer Request** - Customer types "I want to talk to a human agent"
2. **AI Detection** - System recognizes handoff request patterns
3. **Email Notification** - Business owner receives instant email alert
4. **Agent Connection** - Owner clicks email link and joins chat
5. **Real-time Chat** - Live conversation with message persistence
6. **Session Tracking** - Complete audit trail and analytics

---

## 🛠️ **Development Workflow**

### **Code Quality**
- **TypeScript** for type safety
- **ESLint** for code quality
- **Prettier** for consistent formatting
- **Husky** for pre-commit hooks

### **Testing**
- **Unit Tests** with Jest
- **Integration Tests** with Testing Library
- **E2E Tests** with Playwright
- **Visual Regression** with Chromatic

### **Deployment**
- **Vercel** for frontend hosting
- **Supabase** for backend services
- **GitHub Actions** for CI/CD
- **Environment Management** for staging/production

---

## 📞 **Support & Contact**

### **Business Support**
- **📧 Email**: support@agentic-ai.ltd
- **📞 Phone**: +44 7771 970 567
- **🌐 Website**: [test.amrobotai.com](https://test.amrobotai.com)

### **Technical Documentation**
- **API Reference**: `/docs/api`
- **Integration Guides**: `/docs/integration`
- **Troubleshooting**: `/docs/troubleshooting`

---

## 📜 **License**

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

---

## 🙏 **Acknowledgments**

Built with ❤️ by [Agentic AI Ltd](https://agentic-ai.ltd)
- Tunbridge Wells, Kent, UK
- Powered by cutting-edge AI technology
- Focused on exceptional user experience

---

## 🔗 **Related Projects**

- **AgenticAI Platform** - [agentsai.github.io](https://github.com/vikram-agentic/agentsai)
- **API Documentation** - [docs.amrobotai.com](https://docs.amrobotai.com)
- **Status Page** - [status.amrobotai.com](https://status.amrobotai.com)

---

**Ready to transform your customer experience with AI?**
[Get Started Today →](https://test.amrobotai.com/auth)

---

*AmroBot AI - Where Intelligence Meets Conversation* 🚀