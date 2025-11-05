# n8n SEO Article Generator - Complete Setup Guide

## 📋 Overview

This workflow replicates and IMPROVES upon your existing Firebase Functions article generation system with:

- ✅ 6-step advanced article generation pipeline
- ✅ Webhook-triggered execution
- ✅ Credit checking and deduction
- ✅ Multi-provider image generation with fallbacks
- ✅ Comprehensive link validation
- ✅ AI-powered quality scoring
- ✅ Firebase Firestore integration
- ✅ Automatic retry logic
- ✅ Error handling with fallbacks

---

## 🚀 Quick Start

### 1. Import the Workflow

1. Open your n8n instance
2. Click the **three-dot menu (⋮)** in the top right
3. Select **"Import from File"**
4. Choose `n8n-article-generator-workflow.json`
5. Click **"Import"**

### 2. Configure Required Credentials

The workflow requires 3 API credentials. You'll need to add each one:

---

## 🔑 Required API Credentials

### **Credential 1: Google AI API (Gemini)**

**Purpose:** Powers the 6-step article generation (strategy, SEO elements, content, enhancements, quality evaluation)

**Setup:**
1. Go to https://aistudio.google.com/apikey
2. Click **"Create API Key"**
3. Copy your API key
4. In n8n:
   - Click on any **"Google Gemini"** node
   - Click **"Create New Credential"**
   - Select **"Google AI API"**
   - Paste your API key
   - Name it: `Google AI API Key`
   - Click **"Save"**

**Nodes Using This:**
- STEP 1: Content Strategy
- STEP 2: SEO Title & Meta
- STEP 3A: Generate Image Prompts
- STEP 4: Generate HTML Article
- STEP 5: Add SEO Enhancements
- STEP 6B: Quality Evaluation

---

### **Credential 2: OpenAI API**

**Purpose:** Generates featured + inline images using DALL-E 3

**Setup:**
1. Go to https://platform.openai.com/api-keys
2. Click **"Create new secret key"**
3. Copy your API key
4. In n8n:
   - Click on the **"STEP 3B: Generate Images (OpenAI)"** node
   - Click **"Create New Credential"**
   - Select **"OpenAI API"**
   - Paste your API key
   - Name it: `OpenAI API Key`
   - Click **"Save"**

**Nodes Using This:**
- STEP 3B: Generate Images (OpenAI)

**Note:** If image generation fails, the workflow automatically uses placeholder images and continues.

---

### **Credential 3: Firebase/Firestore**

**Purpose:** Database operations (check credits, deduct credits, save articles, log usage)

**Setup:**

#### Option A: Using Firebase Service Account (Recommended)

1. Go to Firebase Console: https://console.firebase.google.com/
2. Select your project: **`amropilot-ai`** (or your project name)
3. Click the **gear icon** → **"Project settings"**
4. Go to **"Service accounts"** tab
5. Click **"Generate new private key"**
6. Download the JSON file
7. In n8n:
   - Click on the **"Check User Credits"** node
   - Click **"Create New Credential"**
   - Select **"Google Cloud Firestore OAuth2 API"** OR **"Service Account"**
   - Upload the downloaded JSON file OR paste its contents
   - Name it: `Firebase Credentials`
   - Click **"Save"**

**Nodes Using This:**
- Check User Credits
- Deduct 1 Credit
- Save Article to Firestore
- Log Credit Usage

---

## 🔧 Environment Variables (Optional but Recommended)

Set these in your n8n environment for cleaner configuration:

```bash
FIREBASE_PROJECT_ID=amropilot-ai
```

**How to set in n8n:**

### Self-Hosted n8n:
Add to your `.env` file or Docker environment:
```
N8N_FIREBASE_PROJECT_ID=amropilot-ai
```

### n8n Cloud:
1. Go to **Settings** → **Environments**
2. Add variable: `FIREBASE_PROJECT_ID` = `amropilot-ai`

---

## 📡 Webhook Configuration

### Production Webhook URL

After importing, your webhook will be available at:

**Production URL:**
```
https://your-n8n-instance.com/webhook/generate-article
```

**Test URL (for development):**
```
https://your-n8n-instance.com/webhook-test/generate-article
```

