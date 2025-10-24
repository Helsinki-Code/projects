import html2pdf from 'html2pdf.js';
import { Article } from '../types';

interface PDFOptions {
  filename?: string;
  margin?: number | number[];
  format?: string;
  orientation?: 'portrait' | 'landscape';
  quality?: number;
}

/**
 * Client-side PDF generator using html2pdf.js
 * Completely bypasses server-side CORS issues!
 */
export class ClientPDFGenerator {

  /**
   * Generate PDF from article data - runs entirely in browser
   */
  async generateArticlePDF(article: Article, options: PDFOptions = {}): Promise<void> {
    try {
      console.log('📄 CREATING WORKING PDF WITH TEXT FIRST!');

      if (!article.title || !article.content) {
        throw new Error('Article missing title or content!');
      }

      // Create SIMPLE but complete HTML
      const htmlContent = this.createWorkingHTML(article);
      console.log('📄 HTML created, length:', htmlContent.length);

      // Create element with proper setup
      const element = document.createElement('div');
      element.innerHTML = htmlContent;

      // Add to document temporarily
      element.style.position = 'absolute';
      element.style.left = '-9999px';
      element.style.top = '0';
      element.style.width = '800px';
      element.style.background = 'white';
      element.style.padding = '20px';
      document.body.appendChild(element);

      console.log('📄 Element added to DOM, generating PDF...');

      // Wait for images to load before generating PDF
      await this.waitForImages(element);

      // CORS proxy optimized options for real AI images
      const opt = {
        margin: 1,
        filename: options.filename || `${this.sanitizeFilename(article.title)}.pdf`,
        image: { type: 'jpeg', quality: 0.9 },
        html2canvas: {
          scale: 2,
          logging: true,
          useCORS: true, // Enable CORS for Cloud Functions URLs
          allowTaint: true,
          foreignObjectRendering: false,
          imageTimeout: 30000, // 30 seconds for CORS proxy images
          onclone: (clonedDoc: Document) => {
            console.log('📄 Cloning document for PDF generation with CORS proxy images');
            // Ensure all images are visible in cloned document
            const images = clonedDoc.querySelectorAll('img');
            images.forEach((img, index) => {
              if (img.src.includes('imageProxy')) {
                console.log(`🖼️ CORS proxy image ${index + 1}: ${img.src.substring(0, 80)}...`);
              }
            });
          }
        },
        jsPDF: {
          unit: 'in',
          format: 'letter',
          orientation: 'portrait',
          compress: true
        }
      };

      // Use the working html2pdf approach
      const worker = html2pdf();

      await worker
        .set(opt)
        .from(element)
        .save();

      // Cleanup
      document.body.removeChild(element);

      console.log('✅ WORKING PDF GENERATED!');

    } catch (error) {
      console.error('❌ PDF generation failed:', error);
      throw new Error(`PDF failed: ${error instanceof Error ? error.message : String(error)}`);
    }
  }

  /**
   * Create working HTML that won't break PDF generation
   */
  private createWorkingHTML(article: Article): string {
    const date = new Date().toLocaleDateString();

    return `
      <div style="font-family: Arial, sans-serif; line-height: 1.6; color: #333; padding: 20px;">
        <h1 style="color: #2c3e50; border-bottom: 2px solid #3498db; padding-bottom: 10px;">
          ${this.escapeHtml(article.title)}
        </h1>

        <p style="color: #666; margin-bottom: 20px;">
          Generated on ${date} | Keyword: ${this.escapeHtml(article.keyword || 'N/A')}
        </p>

        ${article.metaDescription ? `
          <p style="font-style: italic; color: #555; margin-bottom: 30px;">
            ${this.escapeHtml(article.metaDescription)}
          </p>
        ` : ''}

        ${article.featuredImage?.url ? `
          <div style="text-align: center; margin: 30px 0;">
            <img src="${article.featuredImage.url}"
                 alt="${this.escapeHtml(article.featuredImage.alt || 'Featured image')}"
                 style="max-width: 100%; height: auto; border-radius: 8px;" />
            ${article.featuredImage.alt ? `
              <p style="font-style: italic; color: #666; font-size: 14px; margin-top: 10px;">
                ${this.escapeHtml(article.featuredImage.alt)}
              </p>
            ` : ''}
          </div>
        ` : ''}

        <div style="font-size: 16px;">
          ${this.convertMarkdown(article.content)}
        </div>

        ${article.inlineImages && article.inlineImages.length > 0 ?
          article.inlineImages.map((img, index) => `
            <div style="text-align: center; margin: 25px 0;">
              <img src="${img.url}"
                   alt="${this.escapeHtml(img.alt || `Inline image ${index + 1}`)}"
                   style="max-width: 80%; height: auto; border-radius: 6px;" />
              ${img.alt ? `
                <p style="font-style: italic; color: #666; font-size: 13px; margin-top: 8px;">
                  ${this.escapeHtml(img.alt)}
                </p>
              ` : ''}
            </div>
          `).join('') : ''
        }

        <div style="margin-top: 40px; padding-top: 20px; border-top: 1px solid #ddd; text-align: center; color: #999; font-size: 12px;">
          Generated by AMRO Pilot AI
        </div>
      </div>
    `;
  }

