import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { toast } from "sonner";
import { Download, Copy, FileText, CheckCircle } from "lucide-react";
import DOMPurify from 'dompurify';

interface ArticleViewerProps {
  article: {
    id: string;
    title: string;
    content: string;
    htmlContent?: string;
    pdfUrl?: string;
    sources?: Array<{ uri: string; title: string }>;
    wordCount?: number;
    imageCount?: number;
  };
  open: boolean;
  onClose: () => void;
}

export function ArticleViewer({ article, open, onClose }: ArticleViewerProps) {
  const [copied, setCopied] = useState(false);

  // Get HTML content with images
  const htmlContent = article.htmlContent || article.content || '';

  // Sanitize HTML for security
  const sanitizedHTML = DOMPurify.sanitize(htmlContent, {
    ADD_ATTR: ['target', 'rel'],
    ALLOW_DATA_ATTR: true
  });

  // Copy article content to clipboard
  const handleCopy = async () => {
    try {
      // Create a temporary div to extract text from HTML
      const tempDiv = document.createElement('div');
      tempDiv.innerHTML = sanitizedHTML;

      // Get text content
      const textContent = tempDiv.innerText || tempDiv.textContent || '';

      await navigator.clipboard.writeText(textContent);
      setCopied(true);
      toast.success('Article copied to clipboard!');

      setTimeout(() => setCopied(false), 2000);
    } catch (error) {
      console.error('Copy failed:', error);
      toast.error('Failed to copy article');
    }
  };

  // Copy HTML with formatting
  const handleCopyHTML = async () => {
    try {
      await navigator.clipboard.writeText(htmlContent);
      toast.success('HTML copied to clipboard!');
    } catch (error) {
      console.error('Copy HTML failed:', error);
      toast.error('Failed to copy HTML');
    }
  };

  // Download as Markdown with embedded images
  const handleDownloadMarkdown = async () => {
    try {
      console.log('📝 Converting HTML to Markdown...');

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

      // Convert images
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

      // Add metadata
      markdown = `# ${article.title}\n\n**Generated**: ${new Date().toLocaleString()}\n**Word Count**: ${article.wordCount || 'N/A'}\n\n---\n\n${markdown}`;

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

      toast.success('📝 Markdown file downloaded with images!');
    } catch (error) {
      console.error('Markdown download failed:', error);
      toast.error('Failed to download Markdown');
    }
  };

  // Download PDF
  const handleDownloadPDF = () => {
    if (article.pdfUrl) {
      const link = document.createElement('a');
      link.href = article.pdfUrl;
      link.download = `${article.title.replace(/[^a-z0-9]/gi, '_')}.pdf`;
      link.target = '_blank';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      toast.success('📄 PDF download started!');
    } else {
      toast.error('PDF not available');
    }
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-2xl">{article.title}</DialogTitle>
          <DialogDescription>
            {article.wordCount && `${article.wordCount.toLocaleString()} words`}
            {article.imageCount && ` • ${article.imageCount} images`}
          </DialogDescription>
        </DialogHeader>

        {/* Action Buttons */}
        <div className="flex gap-2 flex-wrap my-4">
          <Button onClick={handleCopy} variant="outline" size="sm">
            {copied ? <CheckCircle className="h-4 w-4 mr-2" /> : <Copy className="h-4 w-4 mr-2" />}
            {copied ? 'Copied!' : 'Copy Text'}
          </Button>

          <Button onClick={handleCopyHTML} variant="outline" size="sm">
            <FileText className="h-4 w-4 mr-2" />
            Copy HTML
          </Button>

          <Button onClick={handleDownloadMarkdown} variant="outline" size="sm">
            <Download className="h-4 w-4 mr-2" />
            Download MD
          </Button>

          {article.pdfUrl && (
            <Button onClick={handleDownloadPDF} variant="default" size="sm">
              <Download className="h-4 w-4 mr-2" />
              Download PDF
            </Button>
          )}
        </div>

        {/* Article Content with Images */}
        <div
          className="prose prose-lg max-w-none"
          dangerouslySetInnerHTML={{ __html: sanitizedHTML }}
          style={{
            lineHeight: '1.8',
            fontSize: '16px'
          }}
        />

        {/* Sources */}
        {article.sources && article.sources.length > 0 && (
          <div className="mt-8 pt-4 border-t">
            <h3 className="text-lg font-semibold mb-3">Sources</h3>
            <ul className="space-y-2">
              {article.sources.map((source: any, idx: number) => (
                <li key={idx}>
                  <a
                    href={source.uri}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-blue-600 hover:underline"
                  >
                    {source.title || source.uri}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
