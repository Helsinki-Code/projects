# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

AMRO Pilot AI is a React + TypeScript web application that generates SEO-optimized articles using AI. The platform allows users to analyze websites, extract keywords, and generate articles with a credit-based system. Built with Vite, Supabase backend, and Lovable.dev integration.

## Tech Stack

- **Frontend**: React 18, TypeScript, Vite
- **UI**: shadcn-ui, Tailwind CSS, Radix UI primitives
- **Backend**: Supabase (PostgreSQL database, Edge Functions, Auth, Realtime)
- **State Management**: @tanstack/react-query, React Context API
- **Routing**: react-router-dom
- **Payment**: Stripe integration via Supabase Edge Functions

## Common Commands

```bash
# Install dependencies
npm i

# Development server (runs on port 8080)
npm run dev

# Production build
npm run build

# Development build
npm run build:dev

# Lint code
npm run lint

# Preview production build
npm run preview
```

## Architecture

### Core Application Flow

1. **Authentication** (`src/components/auth/`):
   - Email/password auth via Supabase Auth
   - OTP verification system
   - Protected routes with `ProtectedRoute` component
   - Admin routes with `AdminRoute` component

2. **Article Generation Workflow** (3-step process in Dashboard):
   - **Step 1 - Analyze**: `UrlAnalyzer` component crawls website via `website-crawler` Edge Function
   - **Step 2 - Keywords**: `KeywordSelector` displays extracted keywords from crawl
   - **Step 3 - Generate**: `ArticleGenerator` creates articles via job queue system

3. **Job Queue System**:
   - Batch-based article generation using `generation_batches` and `article_jobs` tables
   - Realtime progress tracking via Supabase Realtime subscriptions
   - Edge Functions: `articles-enqueue` (queues jobs), `articles-runner` (processes jobs)
   - Jobs persist across page reloads using localStorage and GenerationProvider context

4. **Credit System**:
   - Users purchase credits via Stripe (`stripe-checkout`, `stripe-webhook` Edge Functions)
   - Credits tracked in `profiles.credits` column
   - Credit usage logged in `credit_usage` table
   - Repair logic in Dashboard handles null credits by inferring from purchases/usage

### Key Directories

- **`src/pages/`**: Top-level routes (Index, Dashboard, Admin, Auth, etc.)
- **`src/components/`**: Reusable components organized by domain:
  - `admin/`: Admin panel components
  - `auth/`: Authentication forms and route guards
  - `dashboard/`: User dashboard components (UrlAnalyzer, ArticleGenerator, etc.)
  - `ui/`: shadcn-ui components (button, card, dialog, etc.)
- **`src/integrations/supabase/`**: Supabase client and auto-generated types
- **`src/contexts/`**: React contexts (GenerationProvider for job state)
- **`supabase/functions/`**: Supabase Edge Functions (TypeScript)
- **`supabase/migrations/`**: Database schema migrations

### Realtime Subscriptions

The app uses Supabase Realtime for live updates:
- `ArticleGenerator.tsx` subscribes to `generation_batches` and `article_jobs` tables
- `GenerationProvider.tsx` maintains global generation state with realtime updates
- Channels are namespaced by batch ID (e.g., `batch-${batchId}`)

### State Persistence

- **Article generation state**: Persisted via `GenerationProvider` + localStorage (`generation_batch_${userId}`)
- **Selected keywords**: Persisted in localStorage (`selectedKeywords`)
- **Current crawl**: Persisted in localStorage (`currentCrawlId`)

## Important Notes

- **Environment Variables**: Required in `.env`:
  - `VITE_SUPABASE_URL`
  - `VITE_SUPABASE_PUBLISHABLE_KEY`

- **Path Aliases**: `@/` maps to `src/` (configured in `vite.config.ts`)

- **Lovable Integration**: This project was created with Lovable.dev and uses `lovable-tagger` in development mode

- **Admin Access**: Admin users must have `is_admin: true` in their profile row

- **Supabase Edge Functions**: Located in `supabase/functions/`, deployed separately from frontend

- **Type Safety**: Database types are auto-generated in `src/integrations/supabase/types.ts`

## Development Workflow

1. Changes to Supabase schema require running migrations and regenerating types
2. shadcn-ui components are imported from `@/components/ui/`
3. Use React Query for server state, Context API for client state
4. Realtime subscriptions must be cleaned up in component unmount
5. Credit operations should always update `profiles.credits` and log to `credit_usage`

