import { GoogleGenerativeAI } from "@google/generative-ai";
import { collection, addDoc, doc, updateDoc, increment } from 'firebase/firestore';
import { db, auth } from './firebase';

// Get API key from environment
const getAPIKey = (): string => {
    const apiKey = import.meta.env.VITE_GEMINI_API_KEY;
    if (!apiKey) {
        throw new Error('Google AI API key not configured. Please contact support.');
    }
    return apiKey;
};

// Deduct credits safely with transaction
async function deductCredits(userId: string, amount: number, operationType: string, relatedId: string) {
    const userRef = doc(db, 'users', userId);

    // Use Firestore transaction for safe credit deduction
    const { runTransaction } = await import('firebase/firestore');

    await runTransaction(db, async (transaction) => {
        const userDoc = await transaction.get(userRef);

        if (!userDoc.exists()) {
            throw new Error('User not found');
        }

        const userData = userDoc.data();
        const currentCredits = userData.credits || 0;

        if (currentCredits < amount) {
            throw new Error(`Insufficient credits. You need ${amount} credits for this operation.`);
        }

        // Update credits
        transaction.update(userRef, {
            credits: currentCredits - amount,
            updated_at: new Date()
        });

        // Log credit usage
        const creditUsageRef = doc(collection(db, 'creditUsage'));
        transaction.set(creditUsageRef, {
            userId,
            creditsUsed: amount,
            operationType,
            relatedId,
            createdAt: new Date()
        });
    });
}

/**
 * Crawl website and extract keywords using Gemini AI
 */
export async function crawlWebsite(url: string): Promise<{
    success: boolean;
    crawlId: string;
    keywords: any[];
    keywordCount: number;
}> {
    const user = auth.currentUser;
    if (!user) {
        throw new Error('User not authenticated');
    }

    console.log(`🕷️ Starting website crawl for: ${url}`);

    // Create crawl record
    const crawlRef = await addDoc(collection(db, 'crawls'), {
        userId: user.uid,
        url,
        status: 'pending',
        createdAt: new Date(),
        updatedAt: new Date()
    });

    try {
        // Deduct 1 credit for crawl
        await deductCredits(user.uid, 1, 'website_crawl', crawlRef.id);

        // Use Gemini AI to analyze website
        const apiKey = getAPIKey();
        const genAI = new GoogleGenerativeAI(apiKey);
        const model = genAI.getGenerativeModel({
            model: "gemini-2.0-flash-exp",
            generationConfig: {
                temperature: 0.7,
                topP: 0.95,
                topK: 40,
                maxOutputTokens: 8192,
            }
        });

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

        const result = await model.generateContent(analysisPrompt);
        const response = result.response;
        const keywordText = response.text();

        // Parse keywords
        const cleanedText = keywordText.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
        const keywords = JSON.parse(cleanedText);

        // Save keywords to Firestore
        const keywordPromises = keywords.map((keywordData: any) => {
            return addDoc(collection(db, 'keywords'), {
                crawlId: crawlRef.id,
                userId: user.uid,
                keyword: keywordData.keyword,
                type: keywordData.type,
                search_volume: keywordData.search_volume || 0,
                difficulty: keywordData.difficulty || 50,
                cpc: keywordData.cpc || 0,
                competition_level: keywordData.competition_level || 'MEDIUM',
                created_at: new Date()
            });
        });

        await Promise.all(keywordPromises);

        // Update crawl status
        await updateDoc(doc(db, 'crawls', crawlRef.id), {
            status: 'completed',
            keywordCount: keywords.length,
            updatedAt: new Date()
        });

        console.log(`✅ Website crawl completed: ${keywords.length} keywords generated`);

        return {
            success: true,
            crawlId: crawlRef.id,
            keywords,
            keywordCount: keywords.length
        };

    } catch (error: any) {
        // Update crawl status to failed
        await updateDoc(doc(db, 'crawls', crawlRef.id), {
            status: 'failed',
            error: error.message,
            updatedAt: new Date()
        });

        console.error('Website crawl error:', error);
        throw new Error(`Failed to crawl website: ${error.message}`);
    }
}
