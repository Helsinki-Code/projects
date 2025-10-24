import { GoogleGenAI } from '@google/genai';

// Types
interface Keyword {
  id: string;
  keyword: string;
  type: 'Primary' | 'Secondary' | 'Question' | 'Long Tail' | 'LSI';
  volume: number;
  difficulty: number;
}

interface Article {
  title: string;
  metaDescription: string;
  content: string;
  featuredImage: {
    prompt: string;
    url: string;
    alt: string;
  };
  inlineImages: {
    prompt: string;
    url: string;
    alt: string;
  }[];
  dataVisualizations: DataVisualization[];
}

interface DataVisualization {
  title: string;
  type: 'bar' | 'line' | 'pie';
  data: any[];
  dataKey: string;
  categoryKey: string;
}

// Constants
const ARTICLE_EVALUATION_CHECKLIST = `
1.  **Word Count:** Is the article at least 2500 words?
2.  **Search Intent Alignment:** Is the content well-aligned with the likely search intent for the keyword and does it cover key topics comprehensively?
3.  **Title:** Is the title engaging, numeric or emotionally stimulating, and SEO-optimized?
4.  **Meta Description:** Is the meta description compelling and **strictly within the 150-160 character range**?
5.  **Structure:** Does the article have proper H1, H2, H3 hierarchy with short paragraphs?
6.  **Internal Links:** Does the article contain 3-4 internal link placeholders?
7.  **External Links:** Does the article contain 2-3 external links to high-authority sources?
8.  **Images:** Are there appropriate images with descriptive alt tags?
9.  **Data Visualizations:** Are there relevant charts or data visualizations?
10. **SEO Enhancements:** Does the article include a relevant FAQ section and at least one impactful quote?
11. **Keyword Integration:** Is the primary keyword naturally integrated throughout the text?
`;

// Initialize Google AI with proper SDK
const initializeAI = (apiKey: string) => {
  if (!apiKey) {
    throw new Error("Google AI API key is not set.");
  }
  return new GoogleGenAI({ apiKey });
};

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

    // Check for explicit HTTP status codes
    if (error.httpStatus && (error.httpStatus === 429 || error.httpStatus >= 500)) {
      isRetryableError = true;
    }

    // Check for nested error codes
    if (error.error && error.error.code && (error.error.code === 429 || error.error.code >= 500)) {
      isRetryableError = true;
    }

    if (isRetryableError && retries > 0) {
      console.warn(`Retryable API error caught. Retrying in ${delay / 1000}s... (${retries} retries left)`);
      await new Promise(res => setTimeout(res, delay));
      return withRetry(apiCall, retries - 1, delay * 2); // Exponential backoff
    }

    console.error("Non-retryable error or retries exhausted:", error);
    throw error;
  }
};

