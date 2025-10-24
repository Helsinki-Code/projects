import { useState, useEffect, useCallback } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import {
  Target,
  TrendingUp,
  TrendingDown,
  Minus,
  Plus,
  BarChart3,
  Loader2,
  RefreshCw,
  Globe,
  Search,
  Calendar,
  Eye,
  Play,
  Pause,
  Trash2,
  Download,
  Activity
} from 'lucide-react';
import { toast } from 'sonner';

// Types
interface GroundingSource {
  uri: string;
  title: string;
}

interface RankResult {
  position: string;
  domain: string;
  keyword: string;
  sources: GroundingSource[];
  searchedDepth: number;
  location?: string;
}

interface RankHistory {
  position: string;
  timestamp: number;
  aiInsight?: string;
}

interface MonitoringInstance {
  id: string;
  domain: string;
  keyword: string;
  location: string;
  interval: ScheduleInterval;
  history: RankHistory[];
  isActive: boolean;
  lastChecked: number | null;
  isChecking?: boolean;
}

type ScheduleInterval = 'none' | '5m' | '30m' | '1h' | '24h' | '7d';

interface RankingTrackerProps {
  userId?: string;
}

// Get API Key
const getApiKey = (): string => {
  const apiKey = import.meta.env.VITE_GEMINI_API_KEY || process.env.GOOGLE_AI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI API key not configured. Please add VITE_GEMINI_API_KEY to your environment variables.');
  }
  return apiKey;
};

// Extract JSON from response
const extractJson = (text: string): any => {
  const jsonRegex = /```json\s*([\s\S]*?)\s*```|(\[[\s\S]*\]|\{[\s\S]*\})/g;
  const match = jsonRegex.exec(text);

  if (match) {
    const jsonString = match[1] || match[2];
    try {
      return JSON.parse(jsonString);
    } catch (e) {
      console.error('Failed to parse extracted JSON:', jsonString, e);
      throw new Error('The model returned malformed JSON. Please check the console for details.');
    }
  }
  console.error('Could not find JSON in response:', text);
  throw new Error('Could not find a valid JSON response from the model.');
};

const SEARCH_DEPTH = 50;

