import { useEffect, useMemo, useState } from "react";
import { firebaseAPIClient } from "@/lib/firebase-client";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Checkbox } from "@/components/ui/checkbox";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";

interface StoredKeywordsProps {
  userId: string;
  userCredits: number;
  onCreditsUsed: () => void;
}

interface KeywordRow {
  id: string;
  keyword: string;
  type: string;
  search_volume: number | null;
  difficulty: number | null;
  cpc: number | null;
  competition_level: string | null;
  created_at: string;
  completed: boolean; // derived
}

export function StoredKeywords({ userId, userCredits, onCreditsUsed }: StoredKeywordsProps) {
  const [loading, setLoading] = useState(true);
  const [rows, setRows] = useState<KeywordRow[]>([]);
  const [selected, setSelected] = useState<Set<string>>(new Set());

  useEffect(() => {
    const load = async () => {
      try {
        setLoading(true);
        console.log('🔥 Loading stored keywords for user:', userId);

        // Check cache first
        const cacheKey = `stored_keywords_${userId}`;
        const lastFetch = localStorage.getItem(`${cacheKey}_timestamp`);
        const cachedData = localStorage.getItem(cacheKey);
        const now = Date.now();

        // Use cache if less than 5 minutes old
        if (lastFetch && cachedData && (now - parseInt(lastFetch)) < 300000) {
          console.log('✅ Using cached keyword data');
          setRows(JSON.parse(cachedData));
          setLoading(false);
          return;
        }

        // Fetch fresh data
        const [keywordsResponse, articlesResponse] = await Promise.all([
          firebaseAPIClient.getUserKeywords(),
          // Only fetch recent articles for completion status - much more efficient
          firebaseAPIClient.getUserArticles(50, 0)
        ]);

        const keywords = keywordsResponse.keywords || [];
        const articles = articlesResponse.articles || [];

        // Create a set of completed keyword names
        const completedSet = new Set<string>();
        articles.forEach((article: any) => {
          if (article.status === "completed" && article.keyword) {
            completedSet.add(article.keyword.toLowerCase());
          }
        });

        const mapped: KeywordRow[] = keywords.map((k: any) => ({
          id: k.id,
          keyword: k.keyword,
          type: k.type,
          search_volume: k.search_volume,
          difficulty: k.difficulty,
          cpc: k.cpc,
          competition_level: k.competition_level,
          created_at: k.created_at,
          completed: completedSet.has(k.keyword?.toLowerCase()),
        }));

        // Sort: incomplete first, then completed
        mapped.sort((a, b) => Number(a.completed) - Number(b.completed));

        setRows(mapped);

        // Cache the results
        localStorage.setItem(cacheKey, JSON.stringify(mapped));
        localStorage.setItem(`${cacheKey}_timestamp`, now.toString());

        console.log('✅ Stored keywords loaded successfully:', mapped.length);
      } catch (e) {
        console.error('❌ Error loading stored keywords:', e);
        toast.error("Failed to load stored keywords");
      } finally {
        setLoading(false);
      }
    };

    // Only load if we don't have data or userId changed
    if (rows.length === 0 || !rows.some(r => r.id)) {
      load();
    }
  }, [userId]);

  const allSelected = useMemo(() => rows.length > 0 && selected.size === rows.length, [rows, selected]);

  const toggleAll = () => {
    if (allSelected) setSelected(new Set());
    else setSelected(new Set(rows.map((r) => r.id)));
  };

  const toggleOne = (id: string) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleProceed = async () => {
    if (selected.size === 0) {
      toast.error("Select at least one keyword");
      return;
    }

    if (userCredits < selected.size) {
      toast.error(`Insufficient credits. Need ${selected.size} credits but have ${userCredits}.`);
      return;
    }

    toast.success(`Generating articles for ${selected.size} keywords...`);

    // Generate articles for selected keywords
    try {
      for (const keywordId of selected) {
        const keyword = rows.find(r => r.id === keywordId);
        if (keyword) {
          console.log(`🚀 Generating article for keyword: ${keyword.keyword}`);
          await firebaseAPIClient.generateArticle(keyword.keyword);
        }
      }

      onCreditsUsed(); // Refresh credits
      setSelected(new Set()); // Clear selection
      toast.success('Article generation started successfully!');

      // Clear cache to force refresh on next load instead of full page reload
      const cacheKey = `stored_keywords_${userId}`;
      localStorage.removeItem(cacheKey);
      localStorage.removeItem(`${cacheKey}_timestamp`);

      // Invalidate articles cache too
      localStorage.removeItem(`articles_last_fetch_${userId}`);

    } catch (error: any) {
      console.error('Article generation failed:', error);
      toast.error(error.message || 'Failed to generate articles');
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Stored Keywords</CardTitle>
        <CardDescription>
          Your full keyword library. Completed ones are listed last and can be regenerated anytime.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="text-sm text-muted-foreground">Selected: {selected.size}</div>
          <Button variant="outline" size="sm" onClick={toggleAll}>{allSelected ? "Deselect All" : "Select All"}</Button>
        </div>

        {loading ? (
          <div className="h-40 flex items-center justify-center text-muted-foreground">
            <Loader2 className="h-5 w-5 animate-spin mr-2" /> Loading keywords
          </div>
        ) : rows.length === 0 ? (
          <div className="h-40 flex items-center justify-center text-muted-foreground">No keywords yet</div>
        ) : (
          <ScrollArea className="h-96 border rounded-md">
            <div className="divide-y">
              {rows.map((k) => (
                <div key={k.id} className="flex items-center gap-3 p-3">
                  <Checkbox checked={selected.has(k.id)} onCheckedChange={() => toggleOne(k.id)} />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-medium truncate">{k.keyword}</span>
                      {k.completed && <Badge variant="secondary">Complete</Badge>}
                      <Badge variant="outline" className="capitalize">{k.type}</Badge>
                    </div>
                    <div className="text-xs text-muted-foreground mt-1">
                      Vol: {k.search_volume ?? "-"} • Diff: {k.difficulty ?? "-"} • CPC: {k.cpc ? `£${k.cpc.toFixed(2)}` : "-"} • Comp: {k.competition_level ?? "-"}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </ScrollArea>
        )}

        <Button className="w-full" onClick={handleProceed} disabled={selected.size === 0 || userCredits < selected.size}>
          Generate Articles ({selected.size} credits needed)
        </Button>
      </CardContent>
    </Card>
  );
}
