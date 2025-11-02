/**
 * KNOWLEDGE BASE AGENT - PRODUCTION READY
 * Fully integrated with existing RAG system using Jina AI embeddings
 */

import type { AgentTool, AgentContext, AgentResult } from './orchestrator.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

export const knowledgeAgent: AgentTool = {
  name: 'knowledge_base',
  description: 'Search knowledge base and answer FAQs using RAG with semantic search',
  enabled: true,
  priority: 3, // High priority - check knowledge first

  shouldHandle: (query: string, context: AgentContext): boolean => {
    const lowerQuery = query.toLowerCase();

    const knowledgeKeywords = [
      'what',
      'how',
      'why',
      'when',
      'where',
      'who',
      'explain',
      'tell me',
      'about',
      'info',
      'information',
      'details',
      'faq',
      'question',
      'do you',
      'can you',
      'is it',
      'are there',
      'does',
      'will',
      'would',
    ];

    return knowledgeKeywords.some(keyword => {
      const pattern = new RegExp(`\\b${keyword}\\b`, 'i');
      return pattern.test(lowerQuery);
    });
  },

  handler: async (params: any, context: AgentContext): Promise<AgentResult> => {
    return await searchKnowledgeBase(params, context);
  },
};

/**
 * Search knowledge base using existing RAG system with semantic search
 */
async function searchKnowledgeBase(
  params: any,
  context: AgentContext
): Promise<AgentResult> {
  try {
    console.log('📚 Searching knowledge base with semantic search...');

    const { query } = params;
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    // Generate query embedding using Jina AI (same as existing system)
    const queryEmbedding = await generateQueryEmbedding(query);

    let knowledgeSources: any[] = [];
    let searchMethod = 'basic';

    if (queryEmbedding && queryEmbedding.length > 0) {
      // Use semantic search with embeddings (when available)
      console.log('🔍 Using semantic search with Jina embeddings');
      searchMethod = 'semantic';

      // Get knowledge sources using semantic search
      const { data: semanticResults, error: semanticError } = await supabase
        .rpc('match_knowledge_sources', {
          query_embedding: queryEmbedding,
          match_threshold: 0.5,
          match_count: 5,
          p_chatbot_id: context.chatbotId
        });

      if (!semanticError && semanticResults && semanticResults.length > 0) {
        knowledgeSources = semanticResults;
        console.log(`✅ Found ${knowledgeSources.length} sources via semantic search`);
      } else {
        console.log('⚠️ Semantic search failed or returned no results, falling back to basic search');
        searchMethod = 'basic';
      }
    }

    // Fallback to basic text search if semantic search unavailable or failed
    if (knowledgeSources.length === 0) {
      console.log('🔍 Using basic text search');

      const { data: basicResults, error: fetchError } = await supabase
        .from('knowledge_sources')
        .select('id, content, source_type, source_url, metadata, crawl_stats, created_at')
        .eq('chatbot_id', context.chatbotId)
        .eq('status', 'completed')
        .order('created_at', { ascending: false })
        .limit(5);

      if (fetchError) {
        console.error('❌ Error fetching knowledge sources:', fetchError);
        throw fetchError;
      }

      knowledgeSources = basicResults || [];
      console.log(`📚 Found ${knowledgeSources.length} completed knowledge sources`);
    }

    if (knowledgeSources.length === 0) {
      console.log('⚠️ No knowledge sources found for this chatbot');

      return {
        success: true,
        toolName: 'knowledge_base',
        action: 'search',
        result: { sources: [], found: false, searchMethod },
        shouldContinue: true, // Let AI respond without knowledge base
        metadata: { sourcesCount: 0, searchMethod },
      };
    }

    // Format knowledge context for AI (same as existing chat function)
    const knowledgeContext = formatKnowledgeContext(knowledgeSources, searchMethod);

    // Determine confidence based on relevance scores
    let confidence = 'medium';
    let hasDirectAnswer = false;

    if (searchMethod === 'semantic' && knowledgeSources[0]?.similarity) {
      const topRelevance = knowledgeSources[0].similarity;
      if (topRelevance > 0.8) {
        confidence = 'high';
        hasDirectAnswer = true;
      } else if (topRelevance > 0.6) {
        confidence = 'medium';
      } else {
        confidence = 'low';
      }
    }

    console.log(`✅ Knowledge search complete: ${knowledgeSources.length} sources, ${confidence} confidence, method: ${searchMethod}`);

    return {
      success: true,
      toolName: 'knowledge_base',
      action: 'search',
      result: {
        sources: knowledgeSources,
        found: true,
        confidence,
        searchMethod,
      },
      shouldContinue: true, // Always let AI format the answer
      metadata: {
        sourcesCount: knowledgeSources.length,
        knowledgeContext,
        searchMethod,
        hasDirectAnswer,
      },
    };

  } catch (error: any) {
    console.error('❌ Knowledge base search failed:', error);

    return {
      success: false,
      toolName: 'knowledge_base',
      action: 'search',
      result: null,
      shouldContinue: true, // Continue to AI even on error
      metadata: { error: error.message },
    };
  }
}

