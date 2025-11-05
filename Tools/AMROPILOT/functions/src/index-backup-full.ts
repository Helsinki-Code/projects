import { initializeApp } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import { getStorage } from 'firebase-admin/storage';
import { onCall, onRequest, HttpsError } from 'firebase-functions/v2/https';
import { setGlobalOptions } from 'firebase-functions/v2';
import axios from 'axios';
import { GoogleGenAI } from '@google/genai';
import puppeteer from 'puppeteer';

// Initialize Firebase Admin with explicit default Storage bucket
initializeApp({
  storageBucket: 'amropilot-ai.firebasestorage.app',
});
const db = getFirestore();
const storage = getStorage();

// Set global options for all functions - OPTIMIZED FOR EFFICIENCY
setGlobalOptions({
  region: 'us-central1',
  maxInstances: 10,  // Allow reasonable concurrency for better performance
});

// ============================================================================
// ADVANCED AI GENERATION HELPERS - MULTI-STEP PROCESS
// ============================================================================

// Retry logic for API calls with exponential backoff
const withRetry = async <T,>(apiCall: () => Promise<T>, retries = 3, delay = 2000): Promise<T> => {
  try {
    return await apiCall();
  } catch (error: any) {
    let isRetryableError = false;

    // Check for common rate limit / transient server error patterns
    if (error.message) {
      const lowerCaseMessage = error.message.toLowerCase();
      if (lowerCaseMessage.includes('429') ||
          lowerCaseMessage.includes('500') ||
          lowerCaseMessage.includes('quota') ||
          lowerCaseMessage.includes('rpc failed') ||
          lowerCaseMessage.includes('network error')) {
        isRetryableError = true;
      }
    }

    if (error.httpStatus && (error.httpStatus === 429 || error.httpStatus >= 500)) {
      isRetryableError = true;
    }

    if (error.error && error.error.code && (error.error.code === 429 || error.error.code >= 500)) {
      isRetryableError = true;
    }

    if (isRetryableError && retries > 0) {
      console.warn(`🔄 Retryable API error. Retrying in ${delay / 1000}s... (${retries} retries left)`);
      await new Promise(res => setTimeout(res, delay));
      return withRetry(apiCall, retries - 1, delay * 2); // Exponential backoff
    }

    console.error("❌ Non-retryable error or retries exhausted:", error);
    throw error;
  }
};


// Generate article strategy
const generateArticleStrategy = async (keyword: string, ai: any): Promise<{ strategy: string; sections: string[] }> => {
  const prompt = `You are a master SEO strategist. For the keyword "${keyword}", analyze the likely top 10 Google search results.
  Based on this analysis, create a winning content strategy to rank #1.

  Your strategy should outline:
  1. Search Intent: What is the user looking for?
  2. Angle/Hook: What unique angle can our article take?
  3. Key Topics to Cover: Essential sub-topics and questions
  4. Content Gaps: What are competitors missing?
  5. Target Audience: Ideal reader profile

  Then provide 8-12 main section headings for the article.

  Respond ONLY with JSON: {
    "strategy": "detailed strategy text",
    "sections": ["Section 1 Title", "Section 2 Title", ...]
  }`;

  const response: any = await withRetry(() => ai.models.generateContent({
    model: 'gemini-2.5-flash',
    contents: [{ role: 'user', parts: [{ text: prompt }] }],
    config: {
      responseMimeType: "application/json"
    }
  }));

  const text = response.candidates?.[0]?.content?.parts?.[0]?.text || '{"strategy": "", "sections": []}';
  return JSON.parse(text);
};

// Generate title and meta description
const generateTitleAndMeta = async (keyword: string, strategy: any, ai: any, feedback?: string): Promise<{ title: string; metaDescription: string }> => {
  const strategyText = typeof strategy === 'object' ? strategy.strategy : strategy;
  const prompt = `You are an expert copywriter specializing in high-CTR titles and meta descriptions.

  Keyword: "${keyword}"
  Content Strategy: "${strategyText}"
  ${feedback ? `\n**FEEDBACK TO ADDRESS:**\n${feedback}\n` : ''}

  Generate a title and meta description:
  - **Title:** Emotionally stimulating, under 60 characters, includes keyword
  - **Meta Description:** Compelling, EXACTLY 150-160 characters, includes keyword

  Respond ONLY with JSON: {"title": "...", "metaDescription": "..."}`;

  const response: any = await withRetry(() => ai.models.generateContent({
    model: 'gemini-2.5-flash',
    contents: [{ role: 'user', parts: [{ text: prompt }] }],
    config: { responseMimeType: "application/json" }
  }));

  const text = response.candidates?.[0]?.content?.parts?.[0]?.text || '{"title": "", "metaDescription": ""}';
  return JSON.parse(text);
};

// Generate high-quality article content
// Generate HTML article content instead of markdown
const generateArticleContentHTML = async (
  keyword: string,
  strategy: any,
  ai: any,
  featuredImage?: { url: string; alt: string } | null,
  inlineImages?: Array<{ url: string; alt: string; prompt: string }>,
  feedback?: string
): Promise<string> => {
  const strategyText = typeof strategy === 'object' ? strategy.strategy : strategy;
  const sections = typeof strategy === 'object' ? strategy.sections : [];

  const prompt = `You are an expert content creator writing for Fortune 500 executives. Create a comprehensive, authoritative article in HTML format.

  **Primary Keyword:** "${keyword}"
  **Strategy:** "${strategyText}"
  **Sections to Cover:** ${sections.join(', ')}
  ${feedback ? `\n**CRITICAL FEEDBACK TO ADDRESS:**\n${feedback}\n` : ''}

  **MANDATORY REQUIREMENTS:**
  1. **Word Count:** MINIMUM 3000-4000 words - this is critical for ranking
  2. **Format:** Clean HTML with proper semantic structure
  3. **HTML Structure:**
     - Use <article> wrapper with proper semantic HTML5 tags
     - <h1> for main title, <h2> for major sections, <h3> for sub-sections
     - <p> for paragraphs, <ul>/<ol> for lists
     - Professional CSS classes for styling: article-header, article-content, article-section, etc.
     - Short paragraphs (2-3 sentences max) in <p> tags
  4. **Image Integration:**
     ${featuredImage ? `- Featured image: <img src="${featuredImage.url}" alt="${featuredImage.alt}" class="featured-image" />` : ''}
     ${inlineImages && inlineImages.length > 0 ? `
     - Inline images to distribute throughout content:
       ${inlineImages.map((img, i) => `<img src="${img.url}" alt="${img.alt}" class="inline-image" />`).join('\n       ')}
     - Place images strategically throughout sections for visual appeal` : ''}
  5. **Links:**
     - Include 4-8 internal link placeholders as: <a href="#internal-link" class="internal-link" data-target="relevant-topic">anchor text</a>
     - Add MULTIPLE HIGH-DA external links throughout the article using proper <a> tags:
       * Wikipedia articles (for definitions, background info)
       * Research institutions (.edu domains)
       * Government sources (.gov domains)
       * Industry leaders and Fortune 500 companies
       * Major publications (Forbes, Harvard Business Review, McKinsey, Reuters, BBC, etc.)
       * Statistics sources (Statista, Pew Research, Census data, etc.)
     - CRITICAL: ALL external links MUST be real, working, valid URLs
     - Use proper HTML: <a href="https://example.com" target="_blank" rel="noopener">descriptive anchor text</a>
  6. **Quality:**
     - Write as a recognized industry expert
     - Include specific examples, case studies, statistics
     - Provide actionable strategies and step-by-step guides
     - Use sophisticated business language
     - NO marketing fluff - pure value

  **HTML Output Format:**
  <article class="generated-article">
    <header class="article-header">
      <h1 class="article-title">[TITLE]</h1>
      ${featuredImage ? `<img src="${featuredImage.url}" alt="${featuredImage.alt}" class="featured-image" />` : ''}
    </header>
    <div class="article-content">
      [CONTENT WITH PROPER HTML STRUCTURE INCLUDING IMAGES AND LINKS]
    </div>
  </article>

  **Tone:** Professional, authoritative, like Harvard Business Review content.

  Begin with the article tag and write the complete HTML article. Output ONLY the HTML content.`;

  const response: any = await withRetry(() => ai.models.generateContentStream({
    model: 'gemini-2.5-flash',
    contents: [{ role: 'user', parts: [{ text: prompt }] }]
  }));

  let content = '';
  for await (const chunk of response) {
    if (chunk.text) {
      content += chunk.text;
    }
  }

  return content;
};

// Removed unused generateArticleContent function

