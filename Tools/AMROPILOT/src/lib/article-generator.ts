import { GoogleGenAI, Modality } from "@google/genai";

export interface Article {
    title: string;
    htmlContent: string;
    sources: Array<{ uri: string; title: string }>;
}

// This function generates the main article content in HTML format, with search grounding.
const generateArticleContent = async (keyword: string): Promise<{ htmlContent: string, sources: any[] }> => {
    const apiKey = import.meta.env.VITE_GEMINI_API_KEY;
    if (!apiKey) {
        throw new Error('Google AI API key not configured. Please set VITE_GEMINI_API_KEY in your environment variables.');
    }
    const ai = new GoogleGenAI({ apiKey });
    const prompt = `
        You are a world-class expert SEO content writer and strategist.
        Your task is to write a comprehensive, engaging, and SEO-optimized article of at least 3000 words on the topic: "${keyword}".

        Follow these instructions meticulously:
        1.  **Structure:** The article must be structured with a single \`<h1>\` for the main title. Use multiple \`<h2>\` and \`<h3>\` tags for sections and subsections to create a clear hierarchy. Use \`<p>\`, \`<ul>\`, \`<ol>\`, and \`<li>\` tags for content.
        2.  **Content Quality:** The content should be well-researched, informative, and provide real value to the reader. It should be written in a professional and authoritative tone. Use your access to Google Search to find the most current and accurate information.
        3.  **External Links:** Include at least 5 high-authority external links. These links must be from domains with a Domain Authority (DA) of 90 or higher. The links must be contextually relevant and embedded naturally within anchor text using \`<a>\` tags with the \`href\` attribute.
        4.  **Image Placeholders:** You must include placeholders for one featured image at the beginning of the article (after the h1) and 4-5 inline images throughout the content where they are most relevant. Use the exact format: \`[IMAGE: A detailed, photorealistic description of an image for an AI image generator. This description will also be used as the SEO-rich alt text.]\`. Do not use any other format for image placeholders.
        5.  **Output Format:** The entire output must be a single block of well-formed HTML. Do not include any text, explanation, or markdown outside of the HTML structure. The HTML should start with \`<h1>\` and end with the final closing tag of your content.
    `;

    const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: prompt,
        config: {
            tools: [{ googleSearch: {} }],
        },
    });

    const groundingChunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks || [];
    const sources = groundingChunks
        .map((chunk: any) => chunk.web)
        .filter(Boolean) // Filter out any undefined/null web properties
        .map((web: any) => ({ uri: web.uri, title: web.title }))
        // Remove duplicates based on URI
        .filter((source, index, self) =>
            index === self.findIndex((s) => s.uri === source.uri)
        );

    return { htmlContent: response.text, sources };
};

// This function generates an image from a prompt and returns it as a base64 string.
const generateImage = async (prompt: string): Promise<string> => {
    const apiKey = import.meta.env.VITE_GEMINI_API_KEY;
    if (!apiKey) {
        throw new Error('Google AI API key not configured. Please set VITE_GEMINI_API_KEY in your environment variables.');
    }
    const ai = new GoogleGenAI({ apiKey });
    const response = await ai.models.generateImages({
        model: 'imagen-4.0-generate-001',
        prompt: prompt,
        config: {
          numberOfImages: 1,
          outputMimeType: 'image/jpeg',
          aspectRatio: '16:9',
        },
    });

    if (response.generatedImages && response.generatedImages.length > 0) {
        return response.generatedImages[0].image.imageBytes;
    }
    throw new Error('Image generation failed.');
};

// This function edits an existing image based on a text prompt.
export const editImage = async (base64ImageData: string, mimeType: string, prompt: string): Promise<string> => {
    const apiKey = import.meta.env.VITE_GEMINI_API_KEY;
    if (!apiKey) {
        throw new Error('Google AI API key not configured. Please set VITE_GEMINI_API_KEY in your environment variables.');
    }
    const ai = new GoogleGenAI({ apiKey });
    const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash-image',
        contents: {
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
        config: {
            responseModalities: [Modality.IMAGE],
        },
    });

    for (const part of response.candidates?.[0]?.content?.parts || []) {
        if (part.inlineData) {
            return part.inlineData.data;
        }
    }
    throw new Error('Image editing failed to produce a new image.');
}

// This is the main orchestrator function.
export const generateFullArticle = async (
    keyword: string,
    updateStatus: (status: string) => void
): Promise<Article> => {
    updateStatus('Drafting article with the latest info from Google Search... (This may take a few minutes)');
    const { htmlContent: rawHtmlContent, sources } = await generateArticleContent(keyword);

    updateStatus('Parsing content and finding image prompts...');
    const imagePrompts: string[] = [];
    const placeholderRegex = /\[IMAGE: (.*?)\]/g;

    rawHtmlContent.replace(placeholderRegex, (match, p1) => {
        imagePrompts.push(p1);
        return match;
    });

    if (imagePrompts.length === 0) {
        throw new Error("No image placeholders were generated in the article content.");
    }

    let processedHtmlContent = rawHtmlContent;

    for (let i = 0; i < imagePrompts.length; i++) {
        const prompt = imagePrompts[i];
        updateStatus(`Generating image ${i + 1} of ${imagePrompts.length}: "${prompt.substring(0, 50)}..."`);
        const base64Image = await generateImage(prompt);
        const imageUrl = `data:image/jpeg;base64,${base64Image}`;
        // Add a unique ID to each image for editing purposes
        const imageTag = `<img id="article-image-${i}" src="${imageUrl}" alt="${prompt.replace(/"/g, '&quot;')}" class="my-6 rounded-lg shadow-lg mx-auto cursor-pointer hover:ring-4 hover:ring-brand-primary transition-all duration-200" />`;

        processedHtmlContent = processedHtmlContent.replace(/\[IMAGE: .*?\]/, imageTag);
    }

    updateStatus('Finalizing article...');

    const titleMatch = processedHtmlContent.match(/<h1>(.*?)<\/h1>/);
    const title = titleMatch ? titleMatch[1] : 'Generated Article';

    return {
        title,
        htmlContent: processedHtmlContent,
        sources
    };
};