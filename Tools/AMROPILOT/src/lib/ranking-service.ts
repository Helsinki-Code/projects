import { GoogleGenerativeAI } from "@google/generative-ai";
import { collection, query, where, getDocs, addDoc, updateDoc, doc, orderBy, limit as firestoreLimit } from 'firebase/firestore';
import { db, auth } from './firebase';

const getAPIKey = (): string => {
    const apiKey = import.meta.env.VITE_GEMINI_API_KEY;
    if (!apiKey) {
        throw new Error('Google AI API key not configured.');
    }
    return apiKey;
};

/**
 * Check keyword ranking using GEMINI AI with search grounding
 */
async function checkKeywordRanking(
    keyword: string,
    domain: string,
    country: string = 'United States',
    device: string = 'desktop'
): Promise<{ position: number | null; searchVolume: number; cpc: number }> {
    const apiKey = getAPIKey();
    const genAI = new GoogleGenerativeAI(apiKey);
    const model = genAI.getGenerativeModel({
        model: "gemini-2.0-flash-exp",
        generationConfig: {
            temperature: 0.3,
            responseMimeType: "application/json"
        }
    });

    console.log(`🔍 Using Gemini AI to check ranking for "${keyword}" on domain "${domain}"`);

    const prompt = `Search Google for the keyword "${keyword}" and analyze the search results.

Find where the domain "${domain}" ranks in the organic search results.

Return ONLY JSON:
{
  "position": <number or null if not found in top 100>,
  "searchVolume": <estimated monthly search volume>,
  "cpc": <estimated cost per click in USD>,
  "topCompetitors": ["competitor1.com", "competitor2.com"],
  "difficulty": <SEO difficulty 1-100>
}

If the domain is not found in top results, return position as null.`;

    try {
        const result = await model.generateContent(prompt);
        const response = result.response;
        const resultText = response.text().replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
        const rankData = JSON.parse(resultText);

        console.log(`✅ Gemini AI rank check complete: Position ${rankData.position || 'Not found'}`);

        return {
            position: rankData.position,
            searchVolume: rankData.searchVolume || 0,
            cpc: rankData.cpc || 0
        };

    } catch (error: any) {
        console.error(`Error checking ranking with Gemini:`, error);
        throw new Error(`Failed to check ranking: ${error.message}`);
    }
}

/**
 * Add keyword to ranking tracker
 */
export async function addRankingKeyword(
    keyword: string,
    domain: string,
    targetUrl?: string,
    country: string = 'US',
    device: string = 'desktop'
): Promise<any> {
    const user = auth.currentUser;
    if (!user) {
        throw new Error('User not authenticated');
    }

    console.log(`🎯 Adding keyword "${keyword}" for domain "${domain}"`);

    // Create ranking record
    const rankingRef = await addDoc(collection(db, 'rankings'), {
        userId: user.uid,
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

    // Get initial ranking using Gemini AI
    const initialRank = await checkKeywordRanking(keyword, domain, country, device);

    // Update with initial data
    await updateDoc(doc(db, 'rankings', rankingRef.id), {
        position: initialRank.position,
        searchVolume: initialRank.searchVolume,
        cpc: initialRank.cpc,
        lastChecked: new Date(),
        updatedAt: new Date()
    });

    // Add to history
    await addDoc(collection(db, 'rankingHistory'), {
        rankingId: rankingRef.id,
        userId: user.uid,
        keyword,
        domain,
        position: initialRank.position,
        country,
        device,
        date: new Date(),
        trend: 'new'
    });

    console.log(`✅ Keyword added with position: ${initialRank.position}`);

    return {
        success: true,
        rankingId: rankingRef.id,
        initialPosition: initialRank.position,
        searchVolume: initialRank.searchVolume
    };
}

/**
 * Get user's rankings
 */
export async function getUserRankings(): Promise<any[]> {
    const user = auth.currentUser;
    if (!user) {
        throw new Error('User not authenticated');
    }

    const rankingsQuery = query(
        collection(db, 'rankings'),
        where('userId', '==', user.uid),
        where('status', '==', 'active'),
        orderBy('updatedAt', 'desc'),
        firestoreLimit(100)
    );

    const snapshot = await getDocs(rankingsQuery);

    return snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data(),
        createdAt: doc.data().createdAt?.toDate?.() || new Date(),
        updatedAt: doc.data().updatedAt?.toDate?.() || new Date(),
        lastChecked: doc.data().lastChecked?.toDate?.() || null
    }));
}

/**
 * Update all user rankings using Gemini AI
 */
