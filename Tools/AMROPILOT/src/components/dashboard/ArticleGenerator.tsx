import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { toast } from "sonner";
import { firebaseAPIClient } from "@/lib/firebase-client";
import { ModernGenerationLoader } from "./ModernGenerationLoader";
import {
  Loader2,
  CheckCircle2,
  AlertCircle,
  XCircle,
  Sparkles,
  AlertTriangle
} from "lucide-react";

interface KeywordObject {
  id: string;
  keyword: string;
  type?: string;
  search_volume?: number | null;
  difficulty?: number | null;
  cpc?: number | null;
  competition_level?: string | null;
}

interface ArticleGeneratorProps {
  selectedKeywords: KeywordObject[];
  userId: string;
  userCredits: number;
  onCreditsUsed: () => void;
  onGenerationComplete: () => void;
}

interface ArticleGenerationResult {
  success: boolean;
  articleId: string;
  keyword: string;
  status: string;
  message: string;
  error?: string;
}

export function ArticleGenerator({
  selectedKeywords,
  userId,
  userCredits,
  onCreditsUsed,
  onGenerationComplete
}: ArticleGeneratorProps) {
  const [isGenerating, setIsGenerating] = useState(false);
  const [results, setResults] = useState<ArticleGenerationResult[]>([]);
  const [currentKeywordIndex, setCurrentKeywordIndex] = useState(0);
  const [overallProgress, setOverallProgress] = useState(0);
  const [currentStage, setCurrentStage] = useState<'research' | 'writing' | 'optimization' | 'quality' | 'completed'>('research');

  // Update progress based on completed articles - REAL-TIME PARALLEL TRACKING
  useEffect(() => {
    if (!isGenerating || results.length === 0) return;

    const completedCount = results.length;
    const totalCount = selectedKeywords.length;
    const progressPercent = Math.round((completedCount / totalCount) * 100);

    console.log(`📊 [PARALLEL PROGRESS] ${completedCount}/${totalCount} articles completed (${progressPercent}%)`);

    // Real-time toast updates for each completion
    if (completedCount < totalCount) {
      const remaining = totalCount - completedCount;
      toast.success(`Article ${completedCount}/${totalCount} completed! ${remaining} still generating in parallel...`);
    }

    // Check if all articles are done
    if (completedCount === totalCount) {
      const successCount = results.filter(r => r.success).length;
      const failCount = results.filter(r => !r.success).length;

      setIsGenerating(false);

      const message = failCount > 0
        ? `🎉 PARALLEL GENERATION COMPLETE! Generated ${successCount} articles successfully, ${failCount} failed.`
        : `🚀 ALL ${successCount} ARTICLES GENERATED IN PARALLEL! Amazing work! 🎉`;

      toast.success(message, { duration: 5000 });
      onCreditsUsed();
      setTimeout(onGenerationComplete, 2000);
    }
  }, [results, selectedKeywords.length, onCreditsUsed, onGenerationComplete, isGenerating]);

  const startGeneration = async () => {
    const requiredCredits = selectedKeywords.length;

    if (userCredits < requiredCredits) {
      toast.error(`You need ${requiredCredits} credits but only have ${userCredits}.`);
      return;
    }

    setIsGenerating(true);
    setOverallProgress(0);
    setResults([]);
    setCurrentKeywordIndex(0);

    console.log('🔥 Starting article generation for keywords:', selectedKeywords.map(k => k.keyword));
    toast.success(`Starting generation of ${selectedKeywords.length} articles with Premium AI...`);

    // 🚀 PARALLEL ARTICLE GENERATION - ALL KEYWORDS AT ONCE!
    console.log('🔥 Starting PARALLEL generation for all keywords simultaneously...');
    setCurrentStage('research');

    // Create promises for all article generations - TRUE PARALLEL PROCESSING!
    const generationPromises = selectedKeywords.map(async (keywordObj, index) => {
      try {
        console.log(`🔥 [PARALLEL ${index + 1}] Starting generation for keyword:`, keywordObj.keyword);

        // REAL AI GENERATION - ALL RUNNING IN PARALLEL!
        const response = await firebaseAPIClient.generateArticle(
          keywordObj.keyword,  // 🎯 REAL KEYWORD TEXT instead of ID!
          `Generate a comprehensive SEO-optimized article for the keyword: ${keywordObj.keyword}`
        );

        const result: ArticleGenerationResult = {
          success: response.success,
          articleId: response.articleId,
          keyword: keywordObj.keyword,  // 🎯 REAL KEYWORD TEXT!
          status: response.status,
          message: response.message,
        };

        console.log(`✅ [PARALLEL ${index + 1}] Article generated for "${keywordObj.keyword}":`, result);

        // Update results in real-time as each article completes
        setResults(prev => {
          const newResults = [...prev, result];
          const progressPercent = Math.round((newResults.length / selectedKeywords.length) * 100);
          setOverallProgress(progressPercent);
          return newResults;
        });

        return result;

      } catch (error: any) {
        console.error(`❌ [PARALLEL ${index + 1}] Failed to generate article for keyword "${keywordObj.keyword}":`, error);

        const result: ArticleGenerationResult = {
          success: false,
          articleId: '',
          keyword: keywordObj.keyword,  // 🎯 REAL KEYWORD TEXT!
          status: 'failed',
          message: 'Failed to generate article',
          error: error.message
        };

        // Update results in real-time as each article fails
        setResults(prev => {
          const newResults = [...prev, result];
          const progressPercent = Math.round((newResults.length / selectedKeywords.length) * 100);
          setOverallProgress(progressPercent);
          return newResults;
        });

        return result;
      }
    });

    // Wait for ALL articles to complete in parallel
    console.log(`🚀 Waiting for ALL ${selectedKeywords.length} articles to complete in parallel...`);
    const allResults = await Promise.all(generationPromises);
    console.log(`🎉 ALL ${selectedKeywords.length} articles completed in parallel!`, allResults);

    // Mark as completed
    setCurrentStage('completed');
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'completed':
        return <CheckCircle2 className="w-5 h-5 text-green-500" />;
      case 'completed_with_warnings':
        return <AlertTriangle className="w-5 h-5 text-yellow-500" />;
      case 'failed':
        return <XCircle className="w-5 h-5 text-red-500" />;
      case 'running':
        return <Loader2 className="w-5 h-5 animate-spin text-primary" />;
      default:
        return <AlertCircle className="w-5 h-5 text-muted-foreground" />;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed':
        return 'text-green-600';
      case 'completed_with_warnings':
        return 'text-yellow-600';
      case 'failed':
        return 'text-red-600';
      case 'running':
        return 'text-primary';
      default:
        return 'text-muted-foreground';
    }
  };

  const insufficientCredits = userCredits < selectedKeywords.length;

  return (
    <>
      {/* Modern Generation Loader Overlay */}
      {isGenerating && (
        <ModernGenerationLoader
          currentKeyword={selectedKeywords[currentKeywordIndex]?.keyword || ''}
          currentIndex={currentKeywordIndex}
          totalCount={selectedKeywords.length}
          isGenerating={isGenerating}
          overallProgress={overallProgress}
          stage={currentStage}
        />
      )}

      <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Sparkles className="w-5 h-5" />
          Article Generator
        </CardTitle>
        <CardDescription>
          Generate high-quality, SEO-optimized articles for your selected keywords
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {!isGenerating && results.length === 0 && (
          <>
            <Alert className="border-primary/20 bg-gradient-to-r from-primary/5 to-accent/5">
              <Sparkles className="h-4 w-4 text-primary" />
              <AlertDescription className="text-primary">
                <strong>Premium AI Generation:</strong> {selectedKeywords.length} keywords selected • {selectedKeywords.length} credits required
              </AlertDescription>
            </Alert>

            {insufficientCredits && (
              <Alert variant="destructive">
                <AlertCircle className="h-4 w-4" />
                <AlertDescription>
                  Insufficient credits. You need {selectedKeywords.length} credits but only have {userCredits}.
                </AlertDescription>
              </Alert>
            )}

            <Button
              onClick={startGeneration}
              disabled={insufficientCredits || selectedKeywords.length === 0}
              className="w-full bg-gradient-to-r from-primary to-accent hover:from-primary/90 hover:to-accent/90"
            >
              <Sparkles className="w-4 h-4 mr-2" />
              Generate Articles with Premium AI
            </Button>
          </>
        )}

        {(isGenerating || results.length > 0) && (
          <>
            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span>Premium AI Generation Progress</span>
                <span>{overallProgress}%</span>
              </div>
              <Progress value={overallProgress} className="h-2" />
              <p className="text-xs text-muted-foreground">
                {results.length} of {selectedKeywords.length} articles completed
                {isGenerating && ` • Currently processing: ${currentKeywordIndex + 1}`}
              </p>
            </div>

            <ScrollArea className="h-[300px] border rounded-lg p-4">
              <div className="space-y-3">
                {selectedKeywords.map((keywordObj, index) => {
                  const result = results.find(r => r.keyword === keywordObj.keyword);
                  const isActive = isGenerating && index === currentKeywordIndex;
                  const isCompleted = !!result;
                  const isPending = !isCompleted && !isActive;

                  return (
                    <div key={keywordObj.id} className="space-y-2 p-3 bg-muted/50 rounded-lg">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          {isActive && <Loader2 className="w-4 h-4 animate-spin text-primary" />}
                          {result?.success && <CheckCircle2 className="w-4 h-4 text-green-500" />}
                          {result && !result.success && <XCircle className="w-4 h-4 text-red-500" />}
                          {isPending && <AlertCircle className="w-4 h-4 text-muted-foreground" />}

                          <span className="font-medium text-sm truncate max-w-[200px]">
                            {keywordObj.keyword}
                          </span>
                        </div>
                        <span className={`text-xs ${
                          isActive ? 'text-primary' :
                          result?.success ? 'text-green-600' :
                          result && !result.success ? 'text-red-600' :
                          'text-muted-foreground'
                        }`}>
                          {isActive ? 'generating...' :
                           result?.success ? 'completed' :
                           result && !result.success ? 'failed' :
                           'pending'}
                        </span>
                      </div>

                      {isActive && (
                        <p className="text-xs text-muted-foreground">
                          🔥 Using Advanced AI Models
                        </p>
                      )}

                      {result?.success && (
                        <p className="text-xs text-green-600">
                          ✅ {result.message}
                        </p>
                      )}

                      {result?.error && (
                        <p className="text-xs text-red-600">
                          ❌ {result.error}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            </ScrollArea>
          </>
        )}
      </CardContent>
    </Card>
    </>
  );
}