  /**
   * Convert markdown to HTML safely
   */
  private convertMarkdown(markdown: string): string {
    if (!markdown) return '<p>No content available</p>';

    return markdown
      // Headers
      .replace(/^### (.+$)/gim, '<h3 style="color: #34495e; margin: 20px 0 10px 0;">$1</h3>')
      .replace(/^## (.+$)/gim, '<h2 style="color: #34495e; margin: 25px 0 12px 0;">$1</h2>')
      .replace(/^# (.+$)/gim, '<h1 style="color: #2c3e50; margin: 30px 0 15px 0;">$1</h1>')

      // Bold and italic
      .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
      .replace(/\*(.+?)\*/g, '<em>$1</em>')

      // Convert double line breaks to paragraphs
      .split('\n\n')
      .map(para => para.trim())
      .filter(para => para.length > 0)
      .map(para => `<p style="margin-bottom: 15px; text-align: justify;">${para.replace(/\n/g, '<br>')}</p>`)
      .join('\n');
  }

  /**
   * Create styled HTML from article data
   */
  private createArticleHTML(article: Article): string {
    const currentDate = new Date().toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });

    return `
      <div class="pdf-container">
        <style>
          .pdf-container {
            font-family: 'Georgia', serif;
            line-height: 1.6;
            color: #2c3e50;
            max-width: 800px;
            margin: 0 auto;
            padding: 20px;
          }

          .pdf-header {
            text-align: center;
            border-bottom: 2px solid #3498db;
            padding-bottom: 20px;
            margin-bottom: 30px;
          }

          .pdf-title {
            font-size: 28px;
            font-weight: bold;
            margin: 0 0 10px 0;
            color: #2c3e50;
          }

          .pdf-meta {
            color: #7f8c8d;
            font-size: 14px;
            margin: 5px 0;
          }

          .pdf-description {
            font-style: italic;
            color: #34495e;
            margin: 15px 0;
            font-size: 16px;
          }

          .featured-image {
            text-align: center;
            margin: 30px 0;
            page-break-inside: avoid;
          }

          .featured-image img {
            max-width: 100%;
            height: auto;
            border-radius: 8px;
            box-shadow: 0 4px 12px rgba(0,0,0,0.15);
          }

          .featured-image-caption {
            font-style: italic;
            color: #7f8c8d;
            font-size: 14px;
            margin-top: 10px;
          }

          .pdf-content {
            font-size: 16px;
            line-height: 1.8;
          }

          .pdf-content h1 {
            font-size: 24px;
            color: #2c3e50;
            margin: 30px 0 15px 0;
            border-bottom: 1px solid #ecf0f1;
            padding-bottom: 10px;
          }

          .pdf-content h2 {
            font-size: 20px;
            color: #34495e;
            margin: 25px 0 12px 0;
          }

          .pdf-content h3 {
            font-size: 18px;
            color: #34495e;
            margin: 20px 0 10px 0;
          }

          .pdf-content p {
            margin: 0 0 15px 0;
            text-align: justify;
          }

          .pdf-content ul, .pdf-content ol {
            margin: 15px 0;
            padding-left: 30px;
          }

          .pdf-content li {
            margin: 5px 0;
          }

          .inline-image {
            text-align: center;
            margin: 25px 0;
            page-break-inside: avoid;
          }

          .inline-image img {
            max-width: 80%;
            height: auto;
            border-radius: 6px;
            box-shadow: 0 2px 8px rgba(0,0,0,0.1);
          }

          .inline-image-caption {
            font-style: italic;
            color: #7f8c8d;
            font-size: 13px;
            margin-top: 8px;
          }

          .pdf-footer {
            margin-top: 40px;
            padding-top: 20px;
            border-top: 1px solid #ecf0f1;
            text-align: center;
            color: #95a5a6;
            font-size: 12px;
          }

          .page-break-before {
            page-break-before: always;
          }

          .page-break-after {
            page-break-after: always;
          }

          @media print {
            .pdf-container {
              margin: 0;
              padding: 15px;
            }
          }
        </style>

        <!-- Header -->
        <div class="pdf-header">
          <h1 class="pdf-title">${this.escapeHtml(article.title)}</h1>
          <div class="pdf-meta">Generated on ${currentDate} | Keyword: ${this.escapeHtml(article.keyword)}</div>
          ${article.metaDescription ? `<div class="pdf-description">${this.escapeHtml(article.metaDescription)}</div>` : ''}
        </div>

        <!-- Featured Image -->
        ${this.renderFeaturedImage(article.featuredImage)}

        <!-- Main Content -->
        <div class="pdf-content">
          ${this.formatContentWithInlineImages(article.content, article.inlineImages)}
        </div>

        <!-- Footer -->
        <div class="pdf-footer">
          <p>Generated by AMRO Pilot AI | ${new URL(window.location.href).hostname}</p>
        </div>
      </div>
    `;
  }

  /**
   * Render featured image HTML
   */
  private renderFeaturedImage(featuredImage: any): string {
    if (!featuredImage?.url) return '';

    return `
      <div class="featured-image">
        <img src="${featuredImage.url}" alt="${this.escapeHtml(featuredImage.alt || 'Featured image')}" />
        ${featuredImage.alt ? `<div class="featured-image-caption">${this.escapeHtml(featuredImage.alt)}</div>` : ''}
      </div>
    `;
  }

  /**
   * Format content with inline images inserted at appropriate positions
   */
  private formatContentWithInlineImages(content: string, inlineImages: any[]): string {
    if (!content) return '';

    // Convert markdown to HTML (basic conversion)
    let htmlContent = this.markdownToHtml(content);

    // Insert inline images after every 3rd H2 heading
    if (inlineImages && inlineImages.length > 0) {
      const h2Sections = htmlContent.split(/<h2[^>]*>/i);
      let imageIndex = 0;

      for (let i = 1; i < h2Sections.length && imageIndex < inlineImages.length; i++) {
        if (i % 3 === 0) { // Insert after every 3rd section
          const image = inlineImages[imageIndex];
          if (image?.url) {
            const imageHtml = `
              <div class="inline-image">
                <img src="${image.url}" alt="${this.escapeHtml(image.alt || 'Inline image')}" />
                ${image.alt ? `<div class="inline-image-caption">${this.escapeHtml(image.alt)}</div>` : ''}
              </div>
            `;
            h2Sections[i] = imageHtml + h2Sections[i];
            imageIndex++;
          }
        }
      }

      // Rejoin the sections
      htmlContent = h2Sections[0] + h2Sections.slice(1).map(section => '<h2>' + section).join('');
    }

    return htmlContent;
  }

  /**
   * Basic markdown to HTML conversion
   */
  private markdownToHtml(markdown: string): string {
    return markdown
      // Headers
      .replace(/^### (.*$)/gim, '<h3>$1</h3>')
      .replace(/^## (.*$)/gim, '<h2>$1</h2>')
      .replace(/^# (.*$)/gim, '<h1>$1</h1>')

      // Bold and italic
      .replace(/\*\*\*(.*?)\*\*\*/g, '<strong><em>$1</em></strong>')
      .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
      .replace(/\*(.*?)\*/g, '<em>$1</em>')

      // Lists
      .replace(/^\* (.+$)/gim, '<li>$1</li>')
      .replace(/^(\d+)\. (.+$)/gim, '<li>$1. $2</li>')

      // Wrap lists
      .replace(/(<li>.*<\/li>)/s, '<ul>$1</ul>')

      // Line breaks and paragraphs
      .replace(/\n\n/g, '</p><p>')
      .replace(/^(.+)$/gm, '<p>$1</p>')

      // Clean up empty paragraphs
      .replace(/<p><\/p>/g, '')
      .replace(/<p>(<[hl])/g, '$1')
      .replace(/(<\/h[1-6]>)<\/p>/g, '$1');
  }

  /**
   * Sanitize filename for download
   */
  private sanitizeFilename(title: string): string {
    return title
      .replace(/[^a-z0-9]/gi, '-')
      .replace(/-+/g, '-')
      .replace(/^-|-$/g, '')
      .toLowerCase()
      .substring(0, 50);
  }

  /**
   * Wait for all REAL AI images to load properly
   */
  private async waitForImages(element: HTMLElement): Promise<void> {
    const images = Array.from(element.querySelectorAll('img')) as HTMLImageElement[];

    if (images.length === 0) {
      console.log('📄 No images to load');
      return;
    }

    console.log(`📄 Waiting for ${images.length} REAL AI images to load...`);

    const imagePromises = images.map((img, index) => {
      return new Promise<void>((resolve) => {
        if (img.complete && img.naturalHeight !== 0) {
          console.log(`✅ Image ${index + 1} already loaded: ${img.src.substring(0, 50)}...`);
          resolve();
        } else {
          const timeout = setTimeout(() => {
            console.warn(`⚠️ Image ${index + 1} timeout: ${img.src.substring(0, 50)}...`);
            resolve(); // Don't block PDF generation
          }, 15000);

          img.onload = () => {
            clearTimeout(timeout);
            console.log(`✅ Image ${index + 1} loaded: ${img.src.substring(0, 50)}...`);
            resolve();
          };

          img.onerror = (error) => {
            clearTimeout(timeout);
            console.error(`❌ Image ${index + 1} failed to load: ${img.src.substring(0, 50)}...`, error);
            resolve(); // Don't block PDF generation
          };

          // Trigger load if not already loading
          if (!img.src) {
            console.warn(`⚠️ Image ${index + 1} has no src`);
            resolve();
          }
        }
      });
    });

    await Promise.all(imagePromises);
    console.log('✅ All REAL AI images processed for PDF generation!');
  }

  /**
   * Escape HTML characters
   */
  private escapeHtml(text: string): string {
    const map: { [key: string]: string } = {
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#039;'
    };
    return text.replace(/[&<>"']/g, m => map[m]);
  }
}

// Export singleton instance
export const clientPDFGenerator = new ClientPDFGenerator();

// Export default for convenience
export default clientPDFGenerator;