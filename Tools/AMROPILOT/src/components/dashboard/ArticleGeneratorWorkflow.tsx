import { useState, useEffect } from "react";
import { UrlAnalyzer } from "./UrlAnalyzer";
import { ClientSideArticleGenerator } from "./ClientSideArticleGenerator";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Checkbox } from "@/components/ui/checkbox";
import { toast } from "sonner";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import {
  Sparkles,
  ArrowRight,
  Check,
  Globe,
  Target,
  FileText,
  ChevronRight,
  Loader2,
  RefreshCw,
  Library,
  Zap
} from "lucide-react";
import { firebaseAPIClient } from "@/lib/firebase-client";

interface ArticleGeneratorWorkflowProps {
  userId: string;
  userCredits: number;
  onCreditsUsed: () => void;
  onGenerationComplete: () => void;
  currentCrawlId: string | null;
  selectedKeywords: ExtractedKeyword[];
  onCrawlComplete: (crawlId: string) => void;
  onKeywordsSelected: (keywords: ExtractedKeyword[]) => void;
}

interface ExtractedKeyword {
  id: string;
  keyword: string;
  frequency: number;
  relevance_score: number;
  search_volume?: number;
  competition?: string;
  cpc?: number;
  type?: string;
  difficulty?: number;
  competition_level?: string;
  created_at?: string;
  crawl_id?: string;
}

