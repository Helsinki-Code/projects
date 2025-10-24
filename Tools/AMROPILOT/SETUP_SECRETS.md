# 🔐 Firebase Secrets Setup Guide

## Required API Keys for 100% Functional Backend

Run these commands in your project directory to set up all required secrets:

### 1. Google AI (Gemini) API Key
```bash
firebase functions:secrets:set GOOGLE_AI_API_KEY
# Enter your Google AI API key when prompted
```

### 2. SERP API Key (for Keyword Research)
```bash
firebase functions:secrets:set SERP_API_KEY
# Enter your SERP API key when prompted
```

### 3. Firecrawl API Key (for Website Crawling)
```bash
firebase functions:secrets:set FIRECRAWL_API_KEY
# Enter your Firecrawl API key when prompted
```

### 4. Stripe Secret Key
```bash
firebase functions:secrets:set STRIPE_SECRET_KEY
# Enter your Stripe secret key (sk_live_... or sk_test_...)
```

### 5. Stripe Webhook Secret
```bash
firebase functions:secrets:set STRIPE_WEBHOOK_SECRET
# Enter your Stripe webhook endpoint secret
```

## After Setting All Secrets, Deploy:
```bash
firebase deploy --only functions
```

## Verify Secrets Are Set:
```bash
firebase functions:secrets:list
```

## Credit Package Configuration ✅ COMPLETED:

Your real Stripe price IDs are now integrated:

- **STARTER PLAN**: `price_1SCYL8G8EcNVoEpvwpMQjDfX`
  - 50 base + 10 bonus = **60 total credits** (£19.99)

- **PROFESSIONAL PLAN**: `price_1SCYNgG8EcNVoEpvz093bMrV` 🔥 **Most Popular**
  - 150 base + 50 bonus = **200 total credits** (£49.99)

- **BUSINESS PLAN**: `price_1SCYPWG8EcNVoEpvc0IppCuU`
  - 350 base + 150 bonus = **500 total credits** (£99.99)

- **ENTERPRISE PLAN**: `price_1SCYSGG8EcNVoEpvsVsmNQsL`
  - 750 base + 350 bonus = **1100 total credits** (£199.99)

## What's Ready:
✅ Real Google AI article generation (NO SIMULATIONS!)
✅ Real SERP API keyword research (NO FALLBACKS!)
✅ Real Stripe payment processing with your price IDs
✅ Real Firecrawl website analysis
✅ Proper bonus credit handling
✅ Complete webhook integration

## Next Step:
Set up the 5 API secrets above, then deploy to get your 100% functional backend!