// Add SEO enhancements for HTML content
const addSEOEnhancementsHTML = async (articleContent: string, keyword: string, ai: any): Promise<string> => {
  const prompt = `You are an SEO enhancement AI. Take the HTML article and add these sections at the end before closing </article> tag:

  1. **FAQ Section:** Create 6-8 relevant questions with detailed answers based on the content
     - Use proper HTML structure: <section class="faq-section">
     - Title: <h2 class="faq-title">Frequently Asked Questions</h2>
     - Each question as <h3 class="faq-question"> heading
     - Answers in <div class="faq-answer"> with proper <p> tags
     - Comprehensive answers (2-3 paragraphs each)

  2. **Expert Quote:** Add one impactful quote related to the main topic
     - Use <blockquote class="expert-quote"> with proper attribution
     - Include <cite> tag for author/source

  Return ONLY the original HTML article with these sections appended before the closing </article> tag.

  **HTML Structure to add:**
  <section class="faq-section">
    <h2 class="faq-title">Frequently Asked Questions</h2>
    [FAQ content with h3 questions and div answers]
  </section>
  <section class="expert-quote-section">
    <blockquote class="expert-quote">
      [Quote content]
      <cite>[Attribution]</cite>
    </blockquote>
  </section>

  ---
  ARTICLE CONTENT:
  ${articleContent}`;

  const response: any = await withRetry(() => ai.models.generateContent({
    model: 'gemini-2.5-flash',
    contents: [{ role: 'user', parts: [{ text: prompt }] }]
  }));

  return response.candidates?.[0]?.content?.parts?.[0]?.text || articleContent;
};

// Removed unused addSEOEnhancements function

// Validate external links to ensure they're working (supports both HTML and Markdown)
const validateExternalLinks = async (articleContent: string): Promise<{ validLinks: string[]; brokenLinks: string[] }> => {
  // Updated regex to match both markdown links [text](url) and HTML links <a href="url">text</a>
  const markdownLinkRegex = /\[([^\]]+)\]\((https?:\/\/[^)]+)\)/g;
  const htmlLinkRegex = /<a[^>]+href=["'](https?:\/\/[^"']+)["'][^>]*>([^<]+)<\/a>/g;
  const links: { text: string; url: string }[] = [];
  let match;

  // Extract all external links from markdown format
  while ((match = markdownLinkRegex.exec(articleContent)) !== null) {
    links.push({ text: match[1], url: match[2] });
  }

  // Extract all external links from HTML format
  while ((match = htmlLinkRegex.exec(articleContent)) !== null) {
    links.push({ text: match[2], url: match[1] });
  }

  const validLinks: string[] = [];
  const brokenLinks: string[] = [];

  console.log(`🔗 Validating ${links.length} external links...`);

  // Check each link (with timeout and error handling)
  for (const link of links) {
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 5000); // 5 second timeout

      const response = await fetch(link.url, {
        method: 'HEAD',
        signal: controller.signal,
        headers: {
          'User-Agent': 'Mozilla/5.0 (compatible; AMRO-Pilot-AI/1.0; Link-Validator)'
        }
      });

      clearTimeout(timeoutId);

      if (response.ok || response.status === 403) { // 403 might still be valid (blocked user agent)
        validLinks.push(link.url);
        console.log(`✅ Valid: ${link.url} (${response.status})`);
      } else {
        brokenLinks.push(link.url);
        console.log(`❌ Broken: ${link.url} (${response.status})`);
      }
    } catch (error) {
      brokenLinks.push(link.url);
      console.log(`❌ Failed to validate: ${link.url} - ${error instanceof Error ? error.message : String(error)}`);
    }

    // Small delay to avoid overwhelming servers
    await new Promise(resolve => setTimeout(resolve, 200));
  }

  return { validLinks, brokenLinks };
};

