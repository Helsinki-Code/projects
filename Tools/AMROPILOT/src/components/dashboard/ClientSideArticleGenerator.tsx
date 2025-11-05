import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { toast } from "sonner";
import { generateFullArticle, type Article, type GenerationOptions } from "@/lib/article-generator";
import { firebaseAPIClient } from "@/lib/firebase-client";
import DownloadButton from "@/components/DownloadButton";
import {
  Loader2,
  Sparkles,
  AlertCircle,
  CheckCircle2,
  FileText,
  Image as ImageIcon,
  Link as LinkIcon,
  ExternalLink,
  Settings,
  ChevronDown,
  ChevronUp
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

interface ClientSideArticleGeneratorProps {
  selectedKeywords: KeywordObject[];
  onGenerationComplete: () => void;
}

interface ArticleProgress {
  keyword: string;
  status: 'pending' | 'generating' | 'completed' | 'failed';
  progress: number;
  currentStage: string;
  article?: Article;
}

export function ClientSideArticleGenerator({
  selectedKeywords,
  onGenerationComplete
}: ClientSideArticleGeneratorProps) {
  const [isGenerating, setIsGenerating] = useState(false);
  const [currentStatus, setCurrentStatus] = useState("");
  const [progress, setProgress] = useState(0);
  const [generatedArticles, setGeneratedArticles] = useState<Article[]>([]);
  const [articleProgressList, setArticleProgressList] = useState<ArticleProgress[]>([]);

  // Generation options
  const [showOptions, setShowOptions] = useState(false);
  const [includeImages, setIncludeImages] = useState(true);
  const [includeInternalLinks, setIncludeInternalLinks] = useState(false);
  const [internalLinkUrl, setInternalLinkUrl] = useState("");
  const [includeExternalLinks, setIncludeExternalLinks] = useState(true);

  const startGeneration = async () => {
    if (selectedKeywords.length === 0) {
      toast.error("Please select at least one keyword");
      return;
    }

    if (selectedKeywords.length > 6) {
      toast.error("Maximum 6 keywords can be selected for parallel article generation");
      return;
    }

    // Validate internal link URL if enabled
    if (includeInternalLinks && !internalLinkUrl.trim()) {
      toast.error("Please provide a URL for internal linking or disable internal links");
      return;
    }

    setIsGenerating(true);
    setGeneratedArticles([]);
    setProgress(0);
    setCurrentStatus("Starting article generation...");

    // Initialize progress tracking for each keyword
    const initialProgress: ArticleProgress[] = selectedKeywords.map(kw => ({
      keyword: kw.keyword,
      status: 'pending' as const,
      progress: 0,
      currentStage: 'Waiting to start...'
    }));
    setArticleProgressList(initialProgress);

    try {
      const articles: Article[] = [];
      let completedCount = 0;

      setCurrentStatus(`Starting parallel generation of ${selectedKeywords.length} articles...`);

      // Prepare generation options
      const options: GenerationOptions = {
        includeImages,
        includeInternalLinks,
        internalLinkUrl: includeInternalLinks ? internalLinkUrl.trim() : undefined,
        includeExternalLinks
      };

      // Generate articles in parallel
      const articlePromises = selectedKeywords.map(async (keyword, index) => {
        const keywordNumber = index + 1;
        const updateStatus = (status: string, progressPercent: number = 0) => {
          setCurrentStatus(`[Keyword ${keywordNumber}/${selectedKeywords.length}] ${keyword.keyword}: ${status}`);

          // Update individual article progress
          setArticleProgressList(prev => prev.map((item, i) =>
            i === index
              ? { ...item, status: 'generating' as const, currentStage: status, progress: progressPercent }
              : item
          ));
        };

        try {
          console.log(`🚀 Starting article generation for: ${keyword.keyword}`);
          updateStatus('Starting generation...', 0);

          const article = await generateFullArticle(keyword.keyword, updateStatus, options);

          // Save article to database
          try {
            updateStatus(`Saving article to database...`, 90);
            await firebaseAPIClient.saveArticle({
              title: article.title,
              keyword: keyword.keyword,
              htmlContent: article.htmlContent,
              sources: article.sources
            });
            console.log(`💾 Article saved to database: ${article.title}`);
            updateStatus(`Article completed and saved!`, 100);

            // Update to completed status
            setArticleProgressList(prev => prev.map((item, i) =>
              i === index
                ? { ...item, status: 'completed' as const, progress: 100, article }
                : item
            ));

            toast.success(`✅ Article completed: ${article.title}`);
          } catch (saveError) {
            console.error(`❌ Failed to save article to database:`, saveError);
            toast.error(`Article generated but failed to save: ${article.title}`);

            setArticleProgressList(prev => prev.map((item, i) =>
              i === index
                ? { ...item, status: 'failed' as const, currentStage: 'Failed to save' }
                : item
            ));
          }

          // Update progress in a thread-safe way
          completedCount++;
          const progressPercent = Math.round((completedCount / selectedKeywords.length) * 100);
          setProgress(progressPercent);

          return article;

        } catch (error) {
          console.error(`❌ Failed to generate article for ${keyword.keyword}:`, error);
          toast.error(`Failed to generate article for ${keyword.keyword}: ${error instanceof Error ? error.message : 'Unknown error'}`);

          setArticleProgressList(prev => prev.map((item, i) =>
            i === index
              ? { ...item, status: 'failed' as const, currentStage: 'Generation failed' }
              : item
          ));

          throw error;
        }
      });

      // Wait for all articles to complete and collect results
      const results = await Promise.allSettled(articlePromises);
      const successfulArticles = results
        .filter((result): result is PromiseFulfilledResult<Article> => result.status === 'fulfilled')
        .map(result => result.value);

      articles.push(...successfulArticles);
      setGeneratedArticles(articles);

      setProgress(100);
      setCurrentStatus("All articles completed!");

      const successCount = articles.length;
      const totalCount = selectedKeywords.length;

      if (successCount === totalCount) {
        toast.success(
          `🎉 Successfully generated and saved all ${successCount} articles! You can now find them in the "My Articles" section.`,
          { duration: 6000 }
        );
      } else {
        toast.success(
          `✅ Generated ${successCount} out of ${totalCount} articles. Check the "My Articles" section to view completed articles.`,
          { duration: 6000 }
        );
      }

      // Call completion callback after delay
      setTimeout(() => {
        onGenerationComplete();
      }, 2000);

    } catch (error) {
      console.error("❌ Article generation error:", error);
      toast.error(`Generation failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
      setCurrentStatus("Generation failed");
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <>
      <Card className="border border-primary/30 bg-card shadow-[0_0_30px_rgba(0,255,255,0.15)] backdrop-blur-sm">
        <CardHeader className="border-b border-primary/20 bg-gradient-to-r from-primary/5 to-accent/5">
          <CardTitle className="flex items-center gap-2 text-foreground">
            <Sparkles className="w-5 h-5 text-primary animate-pulse" />
            AI Article Generator
          </CardTitle>
          <CardDescription className="text-muted-foreground">
            Generate up to 6 high-quality, SEO-optimized articles simultaneously with advanced customization options
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">

          {!isGenerating && generatedArticles.length === 0 && (
            <>
              <Alert className="border border-primary/40 bg-primary/5 shadow-[0_0_20px_rgba(0,255,255,0.1)]">
                <Sparkles className="h-4 w-4 text-primary" />
                <AlertDescription className="text-foreground">
                  <strong className="text-primary">Parallel AI Generation:</strong> {selectedKeywords.length} {selectedKeywords.length === 1 ? 'keyword' : 'keywords'} selected
                  <br />
                  <small className="text-muted-foreground">Generate {selectedKeywords.length} {selectedKeywords.length === 1 ? 'article' : 'articles'} simultaneously with AI-powered content and images</small>
                </AlertDescription>
              </Alert>

              {/* Advanced Options Panel */}
              <Card className="border-2 border-dashed border-primary/40 bg-secondary/50">
                <CardHeader className="pb-3">
                  <Button
                    variant="ghost"
                    onClick={() => setShowOptions(!showOptions)}
                    className="w-full flex items-center justify-between p-0 h-auto hover:bg-primary/10"
                  >
                    <div className="flex items-center gap-2 text-primary">
                      <Settings className="w-4 h-4" />
                      <span className="font-semibold">Advanced Generation Options</span>
                    </div>
                    {showOptions ? <ChevronUp className="w-4 h-4 text-primary" /> : <ChevronDown className="w-4 h-4 text-primary" />}
                  </Button>
                </CardHeader>
                {showOptions && (
                  <CardContent className="space-y-4 pt-0">
                    {/* Images Toggle */}
                    <div className="flex items-center justify-between p-4 bg-secondary border border-primary/20 rounded-lg hover:border-primary/40 transition-colors shadow-[0_0_15px_rgba(0,255,255,0.05)]">
                      <div className="flex items-center gap-3">
                        <ImageIcon className="w-5 h-5 text-primary" />
                        <div>
                          <Label htmlFor="include-images" className="font-medium cursor-pointer text-foreground">Include AI Images</Label>
                          <p className="text-xs text-muted-foreground">Generate and embed AI-generated images throughout the article</p>
                        </div>
                      </div>
                      <Switch
                        id="include-images"
                        checked={includeImages}
                        onCheckedChange={setIncludeImages}
                      />
                    </div>

                    {/* External Links Toggle */}
                    <div className="flex items-center justify-between p-4 bg-secondary border border-primary/20 rounded-lg hover:border-primary/40 transition-colors shadow-[0_0_15px_rgba(0,255,255,0.05)]">
                      <div className="flex items-center gap-3">
                        <ExternalLink className="w-5 h-5 text-primary" />
                        <div>
                          <Label htmlFor="include-external" className="font-medium cursor-pointer text-foreground">Include External Links</Label>
                          <p className="text-xs text-muted-foreground">Add high-authority external references (Wikipedia, .edu, .gov)</p>
                        </div>
                      </div>
                      <Switch
                        id="include-external"
                        checked={includeExternalLinks}
                        onCheckedChange={setIncludeExternalLinks}
                      />
                    </div>

                    {/* Internal Links Toggle with URL Input */}
                    <div className="p-4 bg-secondary border border-primary/20 rounded-lg hover:border-primary/40 transition-colors space-y-3 shadow-[0_0_15px_rgba(0,255,255,0.05)]">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <LinkIcon className="w-5 h-5 text-primary" />
                          <div>
                            <Label htmlFor="include-internal" className="font-medium cursor-pointer text-foreground">Include Internal Links</Label>
                            <p className="text-xs text-muted-foreground">Automatically add contextual internal links from your website</p>
                          </div>
                        </div>
                        <Switch
                          id="include-internal"
                          checked={includeInternalLinks}
                          onCheckedChange={setIncludeInternalLinks}
                        />
                      </div>

                      {includeInternalLinks && (
                        <div className="space-y-2 pl-8">
                          <Label htmlFor="internal-url" className="text-sm text-primary font-medium">Website URL to scrape for internal links</Label>
                          <Input
                            id="internal-url"
                            type="url"
                            placeholder="https://example.com"
                            value={internalLinkUrl}
                            onChange={(e) => setInternalLinkUrl(e.target.value)}
                            className="text-sm bg-background border-primary/30 focus:border-primary"
                          />
                          <p className="text-xs text-muted-foreground">
                            We'll scrape this URL to find relevant pages for contextual internal linking
                          </p>
                        </div>
                      )}
                    </div>

                    <Alert className="border border-primary/30 bg-primary/5">
                      <AlertCircle className="h-4 w-4 text-primary" />
                      <AlertDescription className="text-xs text-foreground">
                        <strong className="text-primary">The AI will strictly follow your selected options.</strong> Disabled features will be completely excluded from the generated articles.
                      </AlertDescription>
                    </Alert>
                  </CardContent>
                )}
              </Card>

              <Button
                onClick={startGeneration}
                disabled={selectedKeywords.length === 0}
                className="w-full bg-gradient-to-r from-primary to-accent hover:from-primary/90 hover:to-accent/90 text-primary-foreground font-bold shadow-[0_0_40px_rgba(0,255,255,0.4)] border border-primary disabled:opacity-50 disabled:cursor-not-allowed"
                size="lg"
              >
                <Sparkles className="w-5 h-5 mr-2 animate-pulse" />
                Generate {selectedKeywords.length} {selectedKeywords.length === 1 ? 'Article' : 'Articles'} with AI
              </Button>
            </>
          )}

          {isGenerating && (
            <div className="space-y-4">
              {/* Overall Progress */}
              <div className="space-y-2">
                <div className="flex justify-between text-sm font-medium">
                  <span>Overall Progress</span>
                  <span>{progress}%</span>
                </div>
                <Progress value={progress} className="h-3" />
              </div>

              {/* Individual Article Progress Cards */}
              <div className="space-y-3">
                <h3 className="text-sm font-semibold text-gray-700">Article Generation Status:</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {articleProgressList.map((item, index) => (
                    <Card
                      key={index}
                      className={`border-2 transition-all duration-300 ${
                        item.status === 'completed'
                          ? 'border-green-500 bg-green-50'
                          : item.status === 'failed'
                          ? 'border-red-500 bg-red-50'
                          : item.status === 'generating'
                          ? 'border-blue-500 bg-blue-50 shadow-lg shadow-blue-200'
                          : 'border-gray-200 bg-gray-50'
                      }`}
                    >
                      <CardContent className="p-4 space-y-2">
                        {/* Keyword and Status Icon */}
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2 flex-1 min-w-0">
                            <div className={`w-2 h-2 rounded-full shrink-0 ${
                              item.status === 'completed'
                                ? 'bg-green-500'
                                : item.status === 'failed'
                                ? 'bg-red-500'
                                : item.status === 'generating'
                                ? 'bg-blue-500 animate-pulse'
                                : 'bg-gray-400'
                            }`} />
                            <h4 className="font-semibold text-sm truncate">{item.keyword}</h4>
                          </div>
                          {item.status === 'completed' && <CheckCircle2 className="w-5 h-5 text-green-600 shrink-0" />}
                          {item.status === 'failed' && <AlertCircle className="w-5 h-5 text-red-600 shrink-0" />}
                          {item.status === 'generating' && <Loader2 className="w-5 h-5 text-blue-600 animate-spin shrink-0" />}
                        </div>

                        {/* Progress Bar */}
                        {item.status === 'generating' && (
                          <div className="space-y-1">
                            <Progress
                              value={item.progress}
                              className="h-2"
                            />
                            <p className="text-xs text-gray-600">{item.progress}% - {item.currentStage}</p>
                          </div>
                        )}

                        {/* Status Text */}
                        {item.status === 'pending' && (
                          <p className="text-xs text-gray-500">Waiting in queue...</p>
                        )}
                        {item.status === 'completed' && (
                          <p className="text-xs text-green-600 font-medium">✓ Generated successfully!</p>
                        )}
                        {item.status === 'failed' && (
                          <p className="text-xs text-red-600 font-medium">✗ {item.currentStage}</p>
                        )}
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Generated Articles Display */}
          {generatedArticles.length > 0 && (
            <div className="space-y-4">
              <div className="flex items-center gap-2 text-green-600">
                <CheckCircle2 className="w-5 h-5" />
                <span className="font-medium">Generated Articles ({generatedArticles.length})</span>
              </div>

              <div className="space-y-3">
                {generatedArticles.map((article, index) => (
                  <div key={index} className="border rounded-lg p-4 bg-gray-50">
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <h3 className="font-semibold text-lg text-gray-800 mb-2">
                          {article.title}
                        </h3>
                        <div className="flex items-center gap-4 text-sm text-gray-600 mb-3">
                          <div className="flex items-center gap-1">
                            <FileText className="w-4 h-4" />
                            <span>{article.htmlContent.length} chars</span>
                          </div>
                          <div className="flex items-center gap-1">
                            <ImageIcon className="w-4 h-4" />
                            <span>{(article.htmlContent.match(/<img/g) || []).length} images</span>
                          </div>
                          <div className="flex items-center gap-1">
                            <AlertCircle className="w-4 h-4" />
                            <span>{article.sources.length} sources</span>
                          </div>
                        </div>

                        {/* Article Preview */}
                        <div
                          id={`article-${index}`}
                          className="prose max-w-none bg-white p-6 rounded border"
                          dangerouslySetInnerHTML={{ __html: article.htmlContent }}
                        />

                        {/* Sources */}
                        {article.sources.length > 0 && (
                          <div className="mt-4">
                            <h4 className="font-medium text-sm text-gray-700 mb-2">Sources:</h4>
                            <ul className="text-xs text-gray-600 space-y-1">
                              {article.sources.slice(0, 5).map((source, i) => (
                                <li key={i}>
                                  <a
                                    href={source.uri}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="text-blue-600 hover:underline"
                                  >
                                    {source.title}
                                  </a>
                                </li>
                              ))}
                            </ul>
                          </div>
                        )}
                      </div>

                      {/* Download Button for this article */}
                      <div className="ml-4">
                        <DownloadButton
                          elementId={`article-${index}`}
                          fileName={article.title}
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </>
  );
}

export default ClientSideArticleGenerator;