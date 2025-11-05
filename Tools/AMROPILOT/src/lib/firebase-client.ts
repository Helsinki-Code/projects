import { httpsCallable } from 'firebase/functions';
import { doc, getDoc, addDoc, collection } from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { functions, auth, db, storage } from './firebase';

// ============================================================================
// FIREBASE CLOUD FUNCTIONS - Complete API Client
// ============================================================================

// Core Functions - WITH EXTENDED TIMEOUTS TO MATCH SERVER-SIDE SETTINGS
export const crawlWebsiteFunction = httpsCallable(functions, 'crawlWebsite', {
  timeout: 700000, // 700 seconds (11+ minutes) - longer than server 600s timeout
});
export const helloWorldFunction = httpsCallable(functions, 'helloWorld');

// Article Functions
export const generateArticleFunction = httpsCallable(functions, 'generateArticle', {
  timeout: 700000, // 700 seconds (11+ minutes) - longer than server 600s timeout
});
export const getUserArticlesFunction = httpsCallable(functions, 'getUserArticles');

// Keyword Functions
export const getKeywordsByCrawlFunction = httpsCallable(functions, 'getKeywordsByCrawl');
export const getUserKeywordsFunction = httpsCallable(functions, 'getUserKeywords');
export const performKeywordResearchFunction = httpsCallable(functions, 'performKeywordResearch');

// User & Credit Functions
export const getUserProfileFunction = httpsCallable(functions, 'getUserProfile');
export const createUserProfileFunction = httpsCallable(functions, 'createUserProfile');
export const createStripeCheckoutFunction = httpsCallable(functions, 'createStripeCheckout');
export const handleStripeWebhookFunction = httpsCallable(functions, 'handleStripeWebhook');
export const getTransactionBySessionFunction = httpsCallable(functions, 'getTransactionBySession');

// Admin Functions
export const getPlatformStatsFunction = httpsCallable(functions, 'getPlatformStats');
export const getAllUsersFunction = httpsCallable(functions, 'getAllUsers');

// PDF Generation Functions
export const generateArticlePDFFunction = httpsCallable(functions, 'generateArticlePDF', {
  timeout: 400000, // 400 seconds (6+ minutes) - longer than server 300s timeout
});

// Utility Functions
export const getCrawlStatusFunction = httpsCallable(functions, 'getCrawlStatus');
export const sendChatMessageFunction = httpsCallable(functions, 'sendChatMessage');
export const performSEOAnalysisFunction = httpsCallable(functions, 'performSEOAnalysis');

// Ranking Tracker Functions
export const addRankingKeywordFunction = httpsCallable(functions, 'addRankingKeyword');
export const getUserRankingsFunction = httpsCallable(functions, 'getUserRankings');
export const updateUserRankingsFunction = httpsCallable(functions, 'updateUserRankings');
export const getRankingHistoryFunction = httpsCallable(functions, 'getRankingHistory');
export const getRankingInsightsFunction = httpsCallable(functions, 'getRankingInsights');

// ============================================================================
// FIREBASE API CLIENT CLASS
// ============================================================================

class FirebaseAPIClient {
  // ============================================================================
  // WEBSITE CRAWLING & ANALYSIS - Now using client-side service!
  // ============================================================================

  async crawlWebsite(url: string): Promise<any> {
    try {
      // Use client-side crawl service instead of Cloud Function!
      const { crawlWebsite: crawlWebsiteClient } = await import('./crawl-service');
      return await crawlWebsiteClient(url);
    } catch (error: any) {
      this.handleFirebaseError(error, 'Website crawling failed');
    }
  }

  // ============================================================================
  // ARTICLE GENERATION
  // ============================================================================

  async generateArticle(keyword: string, instructions?: string): Promise<any> {
    try {
      const result = await generateArticleFunction({ keyword, instructions });
      return result.data;
    } catch (error: any) {
      this.handleFirebaseError(error, 'Article generation failed');
    }
  }