// Evaluate article quality
const evaluateArticle = async (articleContent: string, keyword: string, ai: any): Promise<{ score: number; issues: string[] }> => {
  const wordCount = articleContent.split(' ').length;
  const internalLinks = (articleContent.match(/\[internal_link:/g) || []).length;
  const externalLinks = (articleContent.match(/\]\(https?:\/\//g) || []).length;

  // Validate external links
  const linkValidation = await validateExternalLinks(articleContent);
  const brokenLinksCount = linkValidation.brokenLinks.length;

  const prompt = `You are a strict SEO and Content Quality Evaluator. Analyze this article for keyword "${keyword}" and rate it 1-10.

  **Article Analysis:**
  - Word Count: ${wordCount}
  - Internal Links: ${internalLinks}
  - External Links: ${externalLinks}
  - Valid External Links: ${linkValidation.validLinks.length}
  - Broken Links: ${brokenLinksCount} ${brokenLinksCount > 0 ? '⚠️ CRITICAL ISSUE' : '✅'}

  **Content Sample (first 1000 characters):**
  "${articleContent.substring(0, 1000)}"

  Rate the article quality 1-10 based on:
  1. Professional writing quality
  2. Comprehensive coverage of topic
  3. SEO optimization (keyword usage, structure)
  4. Actionable insights and value
  5. No raw markdown symbols (*, #, |)
  6. **CRITICAL:** Link quality and validity (broken links = automatic score reduction)
  7. Sufficient internal and external links for SEO authority
  8. High-quality, authoritative external sources

  Respond ONLY with JSON: {"score": 8, "issues": ["issue 1", "issue 2"]}`;

  const response: any = await withRetry(() => ai.models.generateContent({
    model: 'gemini-2.5-flash',
    contents: [{ role: 'user', parts: [{ text: prompt }] }],
    config: { responseMimeType: "application/json" }
  }));

  const text = response.candidates?.[0]?.content?.parts?.[0]?.text || '{"score": 5, "issues": ["Evaluation failed"]}';
  const result = JSON.parse(text);

  // Add broken links to issues if any found
  const issues = result.issues || [];
  if (brokenLinksCount > 0) {
    issues.push(`${brokenLinksCount} broken external link(s) detected: ${linkValidation.brokenLinks.join(', ')}`);
  }
  if (externalLinks < 5) {
    issues.push(`Need more external links: only ${externalLinks} found, add more high-authority sources`);
  }
  if (internalLinks < 4) {
    issues.push(`Need more internal links: only ${internalLinks} found, add more for SEO`);
  }

  return {
    score: Math.max(1, result.score - (brokenLinksCount * 2)), // Penalize broken links heavily
    issues: issues
  };
};

// ============================================================================
// SAFE CREDIT DEDUCTION HELPER
// ============================================================================

async function safeDeductCredits(
  userId: string,
  creditsToDeduct: number,
  operationType: string,
  relatedId: string
): Promise<void> {
  const userRef = db.collection('users').doc(userId);

  await db.runTransaction(async (transaction) => {
    const userDoc = await transaction.get(userRef);
    const userData = userDoc.data();

    if (!userData) {
      throw new HttpsError('not-found', 'User not found');
    }

    const currentCredits = userData.credits || 0;

    if (currentCredits < creditsToDeduct) {
      throw new HttpsError('failed-precondition', `Insufficient credits. You need at least ${creditsToDeduct} credits for this operation.`);
    }

    const newCredits = currentCredits - creditsToDeduct;

    // Update user credits
    transaction.update(userRef, {
      credits: newCredits,
      updatedAt: new Date()
    });

    // Log credit usage
    transaction.create(db.collection('creditUsage').doc(), {
      userId,
      creditsUsed: creditsToDeduct,
      operationType,
      relatedId,
      createdAt: new Date()
    });
  });
}

// ============================================================================
// IMAGE GENERATION HELPER
// ============================================================================

const generateActualImage = async (prompt: string, size: '1024x1024' | '1792x1024' | '1024x1792' = '1024x1024'): Promise<string> => {
  const geminiApiKey = process.env.GOOGLE_AI_API_KEY;
  if (!geminiApiKey) {
    throw new Error('GOOGLE AI API KEY REQUIRED FOR IMAGE GENERATION');
  }

  try {
    console.log(`🎨 REAL IMAGE GENERATION WITH IMAGEN-3.0-GENERATE-002: "${prompt.substring(0, 50)}..."`);

    const ai = new GoogleGenAI({
      apiKey: geminiApiKey,
    });

    const imagePrompt = `Generate a professional, high-quality image: ${prompt}.
Style: modern, clean, professional, suitable for web articles and blogs.
No text, watermarks, or labels in the image.
Focus on visual appeal and professional presentation.
${size === '1792x1024' ? 'Create in landscape format suitable for a featured image.' : 'Create in square format suitable for inline content.'}`;

    const response = await ai.models.generateImages({
      model: 'models/imagen-3.0-generate-002',
      prompt: imagePrompt,
      config: {
        numberOfImages: 1,
        outputMimeType: 'image/jpeg',
        personGeneration: 'ALLOW_ALL' as any,
        aspectRatio: size === '1792x1024' ? '16:9' : '1:1',
      },
    });

    if (!response?.generatedImages || response.generatedImages.length === 0) {
      throw new Error('No images generated by Imagen API');
    }

    const imageData = response.generatedImages[0];
    if (!imageData?.image?.imageBytes) {
      throw new Error('No image data found in Imagen response');
    }

    const imageBuffer = Buffer.from(imageData.image.imageBytes);
    const timestamp = Date.now();
    const fileName = `generated-images/imagen-${timestamp}-${Math.random().toString(36).substring(7)}.jpg`;

    const bucket = storage.bucket('amropilot-ai.firebasestorage.app');
    const file = bucket.file(fileName);

    await file.save(imageBuffer, {
      metadata: {
        contentType: 'image/jpeg',
        cacheControl: 'public, max-age=31536000',
        metadata: {
          generatedBy: 'imagen-3.0-generate-002',
          prompt: prompt.substring(0, 500),
          size: size,
          createdAt: new Date().toISOString(),
        }
      }
    });

    await file.makePublic();
    const corsProxyUrl = `https://us-central1-amropilot-ai.cloudfunctions.net/imageProxy?file=${encodeURIComponent(fileName)}`;

    console.log(`✅ REAL IMAGEN-3.0 AI IMAGE GENERATED AND STORED: ${fileName}`);
    return corsProxyUrl;

  } catch (error) {
    console.error('❌ REAL IMAGE GENERATION FAILED:', error);
    throw new Error(`IMAGE GENERATION FAILED: ${error instanceof Error ? error.message : String(error)}`);
  }
};

// ============================================================================
// CORE WEBSITE CRAWLING & ANALYSIS
// ============================================================================

// ENHANCED WEBSITE CRAWLING v2.0 - HIGH-DA LINKING ANALYSIS - DEPLOYED 2024
export const crawlWebsite = onCall(
  {
    timeoutSeconds: 600,
    memory: '1GiB',
    cpu: 1.0,
    secrets: ['FIRECRAWL_API_KEY', 'GOOGLE_AI_API_KEY'],
  },
  async (request) => {
    if (!request.auth) {
      throw new HttpsError('unauthenticated', 'Must be authenticated');
    }

    const { url } = request.data;
    const userId = request.auth.uid;

    if (!url) {
      throw new HttpsError('invalid-argument', 'URL is required');
    }

    try {
      console.log(`🕷️ Starting website crawl for: ${url}`);

      // Create crawl job
      const crawlRef = await db.collection('crawls').add({
        userId,
        url,
        status: 'pending',
        createdAt: new Date(),
        updatedAt: new Date()
      });

      // Deduct credits
      await safeDeductCredits(userId, 1, 'website_crawl', crawlRef.id);

      // Perform crawl and analysis
      const googleAIKey = process.env.GOOGLE_AI_API_KEY;
      if (!googleAIKey) {
        throw new HttpsError('internal', 'Google AI API key not configured');
      }

      console.log(`🤖 Analyzing with Google AI...`);
      const ai = new GoogleGenAI({ apiKey: googleAIKey });

      const analysisPrompt = `Analyze this website URL: ${url}

Generate 20 high-quality SEO keywords for this website, including:
- 5 Primary keywords (main topics, high search volume)
- 5 Secondary keywords (related topics, medium search volume)
- 5 Question keywords (what/how/why questions)
- 3 Long Tail keywords (3-4 word phrases, specific)
- 2 LSI keywords (semantically related terms)

For each keyword, provide realistic metrics:
- search_volume: Monthly search volume (number)
- difficulty: SEO difficulty 1-100 (number)
- cpc: Cost per click in USD (number)
- competition_level: LOW/MEDIUM/HIGH

Return ONLY a JSON array with this exact structure:
[
  {
    "keyword": "keyword phrase",
    "type": "Primary|Secondary|Question|Long Tail|LSI",
    "search_volume": 12000,
    "difficulty": 65,
    "cpc": 2.50,
    "competition_level": "MEDIUM"
  }
]`;

      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: analysisPrompt,
        config: { responseMimeType: "application/json" }
      });

      const keywordText = response.candidates?.[0]?.content?.parts?.[0]?.text || '[]';
      const keywords = JSON.parse(keywordText);

      // Save keywords to database
      const batch = db.batch();
      let keywordCount = 0;

      keywords.forEach((keywordData: any) => {
        const keywordRef = db.collection('keywords').doc();
        batch.set(keywordRef, {
          crawlId: crawlRef.id,
          userId,
          keyword: keywordData.keyword,
          type: keywordData.type,
          search_volume: keywordData.search_volume || 0,
          difficulty: keywordData.difficulty || 50,
          cpc: keywordData.cpc || 0,
          competition_level: keywordData.competition_level || 'MEDIUM',
          created_at: new Date()
        });
        keywordCount++;
      });

      await batch.commit();

      // Update crawl status
      await crawlRef.update({
        status: 'completed',
        keywordCount,
        updatedAt: new Date()
      });

      console.log(`✅ Website crawl completed: ${keywordCount} keywords generated`);

      return {
        success: true,
        crawlId: crawlRef.id,
        keywordCount,
        keywords,
        message: 'Website analyzed successfully!'
      };

    } catch (error: any) {
      console.error('Website crawl error:', error);
      throw new HttpsError('internal', `Failed to crawl website: ${error.message}`);
    }
  }
);

// ============================================================================
// CORE ARTICLE GENERATION
// ============================================================================

// ENHANCED ARTICLE GENERATION v2.0 - UNLIMITED LINKING & IMAGES - DEPLOYED 2024
export const generateArticle = onCall(
  {
    secrets: ['GOOGLE_AI_API_KEY'],
    timeoutSeconds: 600,
    memory: '1GiB',
    cpu: 1.0,
  },
  async (request) => {
    if (!request.auth) {
      throw new HttpsError('unauthenticated', 'Must be authenticated');
    }

    const { keyword, instructions, crawlId } = request.data;
    const userId = request.auth.uid;

    try {
      // Create article job
      const articleRef = await db.collection('articles').add({
        userId,
        crawlId: crawlId || null,
        keyword,
        instructions: instructions || '',
        status: 'generating',
        createdAt: new Date(),
        updatedAt: new Date()
      });

      // Deduct credits
      await safeDeductCredits(userId, 1, 'article_generation', articleRef.id);

      // Initialize Google AI client
      const googleAIKey = process.env.GOOGLE_AI_API_KEY?.trim();
      if (!googleAIKey) {
        throw new HttpsError('internal', 'Google AI API key not configured');
      }
      const ai = new GoogleGenAI({ apiKey: googleAIKey });

      console.log(`🚀 Starting ADVANCED multi-step article generation for: ${keyword}`);

      // STEP 1: Generate Content Strategy
      console.log('📋 Step 1: Generating content strategy...');
      const strategy = await generateArticleStrategy(keyword, ai);
      console.log(`✅ Strategy generated with ${strategy.sections.length} sections`);

      // STEP 2: Generate Title and Meta
      console.log('🏷️ Step 2: Creating SEO title and meta description...');
      const { title: seoTitle, metaDescription } = await generateTitleAndMeta(keyword, strategy, ai);
      console.log(`✅ SEO elements created: ${seoTitle}`);

      // STEP 3: Generate AI Images First (for HTML integration)
      console.log('🎨 Step 3: Generating AI images...');
      let featuredImage: { url: string; alt: string } | null = null;
      let inlineImages: Array<{ url: string; alt: string; prompt: string }> = [];

      try {
        const imagePromptResponse = await ai.models.generateContent({
          model: 'gemini-2.5-flash',
          contents: `Based on the keyword "${keyword}" and strategy "${strategy.strategy || strategy}", generate image prompts for a comprehensive article.

Return ONLY a JSON object:
{
  "featuredImage": {
    "prompt": "detailed featured image prompt for ${keyword}",
    "alt": "SEO-friendly alt text"
  },
  "inlineImages": [
    { "prompt": "inline image 1 prompt", "alt": "alt text 1" },
    { "prompt": "inline image 2 prompt", "alt": "alt text 2" },
    { "prompt": "inline image 3 prompt", "alt": "alt text 3" }
  ]
}`,
          config: { responseMimeType: "application/json" }
        });

        const imagePromptsText = imagePromptResponse.candidates?.[0]?.content?.parts?.[0]?.text || '{}';
        const imagePrompts = JSON.parse(imagePromptsText);

        // Generate featured image
        if (imagePrompts.featuredImage?.prompt) {
          const featuredImageUrl = await generateActualImage(
            imagePrompts.featuredImage.prompt,
            '1792x1024'
          );
          featuredImage = {
            url: featuredImageUrl,
            alt: imagePrompts.featuredImage.alt || `Featured image for ${keyword} article`
          };
          console.log('✅ Featured image generated');
        }

        // Generate inline images
        if (imagePrompts.inlineImages && Array.isArray(imagePrompts.inlineImages)) {
          for (let i = 0; i < Math.min(3, imagePrompts.inlineImages.length); i++) {
            const inlinePrompt = imagePrompts.inlineImages[i];
            if (inlinePrompt?.prompt) {
              const imageUrl = await generateActualImage(
                inlinePrompt.prompt,
                '1024x1024'
              );
              inlineImages.push({
                url: imageUrl,
                prompt: inlinePrompt.prompt,
                alt: inlinePrompt.alt || `Inline image ${i + 1} for ${keyword}`
              });
              console.log(`✅ Inline image ${i + 1} generated`);

              if (i < imagePrompts.inlineImages.length - 1) {
                await new Promise(resolve => setTimeout(resolve, 3000));
              }
            }
          }
        }

        console.log(`✅ Images generated: ${featuredImage ? 1 : 0} featured + ${inlineImages.length} inline`);

      } catch (imageError) {
        console.error('❌ IMAGE GENERATION FAILED:', imageError);
        throw new HttpsError('internal', `IMAGE GENERATION REQUIRED: ${imageError instanceof Error ? imageError.message : String(imageError)}`);
      }

      // STEP 4: Generate HTML Article Content with Images
      console.log('📝 Step 4: Generating comprehensive HTML article content with images...');
      const articleContent = await generateArticleContentHTML(keyword, strategy, ai, featuredImage, inlineImages);
      console.log(`✅ HTML Article content generated: ${articleContent.length} characters`);

      // STEP 5: Add SEO Enhancements (HTML)
      console.log('🔍 Step 5: Adding SEO enhancements and optimization...');
      const enhancedContent = await addSEOEnhancementsHTML(articleContent, keyword, ai);
      console.log('✅ SEO enhancements added');

      // STEP 6: Link Validation & Quality Evaluation
      console.log('🔗 Step 6a: Validating external links...');
      const linkValidation = await validateExternalLinks(enhancedContent);
      console.log(`✅ Link validation complete: ${linkValidation.validLinks.length} valid, ${linkValidation.brokenLinks.length} broken`);

      if (linkValidation.brokenLinks.length > 0) {
        console.warn(`⚠️ BROKEN LINKS DETECTED: ${linkValidation.brokenLinks.join(', ')}`);
      }

      console.log('⭐ Step 6b: Evaluating article quality...');
      const evaluation = await evaluateArticle(enhancedContent, keyword, ai);
      console.log(`✅ Quality evaluation complete: ${evaluation.score}/10`);

      // Check quality threshold
      if (evaluation.score < 7) {
        console.warn(`⚠️ Article quality below threshold (${evaluation.score}/10). Issues: ${evaluation.issues.join(', ')}`);
        // Could implement regeneration logic here if needed
      }

      // Calculate final metrics
      const finalWordCount = enhancedContent.split(/\s+/).length;
      console.log(`📊 Final article metrics: ${finalWordCount} words, quality: ${evaluation.score}/10`);

      // Save completed article with advanced metadata
      await articleRef.update({
        content: enhancedContent,
        title: seoTitle,
        status: 'completed',
        wordCount: finalWordCount,
        featuredImage: featuredImage,
        inlineImages: inlineImages,
        keyword: keyword,
        metaDescription: metaDescription,
        qualityScore: evaluation.score,
        qualityIssues: evaluation.issues,
        strategy: strategy,
        generationMethod: 'advanced_multi_step_html',
        // Link validation results (HTML and markdown)
        internalLinksCount: (enhancedContent.match(/\[internal_link:/g) || []).length + (enhancedContent.match(/class="internal-link"/g) || []).length,
        externalLinksCount: (enhancedContent.match(/\]\(https?:\/\//g) || []).length + (enhancedContent.match(/href=["'](https?:\/\/[^"']+)["']/g) || []).length,
        validLinksCount: linkValidation.validLinks.length,
        brokenLinksCount: linkValidation.brokenLinks.length,
        brokenLinks: linkValidation.brokenLinks,
        linkValidationComplete: true,
        updatedAt: new Date()
      });

      console.log(`🎉 ADVANCED article generation complete! Article ID: ${articleRef.id}`);

      return {
        success: true,
        articleId: articleRef.id,
        status: 'completed',
        message: 'High-quality article generated successfully with advanced AI system!',
        qualityScore: evaluation.score,
        wordCount: finalWordCount,
        sectionsGenerated: strategy.sections.length
      };

    } catch (error: any) {
      console.error('❌ Advanced article generation error:', error);
      throw new HttpsError('internal', `Failed to generate article: ${error.message}`);
    }
  }
);

// ============================================================================
// KEYWORD MANAGEMENT
// ============================================================================

export const getKeywordsByCrawl = onCall(async (request) => {
  if (!request.auth) {
    throw new HttpsError('unauthenticated', 'Must be authenticated');
  }

  const { crawlId } = request.data;
  const userId = request.auth.uid;

  try {
    const crawlDoc = await db.collection('crawls').doc(crawlId).get();
    if (!crawlDoc.exists || crawlDoc.data()?.userId !== userId) {
      throw new HttpsError('permission-denied', 'Access denied');
    }

    const keywordsSnapshot = await db.collection('keywords')
      .where('crawlId', '==', crawlId)
      .orderBy('created_at', 'desc')
      .get();

    const keywords = keywordsSnapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    }));

    return { keywords };
  } catch (error: any) {
    throw new HttpsError('internal', `Failed to fetch keywords: ${error.message}`);
  }
});

export const getUserKeywords = onCall(async (request) => {
  if (!request.auth) {
    throw new HttpsError('unauthenticated', 'Must be authenticated');
  }

  const userId = request.auth.uid;

  try {
    const keywordsSnapshot = await db.collection('keywords')
      .where('userId', '==', userId)
      .orderBy('created_at', 'desc')
      .limit(100)
      .get();

    const keywords = keywordsSnapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    }));

    return { keywords };
  } catch (error: any) {
    throw new HttpsError('internal', `Failed to fetch keywords: ${error.message}`);
  }
});

