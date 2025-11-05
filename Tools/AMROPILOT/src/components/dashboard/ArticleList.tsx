import { useState, useEffect } from "react";
import { firebaseAPIClient } from "@/lib/firebase-client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { ArticleViewer } from "./ArticleViewer";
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

  const handleDownloadPDF = async (article: any) => {
    try {
      // Direct download from pdfUrl (already generated and stored!)
      if (article.pdfUrl) {
        console.log(`📄 Downloading PDF for: ${article.title}`);

        const link = document.createElement("a");
        link.href = article.pdfUrl;
        link.target = "_blank";
        link.download = `${article.title.replace(/[^a-z0-9]/gi, "_")}.pdf`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);

        // Check if expired
        if (article.expiresAt) {
          const expiryDate = new Date(article.expiresAt);
          const now = new Date();
          const timeLeft = expiryDate.getTime() - now.getTime();
          const hoursLeft = Math.floor(timeLeft / (1000 * 60 * 60));
          const minutesLeft = Math.floor((timeLeft % (1000 * 60 * 60)) / (1000 * 60));

          if (timeLeft > 0) {
            toast.success(`📄 PDF download started!`, {
              description: `Link expires in ${hoursLeft}h ${minutesLeft}m`
            });
          } else {
            toast.warning('PDF link may have expired. Please regenerate if download fails.');
          }
        } else {
          toast.success('📄 PDF download started!');
        }
      } else {
        toast.error('PDF not available. Please try viewing the article instead.');
      }
    } catch (error: any) {
      console.error("Error downloading PDF:", error);
      toast.error("Failed to download PDF");
    }
  };

  const handleDownloadMarkdown = async (article: any) => {
    try {
      console.log('📝 Converting HTML to Markdown with images...');

      const htmlContent = article.htmlContent || article.content || '';

      // Convert HTML to Markdown
      let markdown = htmlContent;

      // Convert headings
      markdown = markdown.replace(/<h1[^>]*>(.*?)<\/h1>/gi, '# $1\n\n');
      markdown = markdown.replace(/<h2[^>]*>(.*?)<\/h2>/gi, '## $1\n\n');
      markdown = markdown.replace(/<h3[^>]*>(.*?)<\/h3>/gi, '### $1\n\n');
      markdown = markdown.replace(/<h4[^>]*>(.*?)<\/h4>/gi, '#### $1\n\n');

      // Convert paragraphs
      markdown = markdown.replace(/<p[^>]*>(.*?)<\/p>/gi, '$1\n\n');

      // Convert links
      markdown = markdown.replace(/<a[^>]*href="([^"]*)"[^>]*>(.*?)<\/a>/gi, '[$2]($1)');

      // Convert images - preserve Firebase Storage URLs!
      markdown = markdown.replace(/<img[^>]*src="([^"]*)"[^>]*alt="([^"]*)"[^>]*>/gi, '![$2]($1)\n\n');

      // Convert lists
      markdown = markdown.replace(/<ul[^>]*>/gi, '');
      markdown = markdown.replace(/<\/ul>/gi, '\n');
      markdown = markdown.replace(/<ol[^>]*>/gi, '');
      markdown = markdown.replace(/<\/ol>/gi, '\n');
      markdown = markdown.replace(/<li[^>]*>(.*?)<\/li>/gi, '- $1\n');

      // Convert bold and italic
      markdown = markdown.replace(/<strong[^>]*>(.*?)<\/strong>/gi, '**$1**');
      markdown = markdown.replace(/<b[^>]*>(.*?)<\/b>/gi, '**$1**');
      markdown = markdown.replace(/<em[^>]*>(.*?)<\/em>/gi, '*$1*');
      markdown = markdown.replace(/<i[^>]*>(.*?)<\/i>/gi, '*$1*');

      // Remove remaining HTML tags
      markdown = markdown.replace(/<[^>]+>/g, '');

      // Clean up multiple newlines
      markdown = markdown.replace(/\n{3,}/g, '\n\n');

      // Add sources section
      if (article.sources && article.sources.length > 0) {
        markdown += '\n\n## Sources\n\n';
        article.sources.forEach((source: any) => {
          markdown += `- [${source.title || source.uri}](${source.uri})\n`;
        });
      }

      // Add metadata header
      markdown = `# ${article.title}\n\n**Generated**: ${new Date().toLocaleString()}\n**Word Count**: ${article.wordCount || 'N/A'}\n**Images**: ${article.imageCount || 'N/A'}\n\n---\n\n${markdown}`;

      // Create blob and download
      const blob = new Blob([markdown], { type: 'text/markdown' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `${article.title.replace(/[^a-z0-9]/gi, '_')}.md`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);

      toast.success('📝 Markdown file downloaded with image links!');
    } catch (error) {
      console.error('Markdown download failed:', error);
      toast.error('Failed to download Markdown');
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

                      <div className="flex items-center gap-2 flex-wrap">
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
                          View Full Article
                        </Button>
                        <Button
                          size="sm"
                          onClick={() => handleDownloadPDF(article)}
                          className="bg-gradient-to-r from-primary to-accent hover:from-primary/90 hover:to-accent/90"
                        >
                          <Download className="mr-1 h-3 w-3" />
                          PDF
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleDownloadMarkdown(article)}
                        >
                          <FileText className="mr-1 h-3 w-3" />
                          MD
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

      {/* New ArticleViewer with full content, images, copy & download */}
      {selectedArticle && (
        <ArticleViewer
          article={selectedArticle}
          open={viewDialogOpen}
          onClose={() => setViewDialogOpen(false)}
        />
      )}
    </>
  );
}