### Webhook Request Format

**Method:** `POST`

**Headers:**
```json
{
  "Content-Type": "application/json"
}
```

**Body:**
```json
{
  "userId": "USER_FIREBASE_UID",
  "keyword": "sustainable business practices",
  "customInstructions": "Focus on small businesses in 2025",
  "crawlId": "optional-crawl-id"
}
```

**Example cURL:**
```bash
curl -X POST https://your-n8n-instance.com/webhook/generate-article \
  -H "Content-Type: application/json" \
  -d '{
    "userId": "abc123xyz",
    "keyword": "AI automation tools",
    "customInstructions": "Target enterprise companies"
  }'
```

---

## 🔄 Workflow Logic Flow

### Detailed Step-by-Step Process

```
1. Webhook Trigger (POST request received)
   ↓
2. Extract Input Data (keyword, userId, customInstructions, crawlId)
   ↓
3. Check User Credits (query Firestore users collection)
   ↓
4. Has Sufficient Credits? (>=1 credit required)
   ├─ NO → Return 402 Error Response
   └─ YES → Continue
   ↓
5. Deduct 1 Credit (atomic update in Firestore)
   ↓
6. STEP 1: Content Strategy (Gemini AI)
   - Analyze keyword search intent
   - Define target audience
   - Create unique angle
   - Generate 8-12 section headings
   ↓
7. Parse Strategy JSON (extract structured data)
   ↓
8. STEP 2: SEO Title & Meta (Gemini AI)
   - Generate SEO-optimized title (55-60 chars)
   - Create meta description (150-160 chars)
   ↓
9. Parse SEO Elements
   ↓
10. STEP 3A: Generate Image Prompts (Gemini AI)
    - Create 4 detailed image prompts
    - 1 featured (1792x1024) + 3 content (1024x1024)
    ↓
11. Split Image Prompts (create 4 parallel branches)
    ↓
12. STEP 3B: Generate Images (OpenAI DALL-E 3)
    - Parallel image generation
    - HD quality, natural style
    - Fallback to placeholder on error
    ↓
13. Image Success Check (validate generation)
    ├─ Success → Extract Image URL
    └─ Failed → Use Placeholder Image
    ↓
14. Merge & Aggregate Images (collect all 4 images)
    ↓
15. Prepare Article Data (consolidate all elements)
    ↓
16. STEP 4: Generate HTML Article (Gemini AI)
    - 3,000-4,000 word article
    - Semantic HTML5 structure
    - Embed all 4 images
    - 8-12 high-authority external links
    - 4-6 internal link placeholders
    ↓
17. Extract HTML Content
    ↓
18. STEP 5: Add SEO Enhancements (Gemini AI)
    - 6-8 FAQ questions with detailed answers
    - Expert quote section with citation
    - Schema markup
    ↓
19. Extract Enhanced HTML
    ↓
20. Extract External Links (parse all <a> tags)
    ↓
21. STEP 6A: Validate Links (parallel HEAD requests)
    - 5-second timeout per link
    - Mark as valid/broken
    ↓
22. Check Link Status
    ↓
23. Aggregate Link Results
    ↓
24. Calculate Article Metrics
    - Word count
    - Link counts (external, internal, broken)
    - Validation stats
    ↓
25. STEP 6B: Quality Evaluation (Gemini AI)
    - Score article 1-10
    - Identify issues and strengths
    - Apply penalties for broken links
    ↓
26. Parse Quality Score
    ↓
27. Save Article to Firestore
    - Complete article document
    - All metrics and metadata
    ↓
28. Extract Article ID
    ↓
29. Log Credit Usage (creditUsage collection)
    ↓
30. Return Success Response (JSON with article details)
```

---

## 📊 Success Response Format

```json
{
  "success": true,
  "articleId": "abc123xyz789",
  "keyword": "AI automation tools",
  "title": "10 Best AI Automation Tools to Transform Your Business in 2025",
  "wordCount": 3547,
  "qualityScore": 9,
  "externalLinksCount": 12,
  "internalLinksCount": 6,
  "brokenLinksCount": 0,
  "message": "Article generated successfully!"
}
```

---

## 📊 Error Response Format

