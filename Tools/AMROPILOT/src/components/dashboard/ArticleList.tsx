import { useState, useEffect } from "react";
import { firebaseAPIClient } from "@/lib/firebase-client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { toast } from "sonner";
import { 
  FileText, 
  Download, 
  Eye, 
  Clock, 
  Type,
  Image,
  Link,
  AlertCircle,
  Loader2,
  CheckCircle
} from "lucide-react";
import { format } from "date-fns";

interface FirebaseArticle {
  id: string;
  userId: string;
  crawlId?: string;
  keyword: string;
  instructions?: string;
  title: string;
  content: string;
  wordCount: number;
  status: string;
  createdAt: string;
  updatedAt: string;
}

interface ArticleListProps {
  userId: string;
}

export function ArticleList({ userId }: ArticleListProps) {
  const [articles, setArticles] = useState<FirebaseArticle[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedArticle, setSelectedArticle] = useState<FirebaseArticle | null>(null);
  const [viewDialogOpen, setViewDialogOpen] = useState(false);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);

  useEffect(() => {
    // Only fetch if we don't have articles or userId changed
    if (articles.length === 0 || !articles.some(a => a.userId === userId)) {
      fetchArticles();
    }

    // Only set up interval if user is active (page is visible)
    let interval: NodeJS.Timeout | null = null;

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        // Page became visible, check if we need to refresh (only if data is older than 2 minutes)
        const lastFetch = localStorage.getItem(`articles_last_fetch_${userId}`);
        const now = Date.now();
        if (!lastFetch || (now - parseInt(lastFetch)) > 120000) { // 2 minutes
          fetchArticles();
        }

        // Set up interval only when page is visible
        if (!interval) {
          interval = setInterval(fetchArticles, 120000); // Reduced from 30s to 2 minutes
        }
      } else {
        // Page became hidden, clear interval to save resources
        if (interval) {
          clearInterval(interval);
          interval = null;
        }
      }
    };

    // Initial setup
    handleVisibilityChange();

    // Listen for visibility changes
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      if (interval) {
        clearInterval(interval);
      }
    };
  }, [userId]);

  const fetchArticles = async () => {
    try {
      console.log('🔥 Fetching articles from Firebase for user:', userId);

      // Store fetch timestamp for caching
      localStorage.setItem(`articles_last_fetch_${userId}`, Date.now().toString());

      const response = await firebaseAPIClient.getUserArticles(20, 0);

      if (response?.articles) {
        // Sort by creation date, newest first (handle invalid dates)
        const sortedArticles = response.articles.sort((a: FirebaseArticle, b: FirebaseArticle) => {
          const dateA = a.createdAt && !isNaN(new Date(a.createdAt).getTime()) ? new Date(a.createdAt).getTime() : 0;
          const dateB = b.createdAt && !isNaN(new Date(b.createdAt).getTime()) ? new Date(b.createdAt).getTime() : 0;
          return dateB - dateA;
        });

        setArticles(sortedArticles);
        console.log('✅ Firebase articles loaded:', sortedArticles.length);
      } else {
        setArticles([]);
      }
    } catch (error) {
      console.error("Error fetching articles:", error);
      toast.error("Failed to load articles from Firebase");
      setArticles([]);
    } finally {
      setLoading(false);
    }
  };

  const handleDownloadPDF = async (article: FirebaseArticle) => {
    setDownloadingId(article.id);

    try {
      console.log(`📄 Generating PDF for article: ${article.title}`);

      // Use Firebase function to generate PDF with time-limited download link
      const response = await firebaseAPIClient.generateArticlePDF(article.id);

      if (response.success) {
        // Handle server-side response with download URL
        if (response.downloadUrl && response.downloadUrl !== 'client-side-fallback' && response.downloadUrl !== 'client-side-download') {
          // Server-side generated PDF with time-limited download link
          const link = document.createElement("a");
          link.href = response.downloadUrl;
          link.target = "_blank";
          link.download = response.filename || `${article.title.replace(/[^a-z0-9]/gi, "_")}.pdf`;
          document.body.appendChild(link);
          link.click();
          document.body.removeChild(link);

          const expiryMessage = response.expiresAt
            ? `Download will start automatically. The PDF link is valid until ${new Date(response.expiresAt).toLocaleTimeString()}`
            : 'Download will start automatically.';

          toast.success(`📄 PDF generated successfully with complete article content and AI images!`, {
            description: expiryMessage
          });

          console.log(`✅ Server-side PDF generated: ${response.filename || 'PDF'} (expires: ${response.expiresAt || 'N/A'})`);
        } else {
          // Client-side generated PDF (fallback)
          const fallbackMessage = response.fallbackUsed
            ? 'PDF generated using client-side fallback due to server issues.'
            : 'PDF generated and downloaded directly to your device.';

          toast.success(`📄 PDF downloaded successfully!`, {
            description: fallbackMessage
          });

          console.log(`✅ Client-side PDF generated as ${response.fallbackUsed ? 'fallback' : 'primary method'}`);
        }
      } else {
        throw new Error(response.message || 'PDF generation failed');
      }
    } catch (error: any) {
      console.error("Error generating PDF:", error);
      toast.error("Failed to generate PDF", {
        description: error.message || "Please try again or contact support if the issue persists"
      });
    } finally {
      setDownloadingId(null);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed':
        return 'text-green-600';
      case 'generating':
        return 'text-primary';
      case 'failed':
        return 'text-red-600';
      default:
        return 'text-muted-foreground';
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <>
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FileText className="h-5 w-5" />
            Generated Articles
            <Badge className="bg-gradient-to-r from-primary to-accent text-white">
              Premium AI
            </Badge>
          </CardTitle>
          <CardDescription>
            View and download your AI-generated articles as professional PDFs (2-hour limited links)
          </CardDescription>
        </CardHeader>
        <CardContent>
          {articles.length === 0 ? (
            <Alert>
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>
                No articles available. Generate articles from your selected keywords to see them here.
              </AlertDescription>
            </Alert>
          ) : (
            <ScrollArea className="h-[500px] rounded-lg border">
              <div className="p-4 space-y-4">
                {articles.map((article) => (
                  <Card key={article.id} className="p-4 bg-gradient-to-r from-card/50 to-card border-primary/20">
                    <div className="space-y-3">
                      <div className="flex items-start justify-between">
                        <div className="flex-1 space-y-1">
                          <h3 className="font-semibold line-clamp-2">{article.title}</h3>
                          <p className="text-sm text-muted-foreground">
                            Generated with Advanced AI Technology
                          </p>
                        </div>
                        <Badge
                          className={`ml-2 ${getStatusColor(article.status)}`}
                          variant={article.status === 'completed' ? 'default' : 'secondary'}
                        >
                          {article.status}
                        </Badge>
                      </div>

                      <div className="flex items-center gap-4 text-sm">
                        <div className="flex items-center gap-1">
                          <Type className="h-3 w-3 text-muted-foreground" />
                          <span>{(article.wordCount || 0).toLocaleString()} words</span>
                        </div>
                        <div className="flex items-center gap-1">
                          <CheckCircle className="h-3 w-3 text-primary" />
                          <span className="text-primary">Premium AI</span>
                        </div>
                        <div className="flex items-center gap-1">
                          <Clock className="h-3 w-3 text-muted-foreground" />
                          <span className="text-muted-foreground">
                            {article.createdAt && !isNaN(new Date(article.createdAt).getTime())
                              ? format(new Date(article.createdAt), "MMM d, yyyy")
                              : "Invalid date"
                            }
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => {
                            setSelectedArticle(article);
                            setViewDialogOpen(true);
                          }}
                          className="border-primary/50 hover:border-primary"
                        >
                          <Eye className="mr-1 h-3 w-3" />
                          View
                        </Button>
                        <Button
                          size="sm"
                          onClick={() => handleDownloadPDF(article)}
                          disabled={downloadingId === article.id}
                          className="bg-gradient-to-r from-primary to-accent hover:from-primary/90 hover:to-accent/90"
                        >
                          {downloadingId === article.id ? (
                            <>
                              <Loader2 className="mr-1 h-3 w-3 animate-spin" />
                              Downloading...
                            </>
                          ) : (
                            <>
                              <Download className="mr-1 h-3 w-3" />
                              Download PDF
                            </>
                          )}
                        </Button>
                      </div>

                      <div className="pt-2 border-t">
                        <p className="text-xs text-muted-foreground">
                          Target keyword: <strong>{article.keyword}</strong>
                        </p>
                        <p className="text-xs text-muted-foreground">
                          Generated: {article.createdAt && !isNaN(new Date(article.createdAt).getTime())
                            ? format(new Date(article.createdAt), "PPp")
                            : "Invalid date"
                          }
                        </p>
                      </div>
                    </div>
                  </Card>
                ))}
              </div>
            </ScrollArea>
          )}
        </CardContent>
      </Card>

      <Dialog open={viewDialogOpen} onOpenChange={setViewDialogOpen}>
        <DialogContent className="max-w-4xl max-h-[80vh] overflow-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              {selectedArticle?.title}
              <Badge className="bg-gradient-to-r from-primary to-accent text-white">
                Premium AI
              </Badge>
            </DialogTitle>
            <DialogDescription>
              AI-generated article using advanced language models
            </DialogDescription>
          </DialogHeader>
          {selectedArticle && (
            <div className="space-y-4 mt-4">
              <div className="bg-gradient-to-r from-primary/5 to-accent/5 p-4 rounded-lg border border-primary/20">
                <p className="font-medium text-sm mb-2 text-primary">Article Details:</p>
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div><strong>Target Keyword:</strong> {selectedArticle.keyword}</div>
                  <div><strong>Word Count:</strong> {(selectedArticle.wordCount || 0).toLocaleString()}</div>
                  <div><strong>Status:</strong> {selectedArticle.status}</div>
                  <div><strong>Generated:</strong> {selectedArticle.createdAt && !isNaN(new Date(selectedArticle.createdAt).getTime())
                    ? format(new Date(selectedArticle.createdAt), "PPp")
                    : "Invalid date"
                  }</div>
                </div>
              </div>

              <div className="prose prose-sm max-w-none bg-muted/30 p-4 rounded-lg">
                <h3 className="text-lg font-semibold mb-3 text-primary">🚀 Premium AI Article Content</h3>
                <div className="max-h-96 overflow-y-auto">
                  <div className="text-muted-foreground whitespace-pre-wrap">
                    {selectedArticle.content.substring(0, 2000)}
                    {selectedArticle.content.length > 2000 && '...'}
                  </div>
                </div>

                {selectedArticle.content.length > 2000 && (
                  <Alert className="mt-4 border-primary/20 bg-gradient-to-r from-primary/5 to-accent/5">
                    <AlertCircle className="h-4 w-4 text-primary" />
                    <AlertDescription className="text-primary">
                      <strong>Full content available:</strong> Download the complete article as a professional PDF to see all {(selectedArticle.wordCount || 0).toLocaleString()} words generated by Premium AI.
                    </AlertDescription>
                  </Alert>
                )}
              </div>

              <div className="flex justify-center">
                <Button
                  onClick={() => handleDownloadPDF(selectedArticle)}
                  disabled={downloadingId === selectedArticle.id}
                  className="bg-gradient-to-r from-primary to-accent hover:from-primary/90 hover:to-accent/90"
                >
                  {downloadingId === selectedArticle.id ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Downloading...
                    </>
                  ) : (
                    <>
                      <Download className="mr-2 h-4 w-4" />
                      Download PDF
                    </>
                  )}
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}