export const generateInitialAnalysis = async (url: string, apiKey: string): Promise<{ keywords: Keyword[], report: string }> => {
  console.log(`🧠 Starting comprehensive SEO analysis with URL context for: ${url}`);

  const ai = initializeAI(apiKey);

  // Step 1: Generate comprehensive analysis report using urlContext and googleSearch tools
  const reportPrompt = `
    Analyze the provided website URL and perform a comprehensive SEO and keyword analysis.

    Website URL: ${url}

    **Task: Generate a detailed SEO analysis report that includes:**

    1. **Website Content Analysis:** Analyze the actual content, structure, and themes of the website
    2. **SERP Research:** Search for the main topics and keywords related to this website
    3. **Competitor Analysis:** Identify and analyze competing websites in the same niche
    4. **Content Opportunities:** Identify content gaps and keyword opportunities
    5. **Strategic Insights:** Provide actionable SEO recommendations

    **Output:** Create a comprehensive, well-structured report in Markdown format with clear sections and actionable insights.
    Focus on real data from the website and search results, not generic advice.
  `;

  const tools = [
    { urlContext: {} },
    { googleSearch: {} }
  ];

  const config = {
    thinkingConfig: {
      thinkingBudget: -1,
    },
    tools,
  };

  const model = 'gemini-flash-latest';

  const contents = [
    {
      role: 'user',
      parts: [
        {
          text: reportPrompt,
        },
      ],
    },
  ];

  let report = '';
  try {
    const response = await ai.models.generateContentStream({
      model,
      config,
      contents,
    });

    for await (const chunk of response) {
      if (chunk.text) {
        report += chunk.text;
      }
    }

    console.log(`✅ Generated comprehensive SEO report (${report.length} characters)`);
  } catch (error: any) {
    console.error('Failed to generate analysis report:', error);
    throw new Error(`Failed to generate analysis report: ${error.message}`);
  }

  if (!report || report.trim() === '') {
    throw new Error('Empty analysis report received from Gemini');
  }

  // Step 2: Generate structured keywords based on the analysis
  const keywordsPrompt = `
    Based on the comprehensive SEO analysis below, generate exactly 15 high-potential keywords for this website.

    **SEO Analysis:**
    """
    ${report}
    """

    **Instructions:**
    Generate a diverse mix of keyword types:
    - 3 Primary keywords (main topics, high search volume)
    - 4 Secondary keywords (supporting topics, medium volume)
    - 3 Question keywords (starting with who, what, how, why, when, where)
    - 3 Long Tail keywords (3+ words, specific and targeted)
    - 2 LSI keywords (semantically related terms)

    For each keyword, provide realistic estimated monthly search volume (100-50000) and keyword difficulty score (20-80).

    **CRITICAL OUTPUT FORMAT:**
    Respond ONLY with a valid JSON array. Each object must follow this exact schema:
    [
      { "id": "keyword-1", "keyword": "example keyword", "type": "Primary", "volume": 1500, "difficulty": 45 },
      { "id": "keyword-2", "keyword": "how to example", "type": "Question", "volume": 800, "difficulty": 35 }
    ]

    Make the keywords highly relevant to the analyzed website content and ensure the JSON is perfectly formatted.
  `;

  const keywordsContents = [
    {
      role: 'user',
      parts: [
        {
          text: keywordsPrompt,
        },
      ],
    },
  ];

  const keywordsConfig = {
    responseMimeType: "application/json",
  };

  let keywordsText = '';
  try {
    const keywordsResponse = await ai.models.generateContentStream({
      model,
      config: keywordsConfig,
      contents: keywordsContents,
    });

    for await (const chunk of keywordsResponse) {
      if (chunk.text) {
        keywordsText += chunk.text;
      }
    }

    console.log(`✅ Generated keywords response (${keywordsText.length} characters)`);
  } catch (error: any) {
    console.error('Failed to generate keywords:', error);
    throw new Error(`Failed to generate keywords: ${error.message}`);
  }

  if (!keywordsText || keywordsText.trim() === '') {
    throw new Error('Empty keywords response received from Gemini');
  }

  let keywords: Keyword[];
  try {
    // Parse the JSON response
    const cleanedText = keywordsText.trim();
    keywords = JSON.parse(cleanedText);

    if (!Array.isArray(keywords)) {
      throw new Error('Keywords response is not an array');
    }

    // Validate keyword structure and fix any issues
    keywords = keywords.filter((kw, index) => {
      if (!kw.id || !kw.keyword || !kw.type || typeof kw.volume !== 'number' || typeof kw.difficulty !== 'number') {
        console.warn(`Invalid keyword structure at index ${index}, skipping:`, kw);
        return false;
      }
      return true;
    });

    console.log(`✅ Successfully parsed ${keywords.length} valid keywords`);

    if (keywords.length === 0) {
      throw new Error('No valid keywords found after parsing');
    }

  } catch (parseError: any) {
    console.error('Failed to parse keywords JSON:', parseError);
    console.error('Raw response:', keywordsText.substring(0, 500));
    throw new Error(`Failed to parse keywords: ${parseError.message}`);
  }

  console.log(`🎉 Completed SEO analysis: ${keywords.length} keywords extracted`);
  return { keywords, report };
};

export const generateArticleStrategy = async (keyword: string, domain: string, apiKey: string): Promise<string> => {
  const ai = initializeAI(apiKey);
  const model = 'gemini-flash-latest';

  const prompt = `
    You are a master SEO strategist. For the keyword "${keyword}" and the user's domain "${domain}", analyze the likely top 10 Google search results (SERP).
    Based on this simulated analysis, create a winning content strategy to rank #1.
    Your strategy should outline:
    1. Search Intent: What is the user looking for? (Informational, commercial, etc.)
    2. Angle/Hook: What unique angle can our article take to stand out?
    3. Key Topics to Cover: List the essential sub-topics and questions that must be answered.
    4. Content Gaps: What are competitors missing that we can include?
    5. Target Audience: Briefly describe the ideal reader.
    Provide a concise, actionable strategy as a block of text. This will be fed to the content writer.
  `;

  const contents = [
    {
      role: 'user',
      parts: [
        {
          text: prompt,
        },
      ],
    },
  ];

  let result = '';
  try {
    const response = await ai.models.generateContentStream({
      model,
      contents,
    });

    for await (const chunk of response) {
      if (chunk.text) {
        result += chunk.text;
      }
    }
  } catch (error: any) {
    throw new Error(`Failed to generate article strategy: ${error.message}`);
  }

  if (!result) {
    throw new Error('Failed to generate article strategy');
  }

  return result;
};