export const performKeywordResearch = onCall(
  {
    timeoutSeconds: 60,
    secrets: ['SERP_API_KEY'],
  },
  async (request) => {
    if (!request.auth) {
      throw new HttpsError('unauthenticated', 'Must be authenticated');
    }

    const { keyword } = request.data;
    const country = request.data.country || 'US';
    const language = request.data.language || 'en';

    const serpApiKey = process.env.SERP_API_KEY;
    if (!serpApiKey) {
      throw new HttpsError('internal', 'SERP API key not configured');
    }

    console.log(`🔥 REAL SERP API keyword research for: ${keyword} in ${country} (${language})`);
    console.log(`🔑 SERP API key loaded: ${serpApiKey.substring(0, 10)}...${serpApiKey.substring(-4)}`);

    // REAL SERP API CALL
    const serpResponse = await axios.get('https://serpapi.com/search.json', {
      params: {
        engine: 'google_ads_keywords',
        q: keyword,
        location: country,
        language: language,
        api_key: serpApiKey
      },
      timeout: 30000
    });

    if (!serpResponse.data?.ads_keywords_ideas) {
      throw new HttpsError('internal', 'Invalid SERP API response');
    }

    const keywordData = serpResponse.data.ads_keywords_ideas[0];
    if (!keywordData) {
      throw new HttpsError('internal', 'No keyword data found');
    }

    const relatedKeywords = serpResponse.data.ads_keywords_ideas
      .slice(1, 9)
      .map((item: any) => item.keyword);

    let difficulty = 30;
    if (keywordData.competition === 'HIGH') difficulty += 40;
    else if (keywordData.competition === 'MEDIUM') difficulty += 20;

    if (keywordData.monthly_searches && keywordData.monthly_searches.length > 0) {
      const avgVolume = keywordData.monthly_searches[0].searches;
      if (avgVolume > 100000) difficulty += 30;
      else if (avgVolume > 10000) difficulty += 15;
    }

    const researchData = {
      keyword: keywordData.keyword,
      searchVolume: keywordData.monthly_searches?.[0]?.searches || 0,
      competition: keywordData.competition || 'MEDIUM',
      cpc: keywordData.high_top_of_page_bid || '0.00',
      difficulty: Math.min(100, difficulty),
      relatedKeywords: relatedKeywords,
      dataSource: 'SERP API',
      country: country,
      language: language
    };

    console.log(`✅ SERP API data: ${researchData.searchVolume} volume, ${researchData.competition} competition`);

    return { data: researchData };
  }
);

// ============================================================================
// RANKING TRACKER - REAL SERP API INTEGRATION
// ============================================================================

