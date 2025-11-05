import { GoogleGenerativeAI } from "@google/generative-ai";
import { collection, query, where, getDocs, orderBy, limit as firestoreLimit } from 'firebase/firestore';
import { db, auth } from './firebase';

const getAPIKey = (): string => {
    const apiKey = import.meta.env.VITE_GEMINI_API_KEY;
    if (!apiKey) {
        throw new Error('Google AI API key not configured.');
    }
    return apiKey;
};

/**
 * Get keywords for a specific crawl
 */
export async function getKeywordsByCrawl(crawlId: string): Promise<any[]> {
    const user = auth.currentUser;
    if (!user) {
        throw new Error('User not authenticated');
    }

    const keywordsQuery = query(
        collection(db, 'keywords'),
        where('crawlId', '==', crawlId),
        orderBy('created_at', 'desc')
    );

    const snapshot = await getDocs(keywordsQuery);

    return snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
    }));
}

/**
 * Get all user keywords
 */
export async function getUserKeywords(): Promise<any[]> {
    const user = auth.currentUser;
    if (!user) {
        throw new Error('User not authenticated');
    }

    const keywordsQuery = query(
        collection(db, 'keywords'),
        where('userId', '==', user.uid),
        orderBy('created_at', 'desc'),
        firestoreLimit(100)
    );

    const snapshot = await getDocs(keywordsQuery);

    return snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
    }));
}

/**
 * Perform keyword research using GEMINI AI directly
 */
export async function performKeywordResearch(
    keyword: string,
    country: string = 'US',
    language: string = 'en'
): Promise<any> {
    const apiKey = getAPIKey();
    const genAI = new GoogleGenerativeAI(apiKey);
    const model = genAI.getGenerativeModel({
        model: "gemini-2.0-flash-exp",
        generationConfig: {
            temperature: 0.5,
            responseMimeType: "application/json"
        }
    });

    console.log(`🔍 Gemini AI keyword research for: ${keyword}`);

    const prompt = `Perform comprehensive keyword research for: "${keyword}" in ${country} (${language})

Analyze:
1. Monthly search volume (estimate based on popularity)
2. SEO difficulty (1-100 scale)
3. Competition level (LOW/MEDIUM/HIGH)
4. Cost per click estimate (USD)
5. Related keywords (8-10 variations and related terms)

Return ONLY JSON:
{
  "keyword": "${keyword}",
  "searchVolume": <estimated monthly searches>,
  "difficulty": <1-100>,
  "competition": "LOW|MEDIUM|HIGH",
  "cpc": <estimated CPC in USD>,
  "relatedKeywords": ["keyword1", "keyword2", ...],
  "dataSource": "Gemini AI Analysis",
  "country": "${country}",
  "language": "${language}"
}`;

    try {
        const result = await model.generateContent(prompt);
        const response = result.response;
        const resultText = response.text().replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
        const data = JSON.parse(resultText);

        console.log(`✅ Gemini AI keyword research complete: ${data.searchVolume} volume`);

        return data;

    } catch (error: any) {
        console.error('Keyword research error:', error);
        throw new Error(`Failed to perform keyword research: ${error.message}`);
    }
}