### Insufficient Credits (402)
```json
{
  "error": "Insufficient credits",
  "credits": 0,
  "required": 1
}
```

### Other Errors (500)
```json
{
  "error": "Error message",
  "details": "Detailed error information"
}
```

---

## 🎯 Integration with Your React Frontend

### Replace Firebase Function Call

**Current Code (Firebase Functions):**
```typescript
// src/services/firebaseArticleService.ts
const generateArticle = httpsCallable(functions, 'generateArticle');
const result = await generateArticle({ keyword, customInstructions });
```

**New Code (n8n Webhook):**
```typescript
// src/services/n8nArticleService.ts
const N8N_WEBHOOK_URL = import.meta.env.VITE_N8N_WEBHOOK_URL;

export async function generateArticle(
  userId: string,
  keyword: string,
  customInstructions?: string,
  crawlId?: string
) {
  try {
    const response = await fetch(`${N8N_WEBHOOK_URL}/generate-article`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        userId,
        keyword,
        customInstructions: customInstructions || '',
        crawlId: crawlId || ''
      })
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Article generation failed');
    }

    const data = await response.json();
    return data;
  } catch (error) {
    console.error('n8n article generation error:', error);
    throw error;
  }
}
```

**Add to `.env`:**
```
VITE_N8N_WEBHOOK_URL=https://your-n8n-instance.com/webhook
```

---

## 🔒 Security Considerations

### 1. Add Authentication to Webhook (Recommended)

**Edit the Webhook Trigger node:**

1. Click on **"Webhook Trigger"** node
2. Go to **"Authentication"** section
3. Select **"Header Auth"**
4. Set:
   - **Header Name:** `X-API-Key`
   - **Header Value:** `YOUR_SECRET_API_KEY` (generate a strong random string)

**Update Frontend Code:**
```typescript
const response = await fetch(`${N8N_WEBHOOK_URL}/generate-article`, {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'X-API-Key': import.meta.env.VITE_N8N_API_KEY // Add this
  },
  body: JSON.stringify({...})
});
```

### 2. Rate Limiting

Add a rate limiter node or use n8n's concurrency controls:
- Go to **Workflow Settings** → **Execution**
- Set **Max Concurrent Executions**: `10`

### 3. CORS Configuration

The webhook is configured to allow all origins (`*`). For production, update to your domain:

**Edit "Webhook Trigger" node → Options → Allowed Origins:**
```
https://yourdomain.com,https://www.yourdomain.com
```

---

## 🧪 Testing the Workflow

### Test Mode (Development)

1. In n8n, click **"Execute Workflow"** button
2. The workflow will use the **Test Webhook URL**
3. Send a test request:

```bash
curl -X POST https://your-n8n-instance.com/webhook-test/generate-article \
  -H "Content-Type: application/json" \
  -d '{
    "userId": "test-user-123",
    "keyword": "test keyword",
    "customInstructions": "Keep it short for testing"
  }'
```

4. View results in real-time in the n8n editor

### Production Mode

1. Click **"Active"** toggle to activate workflow
2. Use the production webhook URL
3. Monitor executions in **Executions** tab

---

## 📈 Monitoring & Observability

### View Execution History

1. Go to **Executions** tab in n8n
2. See all workflow runs with:
   - Execution time
   - Success/failure status
   - Input/output data for each node
   - Error messages

### Set Up Alerts (Optional)

Add an error handler workflow:
1. Create new workflow: **"Article Generation Error Alert"**
2. Add **Email** or **Slack** node
3. Configure to notify on failures

---

## 🔧 Customization Options

### Change AI Models

**Use Different Gemini Model:**
- Edit any Gemini node
- Change `modelId` from `models/gemini-2.0-flash-exp` to:
  - `models/gemini-1.5-pro` (more powerful, slower)
  - `models/gemini-1.5-flash` (faster, less capable)

**Use Google Imagen Instead of OpenAI:**
- Replace **"STEP 3B: Generate Images"** node
- Add **Google Gemini** node with `operation: "analyzeImage"`
- Configure for image generation

### Adjust Article Length

**Edit "STEP 4: Generate HTML Article" node:**
- Change prompt from `3,000-4,000 words` to desired length

