import { useState, useEffect } from "react";
import { firebaseAPIClient } from "@/lib/firebase-client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { toast } from "sonner";
import { 
  TrendingUp, 
  Search, 
  Target, 
  Hash, 
  HelpCircle,
  ChevronRight,
  AlertCircle,
  Loader2
} from "lucide-react";

interface Keyword {
  id: string;
  keyword: string;
  type: string;
  search_volume: number | null;
  difficulty: number | null;
  cpc: number | null;
  competition_level: string | null;
  selected: boolean;
}

interface KeywordSelectorProps {
  crawlId: string;
  userId: string;
  onKeywordsSelected: (keywordIds: string[]) => void;
}

export function KeywordSelector({ crawlId, userId, onKeywordsSelected }: KeywordSelectorProps) {
  const [keywords, setKeywords] = useState<Keyword[]>([]);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchKeywords();
  }, [crawlId]);

  const fetchKeywords = async () => {
    try {
      console.log('🔥 Loading keywords from crawl:', crawlId);
      const response = await firebaseAPIClient.getKeywordsByCrawl(crawlId);

      // Sort by search volume descending
      const sortedKeywords = (response.keywords || []).sort((a: any, b: any) => {
        const volA = a.search_volume || 0;
        const volB = b.search_volume || 0;
        return volB - volA;
      });

      setKeywords(sortedKeywords);
      console.log('✅ Keywords loaded successfully:', sortedKeywords.length);
    } catch (error) {
      console.error("❌ Error fetching keywords:", error);
      toast.error("Failed to load keywords");
    } finally {
      setLoading(false);
    }
  };

  const handleSelectKeyword = (keywordId: string) => {
    setSelectedIds(prev => {
      if (prev.includes(keywordId)) {
        // Remove if already selected
        return prev.filter(id => id !== keywordId);
      }

      // Check if we're at the 5-keyword maximum limit
      if (prev.length >= 5) {
        toast.error("Maximum 5 keywords can be selected for parallel article generation");
        return prev;
      }

      // Add to selection
      return [...prev, keywordId];
    });
  };

  const handleSelectAll = () => {
    if (selectedIds.length === keywords.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(keywords.map(k => k.id));
    }
  };

  const handleProceed = async () => {
    if (selectedIds.length === 0) {
      toast.error("Please select at least one keyword");
      return;
    }

    try {
      console.log('🚀 Updating keyword selection:', selectedIds);

      // Update selected status
      await firebaseAPIClient.updateKeywordSelection({
        keywordIds: selectedIds,
        selected: true
      });

      console.log('✅ Keyword selection updated successfully');
      toast.success(`🚀 ${selectedIds.length} keywords selected for article generation`);
      onKeywordsSelected(selectedIds);
    } catch (error) {
      console.error("❌ Error updating keywords:", error);
      toast.error("Failed to save keyword selection");
    }
  };

  const getTypeColor = (type: string) => {
    switch (type) {
      case "primary": return "bg-primary/10 text-primary";
      case "secondary": return "bg-accent/10 text-accent";
      case "longtail": return "bg-success/10 text-success";
      case "lsi": return "bg-warning/10 text-warning";
      case "question": return "bg-info/10 text-info";
      default: return "bg-muted text-muted-foreground";
    }
  };

  const getDifficultyColor = (difficulty: number | null) => {
    if (!difficulty) return "text-muted-foreground";
    if (difficulty < 30) return "text-success";
    if (difficulty < 60) return "text-warning";
    return "text-destructive";
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="flex items-center gap-2">
              <Target className="h-5 w-5" />
              Keyword Selection
            </CardTitle>
            <CardDescription>
              Select keywords to generate SEO-optimized articles
            </CardDescription>
          </div>
          <div className="flex items-center gap-2">
            <Badge variant="secondary">
              {selectedIds.length} / {keywords.length} selected
            </Badge>
            <Button
              size="sm"
              variant="outline"
              onClick={handleSelectAll}
            >
              {selectedIds.length === keywords.length ? "Deselect All" : "Select All"}
            </Button>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-6">
        {keywords.length === 0 ? (
          <Alert>
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>
              No keywords found for this website analysis. Please try analyzing a different website.
            </AlertDescription>
          </Alert>
        ) : (
          <>
            <ScrollArea className="h-[400px] rounded-lg border">
              <div className="p-4 space-y-3">
                {keywords.map((keyword) => (
                  <div
                    key={keyword.id}
                    className="flex items-center gap-4 p-4 rounded-lg bg-card hover:bg-accent/5 transition-colors cursor-pointer"
                    onClick={() => handleSelectKeyword(keyword.id)}
                  >
                    <Checkbox
                      checked={selectedIds.includes(keyword.id)}
                      onCheckedChange={() => handleSelectKeyword(keyword.id)}
                      onClick={(e) => e.stopPropagation()}
                    />
                    <div className="flex-1 space-y-2">
                      <div className="flex items-center gap-2">
                        <span className="font-medium">{keyword.keyword}</span>
                        <Badge className={getTypeColor(keyword.type)} variant="secondary">
                          {keyword.type}
                        </Badge>
                      </div>
                      <div className="flex items-center gap-4 text-sm">
                        <div className="flex items-center gap-1">
                          <Search className="h-3 w-3 text-muted-foreground" />
                          <span>Volume: {keyword.search_volume?.toLocaleString() || "N/A"}</span>
                        </div>
                        <div className="flex items-center gap-1">
                          <TrendingUp className={`h-3 w-3 ${getDifficultyColor(keyword.difficulty)}`} />
                          <span className={getDifficultyColor(keyword.difficulty)}>
                            Difficulty: {keyword.difficulty || "N/A"}
                          </span>
                        </div>
                        {keyword.cpc && (
                          <div className="flex items-center gap-1">
                            <span className="text-muted-foreground">
                              CPC: ${keyword.cpc.toFixed(2)}
                            </span>
                          </div>
                        )}
                        {keyword.competition_level && (
                          <Badge variant="outline" className="text-xs">
                            {keyword.competition_level}
                          </Badge>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </ScrollArea>

            <div className="flex items-center justify-between">
              <Alert className="flex-1 mr-4">
                <HelpCircle className="h-4 w-4" />
                <AlertDescription>
                  Each article generation uses 0.5 credits. You can generate up to 5 articles in parallel.
                </AlertDescription>
              </Alert>
              <Button
                onClick={handleProceed}
                disabled={selectedIds.length === 0}
                className="min-w-[150px]"
              >
                Proceed to Generate
                <ChevronRight className="ml-2 h-4 w-4" />
              </Button>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}