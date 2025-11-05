import { GoogleGenerativeAI } from "@google/generative-ai";
import { GoogleGenAI } from "@google/genai";

export interface Article {
    title: string;
    htmlContent: string;
    sources: Array<{ uri: string; title: string }>;
}

export interface GenerationOptions {
    includeImages?: boolean;
    includeInternalLinks?: boolean;
    internalLinkUrl?: string;
    includeExternalLinks?: boolean;
}

interface InternalLinkData {
    url: string;
    title: string;
    description?: string;
}

// Get API key from environment - this is YOUR server-side API key
const getAPIKey = (): string => {
    const apiKey = import.meta.env.VITE_GEMINI_API_KEY;
    if (!apiKey) {
        throw new Error('Google AI API key not configured. Please contact support.');
    }
    return apiKey;
};

// Scrape internal links from the provided URL
const scrapeInternalLinks = async (baseUrl: string): Promise<InternalLinkData[]> => {
    try {
        console.log(`🔗 Scraping internal links from: ${baseUrl}`);

        // Use Gemini to analyze the webpage and extract internal links
        const apiKey = getAPIKey();
        const genAI = new GoogleGenerativeAI(apiKey);
        const model = genAI.getGenerativeModel({
            model: "gemini-2.0-flash-exp",
        });

        const prompt = `
            Analyze the website at ${baseUrl} and extract all important internal pages.

            Return a JSON array of internal links in this exact format:
            [
                {
                    "url": "full URL",
                    "title": "page title",
                    "description": "brief description of what the page is about"
                }
            ]

            Focus on:
            - Main navigation pages
            - Important content pages
            - Blog/article pages
            - Service/product pages
            - About/contact pages

            Extract 10-20 most relevant internal links.
            Return ONLY the JSON array, no other text or markdown.
        `;

        const result = await model.generateContent(prompt);
        const response = result.response;
        let text = response.text();

        // Clean up markdown code blocks if present
        text = text.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();

        const links: InternalLinkData[] = JSON.parse(text);
        console.log(`✅ Scraped ${links.length} internal links from ${baseUrl}`);
        return links;
    } catch (error) {
        console.error('Error scraping internal links:', error);
        // Return empty array if scraping fails - article generation will continue without internal links
        return [];
    }
};