export const addRankingKeyword = onCall(
  {
    timeoutSeconds: 60,
    secrets: ['SERP_API_KEY'],
  },
  async (request) => {
    if (!request.auth) {
      throw new HttpsError('unauthenticated', 'Must be authenticated');
    }

    const { keyword, targetUrl, domain, country = 'US', device = 'desktop' } = request.data;
    const userId = request.auth.uid;

    if (!keyword || !domain) {
      throw new HttpsError('invalid-argument', 'Keyword and domain are required');
    }

    console.log(`🎯 Adding keyword "${keyword}" for domain "${domain}" to rank tracking`);

    try {
      const rankingRef = await db.collection('rankings').add({
        userId,
        keyword,
        targetUrl: targetUrl || domain,
        domain,
        country,
        device,
        status: 'active',
        position: null,
        previousPosition: null,
        trend: 'new',
        searchVolume: 0,
        cpc: 0,
        lastChecked: null,
        createdAt: new Date(),
        updatedAt: new Date()
      });

      const initialRank = await checkKeywordRanking(keyword, domain, country, device);

      await rankingRef.update({
        position: initialRank.position,
        searchVolume: initialRank.searchVolume,
        cpc: initialRank.cpc,
        lastChecked: new Date(),
        updatedAt: new Date()
      });

      await db.collection('rankingHistory').add({
        rankingId: rankingRef.id,
        userId,
        keyword,
        domain,
        position: initialRank.position,
        country,
        device,
        date: new Date(),
        trend: 'new'
      });

      console.log(`✅ Keyword "${keyword}" added with position: ${initialRank.position}`);

      return {
        success: true,
        rankingId: rankingRef.id,
        initialPosition: initialRank.position,
        searchVolume: initialRank.searchVolume,
        message: 'Keyword added to rank tracking successfully'
      };

    } catch (error: any) {
      console.error('Error adding ranking keyword:', error);
      throw new HttpsError('internal', `Failed to add keyword: ${error.message}`);
    }
  }
);

export const getUserRankings = onCall(async (request) => {
  if (!request.auth) {
    throw new HttpsError('unauthenticated', 'Must be authenticated');
  }

  const userId = request.auth.uid;

  try {
    const rankingsSnapshot = await db.collection('rankings')
      .where('userId', '==', userId)
      .where('status', '==', 'active')
      .orderBy('updatedAt', 'desc')
      .limit(100)
      .get();

    const rankings = rankingsSnapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data(),
      createdAt: doc.data().createdAt?.toDate?.() || new Date(doc.data().createdAt || 0),
      updatedAt: doc.data().updatedAt?.toDate?.() || new Date(doc.data().updatedAt || 0),
      lastChecked: doc.data().lastChecked?.toDate?.() || null
    }));

    return { rankings };
  } catch (error: any) {
    throw new HttpsError('internal', `Failed to fetch rankings: ${error.message}`);
  }
});

export const updateUserRankings = onCall(
  {
    timeoutSeconds: 300,
    secrets: ['SERP_API_KEY'],
  },
  async (request) => {
    if (!request.auth) {
      throw new HttpsError('unauthenticated', 'Must be authenticated');
    }

    const userId = request.auth.uid;

    try {
      const rankingsSnapshot = await db.collection('rankings')
        .where('userId', '==', userId)
        .where('status', '==', 'active')
        .get();

      if (rankingsSnapshot.empty) {
        return { message: 'No keywords found', updatedCount: 0 };
      }

      let updatedCount = 0;
      const updatePromises = [];

      for (const doc of rankingsSnapshot.docs) {
        const ranking = doc.data();
        const { keyword, domain, country, device } = ranking;

        const updatePromise = (async () => {
          try {
            const currentRank = await checkKeywordRanking(keyword, domain, country, device);
            const previousPosition = ranking.position;

            let trend = 'stable';
            if (currentRank.position && previousPosition) {
              if (currentRank.position < previousPosition) trend = 'up';
              else if (currentRank.position > previousPosition) trend = 'down';
            } else if (currentRank.position && !previousPosition) {
              trend = 'new';
            }

            await doc.ref.update({
              position: currentRank.position,
              previousPosition: previousPosition,
              trend,
              searchVolume: currentRank.searchVolume,
              cpc: currentRank.cpc,
              lastChecked: new Date(),
              updatedAt: new Date()
            });

            await db.collection('rankingHistory').add({
              rankingId: doc.id,
              userId,
              keyword,
              domain,
              position: currentRank.position,
              country,
              device,
              date: new Date(),
              trend
            });

            updatedCount++;
          } catch (error) {
            console.error(`❌ Failed to update ranking for "${keyword}":`, error);
          }
        })();

        updatePromises.push(updatePromise);

        if (updatePromises.length > 0 && updatePromises.length % 3 === 0) {
          await new Promise(resolve => setTimeout(resolve, 2000));
        }
      }

      await Promise.all(updatePromises);

      return {
        success: true,
        message: `Updated ${updatedCount} keywords successfully`,
        updatedCount
      };

    } catch (error: any) {
      throw new HttpsError('internal', `Failed to update rankings: ${error.message}`);
    }
  }
);

export const getRankingHistory = onCall(async (request) => {
  if (!request.auth) {
    throw new HttpsError('unauthenticated', 'Must be authenticated');
  }

  const { rankingId, days = 30 } = request.data;
  const userId = request.auth.uid;

  try {
    const rankingDoc = await db.collection('rankings').doc(rankingId).get();
    if (!rankingDoc.exists || rankingDoc.data()?.userId !== userId) {
      throw new HttpsError('permission-denied', 'Access denied');
    }

    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - days);

    const historySnapshot = await db.collection('rankingHistory')
      .where('rankingId', '==', rankingId)
      .where('date', '>=', cutoffDate)
      .orderBy('date', 'desc')
      .limit(100)
      .get();

    const history = historySnapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data(),
      date: doc.data().date?.toDate?.() || new Date(doc.data().date || 0)
    }));

    return { history };
  } catch (error: any) {
    throw new HttpsError('internal', `Failed to fetch history: ${error.message}`);
  }
});

export const getRankingInsights = onCall(
  {
    timeoutSeconds: 120,
    secrets: ['GOOGLE_AI_API_KEY', 'SERP_API_KEY'],
  },
  async (request) => {
    if (!request.auth) {
      throw new HttpsError('unauthenticated', 'Must be authenticated');
    }

    const userId = request.auth.uid;

    try {
      const rankingsSnapshot = await db.collection('rankings')
        .where('userId', '==', userId)
        .where('status', '==', 'active')
        .orderBy('updatedAt', 'desc')
        .limit(50)
        .get();

      if (rankingsSnapshot.empty) {
        return {
          insights: [],
          summary: 'No ranking data available. Start tracking keywords to get AI-powered insights.',
          recommendations: []
        };
      }

      const rankings = rankingsSnapshot.docs.map(doc => doc.data());

      const googleAIKey = process.env.GOOGLE_AI_API_KEY;
      if (!googleAIKey) {
        throw new HttpsError('internal', 'Google AI API key not configured');
      }

      const ai = new GoogleGenAI({ apiKey: googleAIKey });

      const rankingData = rankings.map(r => ({
        keyword: r.keyword,
        domain: r.domain,
        position: r.position,
        previousPosition: r.previousPosition,
        trend: r.trend,
        searchVolume: r.searchVolume,
        cpc: r.cpc,
        country: r.country,
        device: r.device
      }));

      const analysisPrompt = `Analyze this SEO ranking data and provide actionable insights.

RANKING DATA:
${JSON.stringify(rankingData, null, 2)}

Return ONLY a JSON object with this structure:
{
  "summary": "Brief performance summary (2-3 sentences)",
  "insights": [
    {
      "type": "performance|opportunity|trend|competition|technical|content",
      "title": "Insight title",
      "description": "Detailed insight description",
      "priority": "high|medium|low",
      "keywords": ["related", "keywords"],
      "impact": "Expected impact description"
    }
  ],
  "recommendations": [
    {
      "action": "Specific action to take",
      "reason": "Why this action will help",
      "priority": "high|medium|low",
      "effort": "low|medium|high",
      "keywords": ["affected", "keywords"],
      "expectedTimeframe": "Time to see results",
      "kpi": "Key metric that will improve"
    }
  ],
  "quickWins": [
    {
      "task": "Quick win task description",
      "impact": "Expected impact",
      "effort": "Time/effort required"
    }
  ]
}`;

      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: analysisPrompt,
        config: { responseMimeType: "application/json" }
      });

      const analysisText = response.candidates?.[0]?.content?.parts?.[0]?.text || '{}';
      const analysis = JSON.parse(analysisText);

      analysis.generatedAt = new Date();
      analysis.keywordCount = rankings.length;
      analysis.averagePosition = rankings.filter(r => r.position).length > 0
        ? Math.round(rankings.filter(r => r.position).reduce((sum, r) => sum + (r.position || 0), 0) / rankings.filter(r => r.position).length)
        : null;
      analysis.topRankings = rankings.filter(r => r.position && r.position <= 10).length;
      analysis.improvingKeywords = rankings.filter(r => r.trend === 'up').length;

      return analysis;

    } catch (error: any) {
      throw new HttpsError('internal', `Failed to generate insights: ${error.message}`);
    }
  }
);