// Gemini Service Functions - EXACT COPY FROM WORKING REFERENCE
export const fetchDomainRank = async (domain: string, keyword: string, location: string): Promise<RankResult> => {
  try {
    const { GoogleGenerativeAI } = await import('@google/generative-ai');
    const ai = new GoogleGenerativeAI(getApiKey());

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

    // THIS IS THE CRITICAL FIX - USE googleSearch NOT google_search_retrieval
    const response = await ai
      .getGenerativeModel({
        model: 'gemini-2.0-flash-exp',
        systemInstruction: systemInstruction,
        tools: [{ googleSearch: {} }], // CORRECT: Use googleSearch, NOT google_search_retrieval
        generationConfig: { temperature: 0 }
      })
      .generateContent(prompt);

    const responseText = response.response.text();
    if (!responseText) {
      throw new Error('The model returned an empty response. Please try again.');
    }

    const resultJson = extractJson(responseText);
    const position = resultJson.position?.toString() || 'Not Found';

    const groundingChunks = response.response.candidates?.[0]?.groundingMetadata?.groundingChunks || [];

    const sources: GroundingSource[] = groundingChunks
      .filter((chunk: any) => chunk.web && chunk.web.uri && chunk.web.title)
      .map((chunk: any) => ({
        uri: chunk.web.uri,
        title: chunk.web.title
      }));

    return { position, domain, keyword, sources, searchedDepth: SEARCH_DEPTH, location };
  } catch (error) {
    console.error('Error fetching domain rank from Gemini API:', error);
    if (error instanceof Error) {
      throw new Error(`Failed to get ranking: ${error.message}`);
    }
    throw new Error('An unknown error occurred while fetching the domain rank.');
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
    const { GoogleGenerativeAI } = await import('@google/generative-ai');
    const ai = new GoogleGenerativeAI(getApiKey());

    const systemInstruction = 'You are a world-class SEO expert providing detailed analysis on search engine ranking changes. Your insights must be actionable, easy to understand for a non-expert, and delivered as a single paragraph of plain text without markdown.';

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
${competitorSources || '- No competitor data available.'}

**Your Task:**
Write a detailed but easy-to-understand insight (2-3 sentences, approx. 30-40 words) that explains the most likely reason for this ranking.
Your analysis must be actionable. Consider competition, SERP volatility, and potential on-page factors.

**Example Insight:**
The rank dropped from 5 to 8, likely due to a new, highly-relevant article from a major competitor. This suggests increased competition, so analyzing their new content to identify gaps in your own is a recommended next step.

**Important:** Respond with ONLY the plain text insight. Do not include any titles, markdown, or quotation marks.
`;

    const response = await ai
      .getGenerativeModel({
        model: 'gemini-2.0-flash-exp',
        systemInstruction: systemInstruction,
        generationConfig: { temperature: 0.7 }
      })
      .generateContent(prompt);

    const insight = response.response.text().trim().replace(/^"|"$/g, '');
    if (!insight) {
      return 'AI analysis could not be generated at this time.';
    }

    return insight;
  } catch (error) {
    console.error('Error fetching rank insight from Gemini API:', error);
    return 'AI insight is currently unavailable due to an error.';
  }
};

// Custom Hook for localStorage
const useLocalStorage = <T,>(key: string, initialValue: T): [T, React.Dispatch<React.SetStateAction<T>>] => {
  const [storedValue, setStoredValue] = useState<T>(() => {
    if (typeof window === 'undefined') {
      return initialValue;
    }
    try {
      const item = window.localStorage.getItem(key);
      return item ? JSON.parse(item) as T : initialValue;
    } catch (error) {
      console.error(`Error reading localStorage key "${key}":`, error);
      return initialValue;
    }
  });

  useEffect(() => {
    try {
      window.localStorage.setItem(key, JSON.stringify(storedValue));
    } catch (error) {
      console.error(`Error setting localStorage key "${key}":`, error);
    }
  }, [key, storedValue]);

  return [storedValue, setStoredValue];
};

// Monitoring Card Component
const MonitoringCard = ({
  instance,
  onCheck,
  onToggleActive,
  onDelete,
  onViewDetails
}: {
  instance: MonitoringInstance;
  onCheck: (id: string) => Promise<void>;
  onToggleActive: (id: string) => void;
  onDelete: (id: string) => void;
  onViewDetails: (id: string) => void;
}) => {
  const currentPosition = instance.history.length > 0 ? instance.history[0].position : 'Not Found';
  const previousPosition = instance.history.length > 1 ? instance.history[1].position : undefined;
  const lastAiInsight = instance.history.find(h => h.aiInsight)?.aiInsight;

  const getPositionColor = (position: string): string => {
    if (position === 'Not Found') return 'text-yellow-600';
    const pos = parseInt(position, 10);
    if (pos <= 3) return 'text-green-600 font-bold';
    if (pos <= 10) return 'text-green-500';
    if (pos <= 20) return 'text-yellow-600';
    return 'text-red-500';
  };

  const getPositionDisplay = (position: string): string => {
    return position === 'Not Found' ? 'Not Found' : `#${position}`;
  };

  const getTrendIcon = () => {
    if (!previousPosition || currentPosition === 'Not Found' || previousPosition === 'Not Found') {
      return <Minus className="h-4 w-4 text-gray-500" />;
    }

    const current = parseInt(currentPosition, 10);
    const previous = parseInt(previousPosition, 10);

    if (current < previous) return <TrendingUp className="h-4 w-4 text-green-500" />;
    if (current > previous) return <TrendingDown className="h-4 w-4 text-red-500" />;
    return <Minus className="h-4 w-4 text-gray-500" />;
  };

  return (
    <Card className={`transition-all duration-200 ${instance.isActive ? 'border-green-200 bg-green-50/30' : 'border-gray-200'}`}>
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between">
          <div className="space-y-1">
            <CardTitle className="text-lg">{instance.keyword}</CardTitle>
            <div className="flex items-center gap-2">
              <Badge variant="secondary">{instance.domain}</Badge>
              <Badge variant="outline" className="text-xs">
                <Globe className="h-3 w-3 mr-1" />
                {instance.location}
              </Badge>
              <Badge variant={instance.isActive ? 'default' : 'secondary'} className="text-xs">
                {instance.isActive ? 'Active' : 'Paused'}
              </Badge>
            </div>
          </div>
          <div className="text-right">
            <div className={`text-2xl font-bold ${getPositionColor(currentPosition)}`}>
              {getPositionDisplay(currentPosition)}
            </div>
            <div className="flex items-center justify-end mt-1">
              {getTrendIcon()}
            </div>
          </div>
        </div>
      </CardHeader>

      <CardContent className="pt-0">
        <div className="space-y-3">
          {lastAiInsight && (
            <div className="text-sm text-muted-foreground bg-blue-50 p-2 rounded text-left">
              {lastAiInsight.length > 100 ? `${lastAiInsight.substring(0, 100)}...` : lastAiInsight}
            </div>
          )}

          <div className="flex items-center justify-between text-sm text-muted-foreground">
            <div className="flex items-center gap-1">
              <Calendar className="h-3 w-3" />
              {instance.lastChecked
                ? new Date(instance.lastChecked).toLocaleString()
                : 'Never checked'
              }
            </div>
            <div className="flex items-center gap-1">
              <RefreshCw className="h-3 w-3" />
              {instance.interval === 'none' ? 'Manual' : instance.interval}
            </div>
          </div>

          <div className="flex gap-2">
            <Button
              size="sm"
              variant="outline"
              onClick={() => onCheck(instance.id)}
              disabled={instance.isChecking}
              className="flex-1"
            >
              {instance.isChecking ? (
                <Loader2 className="h-3 w-3 mr-1 animate-spin" />
              ) : (
                <RefreshCw className="h-3 w-3 mr-1" />
              )}
              Check Now
            </Button>

            <Button
              size="sm"
              variant="outline"
              onClick={() => onViewDetails(instance.id)}
            >
              <Eye className="h-3 w-3 mr-1" />
              Details
            </Button>

            <Button
              size="sm"
              variant="outline"
              onClick={() => onToggleActive(instance.id)}
            >
              {instance.isActive ? (
                <Pause className="h-3 w-3" />
              ) : (
                <Play className="h-3 w-3" />
              )}
            </Button>

            <Button
              size="sm"
              variant="outline"
              onClick={() => onDelete(instance.id)}
              className="text-red-600 hover:text-red-700"
            >
              <Trash2 className="h-3 w-3" />
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

// Simple SVG Chart Component
const SimpleRankChart = ({ history }: { history: RankHistory[] }) => {
  const chartData = history
    .slice(-15) // Last 15 data points
    .reverse()
    .map(h => ({
      timestamp: h.timestamp,
      position: h.position === 'Not Found' ? null : parseInt(h.position, 10),
      date: new Date(h.timestamp).toLocaleDateString()
    }))
    .filter(d => d.position !== null);

  if (chartData.length === 0) {
    return (
      <div className="h-48 flex items-center justify-center text-muted-foreground">
        <div className="text-center">
          <BarChart3 className="h-8 w-8 mx-auto mb-2" />
          <p className="text-sm">No ranking data available</p>
        </div>
      </div>
    );
  }

  const maxPosition = Math.max(...chartData.map(d => d.position || 0));
  const minPosition = Math.min(...chartData.map(d => d.position || 100));
  const range = maxPosition - minPosition || 1;

  return (
    <div className="h-48 w-full">
      <svg className="w-full h-full" viewBox="0 0 600 180">
        {/* Grid lines */}
        {[1, 5, 10, 20].filter(pos => pos <= maxPosition && pos >= minPosition).map(position => {
          const y = 150 - ((position - minPosition) / range) * 120;
          return (
            <g key={position}>
              <line
                x1="40"
                y1={y}
                x2="560"
                y2={y}
                stroke="#e5e7eb"
                strokeDasharray="2,2"
              />
              <text x="35" y={y + 4} fontSize="10" fill="#6b7280" textAnchor="end">
                #{position}
              </text>
            </g>
          );
        })}

        {/* Chart line */}
        {chartData.length > 1 && (
          <path
            d={chartData.map((d, i) => {
              const x = 40 + (i * (520 / Math.max(chartData.length - 1, 1)));
              const y = 150 - ((d.position! - minPosition) / range) * 120;
              return `${i === 0 ? 'M' : 'L'} ${x} ${y}`;
            }).join(' ')}
            stroke="#3b82f6"
            strokeWidth="2"
            fill="none"
          />
        )}

        {/* Data points */}
        {chartData.map((d, i) => {
          const x = 40 + (i * (520 / Math.max(chartData.length - 1, 1)));
          const y = 150 - ((d.position! - minPosition) / range) * 120;
          return (
            <circle
              key={i}
              cx={x}
              cy={y}
              r="3"
              fill="#3b82f6"
            >
              <title>{`${d.date}: #${d.position}`}</title>
            </circle>
          );
        })}
      </svg>
    </div>
  );
};

// Main Component
export function RankingTracker({ userId }: RankingTrackerProps) {
  const [instances, setInstances] = useLocalStorage<MonitoringInstance[]>('amro_rankingInstances', []);
  const [showNewForm, setShowNewForm] = useState(false);
  const [showDetailDialog, setShowDetailDialog] = useState(false);
  const [selectedInstance, setSelectedInstance] = useState<MonitoringInstance | null>(null);

  // Form state
  const [newDomain, setNewDomain] = useState('');
  const [newKeyword, setNewKeyword] = useState('');
  const [newLocation, setNewLocation] = useState('United States');
  const [newInterval, setNewInterval] = useState<ScheduleInterval>('none');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const performRankCheck = useCallback(async (instanceId: string) => {
    const instance = instances.find(i => i.id === instanceId);
    if (!instance) return;

    setInstances(prev =>
      prev.map(i => (i.id === instanceId ? { ...i, isChecking: true } : i))
    );

    try {
      console.log(`🎯 Checking rank for ${instance.keyword} on ${instance.domain}`);

      const rankResult = await fetchDomainRank(instance.domain, instance.keyword, instance.location);
      const previousPosition = instance.history.length > 0 ? instance.history[0].position : null;

      let aiInsight = '';
      try {
        aiInsight = await fetchRankInsight(
          instance.domain,
          instance.keyword,
          rankResult.position,
          previousPosition,
          rankResult.sources
        );
      } catch (insightError) {
        console.warn('Failed to generate AI insight:', insightError);
      }

      const newHistoryEntry: RankHistory = {
        position: rankResult.position,
        timestamp: Date.now(),
        aiInsight
      };

      setInstances(prev =>
        prev.map(i =>
          i.id === instanceId
            ? {
                ...i,
                history: [newHistoryEntry, ...i.history].slice(0, 50),
                lastChecked: Date.now(),
                isChecking: false
              }
            : i
        )
      );

      toast.success(`Rank updated for "${instance.keyword}"`, {
        description: `Current position: ${
          rankResult.position === 'Not Found' ? 'Not in top 50' : `#${rankResult.position}`
        }`
      });
    } catch (error) {
      console.error('Error checking rank:', error);
      setInstances(prev =>
        prev.map(i => (i.id === instanceId ? { ...i, isChecking: false } : i))
      );
      toast.error('Failed to check ranking', {
        description: error instanceof Error ? error.message : 'Unknown error occurred'
      });
    }
  }, [instances, setInstances]);

  const checkIntervals = useCallback(() => {
    const activeInstances = instances.filter(i => i.isActive && i.interval !== 'none');

    activeInstances.forEach(instance => {
      const intervalMs = {
        '5m': 5 * 60 * 1000,
        '30m': 30 * 60 * 1000,
        '1h': 60 * 60 * 1000,
        '24h': 24 * 60 * 60 * 1000,
        '7d': 7 * 24 * 60 * 60 * 1000,
        'none': 0
      }[instance.interval];

      if (intervalMs > 0 && instance.lastChecked) {
        const timeSinceLastCheck = Date.now() - instance.lastChecked;
        if (timeSinceLastCheck >= intervalMs) {
          performRankCheck(instance.id);
        }
      }
    });
  }, [instances, performRankCheck]);

  useEffect(() => {
    const intervalId = setInterval(checkIntervals, 60 * 1000); // Check every minute
    return () => clearInterval(intervalId);
  }, [checkIntervals]);

  const generateId = (): string => {
    return Date.now().toString(36) + Math.random().toString(36).substr(2);
  };

  const handleAddNewTracking = async () => {
    if (!newDomain.trim() || !newKeyword.trim()) {
      toast.error('Please fill in both domain and keyword');
      return;
    }

    setIsSubmitting(true);

    try {
      const newInstance: MonitoringInstance = {
        id: generateId(),
        domain: newDomain.trim(),
        keyword: newKeyword.trim(),
        location: newLocation,
        interval: newInterval,
        history: [],
        isActive: true,
        lastChecked: null
      };

      setInstances(prev => [newInstance, ...prev]);

      // Perform initial check
      await performRankCheck(newInstance.id);

      // Reset form
      setNewDomain('');
      setNewKeyword('');
      setNewLocation('United States');
      setNewInterval('none');
      setShowNewForm(false);

      toast.success('Tracking started!', {
        description: `Now monitoring "${newKeyword}" for ${newDomain}`
      });
    } catch (error) {
      toast.error('Failed to start tracking', {
        description: error instanceof Error ? error.message : 'Unknown error occurred'
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleToggleActive = (instanceId: string) => {
    setInstances(prev =>
      prev.map(i => (i.id === instanceId ? { ...i, isActive: !i.isActive } : i))
    );
    toast.success('Monitoring status updated');
  };

  const handleDeleteInstance = (instanceId: string) => {
    const instance = instances.find(i => i.id === instanceId);
    setInstances(prev => prev.filter(i => i.id !== instanceId));
    toast.success(`Stopped monitoring "${instance?.keyword}"`);
  };

  const handleViewDetails = (instanceId: string) => {
    const instance = instances.find(i => i.id === instanceId);
    if (instance) {
      setSelectedInstance(instance);
      setShowDetailDialog(true);
    }
  };

  const exportToCSV = (instance: MonitoringInstance) => {
    const csvContent = [
      ['Date', 'Position', 'AI Insight'],
      ...instance.history.map(h => [
        new Date(h.timestamp).toISOString(),
        h.position,
        h.aiInsight || ''
      ])
    ].map(row => row.map(cell => `"${cell}"`).join(',')).join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', `${instance.domain}-${instance.keyword}-rankings.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Stats calculation
  const stats = {
    total: instances.length,
    active: instances.filter(i => i.isActive).length,
    topRankings: instances.filter(i => {
      const pos = i.history[0]?.position;
      return pos && pos !== 'Not Found' && parseInt(pos, 10) <= 10;
    }).length,
    averagePosition: (() => {
      const ranked = instances.filter(i => {
        const pos = i.history[0]?.position;
        return pos && pos !== 'Not Found';
      });
      if (ranked.length === 0) return 'N/A';
      const sum = ranked.reduce((acc, i) => acc + parseInt(i.history[0].position, 10), 0);
      return Math.round(sum / ranked.length);
    })()
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-lg bg-gradient-to-br from-primary/20 to-accent/20">
            <Target className="h-6 w-6 text-primary" />
          </div>
          <div>
            <h2 className="text-2xl font-bold bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
              Gemini Rank Tracker
            </h2>
            <p className="text-muted-foreground text-sm">Real-time keyword ranking monitoring with AI insights from Google Search</p>
          </div>
        </div>

        <Button
          onClick={() => setShowNewForm(true)}
          className="bg-gradient-to-r from-primary to-accent hover:from-primary/90 hover:to-accent/90"
        >
          <Plus className="h-4 w-4 mr-2" />
          Track Keyword
        </Button>
      </div>

      {/* Stats */}
      {instances.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Keywords</CardTitle>
              <Search className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.total}</div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Active</CardTitle>
              <Activity className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-green-600">{stats.active}</div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Top 10 Rankings</CardTitle>
              <TrendingUp className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-green-600">{stats.topRankings}</div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Avg Position</CardTitle>
              <BarChart3 className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">#{stats.averagePosition}</div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Main Content */}
      {instances.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <Target className="h-12 w-12 text-muted-foreground mb-4" />
            <h3 className="text-lg font-semibold mb-2">No keywords tracked yet</h3>
            <p className="text-muted-foreground text-center mb-4">
              Start monitoring your website&apos;s keyword rankings with AI-powered insights from Google Search
            </p>
            <Button
              onClick={() => setShowNewForm(true)}
              className="bg-gradient-to-r from-primary to-accent hover:from-primary/90 hover:to-accent/90"
            >
              <Plus className="h-4 w-4 mr-2" />
              Track Your First Keyword
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {instances.map(instance => (
            <MonitoringCard
              key={instance.id}
              instance={instance}
              onCheck={performRankCheck}
              onToggleActive={handleToggleActive}
              onDelete={handleDeleteInstance}
              onViewDetails={handleViewDetails}
            />
          ))}
        </div>
      )}

      {/* Add New Form Dialog */}
      <Dialog open={showNewForm} onOpenChange={setShowNewForm}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Track New Keyword</DialogTitle>
            <DialogDescription>
              Start monitoring a keyword&apos;s ranking position with AI-powered insights
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="domain">Domain *</Label>
              <Input
                id="domain"
                placeholder="example.com"
                value={newDomain}
                onChange={(e) => setNewDomain(e.target.value)}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="keyword">Keyword *</Label>
              <Input
                id="keyword"
                placeholder="best pizza in NYC"
                value={newKeyword}
                onChange={(e) => setNewKeyword(e.target.value)}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="location">Location</Label>
              <Select value={newLocation} onValueChange={setNewLocation}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="United States">United States</SelectItem>
                  <SelectItem value="United Kingdom">United Kingdom</SelectItem>
                  <SelectItem value="Canada">Canada</SelectItem>
                  <SelectItem value="Australia">Australia</SelectItem>
                  <SelectItem value="Germany">Germany</SelectItem>
                  <SelectItem value="France">France</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="interval">Check Interval</Label>
              <Select value={newInterval} onValueChange={(value: ScheduleInterval) => setNewInterval(value)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">Manual only</SelectItem>
                  <SelectItem value="5m">Every 5 minutes</SelectItem>
                  <SelectItem value="30m">Every 30 minutes</SelectItem>
                  <SelectItem value="1h">Every hour</SelectItem>
                  <SelectItem value="24h">Daily</SelectItem>
                  <SelectItem value="7d">Weekly</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="flex justify-between pt-4">
              <Button
                variant="outline"
                onClick={() => setShowNewForm(false)}
                disabled={isSubmitting}
              >
                Cancel
              </Button>
              <Button
                onClick={handleAddNewTracking}
                disabled={isSubmitting || !newDomain.trim() || !newKeyword.trim()}
                className="bg-gradient-to-r from-primary to-accent hover:from-primary/90 hover:to-accent/90"
              >
                {isSubmitting ? (
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                ) : (
                  <Target className="h-4 w-4 mr-2" />
                )}
                Start Tracking
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Detail Dialog */}
      <Dialog open={showDetailDialog} onOpenChange={setShowDetailDialog}>
        <DialogContent className="max-w-4xl max-h-[90vh]">
          <DialogHeader>
            <DialogTitle>
              {selectedInstance?.keyword} - {selectedInstance?.domain}
            </DialogTitle>
            <DialogDescription>
              Detailed ranking history and AI insights
            </DialogDescription>
          </DialogHeader>

          {selectedInstance && (
            <ScrollArea className="max-h-[70vh]">
              <div className="space-y-6">
                {/* Current Stats */}
                <div className="grid grid-cols-4 gap-4">
                  <div className="text-center">
                    <div className="text-sm text-muted-foreground">Current Rank</div>
                    <div className="text-2xl font-bold">
                      {selectedInstance.history[0]?.position === 'Not Found'
                        ? 'Not Found'
                        : `#${selectedInstance.history[0]?.position || 'N/A'}`}
                    </div>
                  </div>
                  <div className="text-center">
                    <div className="text-sm text-muted-foreground">Last Checked</div>
                    <div className="text-sm">
                      {selectedInstance.lastChecked
                        ? new Date(selectedInstance.lastChecked).toLocaleString()
                        : 'Never'}
                    </div>
                  </div>
                  <div className="text-center">
                    <div className="text-sm text-muted-foreground">Status</div>
                    <Badge variant={selectedInstance.isActive ? 'default' : 'secondary'}>
                      {selectedInstance.isActive ? 'Active' : 'Paused'}
                    </Badge>
                  </div>
                  <div className="text-center">
                    <div className="text-sm text-muted-foreground">Interval</div>
                    <div className="text-sm">
                      {selectedInstance.interval === 'none' ? 'Manual' : selectedInstance.interval}
                    </div>
                  </div>
                </div>

                {/* Chart */}
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center justify-between">
                      <span>Ranking Performance</span>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => exportToCSV(selectedInstance)}
                      >
                        <Download className="h-4 w-4 mr-1" />
                        Export CSV
                      </Button>
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <SimpleRankChart history={selectedInstance.history} />
                  </CardContent>
                </Card>

                {/* History */}
                <Card>
                  <CardHeader>
                    <CardTitle>Recent History & AI Insights</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <ScrollArea className="h-64">
                      <div className="space-y-4">
                        {selectedInstance.history.slice(0, 10).map((entry) => (
                          <div key={entry.timestamp} className="flex gap-4 pb-4 border-b last:border-0">
                            <div className={`w-3 h-3 rounded-full mt-2 ${
                              entry.position === 'Not Found' ? 'bg-yellow-500' : 'bg-blue-500'
                            }`} />
                            <div className="flex-1">
                              <div className="flex items-center justify-between mb-1">
                                <div className="font-medium">
                                  Position: {entry.position === 'Not Found' ? 'Not Found' : `#${entry.position}`}
                                </div>
                                <div className="text-sm text-muted-foreground">
                                  {new Date(entry.timestamp).toLocaleString()}
                                </div>
                              </div>
                              {entry.aiInsight && (
                                <div className="text-sm text-muted-foreground bg-blue-50 p-2 rounded">
                                  {entry.aiInsight}
                                </div>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    </ScrollArea>
                  </CardContent>
                </Card>
              </div>
            </ScrollArea>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}