/**
 * Generate query embedding using Jina AI (same as existing chat function)
 */
async function generateQueryEmbedding(query: string): Promise<number[] | null> {
  const jinaApiKey = Deno.env.get('JINA_API_KEY');
  if (!jinaApiKey) {
    console.warn('No Jina API key available - using basic text search instead');
    return null;
  }

  try {
    const response = await fetch('https://api.jina.ai/v1/embeddings', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${jinaApiKey}`,
      },
      body: JSON.stringify({
        model: 'jina-embeddings-v4',
        input: [query],
      }),
    });

    if (!response.ok) {
      console.warn(`Query embedding generation failed: ${response.status}`);
      return null;
    }

    const data = await response.json();
    return data.data?.[0]?.embedding || null;
  } catch (error) {
    console.warn('Failed to generate query embedding:', error);
    return null;
  }
}

/**
 * Format knowledge context for AI (matching existing chat function format)
 */
function formatKnowledgeContext(sources: any[], searchMethod: string): string {
  if (!sources || sources.length === 0) {
    return '';
  }

  let context = '\n\n=== KNOWLEDGE BASE ===\n\n';
  context += `You have access to the following information sources (Retrieved using: ${searchMethod.toUpperCase()} SEARCH). Use them to provide accurate, detailed answers:\n\n`;

  for (let i = 0; i < sources.length; i++) {
    const ks = sources[i];
    if (ks.content) {
      const sourceType = ks.source_type?.toUpperCase() || 'SOURCE';
      const sourceUrl = ks.source_url || 'Internal';
      const stats = ks.crawl_stats || {};
      const crawlMethod = ks.metadata?.crawl_method || 'standard';
      const similarity = ks.similarity;

      context += `--- SOURCE ${i + 1}: ${sourceType}`;
      if (crawlMethod === 'jina-ai') {
        context += ` (Jina AI Enhanced Crawl)`;
      } else if (crawlMethod === 'firecrawl') {
        context += ` (AI-Powered Crawl)`;
      }

      if (similarity && searchMethod === 'semantic') {
        context += ` | Relevance: ${Math.round(similarity * 100)}%`;
      }
      context += ` ---\n`;

      if (sourceUrl !== 'Internal') {
        context += `URL: ${sourceUrl}\n`;
      }

      if (stats.pages_crawled) {
        context += `Pages: ${stats.pages_crawled}`;
      }

      if (stats.images_found) {
        context += `, Images: ${stats.images_found}`;
      }

      if (stats.links_processed) {
        context += `, Links: ${stats.links_processed}`;
      }

      if (stats.total_characters) {
        context += `\nContent Size: ${Math.round(stats.total_characters / 1000)}K characters`;
      }

      context += `\n\n${ks.content}\n\n`;
      context += `--- END OF SOURCE ${i + 1} ---\n\n`;
    }
  }

  context += '\n=== END OF KNOWLEDGE BASE ===\n\n';
  context += 'IMPORTANT INSTRUCTIONS:\n';
  context += '- Always cite the source when using information from the knowledge base\n';
  context += '- The content includes markdown formatting - use it to understand structure\n';

  if (searchMethod === 'semantic') {
    context += '- Sources are ranked by semantic relevance to your query - prioritize higher relevance sources\n';
    context += '- The semantic search found the most contextually relevant information for your question\n';
  }

  context += '- If the user asks something covered in the knowledge base, provide detailed information from it\n';
  context += '- If information is not in the knowledge base, clearly state that\n';
  context += '- Use specific details, numbers, and facts from the knowledge base when relevant\n';
  context += '- For website sources, you can reference images and visual elements that were detected during crawling\n';
  context += '- Organize information logically and comprehensively\n\n';

  return context;
}

/**
 * Detect if query is FAQ-like
 */
export function isFAQQuery(query: string): boolean {
  const lowerQuery = query.toLowerCase();

  const faqPatterns = [
    /^what (is|are)/i,
    /^how (do|does|can|to)/i,
    /^why (is|are|do|does)/i,
    /^when (is|are|do|does)/i,
    /^where (is|are|can)/i,
    /^who (is|are)/i,
    /^can (i|you|we)/i,
    /^do (you|i|we)/i,
    /tell me (about|how|what)/i,
    /explain/i,
    /\?$/,
  ];

  return faqPatterns.some(pattern => pattern.test(query));
}