// Helper function for ranking checks
async function checkKeywordRanking(keyword: string, domain: string, country: string = 'United States', device: string = 'desktop'): Promise<{ position: number | null; searchVolume: number; cpc: number }> {
  // TEMPORARY FIX: Use direct API key while debugging secrets
  const serpApiKey = process.env.SERP_API_KEY;
  if (!serpApiKey) {
    throw new Error('SERP API key not configured');
  }

  console.log(`🔑 Using SERP API key: ${serpApiKey.substring(0, 10)}...${serpApiKey.substring(-4)}`);
  console.log(`🌍 Country: ${country}, Device: ${device}`);

  try {
    console.log(`🔍 Checking ranking for "${keyword}" on domain "${domain}"`);

    const searchResponse = await axios.get('https://serpapi.com/search.json', {
      params: {
        engine: 'google',
        q: keyword,
        location: country, // Use full country name for SERP API (e.g., 'United States')
        device: device,
        api_key: serpApiKey,
        num: 100
      },
      timeout: 30000
    });

    const organicResults = searchResponse.data.organic_results || [];
    let position = null;

    for (let i = 0; i < organicResults.length; i++) {
      const result = organicResults[i];
      if (result.link && result.link.includes(domain)) {
        position = i + 1;
        console.log(`✅ Found "${domain}" at position ${position} for "${keyword}"`);
        break;
      }
    }

    if (!position) {
      console.log(`❌ Domain "${domain}" not found in top 100 for "${keyword}"`);
    }

    let searchVolume = 0;
    let cpc = 0;

    try {
      const keywordResponse = await axios.get('https://serpapi.com/search.json', {
        params: {
          engine: 'google_ads_keywords',
          q: keyword,
          location: country,
          api_key: serpApiKey
        },
        timeout: 30000
      });

      if (keywordResponse.data?.ads_keywords_ideas?.[0]) {
        const keywordData = keywordResponse.data.ads_keywords_ideas[0];
        searchVolume = keywordData.monthly_searches?.[0]?.searches || 0;
        cpc = parseFloat(keywordData.high_top_of_page_bid || '0');
      }
    } catch (error) {
      console.warn('Failed to get keyword volume/CPC data:', error);
    }

    return { position, searchVolume, cpc };

  } catch (error: any) {
    console.error(`Error checking ranking for "${keyword}":`, error);
    throw new Error(`Failed to check ranking: ${error.message}`);
  }
}

// ============================================================================
// USER MANAGEMENT
// ============================================================================

export const createUserProfile = onCall(async (request) => {
  if (!request.auth) {
    throw new HttpsError('unauthenticated', 'Must be authenticated');
  }

  const userId = request.auth.uid;
  const { email, fullName } = request.data;

  try {
    const userProfile = {
      email: email || request.auth.token.email,
      fullName: fullName || '',
      credits: 0, // No free credits
      total_credits_purchased: 0,
      created_at: new Date(),
      updated_at: new Date()
    };

    await db.collection('users').doc(userId).set(userProfile);

    return {
      success: true,
      profile: { id: userId, ...userProfile }
    };
  } catch (error: any) {
    throw new HttpsError('internal', `Failed to create profile: ${error.message}`);
  }
});

export const getUserProfile = onCall(async (request) => {
  if (!request.auth) {
    throw new HttpsError('unauthenticated', 'Must be authenticated');
  }

  const userId = request.auth.uid;

  try {
    const userDoc = await db.collection('users').doc(userId).get();

    if (!userDoc.exists) {
      const newProfile = {
        email: request.auth.token.email || '',
        fullName: '',
        credits: 0,
        total_credits_purchased: 0,
        created_at: new Date(),
        updated_at: new Date()
      };

      await db.collection('users').doc(userId).set(newProfile);

      return {
        success: true,
        profile: { id: userId, ...newProfile }
      };
    }

    const userData = userDoc.data();
    return {
      success: true,
      profile: { id: userId, ...userData }
    };
  } catch (error: any) {
    throw new HttpsError('internal', `Failed to get profile: ${error.message}`);
  }
});

export const getUserArticles = onCall(async (request) => {
  if (!request.auth) {
    throw new HttpsError('unauthenticated', 'Must be authenticated');
  }

  const userId = request.auth.uid;
  const { limit = 50, offset = 0 } = request.data;

  try {
    let query = db.collection('articles')
      .where('userId', '==', userId)
      .orderBy('createdAt', 'desc')
      .limit(limit);

    if (offset > 0) {
      const offsetSnapshot = await db.collection('articles')
        .where('userId', '==', userId)
        .orderBy('createdAt', 'desc')
        .limit(offset)
        .get();

      if (!offsetSnapshot.empty) {
        const lastDoc = offsetSnapshot.docs[offsetSnapshot.docs.length - 1];
        query = query.startAfter(lastDoc);
      }
    }

    const articlesSnapshot = await query.get();

    const articles = articlesSnapshot.docs.map(doc => {
      const data = doc.data();
      return {
        id: doc.id,
        ...data,
        createdAt: data.createdAt?.toDate?.() || new Date(data.createdAt || 0),
        updatedAt: data.updatedAt?.toDate?.() || new Date(data.updatedAt || 0)
      };
    });

    return { articles };
  } catch (error: any) {
    throw new HttpsError('internal', `Failed to fetch articles: ${error.message}`);
  }
});

// ============================================================================
// PAYMENT PROCESSING
// ============================================================================

const CREDIT_PACKAGES = [
  {
    id: 'plan_1',
    name: 'Plan 1',
    credits: 10,
    bonus_credits: 0,
    price: 500.00,
    stripe_price_id: 'price_1SKFIWG8EcNVoEpv5hCyzaRR',
    description: 'Perfect for small projects',
    features: ['10 Credits', 'Basic Support'],
    is_popular: false
  },
  {
    id: 'plan_2',
    name: 'Plan 2',
    credits: 20,
    bonus_credits: 2,
    price: 1000.00,
    stripe_price_id: 'price_1SKFK0G8EcNVoEpvVaWhtbRT',
    description: 'Great for growing businesses',
    features: ['20 Credits', '2 Bonus Credits', 'Priority Support'],
    is_popular: false
  },
  {
    id: 'plan_3',
    name: 'Plan 3',
    credits: 50,
    bonus_credits: 8,
    price: 2500.00,
    stripe_price_id: 'price_1SKFKgG8EcNVoEpvcQP6MS05',
    description: 'Most popular choice',
    features: ['50 Credits', '8 Bonus Credits', 'Premium Support', 'Advanced Features'],
    is_popular: true
  },
  {
    id: 'plan_4',
    name: 'Plan 4',
    credits: 100,
    bonus_credits: 20,
    price: 5000.00,
    stripe_price_id: 'price_1SKFLGG8EcNVoEpvSoGH6SPP',
    description: 'Enterprise solution',
    features: ['100 Credits', '20 Bonus Credits', 'Dedicated Support', 'All Features', 'API Access'],
    is_popular: false
  }
];

// Expose credit packages with CORS support for custom domain
export const getCreditPackages = onRequest({
  invoker: 'public'
}, async (req, res) => {
  // Simplified CORS headers - allow all origins
  const corsHeaders = {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS"
  };

  // Set CORS headers
  Object.entries(corsHeaders).forEach(([key, value]) => {
    res.set(key, value);
  });

  // Handle preflight requests
  if (req.method === 'OPTIONS') {
    res.status(204).send('');
    return;
  }

  try {
    res.status(200).json({ packages: CREDIT_PACKAGES });
  } catch (error: any) {
    res.status(500).json({ error: `Failed to fetch credit packages: ${error.message}` });
  }
});