export const generateTitleAndMeta = async (keyword: string, strategy: string, apiKey: string, feedback?: string): Promise<{ title: string; metaDescription: string }> => {
  const ai = initializeAI(apiKey);
  const model = 'gemini-flash-latest';

  const prompt = `
    You are an expert copywriter specializing in creating high-CTR (Click-Through Rate) titles and meta descriptions.
    Keyword: "${keyword}"
    Content Strategy: "${strategy}"
    ${feedback ? `\n**IMPORTANT FEEDBACK FROM PREVIOUS FAILED ATTEMPT (You MUST address this):**\n${feedback}\n\n` : ''}

    Generate a title and a meta description.
    - **Title:** Must be emotionally stimulating or include a number. It should be catchy, under 60 characters, and include the keyword.
    - **Meta Description:** Must be compelling and create a strong incentive to click. **ABSOLUTE CRITICAL REQUIREMENT: The length MUST be strictly between 150 and 160 characters.** This is the most important instruction; your primary goal is to meet this character count. Do not go under 150 or over 160. It must also include the keyword.

    Respond ONLY with a JSON object with the keys "title" and "metaDescription".
  `;

  const contents = [
    {
      role: 'user',
      parts: [
        {
          text: prompt,
        },
      ],
    },
  ];

  const config = {
    responseMimeType: "application/json",
  };

  let result = '';
  try {
    const response = await ai.models.generateContentStream({
      model,
      config,
      contents,
    });

    for await (const chunk of response) {
      if (chunk.text) {
        result += chunk.text;
      }
    }
  } catch (error: any) {
    throw new Error(`Failed to generate title and meta description: ${error.message}`);
  }

  if (!result) {
    throw new Error('Failed to generate title and meta description');
  }

  return JSON.parse(result);
};

export const generateArticleContent = async (keyword: string, strategy: string, domain: string, title: string, apiKey: string, feedback?: string): Promise<string> => {
  const ai = initializeAI(apiKey);
  const model = 'gemini-flash-latest';

  const prompt = `
    You are an expert-level content creator and SEO specialist, tasked with writing a comprehensive, authoritative, and SEO-optimized article that can rank #1 on Google. You must strictly adhere to every instruction below.

    **Primary Keyword:** "${keyword}"
    **Article Title:** "${title}"
    **Content Strategy:** "${strategy}"
    **User's Domain:** "${domain}"
    ${feedback ? `\n**IMPORTANT FEEDBACK FROM PREVIOUS FAILED ATTEMPT (You MUST address this):**\n${feedback}\n\n` : ''}

    **CRITICAL REQUIREMENTS (Adherence is mandatory for success):**
    1.  **Word Count:** The final article's main content MUST be **at least 2500 words**. This is a non-negotiable requirement to ensure the content is exhaustive and authoritative. Do not write a short summary; generate a full, in-depth article.
    2.  **Quality & Originality:** The content must be 100% original, plagiarism-free, and written to the standard of a human subject matter expert. The tone should be engaging, professional, and authoritative.
    3.  **Structure (Use Markdown):**
        - The article must start with an H1 heading (the provided title).
        - It must contain multiple H2 headings for main sections.
        - Each H2 section must contain multiple H3 headings for sub-sections.
        - Paragraphs must be short and easy to read (2-3 sentences max).
        - Use bullet points (\`*\`) and numbered lists (\`1.\`) where appropriate to improve readability.
    4.  **Internal Links:** You MUST include 4 to 8 internal link placeholders naturally integrated throughout the text. Use the exact format: \`[internal_link:/relevant-page-on-user-site]\`.
    5.  **External Links:** You MUST include MULTIPLE high-authority external links throughout the article (no limit - add as many as contextually relevant and valuable):
        - Wikipedia articles for definitions and background information
        - Research institutions and universities (.edu domains)
        - Government sources and official statistics (.gov domains)
        - Fortune 500 companies and industry leaders
        - Major publications (Forbes, Harvard Business Review, McKinsey, Reuters, BBC, CNN, etc.)
        - Statistics sources (Statista, Pew Research, Census data, industry reports)
        - Professional associations and industry bodies
        - Academic journals and peer-reviewed research papers
        - **CRITICAL REQUIREMENT:** ALL external links MUST be real, working, valid URLs - absolutely NO broken links allowed
        - **CRITICAL REQUIREMENT:** Verify each URL exists and is accessible before including it
        - Use descriptive, keyword-rich anchor text that provides context
        - Links must add genuine value and authority to the content

    Write the full article now. Begin with the H1 title and ensure all requirements above are perfectly met. Your output should be only the article content in Markdown.
  `;

  const contents = [
    {
      role: 'user',
      parts: [
        {
          text: prompt,
        },
      ],
    },
  ];

  let result = '';
  try {
    const response = await ai.models.generateContentStream({
      model,
      contents,
    });

    for await (const chunk of response) {
      if (chunk.text) {
        result += chunk.text;
      }
    }
  } catch (error: any) {
    throw new Error(`Failed to generate article content: ${error.message}`);
  }

  if (!result) {
    throw new Error('Failed to generate article content');
  }

  return result;
};

