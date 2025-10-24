import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Progress } from "@/components/ui/progress";
import { toast } from "sonner";
import { Globe, Loader2, AlertCircle, Search, CheckCircle, Sparkles } from "lucide-react";
import { z } from "zod";
import { firebaseWebsiteAnalysisService } from "@/lib/firebase-client";

const urlSchema = z.object({
  url: z.string().trim().url({ message: "Please enter a valid URL" }).max(500),
});

interface UrlAnalyzerProps {
  userId: string;
  userCredits: number;
  onCrawlComplete: (crawlId: string) => void;
  onCreditsUsed: () => void;
}

export function UrlAnalyzer({ userId, userCredits, onCrawlComplete, onCreditsUsed }: UrlAnalyzerProps) {
  const [url, setUrl] = useState("");
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [currentStatus, setCurrentStatus] = useState("");

  const handleAnalyze = async (e: React.FormEvent) => {
    e.preventDefault();

    try {
      const validatedData = urlSchema.parse({ url });

      if (userCredits < 1) {
        toast.error("Insufficient credits. Please purchase more credits to continue.");
        return;
      }

      setIsAnalyzing(true);
      setProgress(10);
      setCurrentStatus("Starting website analysis...");

      // Cloud system handles credit deduction automatically
      setProgress(30);
      setCurrentStatus("Connecting to cloud services and starting crawl...");

      // Perform website analysis with Firebase Cloud Functions
      const analysisResult = await firebaseWebsiteAnalysisService.analyzeWebsite({
        url: validatedData.url,
        userId
      });

      setProgress(100);
      setCurrentStatus("Crawl started successfully!");

      onCreditsUsed();
      toast.success(`🚀 ${analysisResult.message || 'Website crawl started successfully!'} Keywords will be extracted automatically.`);
      onCrawlComplete(analysisResult.crawlId);

    } catch (error: any) {
      console.error("Analysis error:", error);
      if (error instanceof z.ZodError) {
        toast.error(error.errors[0].message);
      } else if (error?.message?.includes("Insufficient credits")) {
        toast.error("Insufficient credits. Please purchase more credits to continue.");
      } else if (error?.message?.includes("Failed to fetch")) {
        toast.error("Unable to access the website. Please check the URL and try again.");
      } else if (typeof error?.message === "string") {
        toast.error(error.message);
      } else {
        toast.error("Failed to analyze website. Please try again.");
      }
    } finally {
      setIsAnalyzing(false);
      setProgress(0);
      setCurrentStatus("");
    }
  };

  return (
    <Card className="bg-gradient-to-br from-card to-card/80 border-border/50">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <div className="p-2 rounded-lg bg-gradient-to-br from-primary/20 to-accent/20">
            <Sparkles className="h-5 w-5 text-primary" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent font-bold">
                AI-Powered Content Workflow
              </span>
            </div>
            <p className="text-sm text-muted-foreground font-normal mt-1">
              Automated: Analyze → Extract Keywords → Generate Articles
            </p>
          </div>
        </CardTitle>
        <CardDescription>
          Enter any website URL to automatically analyze, extract SEO keywords, and prepare for article generation
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        <form onSubmit={handleAnalyze} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="url">Website URL</Label>
            <div className="flex gap-2">
              <Input
                id="url"
                type="url"
                placeholder="https://example.com"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                disabled={isAnalyzing}
                className="flex-1"
              />
              <Button
                type="submit"
                disabled={isAnalyzing || userCredits < 1}
                className="bg-gradient-to-r from-primary to-accent hover:from-primary/90 hover:to-accent/90 transition-all duration-200 px-6"
              >
                {isAnalyzing ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Processing...
                  </>
                ) : (
                  <>
                    <Sparkles className="mr-2 h-4 w-4" />
                    Start Analysis
                  </>
                )}
              </Button>
            </div>
          </div>
        </form>

        {userCredits < 1 && (
          <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>
              You need at least 1 credit to analyze a website. Please purchase credits to continue.
            </AlertDescription>
          </Alert>
        )}

        {isAnalyzing && (
          <div className="space-y-3">
            <div className="flex items-center justify-between text-sm">
              <span className="text-muted-foreground">{currentStatus}</span>
              <span className="font-medium">{progress}%</span>
            </div>
            <Progress value={progress} className="h-2" />
          </div>
        )}

        <Alert className="border-primary/20 bg-gradient-to-r from-primary/5 to-accent/5">
          <div className="p-1 rounded-md bg-gradient-to-br from-primary/20 to-accent/20">
            <Sparkles className="h-3 w-3 text-primary" />
          </div>
          <AlertDescription>
            <strong className="text-primary">Automated AI Workflow:</strong>
            <ul className="mt-2 space-y-1 text-sm">
              <li>• <strong>Direct API crawling</strong> - No edge functions, pure performance</li>
              <li>• <strong>Smart keyword extraction</strong> - AI-powered content analysis</li>
              <li>• <strong>Real-time metrics</strong> - Search volume and competition data</li>
              <li>• <strong>Instant article generation</strong> - Ready for content creation</li>
              <li>• <strong>1 credit per analysis</strong> - Professional grade results</li>
            </ul>
          </AlertDescription>
        </Alert>
      </CardContent>
    </Card>
  );
}