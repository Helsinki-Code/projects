import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { toast } from "sonner";
import { generateFullArticle, type Article } from "@/lib/article-generator";
import { firebaseAPIClient } from "@/lib/firebase-client";
import DownloadButton from "@/components/DownloadButton";
import {
  Loader2,
  Sparkles,
  AlertCircle,
  CheckCircle2,
  FileText,
  Image as ImageIcon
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

export function ClientSideArticleGenerator({
  selectedKeywords,
  onGenerationComplete
}: ClientSideArticleGeneratorProps) {
  const [isGenerating, setIsGenerating] = useState(false);
  const [currentStatus, setCurrentStatus] = useState("");
  const [progress, setProgress] = useState(0);
  const [generatedArticles, setGeneratedArticles] = useState<Article[]>([]);

  const startGeneration = async () => {
    if (selectedKeywords.length === 0) {
      toast.error("Please select at least one keyword");
      return;
    }

    if (selectedKeywords.length > 6) {
      toast.error("Maximum 6 keywords can be selected for parallel article generation");
      return;
    }

    setIsGenerating(true);
    setGeneratedArticles([]);
    setProgress(0);
    setCurrentStatus("Starting article generation...");

    try {
      const articles: Article[] = [];
      let completedCount = 0;

      setCurrentStatus(`Starting parallel generation of ${selectedKeywords.length} articles...`);

      // Generate articles in parallel
      const articlePromises = selectedKeywords.map(async (keyword, index) => {
        const keywordNumber = index + 1;
        const updateStatus = (status: string) => {
          setCurrentStatus(`[Keyword ${keywordNumber}/${selectedKeywords.length}] ${keyword.keyword}: ${status}`);
        };

        try {
          console.log(`🚀 Starting article generation for: ${keyword.keyword}`);
          const article = await generateFullArticle(keyword.keyword, updateStatus);

          // Save article to database
          try {
            updateStatus(`Saving article to database...`);
            await firebaseAPIClient.saveArticle({
              title: article.title,
              keyword: keyword.keyword,
              htmlContent: article.htmlContent,
              sources: article.sources
            });
            console.log(`💾 Article saved to database: ${article.title}`);
            updateStatus(`Article completed and saved!`);
            toast.success(`✅ Article completed: ${article.title}`);
          } catch (saveError) {
            console.error(`❌ Failed to save article to database:`, saveError);
            toast.error(`Article generated but failed to save: ${article.title}`);
          }

          // Update progress in a thread-safe way
          completedCount++;
          const progressPercent = Math.round((completedCount / selectedKeywords.length) * 100);
          setProgress(progressPercent);

          return article;

        } catch (error) {
          console.error(`❌ Failed to generate article for ${keyword.keyword}:`, error);
          toast.error(`Failed to generate article for ${keyword.keyword}: ${error instanceof Error ? error.message : 'Unknown error'}`);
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
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Sparkles className="w-5 h-5" />
            Client-Side Article Generator
          </CardTitle>
          <CardDescription>
            Generate high-quality, SEO-optimized articles with AI images using Google's Gemini API
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">

          {!isGenerating && generatedArticles.length === 0 && (
            <>
              <Alert className="border-blue-200 bg-gradient-to-r from-blue-50 to-purple-50">
                <Sparkles className="h-4 w-4 text-blue-600" />
                <AlertDescription className="text-blue-700">
                  <strong>Parallel AI Generation:</strong> {selectedKeywords.length} {selectedKeywords.length === 1 ? 'keyword' : 'keywords'} selected
                  <br />
                  <small>Generate {selectedKeywords.length} {selectedKeywords.length === 1 ? 'article' : 'articles'} simultaneously with AI images using Google's latest models</small>
                </AlertDescription>
              </Alert>

              <Button
                onClick={startGeneration}
                disabled={selectedKeywords.length === 0}
                className="w-full bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700"
                size="lg"
              >
                <Sparkles className="w-4 h-4 mr-2" />
                Generate Articles with AI
              </Button>
            </>
          )}

          {isGenerating && (
            <div className="space-y-4">
              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span>Generation Progress</span>
                  <span>{progress}%</span>
                </div>
                <Progress value={progress} className="h-2" />
                <p className="text-sm text-gray-600">
                  {currentStatus}
                </p>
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