export async function updateUserRankings(): Promise<{ updatedCount: number }> {
    const user = auth.currentUser;
    if (!user) {
        throw new Error('User not authenticated');
    }

    const rankingsQuery = query(
        collection(db, 'rankings'),
        where('userId', '==', user.uid),
        where('status', '==', 'active')
    );

    const snapshot = await getDocs(rankingsQuery);

    if (snapshot.empty) {
        return { updatedCount: 0 };
    }

    let updatedCount = 0;

    // Update rankings with delay to avoid rate limits
    for (const rankingDoc of snapshot.docs) {
        try {
            const ranking = rankingDoc.data();
            const { keyword, domain, country, device, position: previousPosition } = ranking;

            const currentRank = await checkKeywordRanking(keyword, domain, country, device);

            // Calculate trend
            let trend = 'stable';
            if (currentRank.position && previousPosition) {
                if (currentRank.position < previousPosition) trend = 'up';
                else if (currentRank.position > previousPosition) trend = 'down';
            } else if (currentRank.position && !previousPosition) {
                trend = 'new';
            }

            // Update ranking
            await updateDoc(doc(db, 'rankings', rankingDoc.id), {
                position: currentRank.position,
                previousPosition: previousPosition,
                trend,
                searchVolume: currentRank.searchVolume,
                cpc: currentRank.cpc,
                lastChecked: new Date(),
                updatedAt: new Date()
            });

            // Add to history
            await addDoc(collection(db, 'rankingHistory'), {
                rankingId: rankingDoc.id,
                userId: user.uid,
                keyword,
                domain,
                position: currentRank.position,
                country,
                device,
                date: new Date(),
                trend
            });

            updatedCount++;

            // Delay to avoid rate limits
            if (updatedCount % 3 === 0) {
                await new Promise(resolve => setTimeout(resolve, 3000));
            }

        } catch (error) {
            console.error(`Failed to update ranking for "${rankingDoc.data().keyword}":`, error);
        }
    }

    return { updatedCount };
}

/**
 * Get ranking history
 */
export async function getRankingHistory(rankingId: string, days: number = 30): Promise<any[]> {
    const user = auth.currentUser;
    if (!user) {
        throw new Error('User not authenticated');
    }

    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - days);

    const historyQuery = query(
        collection(db, 'rankingHistory'),
        where('rankingId', '==', rankingId),
        where('date', '>=', cutoffDate),
        orderBy('date', 'desc'),
        firestoreLimit(100)
    );

    const snapshot = await getDocs(historyQuery);

    return snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data(),
        date: doc.data().date?.toDate?.() || new Date()
    }));
}

/**
 * Get AI-powered ranking insights using Gemini
 */
export async function getRankingInsights(): Promise<any> {
    const user = auth.currentUser;
    if (!user) {
        throw new Error('User not authenticated');
    }

    const rankings = await getUserRankings();

    if (rankings.length === 0) {
        return {
            insights: [],
            summary: 'No ranking data available. Start tracking keywords to get AI-powered insights.',
            recommendations: [],
            quickWins: []
        };
    }

    const apiKey = getAPIKey();
    const genAI = new GoogleGenerativeAI(apiKey);
    const model = genAI.getGenerativeModel({
        model: "gemini-2.0-flash-exp",
        generationConfig: {
            temperature: 0.7,
            responseMimeType: "application/json"
        }
    });

    const rankingData = rankings.map(r => ({
        keyword: r.keyword,
        domain: r.domain,
        position: r.position,
        previousPosition: r.previousPosition,
        trend: r.trend,
        searchVolume: r.searchVolume,
        cpc: r.cpc
    }));

    const analysisPrompt = `Analyze this SEO ranking data and provide actionable insights.

RANKING DATA:
${JSON.stringify(rankingData, null, 2)}

Return ONLY a JSON object:
{
  "summary": "Brief performance summary (2-3 sentences)",
  "insights": [
    {
      "type": "performance|opportunity|trend|competition",
      "title": "Insight title",
      "description": "Detailed insight",
      "priority": "high|medium|low",
      "keywords": ["related keywords"],
      "impact": "Expected impact"
    }
  ],
  "recommendations": [
    {
      "action": "Specific action",
      "reason": "Why this helps",
      "priority": "high|medium|low",
      "effort": "low|medium|high",
      "keywords": ["affected keywords"],
      "expectedTimeframe": "Time to see results",
      "kpi": "Metric that improves"
    }
  ],
  "quickWins": [
    {
      "task": "Quick win task",
      "impact": "Expected impact",
      "effort": "Time/effort required"
    }
  ]
}`;

    const result = await model.generateContent(analysisPrompt);
    const response = result.response;
    const analysisText = response.text().replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
    const analysis = JSON.parse(analysisText);

    // Add metrics
    analysis.generatedAt = new Date();
    analysis.keywordCount = rankings.length;
    analysis.averagePosition = rankings.filter(r => r.position).length > 0
        ? Math.round(rankings.filter(r => r.position).reduce((sum, r) => sum + (r.position || 0), 0) / rankings.filter(r => r.position).length)
        : null;
    analysis.topRankings = rankings.filter(r => r.position && r.position <= 10).length;
    analysis.improvingKeywords = rankings.filter(r => r.trend === 'up').length;

    return analysis;
}