// This function generates the main article content in HTML format, with search grounding.
const generateArticleContent = async (
    keyword: string,
    options: GenerationOptions,
    internalLinks: InternalLinkData[]
): Promise<{ htmlContent: string, sources: any[] }> => {
    const apiKey = getAPIKey();
    const genAI = new GoogleGenerativeAI(apiKey);
    const model = genAI.getGenerativeModel({
        model: "gemini-2.0-flash-exp",
        generationConfig: {
            temperature: 0.9,
            topP: 0.95,
            topK: 40,
            maxOutputTokens: 8192,
        }
    });

    // Build dynamic requirements based on options
    let imageRequirement = '';
    if (options.includeImages) {
        imageRequirement = `
        5.  **Image Placeholders:** Include 6-8 image placeholders:
            - Format: [IMAGE: Detailed description for AI image generator]
            - Place strategically throughout the article
            - Make descriptions vivid and specific for high-quality AI image generation
        `;
    } else {
        imageRequirement = `
        5.  **Images:** DO NOT include any image placeholders or references to images.
            - The user has specifically disabled images
            - Focus entirely on text content
        `;
    }

    let externalLinksRequirement = '';
    if (options.includeExternalLinks) {
        externalLinksRequirement = `
        6.  **External Links:** Include 8-12 high-authority external links:
            - Wikipedia, major publications, .gov, .edu sites
            - Format: <a href="URL" target="_blank" rel="noopener noreferrer">anchor text</a>
            - Use real, working URLs only
            - Naturally integrate links within the content
        `;
    } else {
        externalLinksRequirement = `
        6.  **External Links:** DO NOT include any external links.
            - The user has specifically disabled external links
            - Do not reference or link to any external websites
        `;
    }

    let internalLinksRequirement = '';
    if (options.includeInternalLinks && internalLinks.length > 0) {
        const linksList = internalLinks.map(link =>
            `   - ${link.title}: ${link.url} (${link.description || 'No description'})`
        ).join('\n');

        internalLinksRequirement = `
        7.  **Internal Links:** MUST include 4-6 contextual internal links from the following pages:
${linksList}

            - Format: <a href="URL">anchor text</a> (no target="_blank" for internal links)
            - Choose links that are contextually relevant to the content you're writing
            - Integrate them naturally within paragraphs
            - Use descriptive anchor text that matches the page title or topic
            - CRITICAL: You MUST use these exact URLs - do not modify or create new URLs
        `;
    } else if (options.includeInternalLinks) {
        internalLinksRequirement = `
        7.  **Internal Links:** Internal linking was requested but no links were available to scrape.
            - Continue without internal links
        `;
    } else {
        internalLinksRequirement = `
        7.  **Internal Links:** DO NOT include any internal links.
            - The user has specifically disabled internal links
        `;
    }

    const prompt = `
        You are a world-class expert SEO content writer and strategist.
        Your task is to write a comprehensive, engaging, and SEO-optimized article on the topic: "${keyword}".

        CRITICAL REQUIREMENTS - YOU MUST FOLLOW THESE EXACTLY:
        1.  **WORD COUNT:** MINIMUM 3500 WORDS - This is MANDATORY! The article MUST contain at least 3500 words of actual content.

        2.  **Structure:** The article must be structured with:
            - ONE <h1> tag for the main title
            - 8-12 <h2> tags for major sections
            - Multiple <h3> tags for subsections
            - Use <p>, <ul>, <ol>, and <li> tags for content
            - Each section should have 300-500 words

        3.  **Content Quality:**
            - Write in-depth, comprehensive content with specific examples
            - Include statistics, data, case studies, and expert insights
            - Professional, authoritative tone like Harvard Business Review
            - Provide actionable strategies and step-by-step guides

        4.  **USER PREFERENCES - FOLLOW STRICTLY:**
${imageRequirement}
${externalLinksRequirement}
${internalLinksRequirement}

        8.  **OUTPUT FORMAT - CRITICAL:**
            - Output ONLY raw HTML - NO markdown formatting
            - DO NOT wrap output in code blocks or markdown
            - DO NOT include any explanatory text
            - Start directly with <h1> and end with closing tag
            - Just pure HTML content, nothing else!

        IMPORTANT: The user has made specific choices about images, external links, and internal links.
        You MUST respect these choices. Do not include disabled features.
    `;

    const result = await model.generateContent(prompt);
    const response = result.response;
    let htmlContent = response.text();

    // Clean up any markdown code blocks if AI ignores instructions
    htmlContent = htmlContent.replace(/```html\n?/g, '').replace(/```\n?/g, '').trim();

    // Note: Google Search grounding is not available with API key authentication
    // Sources will be empty array for now
    const sources: any[] = [];

    return { htmlContent, sources };
};

// This function generates an image from a prompt using Gemini 2.5 Flash Image model
const generateImage = async (prompt: string): Promise<string> => {
    const apiKey = getAPIKey();

    const ai = new GoogleGenAI({
        apiKey: apiKey,
    });

    const config = {
        responseModalities: ['IMAGE'],
    };

    const model = 'gemini-2.5-flash-image';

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

    try {
        const response = await ai.models.generateContentStream({
            model,
            config,
            contents,
        });

        // Collect all chunks and extract the image data
        for await (const chunk of response) {
            if (!chunk.candidates || !chunk.candidates[0].content || !chunk.candidates[0].content.parts) {
                continue;
            }

            if (chunk.candidates?.[0]?.content?.parts?.[0]?.inlineData) {
                const inlineData = chunk.candidates[0].content.parts[0].inlineData;
                // Return the base64 encoded image data
                return inlineData.data || '';
            }
        }

        throw new Error('No image data generated');
    } catch (error) {
        console.error('Image generation error:', error);
        throw error;
    }
};