### Add More Images

**Edit "STEP 3A: Generate Image Prompts" node:**
- Change from 4 images to 5, 6, etc.
- Update prompt to request more images

### Custom Quality Thresholds

**Edit "STEP 6B: Quality Evaluation" node:**
- Adjust scoring criteria
- Change penalty amounts
- Add new evaluation factors

---

## 🚨 Troubleshooting

### Issue: "Credential not found"
**Solution:** Ensure all 3 credentials are created and properly assigned to nodes.

### Issue: Workflow times out
**Solution:**
- Increase n8n timeout settings
- Split into multiple sub-workflows
- Use Queue Mode (for self-hosted)

### Issue: Images not generating
**Solution:**
- Check OpenAI API key and credits
- Verify DALL-E 3 quota
- Workflow will use placeholders if image generation fails

### Issue: "Firebase Project ID not found"
**Solution:**
- Set environment variable `FIREBASE_PROJECT_ID`
- OR hardcode project ID in Firestore nodes

### Issue: Broken links detected
**Solution:**
- This is informational, not an error
- Gemini may suggest non-existent pages
- Quality score is adjusted automatically
- Consider adding auto-replacement logic

---

## 💰 Cost Estimation

### Per Article Generation:

**Google AI (Gemini) API:**
- 6 API calls per article
- ~10,000 tokens total
- Cost: ~$0.10 per article

**OpenAI DALL-E 3:**
- 4 images (1 featured + 3 content)
- HD quality
- Cost: ~$0.32 per article (4 × $0.08)

**n8n:**
- 1 workflow execution
- Self-hosted: Free
- n8n Cloud: Included in plan (5000 executions/month on Pro)

**Total: ~$0.42 per article**

Compare to Firebase Functions + AI costs: Similar pricing, but n8n provides better reliability and monitoring.

---

## 🎉 Next Steps

### Phase 1: Parallel Running
1. Keep Firebase Functions active
2. Add n8n webhook as alternative
3. Route 10% of traffic to n8n
4. Compare results

### Phase 2: Feature Enhancements
1. Add **Queue Mode** for high-volume processing
2. Implement **Worker Scaling** (multiple n8n instances)
3. Add **Webhook Callbacks** for async processing
4. Integrate **Stripe Webhooks** for payment handling

### Phase 3: Full Migration
1. Route 100% traffic to n8n
2. Decommission Firebase Functions
3. Monitor cost savings
4. Optimize based on usage patterns

---

## 📚 Resources

- **n8n Documentation:** https://docs.n8n.io
- **Google Gemini API:** https://ai.google.dev/docs
- **OpenAI DALL-E 3:** https://platform.openai.com/docs/guides/images
- **Firebase Firestore:** https://firebase.google.com/docs/firestore
- **n8n Community:** https://community.n8n.io

---

## ⚠️ Important Notes

### Regarding "Rank 1 Guaranteed"

While this workflow produces **high-quality, SEO-optimized articles**, I must be transparent:

- ❌ **No workflow can guarantee #1 rankings**
- ✅ Google's algorithm considers 200+ factors beyond content:
  - Domain authority
  - Backlink profile
  - User engagement metrics
  - Page speed
  - Mobile optimization
  - Site structure
  - Technical SEO
  - Brand signals
  - Many more...

**What this workflow DOES provide:**
- ✅ Comprehensive, well-structured content (3000-4000 words)
- ✅ Proper SEO elements (title, meta, headers)
- ✅ High-authority external links
- ✅ Internal linking structure
- ✅ Professional images with alt tags
- ✅ FAQ sections for featured snippets
- ✅ Quality evaluation and scoring

**This gives you the BEST POSSIBLE FOUNDATION for ranking, but actual ranking depends on many external factors.**

---

## 🤝 Support

If you encounter issues:

1. Check the **Troubleshooting** section above
2. Review **Execution Logs** in n8n
3. Verify all **credentials** are properly configured
4. Test with the **Test Webhook URL** first
5. Consult **n8n Community Forums**

---

**Created:** October 26, 2025
**Version:** 1.0
**Workflow Name:** AMRO Pilot - SEO Article Generator (Production Ready)

Good luck with your n8n migration! 🚀