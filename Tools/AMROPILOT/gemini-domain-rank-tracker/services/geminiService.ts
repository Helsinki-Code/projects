import { GoogleGenAI } from "@google/genai";
import type { RankResult, GroundingSource } from '../types';

const getApiKey = (): string => {
    const apiKey = process.env.API_KEY;
    if (!apiKey) {
        throw new Error("API_KEY environment variable is not set.");
    }
    return apiKey;
};

/**
 * Extracts a JSON object or array from a string, which may be wrapped in markdown code fences.
 * @param text The string to extract JSON from.
 * @returns The parsed JSON object or array.
 * @throws An error if no valid JSON is found or if parsing fails.
 */
const extractJson = (text: string): any => {
    const jsonRegex = /```json\s*([\s\S]*?)\s*```|(\[[\s\S]*\]|\{[\s\S]*\})/g;
    const match = jsonRegex.exec(text);

    if (match) {
        const jsonString = match[1] || match[2];
        try {
            return JSON.parse(jsonString);
        } catch (e) {
            console.error("Failed to parse extracted JSON:", jsonString, e);
            throw new Error("The model returned malformed JSON. Please check the console for details.");
        }
    }
    console.error("Could not find JSON in response:", text);
    throw new Error("Could not find a valid JSON response from the model.");
};

const SEARCH_DEPTH = 50;

export const fetchDomainRank = async (domain: string, keyword: string, location: string): Promise<RankResult> => {
    try {
        const ai = new GoogleGenAI({ apiKey: getApiKey() });

        const systemInstruction = `You are a meticulous and highly accurate SEO analysis bot. Your only function is to determine the Google search ranking for a given domain and keyword by using the Google Search tool. You must follow the user's instructions precisely and respond only with a valid JSON object containing the rank.`;

        const prompt = `Your task is to act as a precision SEO ranking tool. Your goal is to find the exact organic Google search result position for a specific domain for a given keyword.

**Instructions:**
1.  **Perform a Google Search:** Use the search tool for the keyword: "${keyword}"${location ? ` in the location "${location}"` : ''}.
2.  **Analyze Organic Results:** Meticulously scan the top ${SEARCH_DEPTH} organic search results. Ignore all ads, "People also ask" sections, featured snippets, and video carousels. The rank should be based on the classic blue-link organic listings.
3.  **Identify the Domain:** Find the first result where the URL belongs to the domain "${domain}". For example, "blog.example.com/article" is part of "example.com".
4.  **Determine the Rank:** The rank is the numerical position (1, 2, 3, ...) of that result in the organic listings.
5.  **Format the Output:** Your response MUST be a single, valid JSON object.
    - If the domain is found, the JSON should be: \`{"position": RANK_NUMBER}\` where \`RANK_NUMBER\` is the numerical rank.
    - If the domain is NOT found within the top ${SEARCH_DEPTH} organic results, the JSON MUST be: \`{"position": "Not Found"}\`.

**Example 1: Domain Found**
\`\`\`json
{
  "position": 12
}
\`\`\`

**Example 2: Domain Not Found**
\`\`\`json
{
  "position": "Not Found"
}
\`\`\`

Do not add any other text, explanation, or markdown outside of the final JSON object.`;
        
        const response = await ai.models.generateContent({
            model: "gemini-2.5-pro",
            contents: prompt,
            config: {
                systemInstruction: systemInstruction,
                tools: [{ googleSearch: {} }],
                temperature: 0,
            },
        });

        const responseText = response.text;
        if (!responseText) {
            throw new Error("The model returned an empty response. Please try again.");
        }

        const resultJson = extractJson(responseText);
        const position = resultJson.position?.toString() || "Not Found";

        const groundingChunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks || [];
        
        const sources: GroundingSource[] = groundingChunks
            .filter(chunk => chunk.web && chunk.web.uri && chunk.web.title)
            .map(chunk => ({
                uri: chunk.web.uri,
                title: chunk.web.title,
            }));

        return { position, domain, keyword, sources, searchedDepth: SEARCH_DEPTH, location };

    } catch (error) {
        console.error("Error fetching domain rank from Gemini API:", error);
        if (error instanceof Error) {
            throw new Error(`Failed to get ranking: ${error.message}`);
        }
        throw new Error("An unknown error occurred while fetching the domain rank.");
    }
};

export const fetchRankInsight = async (
    domain: string,
    keyword: string,
    currentPosition: string,
    previousPosition: string | null,
    sources: GroundingSource[]
): Promise<string> => {
    try {
        const ai = new GoogleGenAI({ apiKey: getApiKey() });

        const systemInstruction = "You are a world-class SEO expert providing detailed analysis on search engine ranking changes. Your insights must be actionable, easy to understand for a non-expert, and delivered as a single paragraph of plain text without markdown.";

        let trendDescription = `The current rank is ${currentPosition}.`;
        if (previousPosition) {
            if (previousPosition === currentPosition) {
                trendDescription = `The rank has remained stable at ${currentPosition}.`;
            } else {
                trendDescription = `The rank has changed from ${previousPosition} to ${currentPosition}.`;
            }
        } else {
             trendDescription = `This is the first check, and the rank is ${currentPosition}.`;
        }

        const competitorSources = sources
            .filter(s => !s.uri.includes(domain))
            .slice(0, 5)
            .map(s => `- ${s.title} (${s.uri})`)
            .join('\n');

        const prompt = `
As an SEO expert, provide a detailed analysis of the Google search ranking for "${domain}" for the keyword "${keyword}".

**Ranking Analysis Details:**
- ${trendDescription}

**Top Competing Pages from Search Results:**
${competitorSources || "- No competitor data available."}

**Your Task:**
Write a detailed but easy-to-understand insight (2-3 sentences, approx. 30-40 words) that explains the most likely reason for this ranking.
Your analysis must be actionable. Consider competition, SERP volatility, and potential on-page factors.

**Example Insight:**
The rank dropped from 5 to 8, likely due to a new, highly-relevant article from a major competitor. This suggests increased competition, so analyzing their new content to identify gaps in your own is a recommended next step.

**Important:** Respond with ONLY the plain text insight. Do not include any titles, markdown, or quotation marks.
`;
        
        const response = await ai.models.generateContent({
            model: "gemini-2.5-flash",
            contents: prompt,
            config: {
                systemInstruction: systemInstruction,
                temperature: 0.7,
            },
        });

        const insight = response.text.trim().replace(/^"|"$/g, ''); // Remove wrapping quotes if any
        if (!insight) {
            return "AI analysis could not be generated at this time.";
        }
        
        return insight;

    } catch (error) {
        console.error("Error fetching rank insight from Gemini API:", error);
        return "AI insight is currently unavailable due to an error.";
    }
};