export const ArticleGeneratorWorkflow = ({
  userId,
  userCredits,
  onCreditsUsed,
  onGenerationComplete,
  currentCrawlId,
  selectedKeywords,
  onCrawlComplete,
  onKeywordsSelected
}: ArticleGeneratorWorkflowProps) => {
  const [availableKeywords, setAvailableKeywords] = useState<ExtractedKeyword[]>([]);
  const [loadingKeywords, setLoadingKeywords] = useState(false);
  const [workflowStep, setWorkflowStep] = useState<'analyze' | 'keywords' | 'generate'>('analyze');
  const [activeCrawlId, setActiveCrawlId] = useState<string | null>(null);
  const [activeSelectedKeywords, setActiveSelectedKeywords] = useState<ExtractedKeyword[]>([]);
  const [useAllKeywords, setUseAllKeywords] = useState(false);
  // Initialize workflow state from props and localStorage
  useEffect(() => {
    if (currentCrawlId && selectedKeywords.length > 0) {
      // Resume workflow at generation step
      setActiveCrawlId(currentCrawlId);
      setActiveSelectedKeywords(selectedKeywords);
      setWorkflowStep('generate');
    } else if (currentCrawlId) {
      // Resume workflow at keyword selection step
      setActiveCrawlId(currentCrawlId);
      setWorkflowStep('keywords');
      loadKeywords(currentCrawlId);
    } else {
      // Start fresh at analyze step
      setWorkflowStep('analyze');
      setAvailableKeywords([]);
      setActiveCrawlId(null);
      setActiveSelectedKeywords([]);
    }
  }, [currentCrawlId, selectedKeywords]);

  // Handle workflow progression only AFTER user actions
  const handleCrawlCompleted = (crawlId: string) => {
    setActiveCrawlId(crawlId);
    onCrawlComplete(crawlId);
    setWorkflowStep('keywords');
    loadKeywords(crawlId);
  };

  const handleKeywordsSelectedInternal = (keywords: ExtractedKeyword[]) => {
    setActiveSelectedKeywords(keywords);
    onKeywordsSelected(keywords);
    // DO NOT auto-advance to generate step - let user select multiple keywords first
  };

  const loadKeywords = async (crawlId?: string, forceUseAll?: boolean) => {
    const shouldUseAll = forceUseAll !== undefined ? forceUseAll : useAllKeywords;
    const idToUse = crawlId || activeCrawlId;

    try {
      setLoadingKeywords(true);

      if (shouldUseAll) {
        console.log('🔥 Loading all user keywords from Firebase');
        const data = await firebaseAPIClient.getUserKeywords();
        console.log('📊 Raw data received:', data);
        setAvailableKeywords(data?.keywords || []);
        console.log('✅ All user keywords loaded:', data?.keywords?.length || 0);
        if (!data?.keywords || data.keywords.length === 0) {
          toast.info('No keywords found in your library. Try analyzing a URL first!');
        }
      } else {
        if (!idToUse) {
          console.log('⚠️ No crawl ID available for crawl-specific keywords');
          setAvailableKeywords([]);
          toast.error('No crawl ID found. Please analyze a URL first.');
          return;
        }
        console.log('🔥 Loading keywords from Firebase for crawl:', idToUse);
        const data = await firebaseAPIClient.getKeywordsByCrawl(idToUse);
        console.log('📊 Raw crawl data received:', data);
        setAvailableKeywords(data?.keywords || []);
        console.log('✅ Crawl keywords loaded:', data?.keywords?.length || 0);
        if (!data?.keywords || data.keywords.length === 0) {
          toast.warning(`No keywords extracted from this crawl. The website may not have enough content.`);
        }
      }
    } catch (error) {
      console.error('❌ Error loading keywords:', error);
      toast.error(`Failed to load keywords: ${error instanceof Error ? error.message : 'Unknown error'}`);
      setAvailableKeywords([]);
    } finally {
      setLoadingKeywords(false);
    }
  };

  const handleKeywordSelect = (keywordId: string) => {
    const keywordObj = availableKeywords.find(k => k.id === keywordId);
    if (!keywordObj) return;

    const isSelected = activeSelectedKeywords.some(k => k.id === keywordId);

    if (isSelected) {
      // Remove if already selected
      const newSelection = activeSelectedKeywords.filter(k => k.id !== keywordId);
      handleKeywordsSelectedInternal(newSelection);
    } else {
      // Check if we're at the 6-keyword maximum limit
      if (activeSelectedKeywords.length >= 6) {
        toast.error("Maximum 6 keywords can be selected for parallel article generation");
        return;
      }

      // Add to selection
      const newSelection = [...activeSelectedKeywords, keywordObj];
      handleKeywordsSelectedInternal(newSelection);
    }
  };

  const handleProceedToGeneration = () => {
    if (activeSelectedKeywords.length === 0) {
      toast.error('Please select at least one keyword');
      return;
    }
    setWorkflowStep('generate');
  };

  const handleStartOver = () => {
    localStorage.removeItem('currentCrawlId');
    localStorage.removeItem('selectedKeywords');
    setAvailableKeywords([]);
    setActiveCrawlId(null);
    setActiveSelectedKeywords([]);
    setUseAllKeywords(false);
    setWorkflowStep('analyze');
  };

  const handleToggleKeywordSource = (useAll: boolean) => {
    setUseAllKeywords(useAll);
    setActiveSelectedKeywords([]); // Clear selection when switching
    loadKeywords(activeCrawlId, useAll);
  };

  const getStepStatus = (step: string) => {
    if (step === 'analyze') return workflowStep !== 'analyze' ? 'completed' : 'active';
    if (step === 'keywords') return workflowStep === 'generate' ? 'completed' : workflowStep === 'keywords' ? 'active' : 'pending';
    if (step === 'generate') return workflowStep === 'generate' ? 'active' : 'pending';
    return 'pending';
  };

  return (
    <div className="space-y-6">
      {/* Workflow Progress */}
      <Card className="bg-gradient-to-r from-primary/5 to-accent/5 border-primary/20">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <div className="p-2 rounded-lg bg-gradient-to-br from-primary/20 to-accent/20">
              <Sparkles className="h-5 w-5 text-primary" />
            </div>
            <span className="bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
              Automated Content Creation Workflow
            </span>
          </CardTitle>
          <CardDescription>
            Complete end-to-end automation: URL analysis → Keyword extraction → Article generation
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-between">
            {/* Step 1: Analyze */}
            <div className="flex items-center gap-3">
              <div className={`p-2 rounded-full border-2 ${
                getStepStatus('analyze') === 'completed'
                  ? 'bg-primary border-primary text-white'
                  : getStepStatus('analyze') === 'active'
                  ? 'border-primary bg-primary/10 text-primary'
                  : 'border-muted bg-muted text-muted-foreground'
              }`}>
                {getStepStatus('analyze') === 'completed' ? (
                  <Check className="h-4 w-4" />
                ) : (
                  <Globe className="h-4 w-4" />
                )}
              </div>
              <div className="text-sm">
                <p className="font-medium">1. Analyze URL</p>
                <p className="text-muted-foreground text-xs">Extract content & keywords</p>
              </div>
            </div>

            <ArrowRight className={`h-4 w-4 ${getStepStatus('analyze') === 'completed' ? 'text-primary' : 'text-muted-foreground'}`} />

            {/* Step 2: Keywords */}
            <div className="flex items-center gap-3">
              <div className={`p-2 rounded-full border-2 ${
                getStepStatus('keywords') === 'completed'
                  ? 'bg-primary border-primary text-white'
                  : getStepStatus('keywords') === 'active'
                  ? 'border-primary bg-primary/10 text-primary'
                  : 'border-muted bg-muted text-muted-foreground'
              }`}>
                {getStepStatus('keywords') === 'completed' ? (
                  <Check className="h-4 w-4" />
                ) : (
                  <Target className="h-4 w-4" />
                )}
              </div>
              <div className="text-sm">
                <p className="font-medium">2. Select Keywords</p>
                <p className="text-muted-foreground text-xs">Choose target keywords</p>
              </div>
            </div>

            <ArrowRight className={`h-4 w-4 ${getStepStatus('keywords') === 'completed' ? 'text-primary' : 'text-muted-foreground'}`} />

            {/* Step 3: Generate */}
            <div className="flex items-center gap-3">
              <div className={`p-2 rounded-full border-2 ${
                getStepStatus('generate') === 'active'
                  ? 'border-primary bg-primary/10 text-primary'
                  : 'border-muted bg-muted text-muted-foreground'
              }`}>
                <FileText className="h-4 w-4" />
              </div>
              <div className="text-sm">
                <p className="font-medium">3. Generate Articles</p>
                <p className="text-muted-foreground text-xs">AI-powered content</p>
              </div>
            </div>
          </div>

          {/* Progress Bar */}
          <div className="mt-6">
            <Progress
              value={workflowStep === 'analyze' ? 33 : workflowStep === 'keywords' ? 66 : 100}
              className="h-2"
            />
          </div>
        </CardContent>
      </Card>

      {/* Step Content */}
      {workflowStep === 'analyze' && (
        <div className="space-y-6">
          <div className="text-center py-8">
            <div className="p-4 rounded-full bg-gradient-to-br from-primary/20 to-accent/20 w-fit mx-auto mb-4">
              <Globe className="h-12 w-12 text-primary" />
            </div>
            <h3 className="text-xl font-semibold mb-2">Start Your Content Journey</h3>
            <p className="text-muted-foreground mb-6">
              Enter any website URL to begin automated content creation
            </p>
          </div>

          <UrlAnalyzer
            userId={userId}
            userCredits={userCredits}
            onCrawlComplete={handleCrawlCompleted}
            onCreditsUsed={onCreditsUsed}
          />
        </div>
      )}

      {workflowStep === 'keywords' && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Target className="h-5 w-5 text-primary" />
              Select Your Target Keywords
              <Badge variant="secondary" className="ml-2">
                {availableKeywords.length} found
              </Badge>
            </CardTitle>
            <CardDescription>
              Choose keywords to focus your article generation on. Select multiple keywords for comprehensive content coverage.
            </CardDescription>

            {/* Keyword Source Toggle */}
            <div className="flex items-center justify-between p-4 bg-gradient-to-r from-primary/5 to-accent/5 border border-primary/20 rounded-lg">
              <div className="flex items-center gap-3">
                <div className="flex items-center space-x-2">
                  <Zap className="h-4 w-4 text-primary" />
                  <Label htmlFor="crawl-keywords" className="text-sm font-medium">Current Crawl</Label>
                  <Switch
                    id="keyword-source"
                    checked={useAllKeywords}
                    onCheckedChange={handleToggleKeywordSource}
                  />
                  <Library className="h-4 w-4 text-primary" />
                  <Label htmlFor="all-keywords" className="text-sm font-medium">All My Keywords</Label>
                </div>
              </div>
              <Badge variant="outline" className="text-xs">
                {useAllKeywords ? 'Full Library' : 'From Recent Crawl'}
              </Badge>
            </div>
          </CardHeader>
          <CardContent>
            {loadingKeywords ? (
              <div className="text-center py-12">
                <Loader2 className="h-8 w-8 animate-spin text-primary mx-auto mb-4" />
                <p className="text-muted-foreground">
                  {useAllKeywords ? 'Loading your keyword library...' : 'Loading extracted keywords...'}
                </p>
              </div>
            ) : availableKeywords.length > 0 ? (
              <div className="space-y-4">
                {/* Selection Counter */}
                <div className="flex items-center justify-between p-4 bg-secondary border border-primary/40 rounded-lg shadow-[0_0_25px_rgba(0,255,255,0.15)]">
                  <div className="flex items-center gap-2">
                    <div className="w-2 h-2 bg-primary rounded-full animate-pulse shadow-[0_0_10px_rgba(0,255,255,0.8)]"></div>
                    <span className="font-semibold text-foreground">
                      {activeSelectedKeywords.length} of 6 keywords selected
                    </span>
                  </div>
                  {activeSelectedKeywords.length > 0 && (
                    <Badge className="bg-primary text-primary-foreground hover:bg-primary/90 shadow-[0_0_15px_rgba(0,255,255,0.5)]">
                      {activeSelectedKeywords.length} {activeSelectedKeywords.length === 1 ? 'Article' : 'Articles'} Ready
                    </Badge>
                  )}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                  {availableKeywords.map((keyword) => {
                    const isSelected = activeSelectedKeywords.some(k => k.id === keyword.id);
                    return (
                      <div
                        key={keyword.id}
                        onClick={() => handleKeywordSelect(keyword.id)}
                        className={`p-4 rounded-lg border cursor-pointer transition-all duration-200 ${
                          isSelected
                            ? 'border-primary bg-primary/10 shadow-[0_0_20px_rgba(0,255,255,0.25)]'
                            : 'border-border bg-card hover:border-primary/50 hover:bg-primary/5 hover:shadow-[0_0_15px_rgba(0,255,255,0.1)]'
                        }`}
                      >
                        <div className="flex items-start gap-3">
                          {/* Checkbox */}
                          <div className="pt-0.5">
                            <Checkbox
                              checked={isSelected}
                              onCheckedChange={() => handleKeywordSelect(keyword.id)}
                              className={`${isSelected ? 'border-primary data-[state=checked]:bg-primary data-[state=checked]:text-primary-foreground' : 'border-border'}`}
                            />
                          </div>

                          {/* Content */}
                          <div className="flex-1 min-w-0">
                            <div className="flex items-start justify-between mb-1">
                              <h3 className={`font-semibold text-sm truncate ${isSelected ? 'text-primary' : 'text-foreground'}`}>
                                {keyword.keyword}
                              </h3>
                              {useAllKeywords && keyword.type && (
                                <Badge variant="outline" className="text-xs ml-2 border-primary/40 text-primary">
                                  {keyword.type}
                                </Badge>
                              )}
                            </div>
                            <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                              {!useAllKeywords && keyword.frequency && (
                                <span>Freq: {keyword.frequency}</span>
                              )}
                              {keyword.search_volume && (
                                <span>Vol: {keyword.search_volume.toLocaleString()}</span>
                              )}
                              {keyword.difficulty && (
                                <span>Diff: {keyword.difficulty}</span>
                              )}
                              {keyword.cpc && (
                                <span>CPC: £{keyword.cpc.toFixed(2)}</span>
                              )}
                              {keyword.competition && (
                                <Badge variant="outline" className="text-xs">
                                  {keyword.competition}
                                </Badge>
                              )}
                              {keyword.competition_level && (
                                <Badge variant="outline" className="text-xs">
                                  {keyword.competition_level}
                                </Badge>
                              )}
                            </div>
                            {useAllKeywords && keyword.created_at && (
                              <div className="text-xs text-muted-foreground mt-1">
                                Added: {new Date(keyword.created_at).toLocaleDateString()}
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>

                <div className="flex items-center justify-between pt-4 border-t">
                  <div className="flex items-center gap-4">
                    <Button
                      variant="outline"
                      onClick={handleStartOver}
                      className="flex items-center gap-2"
                    >
                      <RefreshCw className="h-4 w-4" />
                      Start Over
                    </Button>
                    <span className="text-sm text-muted-foreground">
                      {activeSelectedKeywords.length} keywords selected
                    </span>
                  </div>
                  <Button
                    onClick={handleProceedToGeneration}
                    disabled={activeSelectedKeywords.length === 0}
                    className="bg-gradient-to-r from-primary to-accent hover:from-primary/90 hover:to-accent/90 text-primary-foreground font-semibold shadow-[0_0_30px_rgba(0,255,255,0.4)] border border-primary flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <Sparkles className="h-4 w-4 animate-pulse" />
                    Generate {activeSelectedKeywords.length} {activeSelectedKeywords.length === 1 ? 'Article' : 'Articles'}
                    <ChevronRight className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            ) : (
              <div className="text-center py-12">
                {useAllKeywords ? (
                  <>
                    <Library className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                    <p className="text-muted-foreground mb-2">Your keyword library is empty</p>
                    <p className="text-sm text-muted-foreground">Start by analyzing some URLs to extract keywords</p>
                    <Button
                      onClick={handleStartOver}
                      variant="outline"
                      className="mt-4"
                    >
                      Analyze New URL
                    </Button>
                  </>
                ) : (
                  <>
                    <Target className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                    <p className="text-muted-foreground mb-2">No keywords found from this crawl</p>
                    <p className="text-sm text-muted-foreground">Try switching to "All My Keywords" or analyze another URL</p>
                    <div className="flex gap-2 mt-4">
                      <Button
                        onClick={() => handleToggleKeywordSource(true)}
                        variant="outline"
                        className="flex items-center gap-2"
                      >
                        <Library className="h-4 w-4" />
                        Use All Keywords
                      </Button>
                      <Button
                        onClick={handleStartOver}
                        variant="outline"
                      >
                        Try Another URL
                      </Button>
                    </div>
                  </>
                )}
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {workflowStep === 'generate' && activeSelectedKeywords.length > 0 && (
        <div className="space-y-6">
          <Card className="bg-gradient-to-r from-primary/5 to-accent/5 border-primary/20">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-semibold">Ready for Article Generation!</p>
                  <p className="text-sm text-muted-foreground">
                    {activeSelectedKeywords.length} keywords selected for content creation
                  </p>
                </div>
                <Button
                  variant="outline"
                  onClick={handleStartOver}
                  size="sm"
                >
                  Start New Workflow
                </Button>
              </div>
            </CardContent>
          </Card>

          <ClientSideArticleGenerator
            selectedKeywords={activeSelectedKeywords.map(k => ({
              id: k.id,
              keyword: k.keyword,
              type: k.type,
              search_volume: k.search_volume,
              difficulty: k.difficulty,
              cpc: k.cpc,
              competition_level: k.competition_level
            }))}
            onGenerationComplete={onGenerationComplete}
          />
        </div>
      )}
    </div>
  );
};