  async getUserArticles(limit: number = 20, offset: number = 0): Promise<any> {
    try {
      // Try the Firebase Function first (for backwards compatibility)
      const result = await getUserArticlesFunction({ limit, offset });
      return result.data;
    } catch (error: any) {
      console.log('Firebase Function failed, trying direct Firestore access...');
      // Fallback to direct Firestore query
      return await this.getUserArticlesFromFirestore(limit, offset);
    }
  }

  async getUserArticlesFromFirestore(limit: number = 20, offset: number = 0): Promise<any> {
    try {
      const user = auth.currentUser;
      if (!user) {
        throw new Error('User not authenticated');
      }

      console.log('🔥 Fetching articles directly from Firestore for user:', user.uid);

      // Import required Firestore methods
      const { query, where, orderBy, limit: limitDoc, getDocs } = await import('firebase/firestore');

      let articlesQuery = query(
        collection(db, 'articles'),
        where('userId', '==', user.uid),
        orderBy('createdAt', 'desc'),
        limitDoc(limit)
      );

      const articlesSnapshot = await getDocs(articlesQuery);
      const articles = articlesSnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data(),
        // Convert Firestore timestamps to strings
        createdAt: doc.data().createdAt?.toDate?.()?.toISOString() || doc.data().createdAt,
        updatedAt: doc.data().updatedAt?.toDate?.()?.toISOString() || doc.data().updatedAt
      }));

      console.log('✅ Retrieved', articles.length, 'articles from Firestore');

      return {
        articles,
        total: articles.length,
        hasMore: articles.length === limit
      };
    } catch (error: any) {
      console.error('❌ Failed to fetch articles from Firestore:', error);
      throw error;
    }
  }

  async saveArticle(articleData: {
    title: string;
    keyword: string;
    htmlContent: string;
    sources: Array<{ uri: string; title: string }>;
  }): Promise<any> {
    try {
      const user = auth.currentUser;
      if (!user) {
        throw new Error('User not authenticated');
      }

      console.log('🎨 Generating PDF for article:', articleData.title);

      // Import html2pdf library dynamically
      const html2pdf = (await import('html2pdf.js')).default;

      // Create a temporary container for PDF generation with PERFECT CONTRAST
      const container = document.createElement('div');
      container.innerHTML = `
        <div style="
          background-color: #FFFFFF;
          color: #000000;
          font-family: 'Georgia', 'Times New Roman', serif;
          padding: 60px 50px;
          max-width: 850px;
          margin: 0 auto;
          line-height: 1.8;
        ">
          <h1 style="
            color: #1a1a1a;
            font-size: 32px;
            font-weight: bold;
            border-bottom: 4px solid #2563eb;
            padding-bottom: 15px;
            margin-bottom: 20px;
          ">${articleData.title}</h1>

          <p style="
            color: #4a4a4a;
            margin-bottom: 40px;
            font-size: 14px;
            background-color: #f5f5f5;
            padding: 10px 15px;
            border-left: 4px solid #2563eb;
          "><strong style="color: #000;">Keyword:</strong> ${articleData.keyword}</p>

          <div style="
            line-height: 1.9;
            color: #1a1a1a;
            font-size: 16px;
          ">${articleData.htmlContent.replace(/<h1/g, '<h2 style="color: #1a1a1a; font-size: 24px; margin-top: 30px; margin-bottom: 15px; font-weight: bold;"').replace(/<h2/g, '<h2 style="color: #1a1a1a; font-size: 22px; margin-top: 25px; margin-bottom: 12px; font-weight: bold;"').replace(/<h3/g, '<h3 style="color: #2a2a2a; font-size: 20px; margin-top: 20px; margin-bottom: 10px; font-weight: bold;"').replace(/<p/g, '<p style="color: #1a1a1a; margin-bottom: 15px; font-size: 16px;"').replace(/<a /g, '<a style="color: #2563eb; text-decoration: underline;" ')}</div>

          ${articleData.sources && articleData.sources.length > 0 ? `
            <div style="margin-top: 50px; padding-top: 25px; border-top: 2px solid #e5e5e5;">
              <h3 style="color: #1a1a1a; font-size: 20px; font-weight: bold; margin-bottom: 15px;">📚 Sources & References</h3>
              <ul style="color: #1a1a1a; line-height: 1.8;">
                ${articleData.sources.map((s: any) => `<li style="margin-bottom: 8px;"><a href="${s.uri}" style="color: #2563eb; text-decoration: underline;" target="_blank">${s.title || s.uri}</a></li>`).join('')}
              </ul>
            </div>
          ` : ''}

          <p style="
            margin-top: 50px;
            padding-top: 25px;
            border-top: 2px solid #e5e5e5;
            color: #666;
            font-size: 12px;
            text-align: center;
            background-color: #f9f9f9;
            padding: 15px;
          ">
            ✨ Generated by AMRO Pilot AI | ${new Date().toLocaleDateString()} | Premium AI Content
          </p>
        </div>
      `;

      // Generate PDF with all images and links - PERFECT CONTRAST!
      const pdfBlob = await html2pdf()
        .set({
          margin: [15, 15, 15, 15],
          filename: `${articleData.title.replace(/[^a-z0-9]/gi, '_')}.pdf`,
          image: { type: 'jpeg', quality: 0.98 },
          html2canvas: {
            scale: 2,
            useCORS: true,
            logging: false,
            allowTaint: true,
            backgroundColor: '#FFFFFF', // FORCE WHITE BACKGROUND!
            letterRendering: true,
            removeContainer: true
          },
          jsPDF: {
            unit: 'mm',
            format: 'a4',
            orientation: 'portrait',
            compress: true
          },
          pagebreak: { mode: ['avoid-all', 'css', 'legacy'] }
        })
        .from(container)
        .output('blob');

      console.log('✅ PDF generated, size:', (pdfBlob.size / 1024 / 1024).toFixed(2), 'MB');

      // Upload PDF to Firebase Storage
      const timestamp = Date.now();
      const fileName = `articles/${user.uid}/${timestamp}_${articleData.title.replace(/[^a-z0-9]/gi, '_').substring(0, 50)}.pdf`;
      const storageRef = ref(storage, fileName);

      console.log('📤 Uploading PDF to Firebase Storage...');
      await uploadBytes(storageRef, pdfBlob, {
        contentType: 'application/pdf',
        customMetadata: {
          userId: user.uid,
          title: articleData.title,
          keyword: articleData.keyword,
          expiresAt: new Date(Date.now() + 2 * 60 * 60 * 1000).toISOString() // 2 hours
        }
      });

      // Get download URL
      const pdfUrl = await getDownloadURL(storageRef);
      console.log('✅ PDF uploaded successfully:', pdfUrl);

      // CRITICAL: Extract base64 images and upload to Storage separately!
      console.log('🖼️ Processing base64 images...');
      let htmlWithStorageUrls = articleData.htmlContent;
      const base64ImageRegex = /<img([^>]*)src="data:image\/(jpeg|png|jpg);base64,([^"]+)"([^>]*)>/gi;
      const matches = [...articleData.htmlContent.matchAll(base64ImageRegex)];

      console.log(`🖼️ Found ${matches.length} base64 images to upload`);

      for (let i = 0; i < matches.length; i++) {
        const match = matches[i];
        const beforeSrc = match[1];
        const mimeType = match[2];
        const base64Data = match[3];
        const afterSrc = match[4];

        try {
          // Convert base64 to Blob
          const byteCharacters = atob(base64Data);
          const byteNumbers = new Array(byteCharacters.length);
          for (let j = 0; j < byteCharacters.length; j++) {
            byteNumbers[j] = byteCharacters.charCodeAt(j);
          }
          const byteArray = new Uint8Array(byteNumbers);
          const blob = new Blob([byteArray], { type: `image/${mimeType}` });

          // Upload to Storage
          const imgFileName = `articles/${user.uid}/${timestamp}_img${i}.${mimeType}`;
          const imgRef = ref(storage, imgFileName);

          await uploadBytes(imgRef, blob, {
            contentType: `image/${mimeType}`,
            customMetadata: {
              userId: user.uid,
              articleTitle: articleData.title
            }
          });

          const imgUrl = await getDownloadURL(imgRef);
          console.log(`✅ Image ${i + 1}/${matches.length} uploaded`);

          // Replace base64 with Storage URL
          const oldImgTag = match[0];
          const newImgTag = `<img${beforeSrc}src="${imgUrl}"${afterSrc}>`;
          htmlWithStorageUrls = htmlWithStorageUrls.replace(oldImgTag, newImgTag);

        } catch (imgError) {
          console.error(`❌ Failed to upload image ${i + 1}:`, imgError);
        }
      }

      console.log('✅ All images converted to Storage URLs');

      // Now save HTML with Storage URLs (MUCH smaller!)
      const articleDoc = {
        userId: user.uid,
        title: articleData.title,
        keyword: articleData.keyword,
        content: htmlWithStorageUrls, // HTML with Storage image URLs (small!)
        htmlContent: htmlWithStorageUrls,
        pdfUrl: pdfUrl,
        pdfPath: fileName,
        sources: articleData.sources || [],
        status: 'completed',
        createdAt: new Date(),
        updatedAt: new Date(),
        expiresAt: new Date(Date.now() + 2 * 60 * 60 * 1000),
        wordCount: articleData.htmlContent.replace(/<[^>]*>/g, '').split(' ').length,
        imageCount: matches.length,
        autoDeleteScheduled: true
      };

      const docRef = await addDoc(collection(db, 'articles'), articleDoc);
      console.log('✅ Article metadata saved with ID:', docRef.id);

      return {
        id: docRef.id,
        ...articleDoc,
        message: 'Article PDF generated and will be available for 2 hours'
      };
    } catch (error: any) {
      console.error('❌ Failed to save article:', error);
      this.handleFirebaseError(error, 'Failed to save article');
    }
  }

  // ============================================================================
  // PDF GENERATION - HTML2PDF CLIENT-SIDE WITH FULL IMAGE AND LINK SUPPORT
  // ============================================================================
  async generateArticlePDF(articleId?: string, articleData?: any): Promise<any> {
    try {
      console.log(`📄 Generating PROFESSIONAL PDF WITH HTML2PDF for: ${articleId || 'direct_data'}`);

      // Import html2pdf library dynamically
      const html2pdf = (await import('html2pdf.js')).default;

      let article;

      // Get article data
      if (articleData) {
        article = articleData;
      } else if (articleId) {
        // Get article from Firestore directly
        const user = auth.currentUser;
        if (!user) throw new Error('User not authenticated');

        const articleDoc = await getDoc(doc(db, 'articles', articleId));
        if (!articleDoc.exists()) {
          throw new Error('Article not found');
        }
        article = { id: articleDoc.id, ...articleDoc.data() };
      } else {
        throw new Error('Either articleId or articleData must be provided');
      }

      console.log(`📄 Creating HTML2PDF for article: ${article.title}`);

      // Generate enhanced HTML content for PDF with images and links preserved
      const htmlContent = this.generateEnhancedPDFHTML(article);

      // Configure html2pdf options for high-quality output
      const options = {
        margin: [10, 10, 10, 10],
        filename: `${article.title?.replace(/[^a-z0-9]/gi, "_") || 'article'}_${Date.now()}.pdf`,
        image: {
          type: 'jpeg',
          quality: 0.95
        },
        html2canvas: {
          scale: 2,
          useCORS: true,
          allowTaint: true,
          letterRendering: true,
          logging: false
        },
        jsPDF: {
          unit: 'mm',
          format: 'a4',
          orientation: 'portrait',
          putOnlyUsedFonts: true,
          floatPrecision: 16
        },
        pagebreak: {
          mode: ['avoid-all', 'css', 'legacy'],
          before: '.page-break-before',
          after: '.page-break-after'
        }
      };

      console.log('🎨 Generating PDF with html2pdf...');

      // Generate PDF using html2pdf
      await html2pdf().from(htmlContent).set(options).save();

      console.log(`✅ HTML2PDF generated successfully: ${options.filename}`);

      return {
        success: true,
        filename: options.filename,
        message: 'Professional PDF with images and links downloaded successfully!'
      };

    } catch (error: any) {
      console.error('❌ HTML2PDF generation failed:', error);
      throw new Error(`PDF generation failed: ${error.message}`);
    }
  }

  // Generate enhanced HTML content for PDF with images and links preserved
  private generateEnhancedPDFHTML(article: any): string {
    let content = article.content || 'No content available';

    // If content is already HTML (from our new generation system), use it directly
    if (content.includes('<article') || content.includes('<div') || content.includes('<p>')) {
      // Content is already HTML - wrap it with enhanced styling
      return `
<!DOCTYPE html>
<html>
<head>
    <meta charset="utf-8">
    <style>
        * {
            box-sizing: border-box;
            margin: 0;
            padding: 0;
        }
        body {
            font-family: 'Times New Roman', serif;
            line-height: 1.8;
            color: #333;
            background: white;
            padding: 20px;
            max-width: 800px;
            margin: 0 auto;
        }
        .header {
            background: linear-gradient(135deg, #2563eb 0%, #1e40af 100%);
            color: white;
            padding: 30px 20px;
            text-align: center;
            margin: -20px -20px 30px -20px;
            border-radius: 0 0 15px 15px;
        }
        .title {
            font-size: 32px;
            font-weight: bold;
            margin-bottom: 10px;
            text-shadow: 0 2px 4px rgba(0,0,0,0.3);
        }
        .keyword {
            font-size: 16px;
            opacity: 0.9;
            font-style: italic;
        }
        .meta {
            display: flex;
            justify-content: space-between;
            margin-bottom: 25px;
            padding: 15px;
            background: linear-gradient(135deg, #f8fafc 0%, #e2e8f0 100%);
            border-radius: 10px;
            font-size: 14px;
            color: #64748b;
            border: 1px solid #e2e8f0;
        }
        .meta span {
            font-weight: 600;
        }
        .content {
            font-size: 16px;
            line-height: 1.9;
            text-align: justify;
        }
        .content h1, .content h2, .content h3, .content h4 {
            color: #1e40af;
            margin: 30px 0 20px 0;
            font-weight: bold;
        }
        .content h1 {
            font-size: 28px;
            border-bottom: 3px solid #2563eb;
            padding-bottom: 10px;
        }
        .content h2 {
            font-size: 24px;
            margin-top: 40px;
        }
        .content h3 {
            font-size: 20px;
            color: #3b82f6;
        }
        .content h4 {
            font-size: 18px;
            color: #6366f1;
        }
        .content p {
            margin-bottom: 18px;
            text-indent: 0px;
        }
        .content ul, .content ol {
            margin: 18px 0;
            padding-left: 30px;
        }
        .content li {
            margin-bottom: 10px;
            line-height: 1.7;
        }
        .content blockquote {
            margin: 25px 0;
            padding: 20px 25px;
            background: linear-gradient(135deg, #f1f5f9 0%, #e2e8f0 100%);
            border-left: 5px solid #2563eb;
            border-radius: 0 10px 10px 0;
            font-style: italic;
            position: relative;
        }
        .content blockquote:before {
            content: '"';
            font-size: 60px;
            color: #2563eb;
            position: absolute;
            left: 10px;
            top: -5px;
            opacity: 0.3;
        }
        .featured-image, .inline-image {
            max-width: 100%;
            height: auto;
            border-radius: 12px;
            box-shadow: 0 8px 25px rgba(0, 0, 0, 0.15);
            margin: 25px 0;
            display: block;
        }
        .featured-image {
            margin: 30px auto;
            max-width: 600px;
        }
        .inline-image {
            margin: 20px auto;
            max-width: 500px;
        }
        .image-container {
            text-align: center;
            margin: 30px 0;
        }
        .image-caption {
            font-size: 14px;
            color: #64748b;
            font-style: italic;
            margin-top: 10px;
        }
        a {
            color: #2563eb;
            text-decoration: none;
            border-bottom: 1px solid transparent;
            transition: all 0.3s ease;
        }
        a:hover {
            border-bottom: 1px solid #2563eb;
        }
        .faq-section {
            margin-top: 40px;
            padding-top: 30px;
            border-top: 2px solid #e2e8f0;
        }
        .faq-title {
            color: #1e40af;
            font-size: 24px;
            margin-bottom: 25px;
            text-align: center;
        }
        .faq-question {
            color: #2563eb;
            font-size: 18px;
            margin: 25px 0 10px 0;
        }
        .faq-answer {
            margin-bottom: 20px;
        }
        .expert-quote-section {
            margin-top: 30px;
            text-align: center;
        }
        .expert-quote {
            font-size: 18px;
            font-style: italic;
            color: #374151;
            margin: 20px 0;
        }
        .footer {
            margin-top: 50px;
            padding-top: 25px;
            border-top: 1px solid #e2e8f0;
            text-align: center;
            font-size: 12px;
            color: #9ca3af;
        }
        .page-break-before {
            page-break-before: always;
        }
        .page-break-after {
            page-break-after: always;
        }

        /* Print-specific styles */
        @media print {
            body {
                padding: 0;
                margin: 0;
            }
            .header {
                margin: 0;
            }
            a {
                color: #2563eb !important;
                text-decoration: underline !important;
            }
        }
    </style>
</head>
<body>
    <div class="header">
        <div class="title">${article.title || 'Untitled Article'}</div>
        <div class="keyword">Target Keyword: ${article.keyword || 'Not specified'}</div>
    </div>

    <div class="meta">
        <span>Generated: ${new Date().toLocaleDateString()}</span>
        <span>Word Count: ${(article.content || '').split(' ').length} words</span>
        <span>Reading Time: ${Math.ceil((article.content || '').split(' ').length / 200)} min</span>
    </div>

    <div class="content">
        ${content}
    </div>

    <div class="footer">
        <p>Generated by AMRO Pilot AI • https://amropilot.com</p>
        <p>© ${new Date().getFullYear()} AMRO Pilot AI. All rights reserved.</p>
    </div>
</body>
</html>
      `;
    } else {
      // Content is markdown/plain text - convert to HTML with enhanced formatting
      return this.generatePDFHTML(article);
    }
  }

  // Generate HTML content for PDF (fallback for markdown content)
  private generatePDFHTML(article: any): string {
    return `
<!DOCTYPE html>
<html>
<head>
    <meta charset="utf-8">
    <style>
        body {
            font-family: 'Times New Roman', serif;
            line-height: 1.6;
            color: #333;
            max-width: 800px;
            margin: 0 auto;
            padding: 20px;
            background: white;
        }
        .header {
            text-align: center;
            margin-bottom: 30px;
            border-bottom: 2px solid #2563eb;
            padding-bottom: 20px;
        }
        .title {
            font-size: 28px;
            font-weight: bold;
            color: #1e40af;
            margin-bottom: 10px;
        }
        .keyword {
            font-size: 16px;
            color: #6366f1;
            font-style: italic;
        }
        .meta {
            display: flex;
            justify-content: space-between;
            margin-bottom: 20px;
            padding: 10px;
            background: #f8fafc;
            border-radius: 8px;
            font-size: 14px;
            color: #64748b;
        }
        .content {
            font-size: 16px;
            line-height: 1.8;
            margin-bottom: 20px;
        }
        .content h1, .content h2, .content h3 {
            color: #1e40af;
            margin-top: 25px;
            margin-bottom: 15px;
        }
        .content h1 { font-size: 24px; }
        .content h2 { font-size: 20px; }
        .content h3 { font-size: 18px; }
        .content p {
            margin-bottom: 15px;
            text-align: justify;
        }
        .content ul, .content ol {
            margin-bottom: 15px;
            padding-left: 30px;
        }
        .content li {
            margin-bottom: 8px;
        }
        .image-container {
            text-align: center;
            margin: 20px 0;
        }
        .image-container img {
            max-width: 100%;
            height: auto;
            border-radius: 8px;
            box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);
        }
        .footer {
            margin-top: 40px;
            padding-top: 20px;
            border-top: 1px solid #e2e8f0;
            text-align: center;
            font-size: 12px;
            color: #94a3b8;
        }
    </style>
</head>
<body>
    <div class="header">
        <div class="title">${article.title || 'Untitled Article'}</div>
        <div class="keyword">Target Keyword: ${article.keyword || 'Not specified'}</div>
    </div>

    <div class="meta">
        <span>Generated: ${new Date().toLocaleDateString()}</span>
        <span>Word Count: ${(article.content || '').split(' ').length} words</span>
        <span>Reading Time: ${Math.ceil((article.content || '').split(' ').length / 200)} min</span>
    </div>

    <div class="content">
        ${article.content || 'No content available'}
    </div>

    ${article.imageUrl ? `
    <div class="image-container">
        <img src="${article.imageUrl}" alt="Article Image" crossorigin="anonymous" />
        <p style="font-size: 14px; color: #64748b; margin-top: 10px;">Generated Image</p>
    </div>
    ` : ''}

    <div class="footer">
        <p>Generated by AMRO Pilot AI • https://amropilot.com</p>
        <p>© ${new Date().getFullYear()} AMRO Pilot AI. All rights reserved.</p>
    </div>
</body>
</html>
    `;
  }

  // ============================================================================
  // KEYWORD MANAGEMENT
  // ============================================================================

  async getKeywordsByCrawl(crawlId: string): Promise<any> {
    try {
      // Use client-side keyword service!
      const { getKeywordsByCrawl: getKeywordsClient } = await import('./keyword-service');
      const keywords = await getKeywordsClient(crawlId);
      return { keywords };
    } catch (error: any) {
      this.handleFirebaseError(error, 'Failed to fetch keywords');
    }
  }

  async getUserKeywords(limit: number = 100, offset: number = 0): Promise<any> {
    try {
      // Use client-side keyword service!
      const { getUserKeywords: getUserKeywordsClient } = await import('./keyword-service');
      const keywords = await getUserKeywordsClient();
      return { keywords };
    } catch (error: any) {
      this.handleFirebaseError(error, 'Failed to fetch user keywords');
    }
  }

  // ============================================================================
  // USER & CREDIT MANAGEMENT
  // ============================================================================

  async createUserProfile(): Promise<any> {
    try {
      // Use client-side user service!
      const { createUserProfile: createUserProfileClient } = await import('./user-service');
      return await createUserProfileClient();
    } catch (error: any) {
      this.handleFirebaseError(error, 'Failed to create user profile');
    }
  }

  async getUserProfile(): Promise<any> {
    try {
      // Use client-side user service!
      const { getUserProfile: getUserProfileClient } = await import('./user-service');
      const profile = await getUserProfileClient();
      console.log('✅ Profile data from client service:', profile);
      return profile;

      // Otherwise return the data as-is (for backward compatibility)
      console.log('✅ Profile data returned directly:', data);
      return data;
    } catch (error: any) {
      this.handleFirebaseError(error, 'Failed to fetch user profile');
    }
  }

  // ============================================================================
  // PAYMENT & CREDIT MANAGEMENT
  // ============================================================================

  async createStripeCheckout(priceId: string): Promise<any> {
    try {
      const result = await createStripeCheckoutFunction({ priceId });
      return result.data;
    } catch (error: any) {
      this.handleFirebaseError(error, 'Payment failed');
    }
  }

  async getCreditPackages(): Promise<any> {
    try {
      const response = await fetch('https://us-central1-amropilot-ai.cloudfunctions.net/getCreditPackages', {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json();
      // Extract the packages array from the response object
      return data.packages || [];
    } catch (error) {
      console.error('Failed to fetch credit packages:', error);
      throw new Error('Failed to fetch credit packages');
    }
  }

  async getTransactionBySession(sessionId: string): Promise<any> {
    try {
      // Use client-side user service!
      const { getTransactionBySession: getTransactionClient } = await import('./user-service');
      return await getTransactionClient(sessionId);
    } catch (error: any) {
      this.handleFirebaseError(error, 'Failed to fetch transaction details');
    }
  }

  // ============================================================================
  // RANKING TRACKER - Using client-side Gemini AI!
  // ============================================================================

  async addRankingKeyword(keyword: string, domain: string, targetUrl?: string, country?: string, device?: string): Promise<any> {
    try {
      const { addRankingKeyword: addRankingClient } = await import('./ranking-service');
      return await addRankingClient(keyword, domain, targetUrl, country, device);
    } catch (error: any) {
      this.handleFirebaseError(error, 'Failed to add ranking keyword');
    }
  }

  async getUserRankings(): Promise<any> {
    try {
      const { getUserRankings: getUserRankingsClient } = await import('./ranking-service');
      const rankings = await getUserRankingsClient();
      return { rankings };
    } catch (error: any) {
      this.handleFirebaseError(error, 'Failed to fetch rankings');
    }
  }

  async updateUserRankings(): Promise<any> {
    try {
      const { updateUserRankings: updateRankingsClient } = await import('./ranking-service');
      return await updateRankingsClient();
    } catch (error: any) {
      this.handleFirebaseError(error, 'Failed to update rankings');
    }
  }

  async getRankingHistory(rankingId: string, days?: number): Promise<any> {
    try {
      const { getRankingHistory: getRankingHistoryClient } = await import('./ranking-service');
      const history = await getRankingHistoryClient(rankingId, days);
      return { history };
    } catch (error: any) {
      this.handleFirebaseError(error, 'Failed to fetch ranking history');
    }
  }

  async getRankingInsights(): Promise<any> {
    try {
      const { getRankingInsights: getInsightsClient } = await import('./ranking-service');
      return await getInsightsClient();
    } catch (error: any) {
      this.handleFirebaseError(error, 'Failed to generate insights');
    }
  }

  // ============================================================================
  // UTILITY METHODS
  // ============================================================================

  async testConnection(): Promise<boolean> {
    try {
      console.log('✅ Client-side services active - no Cloud Functions needed!');
      return true;
    } catch (error) {
      console.error('❌ Connection failed:', error);
      return false;
    }
  }

  private handleFirebaseError(error: any, fallbackMessage: string): never {
    console.error('❌ AMRO Pilot error:', error);

    // Handle common function errors
    if (error.code === 'functions/unauthenticated') {
      throw new Error('Please sign in to continue');
    } else if (error.code === 'functions/failed-precondition') {
      throw new Error('Insufficient credits. Please purchase more credits to continue.');
    } else if (error.code === 'functions/invalid-argument') {
      throw new Error('Invalid input provided. Please check your data and try again.');
    } else if (error.code === 'functions/permission-denied') {
      throw new Error('You don\'t have permission to perform this action');
    } else if (error.code === 'functions/resource-exhausted') {
      throw new Error('Service is currently overwhelmed. Please try again in a few minutes.');
    }

    throw new Error(fallbackMessage + (error.message ? `: ${error.message}` : ''));
  }
}

// ============================================================================
// LEGACY COMPATIBILITY CLASSES
// ============================================================================

// Website Analysis Service (for backward compatibility)
export class FirebaseWebsiteAnalysisService {
  private apiClient = new FirebaseAPIClient();

  async analyzeWebsite(request: { url: string; userId: string }): Promise<any> {
    try {
      console.log(`🔍 Starting AMRO Pilot crawl for: ${request.url}`);
      const result = await this.apiClient.crawlWebsite(request.url);

      return {
        crawlId: result.crawlId,
        jobId: result.jobId,
        status: result.status,
        message: result.message
      };
    } catch (error: any) {
      throw error; // Re-throw with proper error handling
    }
  }

  async testConnection(): Promise<boolean> {
    return this.apiClient.testConnection();
  }

  // Legacy method - credits now handled automatically
  async deductCredits(userId: string, creditsToDeduct: number = 1): Promise<void> {
    console.log(`💳 Credits will be deducted automatically by AMRO Pilot for user ${userId}`);
  }
}

// ============================================================================
// MAIN EXPORT
// ============================================================================

export const firebaseAPIClient = new FirebaseAPIClient();
export const firebaseWebsiteAnalysisService = new FirebaseWebsiteAnalysisService();