// This function edits an existing image based on a text prompt using Gemini 2.5 Flash Image
export const editImage = async (base64ImageData: string, mimeType: string, prompt: string): Promise<string> => {
    const apiKey = getAPIKey();

    const ai = new GoogleGenAI({
        apiKey: apiKey,
    });

    const config = {
        responseModalities: ['IMAGE'],
    };

    const model = 'gemini-2.5-flash-image';

    const contents = [
        {
            role: 'user',
            parts: [
                {
                    inlineData: {
                        data: base64ImageData,
                        mimeType: mimeType,
                    },
                },
                {
                    text: prompt,
                },
            ],
        },
    ];

    try {
        const response = await ai.models.generateContentStream({
            model,
            config,
            contents,
        });

        // Collect all chunks and extract the edited image data
        for await (const chunk of response) {
            if (!chunk.candidates || !chunk.candidates[0].content || !chunk.candidates[0].content.parts) {
                continue;
            }

            if (chunk.candidates?.[0]?.content?.parts?.[0]?.inlineData) {
                const inlineData = chunk.candidates[0].content.parts[0].inlineData;
                // Return the base64 encoded edited image data
                return inlineData.data || '';
            }
        }

        throw new Error('No edited image data generated');
    } catch (error) {
        console.error('Image editing error:', error);
        throw error;
    }
}

// This is the main orchestrator function.
export const generateFullArticle = async (
    keyword: string,
    updateStatus: (status: string, progress?: number) => void,
    options: GenerationOptions = {
        includeImages: true,
        includeInternalLinks: false,
        includeExternalLinks: true
    }
): Promise<Article> => {
    // Step 1: Scrape internal links if enabled (10% progress)
    let internalLinks: InternalLinkData[] = [];
    if (options.includeInternalLinks && options.internalLinkUrl) {
        updateStatus('Scraping internal links from your website...', 5);
        internalLinks = await scrapeInternalLinks(options.internalLinkUrl);
        if (internalLinks.length > 0) {
            updateStatus(`Found ${internalLinks.length} internal links`, 10);
        } else {
            updateStatus('No internal links found, continuing without them', 10);
        }
    }

    // Step 2: Generate article content (30% progress)
    updateStatus('Drafting article with AI... (This may take a few minutes)', 15);
    const { htmlContent: rawHtmlContent, sources } = await generateArticleContent(keyword, options, internalLinks);
    updateStatus('Article content generated', 30);

    // Step 3: Process images if enabled (30-80% progress)
    let processedHtmlContent = rawHtmlContent;

    if (options.includeImages) {
        updateStatus('Parsing content and finding image prompts...', 35);
        const imagePrompts: string[] = [];
        const placeholderRegex = /\[IMAGE: (.*?)\]/g;

        rawHtmlContent.replace(placeholderRegex, (match, p1) => {
            imagePrompts.push(p1);
            return match;
        });

        if (imagePrompts.length === 0) {
            console.warn('No image placeholders found despite images being enabled');
            updateStatus('No image placeholders found, continuing...', 40);
        } else {
            const imageProgressRange = 45; // 35% to 80% for images
            for (let i = 0; i < imagePrompts.length; i++) {
                const prompt = imagePrompts[i];
                const imageProgress = 35 + ((i / imagePrompts.length) * imageProgressRange);
                updateStatus(`Generating AI image ${i + 1} of ${imagePrompts.length}: "${prompt.substring(0, 50)}..."`, Math.round(imageProgress));

                const base64Image = await generateImage(prompt);
                const imageUrl = `data:image/jpeg;base64,${base64Image}`;
                // Add a unique ID to each image for editing purposes
                const imageTag = `<img id="article-image-${i}" src="${imageUrl}" alt="${prompt.replace(/"/g, '&quot;')}" class="my-6 rounded-lg shadow-lg mx-auto cursor-pointer hover:ring-4 hover:ring-brand-primary transition-all duration-200" />`;

                processedHtmlContent = processedHtmlContent.replace(/\[IMAGE: .*?\]/, imageTag);
            }
            updateStatus('All images generated successfully', 80);
        }
    } else {
        updateStatus('Images disabled - skipping image generation', 80);
    }

    // Step 4: Finalize (80-90% progress)
    updateStatus('Finalizing article...', 85);

    const titleMatch = processedHtmlContent.match(/<h1>(.*?)<\/h1>/);
    const title = titleMatch ? titleMatch[1] : 'Generated Article';

    updateStatus('Article generation complete!', 90);

    return {
        title,
        htmlContent: processedHtmlContent,
        sources
    };
};