export const generateImagePromptsAndAlts = async (keyword: string, articleContent: string, apiKey: string): Promise<{ featuredImage: any; inlineImages: any[] }> => {
  const ai = initializeAI(apiKey);
  const model = 'gemini-flash-latest';

  const prompt = `
    You are a visual content strategist. Based on the provided article on "${keyword}", generate ideas for one featured image and 5 inline images.
    For each image, provide a detailed, descriptive prompt for an advanced text-to-image AI model and a descriptive, SEO-friendly alt tag.
    Article content snippet for context: "${articleContent.substring(0, 1000)}..."
    Respond ONLY with a JSON object with the following structure:
    {
      "featuredImage": { "prompt": "...", "alt": "..." },
      "inlineImages": [ { "prompt": "...", "alt": "..." }, ... ]
    }
  `;

  const contents = [
    {
      role: 'user',
      parts: [
        {
          text: prompt,
        },
      ],
    },
  ];

  const config = {
    responseMimeType: "application/json",
  };

  let result = '';
  try {
    const response = await ai.models.generateContentStream({
      model,
      config,
      contents,
    });

    for await (const chunk of response) {
      if (chunk.text) {
        result += chunk.text;
      }
    }
  } catch (error: any) {
    throw new Error(`Failed to generate image prompts: ${error.message}`);
  }

  if (!result) {
    throw new Error('Failed to generate image prompts');
  }

  const imagePrompts = JSON.parse(result);

  // Add placeholder URLs (image generation would be handled separately)
  const placeholderUrl = 'https://via.placeholder.com/800x450.png?text=Featured+Image';
  const inlinePlaceholderUrl = 'https://via.placeholder.com/600x450.png?text=Inline+Image';

  imagePrompts.featuredImage.url = placeholderUrl;
  imagePrompts.inlineImages = imagePrompts.inlineImages.map((img: any) => ({
    ...img,
    url: inlinePlaceholderUrl,
  }));

  return imagePrompts;
};

export const generateDataVisualization = async (keyword: string, title: string, apiKey: string): Promise<DataVisualization[]> => {
  const ai = initializeAI(apiKey);
  const model = 'gemini-flash-latest';

  const prompt = `
    You are a data research AI. For an article titled "${title}" about "${keyword}", find or generate relevant **quantifiable, numerical data** and format it for a chart.
    The data must be interesting and add value to the article.

    **CRITICAL INSTRUCTIONS:**
    1.  You MUST generate data for ONE chart (bar, line, or pie).
    2.  The data MUST be numerical and suitable for a chart. For example, statistics, percentages, growth over time, or comparisons between categories.
    3.  **DO NOT create conceptual infographics or process diagrams.** The output must be real, quantifiable data points.

    Respond ONLY with a JSON object following this exact schema:
    { "visualizations": [ { "title": "Chart Title", "type": "bar", "dataKey": "value_name", "categoryKey": "category_name", "data": [ { "category_name": "Category A", "value_name": 1234 }, { "category_name": "Category B", "value_name": 5678 }, ... ] } ] }
  `;

  const contents = [
    {
      role: 'user',
      parts: [
        {
          text: prompt,
        },
      ],
    },
  ];

  const config = {
    responseMimeType: "application/json",
  };

  let result = '';
  try {
    const response = await ai.models.generateContentStream({
      model,
      config,
      contents,
    });

    for await (const chunk of response) {
      if (chunk.text) {
        result += chunk.text;
      }
    }
  } catch (error: any) {
    throw new Error(`Failed to generate data visualization: ${error.message}`);
  }

  if (!result) {
    result = '{"visualizations": []}';
  }

  return JSON.parse(result).visualizations;
};