export const createStripeCheckout = onCall(
  {
    secrets: ['STRIPE_SECRET_KEY'],
    maxInstances: 10
  },
  async (request) => {
    if (!request.auth) {
      throw new HttpsError('unauthenticated', 'Must be authenticated');
    }

    const { priceId } = request.data;
    const userId = request.auth.uid;

    const selectedPackage = CREDIT_PACKAGES.find(pkg => pkg.stripe_price_id === priceId);
    if (!selectedPackage) {
      throw new HttpsError('invalid-argument', 'Invalid price ID');
    }

    try {
      const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY);

      // Determine base URL from request origin with safe fallback
      const originHeader = (request.rawRequest?.headers?.origin as string) || '';
      const allowedOrigins = new Set([
        'https://amropilot.com',
        'https://test.amropilot.com',
        'https://amropilot-ai.web.app',
        'https://amropilot-ai.firebaseapp.com',
        'http://localhost:5173',
        'http://localhost:3000'
      ]);
      const baseUrl = allowedOrigins.has(originHeader) ? originHeader : 'https://amropilot.com';

      const session = await stripe.checkout.sessions.create({
        customer_email: request.auth.token.email,
        payment_method_types: ['card'],
        line_items: [
          {
            price_data: {
              currency: 'gbp',
              product_data: {
                name: selectedPackage.name,
                description: `${selectedPackage.credits}${selectedPackage.bonus_credits ? ` + ${selectedPackage.bonus_credits} bonus` : ''} credits for AMRO Pilot AI`
              },
              unit_amount: Math.round(selectedPackage.price * 100)
            },
            quantity: 1
          }
        ],
        mode: 'payment',
        success_url: `${baseUrl}/dashboard?session_id={CHECKOUT_SESSION_ID}`,
        cancel_url: `${baseUrl}/dashboard`,
        metadata: {
          userId,
          credits: (selectedPackage.credits + (selectedPackage.bonus_credits || 0)).toString(),
          baseCredits: selectedPackage.credits.toString(),
          bonusCredits: (selectedPackage.bonus_credits || 0).toString(),
          packageId: selectedPackage.id
        }
      });

      return {
        success: true,
        sessionId: session.id,
        url: session.url
      };

    } catch (error: any) {
      throw new HttpsError('internal', `Failed to create checkout session: ${error.message}`);
    }
  }
);

export const getTransactionBySession = onCall(async (request) => {
  if (!request.auth) {
    throw new HttpsError('unauthenticated', 'Must be authenticated');
  }

  const { sessionId } = request.data;
  const userId = request.auth.uid;

  try {
    const transactionSnapshot = await db.collection('transactions')
      .where('userId', '==', userId)
      .where('sessionId', '==', sessionId)
      .limit(1)
      .get();

    if (transactionSnapshot.empty) {
      return {
        success: false,
        message: 'Transaction not found'
      };
    }

    const transaction = transactionSnapshot.docs[0].data();

    return {
      success: true,
      transaction: {
        ...transaction,
        createdAt: transaction.createdAt?.toDate?.() || null,
        updatedAt: transaction.updatedAt?.toDate?.() || null
      }
    };
  } catch (error: any) {
    throw new HttpsError('internal', `Failed to fetch transaction: ${error.message}`);
  }
});

// Stripe webhook for payment processing
export const stripeWebhook = onRequest(
  {
    secrets: ['STRIPE_SECRET_KEY', 'STRIPE_WEBHOOK_SECRET']
  },
  async (req, res) => {
    const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY);
    const sig = req.headers['stripe-signature'] as string;

    let event;
    try {
      event = stripe.webhooks.constructEvent(req.body, sig, process.env.STRIPE_WEBHOOK_SECRET);
    } catch (err: any) {
      console.error('Webhook signature verification failed:', err.message);
      res.status(400).send(`Webhook Error: ${err.message}`);
      return;
    }

    if (event.type === 'checkout.session.completed') {
      const session = event.data.object;
      const { userId, credits, packageId } = session.metadata;

      if (userId && credits) {
        try {
          await db.runTransaction(async (transaction) => {
            const userRef = db.collection('users').doc(userId);
            const userDoc = await transaction.get(userRef);

            if (userDoc.exists) {
              const userData = userDoc.data();
              const currentCredits = userData?.credits || 0;
              const totalPurchased = userData?.total_credits_purchased || 0;

              transaction.update(userRef, {
                credits: currentCredits + parseInt(credits),
                total_credits_purchased: totalPurchased + parseInt(credits),
                updated_at: new Date()
              });

              transaction.create(db.collection('transactions').doc(), {
                userId,
                sessionId: session.id,
                creditsAmount: parseInt(credits),
                baseCredits: parseInt(session.metadata.baseCredits || credits),
                bonusCredits: parseInt(session.metadata.bonusCredits || '0'),
                packageName: packageId,
                status: 'completed',
                createdAt: new Date(),
                updatedAt: new Date()
              });
            }
          });

          console.log(`✅ Credits added: ${credits} for user ${userId}`);
        } catch (error) {
          console.error('Error processing payment:', error);
        }
      }
    }

    res.json({ received: true });
  }
);

// ============================================================================
// PDF GENERATION
// ============================================================================

export const generateArticlePDF = onCall(
  {
    timeoutSeconds: 300,
    memory: '1GiB',
    cpu: 1.0,
    maxInstances: 2,
  },
  async (request) => {
    if (!request.auth) {
      throw new HttpsError('unauthenticated', 'Must be authenticated');
    }

    const { articleId, articleData } = request.data;
    const userId = request.auth.uid;

    try {
      let article;

      if (articleData) {
        article = articleData;
      } else if (articleId) {
        const articleDoc = await db.collection('articles').doc(articleId).get();
        if (!articleDoc.exists || articleDoc.data()?.userId !== userId) {
          throw new HttpsError('permission-denied', 'Article not found or access denied');
        }
        article = { id: articleDoc.id, ...articleDoc.data() };
      } else {
        throw new HttpsError('invalid-argument', 'Either articleId or articleData must be provided');
      }

      console.log(`📄 Generating PDF for article: ${article.title}`);

      const browser = await puppeteer.launch({
        headless: true,
        args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage']
      });

      const page = await browser.newPage();

      const htmlContent = generatePDFHTML(article);
      await page.setContent(htmlContent, { waitUntil: 'networkidle0' });

      const pdfBuffer = await page.pdf({
        format: 'A4',
        printBackground: true,
        margin: {
          top: '1in',
          right: '1in',
          bottom: '1in',
          left: '1in'
        }
      });

      await browser.close();

      const timestamp = Date.now();
      const filename = `${article.title?.replace(/[^a-z0-9]/gi, "_") || 'article'}_${timestamp}.pdf`;
      const filePath = `pdfs/${userId}/${filename}`;

      const bucket = storage.bucket();
      const file = bucket.file(filePath);

      await file.save(pdfBuffer, {
        metadata: {
          contentType: 'application/pdf',
          metadata: {
            userId,
            articleId: articleId || 'direct',
            articleTitle: article.title,
            generated: new Date().toISOString()
          }
        }
      });

      const expiryDate = new Date();
      expiryDate.setHours(expiryDate.getHours() + 2);

      const [signedUrl] = await file.getSignedUrl({
        action: 'read',
        expires: expiryDate
      });

      await db.collection('articlePDFs').add({
        userId,
        articleId: articleId || null,
        filename,
        filePath,
        downloadUrl: signedUrl,
        expiresAt: expiryDate,
        articleTitle: article.title,
        articleKeyword: article.keyword,
        createdAt: new Date()
      });

      console.log(`✅ PDF generated successfully: ${filename}`);

      return {
        success: true,
        downloadUrl: signedUrl,
        filename,
        expiresAt: expiryDate,
        message: 'PDF generated successfully with complete article content and images!'
      };

    } catch (error: any) {
      console.error('PDF generation error:', error);
      throw new HttpsError('internal', `Failed to generate PDF: ${error.message}`);
    }
  }
);

// Helper function to generate PDF HTML
function generatePDFHTML(article: any): string {
  const currentDate = new Date().toLocaleDateString();

  let content = article.content || '';

  // Insert featured image if available
  if (article.featuredImage?.url) {
    const imageHtml = `<div class="featured-image">
      <img src="${article.featuredImage.url}" alt="${article.featuredImage.alt || 'Featured image'}" style="width: 100%; max-width: 600px; height: auto; margin: 20px 0;">
    </div>`;
    content = imageHtml + content;
  }

  // Insert inline images if available
  if (article.inlineImages && Array.isArray(article.inlineImages)) {
    article.inlineImages.forEach((img: any, index: number) => {
      const imageHtml = `<div class="inline-image">
        <img src="${img.url}" alt="${img.alt || `Inline image ${index + 1}`}" style="width: 100%; max-width: 400px; height: auto; margin: 15px 0;">
      </div>`;

      const sections = content.split('\n## ');
      if (sections.length > index + 2) {
        sections[index + 2] = imageHtml + '\n## ' + sections[index + 2];
        content = sections.join('\n## ');
      }
    });
  }

  return `
    <!DOCTYPE html>
    <html>
    <head>
        <meta charset="utf-8">
        <title>${article.title || 'Article'}</title>
        <style>
            body {
                font-family: 'Georgia', serif;
                line-height: 1.6;
                color: #333;
                max-width: 800px;
                margin: 0 auto;
                padding: 20px;
                background: white;
            }
            .header {
                text-align: center;
                border-bottom: 2px solid #007acc;
                padding-bottom: 20px;
                margin-bottom: 30px;
            }
            .title {
                font-size: 28px;
                font-weight: bold;
                color: #007acc;
                margin-bottom: 10px;
                line-height: 1.2;
            }
            .meta {
                color: #666;
                font-size: 14px;
                margin-bottom: 20px;
            }
            .content {
                font-size: 16px;
                text-align: justify;
            }
            h1 {
                color: #007acc;
                font-size: 24px;
                margin-top: 30px;
                margin-bottom: 15px;
                border-bottom: 1px solid #ddd;
                padding-bottom: 5px;
            }
            h2 {
                color: #333;
                font-size: 20px;
                margin-top: 25px;
                margin-bottom: 12px;
            }
            h3 {
                color: #555;
                font-size: 18px;
                margin-top: 20px;
                margin-bottom: 10px;
            }
            h4 {
                color: #666;
                font-size: 16px;
                margin-top: 15px;
                margin-bottom: 8px;
            }
            p {
                margin-bottom: 15px;
            }
            ul, ol {
                margin-bottom: 15px;
                padding-left: 30px;
            }
            li {
                margin-bottom: 5px;
            }
            blockquote {
                border-left: 4px solid #007acc;
                padding-left: 20px;
                margin: 20px 0;
                font-style: italic;
                color: #555;
                background: #f9f9f9;
                padding: 15px 20px;
            }
            .featured-image, .inline-image {
                text-align: center;
                margin: 20px 0;
            }
            .featured-image img, .inline-image img {
                border: 1px solid #ddd;
                border-radius: 5px;
                box-shadow: 0 2px 5px rgba(0,0,0,0.1);
            }
            .footer {
                margin-top: 40px;
                padding-top: 20px;
                border-top: 1px solid #ddd;
                text-align: center;
                color: #666;
                font-size: 12px;
            }
            a {
                color: #007acc;
                text-decoration: none;
            }
            a:hover {
                text-decoration: underline;
            }
            code {
                background: #f4f4f4;
                padding: 2px 4px;
                border-radius: 3px;
                font-family: 'Courier New', monospace;
            }
            pre {
                background: #f4f4f4;
                padding: 15px;
                border-radius: 5px;
                overflow-x: auto;
                border-left: 4px solid #007acc;
            }
            table {
                width: 100%;
                border-collapse: collapse;
                margin: 20px 0;
            }
            th, td {
                border: 1px solid #ddd;
                padding: 8px;
                text-align: left;
            }
            th {
                background-color: #f2f2f2;
                font-weight: bold;
            }
        </style>
    </head>
    <body>
        <div class="header">
            <div class="title">${article.title || 'Article'}</div>
            <div class="meta">
                Generated by AMRO Pilot AI | ${currentDate}
                ${article.keyword ? ` | Keyword: ${article.keyword}` : ''}
                ${article.wordCount ? ` | ${article.wordCount.toLocaleString()} words` : ''}
            </div>
        </div>

        <div class="content">
            ${convertMarkdownToHTML(content)}
        </div>

        <div class="footer">
            <p>Generated with AMRO Pilot AI - Professional Article Generation Platform</p>
            <p>For more information, visit: https://amropilot-ai.web.app</p>
        </div>
    </body>
    </html>
  `;
}

// Helper function to convert markdown to HTML
function convertMarkdownToHTML(markdown: string): string {
  if (!markdown) return '';

  return markdown
    // Headers
    .replace(/^### (.*$)/gim, '<h3>$1</h3>')
    .replace(/^## (.*$)/gim, '<h2>$1</h2>')
    .replace(/^# (.*$)/gim, '<h1>$1</h1>')

    // Bold and italic
    .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
    .replace(/\*(.*?)\*/g, '<em>$1</em>')

    // Links
    .replace(/\[([^\]]+)\]\(([^\)]+)\)/g, '<a href="$2">$1</a>')

    // Lists
    .replace(/^\* (.+)$/gim, '<li>$1</li>')
    .replace(/(<li>.*<\/li>)/g, '<ul>$1</ul>')
    .replace(/^\d+\. (.+)$/gim, '<li>$1</li>')

    // Line breaks and paragraphs
    .replace(/\n\n/g, '</p><p>')
    .replace(/^/, '<p>')
    .replace(/$/, '</p>')

    // Code blocks
    .replace(/```([\s\S]*?)```/g, '<pre><code>$1</code></pre>')
    .replace(/`([^`]+)`/g, '<code>$1</code>')

    // Blockquotes
    .replace(/^> (.+)$/gim, '<blockquote>$1</blockquote>');
}

// ============================================================================
// IMAGE PROXY FOR CORS
// ============================================================================

// ENHANCED IMAGE PROXY v2.0 - CORS-ENABLED PDF IMAGE SERVING - DEPLOYED 2024
export const imageProxy = onRequest(
  {
    timeoutSeconds: 60,
    memory: '512MiB',
    cpu: 0.5,
    invoker: 'public'
  },
  async (req, res) => {
    const allowedOrigins = [
      'https://amropilot-ai.web.app',
      'https://amropilot-ai.firebaseapp.com',
      'https://amropilot.com',
      'https://test.amropilot.com',
      'http://test.amropilot.com',
      'http://localhost:5173',
      'http://localhost:3000'
    ];

    const origin = req.headers.origin;
    if (origin && allowedOrigins.includes(origin)) {
      res.set('Access-Control-Allow-Origin', origin);
    }

    res.set('Access-Control-Allow-Methods', 'GET, OPTIONS');
    res.set('Access-Control-Allow-Headers', 'Content-Type');
    res.set('Access-Control-Max-Age', '3600');

    if (req.method === 'OPTIONS') {
      res.status(204).send('');
      return;
    }

    console.log(`📡 imageProxy called: ${req.method} ${req.url}`);

    const { file } = req.query;

    if (!file || typeof file !== 'string') {
      res.status(400).send('File parameter is required');
      return;
    }

    try {
      const bucket = storage.bucket('amropilot-ai.firebasestorage.app');
      const fileRef = bucket.file(file);

      const [exists] = await fileRef.exists();
      if (!exists) {
        console.error(`File not found: ${file}`);
        res.status(404).send('File not found');
        return;
      }

      const [metadata] = await fileRef.getMetadata();
      const contentType = metadata.contentType || 'application/octet-stream';

      res.set('Content-Type', contentType);
      res.set('Cache-Control', 'public, max-age=31536000');

      const stream = fileRef.createReadStream();
      stream.on('error', (error) => {
        console.error('Stream error:', error);
        res.status(500).send('Error reading file');
      });

      stream.pipe(res);

    } catch (error) {
      console.error('ImageProxy error:', error);
      res.status(500).send('Internal server error');
    }
  }
);

// ============================================================================
// AUTO-DELETE EXPIRED ARTICLES - Runs every hour
// ============================================================================
import { onSchedule } from 'firebase-functions/v2/scheduler';

export const cleanupExpiredArticles = onSchedule(
  {
    schedule: 'every 1 hours', // Run every hour
    timeZone: 'UTC',
  },
  async (event) => {
    console.log('🗑️ Starting cleanup of expired articles...');

    try {
      const now = new Date();

      // Find all articles that have expired
      const expiredArticlesQuery = await db.collection('articles')
        .where('expiresAt', '<=', now)
        .where('autoDeleteScheduled', '==', true)
        .limit(100) // Process 100 at a time
        .get();

      if (expiredArticlesQuery.empty) {
        console.log('✅ No expired articles to delete');
        return;
      }

      console.log(`🗑️ Found ${expiredArticlesQuery.docs.length} expired articles`);

      // Delete articles and their PDFs
      const batch = db.batch();
      const storageDeletePromises = [];

      for (const doc of expiredArticlesQuery.docs) {
        const articleData = doc.data();

        // Delete from Firestore
        batch.delete(doc.ref);

        // Delete PDF from Storage if path exists
        if (articleData.pdfPath) {
          try {
            const bucket = storage.bucket('amropilot-ai.firebasestorage.app');
            const file = bucket.file(articleData.pdfPath);
            storageDeletePromises.push(
              file.delete().catch((err: any) => {
                console.warn(`⚠️ Could not delete PDF ${articleData.pdfPath}:`, err.message);
              })
            );
          } catch (error) {
            console.warn(`⚠️ Error deleting PDF for article ${doc.id}:`, error);
          }
        }

        console.log(`🗑️ Scheduled deletion: ${articleData.title} (ID: ${doc.id})`);
      }

      // Execute batch delete
      await batch.commit();

      // Wait for all storage deletions
      await Promise.all(storageDeletePromises);

      console.log(`✅ Successfully deleted ${expiredArticlesQuery.docs.length} expired articles and their PDFs`);
    } catch (error: any) {
      console.error('❌ Error during cleanup:', error);
      throw error;
    }
  }
);