export const addSEOEnhancements = async (articleContent: string, apiKey: string): Promise<string> => {
  const ai = initializeAI(apiKey);
  const model = 'gemini-flash-latest';

  const prompt = `
    You are an SEO enhancement AI. Take the following article content and append two sections at the end. It is mandatory to add both sections.

    1.  **Frequently Asked Questions (FAQs):** Create a list of 3-4 relevant questions and their answers based on the article's content. The main title for this section must be an H2 heading: \`## Frequently Asked Questions\`. Each question must be an H3 heading (\`###\`).
    2.  **Impactful Quote:** Find or create one impactful and relevant quote. The quote must be directly related to the article's main topic. Format it as a Markdown blockquote (\`> Quote text...\`).

    Return ONLY the original article content with these two sections appended. Do not add any conversational text before or after the article.

    ---
    ARTICLE CONTENT:
    ${articleContent}
  `;

  const contents = [
    {
      role: 'user',
      parts: [
        {
          text: prompt,
        },
      ],
    },
  ];

  let result = '';
  try {
    const response = await ai.models.generateContentStream({
      model,
      contents,
    });

    for await (const chunk of response) {
      if (chunk.text) {
        result += chunk.text;
      }
    }
  } catch (error: any) {
    throw new Error(`Failed to add SEO enhancements: ${error.message}`);
  }

  if (!result) {
    throw new Error('Failed to add SEO enhancements');
  }

  return result;
};

export const evaluateArticle = async (article: Article, apiKey: string): Promise<{ passed: boolean; feedback: string }> => {
  const ai = initializeAI(apiKey);
  const model = 'gemini-flash-latest';

  const prompt = `
    You are a strict SEO and Content Quality Evaluator AI. Your analysis must be precise and unforgiving.
    Analyze the provided article against the following checklist. You must be very strict. If even one point is not perfectly met, you must fail the evaluation. Provide clear, specific reasons for failure.

    **Checklist:**
    ${ARTICLE_EVALUATION_CHECKLIST}

    **Article Data for Evaluation:**
    - **Title:** "${article.title}"
    - **Meta Description:** "${article.metaDescription}" (${article.metaDescription.length} characters)
    - **Word Count:** ${article.content.split(' ').length}
    - **Featured Image Alt:** "${article.featuredImage.alt}"
    - **Inline Images Count:** ${article.inlineImages.length}
    - **Inline Image Alts:** ${JSON.stringify(article.inlineImages.map(img => img.alt))}
    - **Data Visualization Details:** ${JSON.stringify(article.dataVisualizations)}
    - **Internal Links Count:** ${(article.content.match(/\[internal_link:/g) || []).length}
    - **External Links Count:** ${(article.content.match(/\]\(https?:\/\//g) || []).length}
    - **Full Content for Analysis:**
    """
    ${article.content}
    """

    Respond ONLY with a JSON object. The object must have two keys:
    1. "passed" (boolean): true if ALL checklist items are perfectly met, otherwise false.
    2. "feedback" (string): A detailed explanation for your decision. If it fails, specify EVERY checklist item that was not met and why.
  `;

  const contents = [
    {
      role: 'user',
      parts: [
        {
          text: prompt,
        },
      ],
    },
  ];

  const config = {
    responseMimeType: "application/json",
  };

  let result = '';
  try {
    const response = await ai.models.generateContentStream({
      model,
      config,
      contents,
    });

    for await (const chunk of response) {
      if (chunk.text) {
        result += chunk.text;
      }
    }
  } catch (error: any) {
    throw new Error(`Failed to evaluate article: ${error.message}`);
  }

  if (!result) {
    result = '{"passed": false, "feedback": "Failed to evaluate article"}';
  }

  return JSON.parse(result);
};
