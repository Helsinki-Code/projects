// Simple API proxy for Google AI article generation
// Deploy this to Vercel/Netlify to avoid CORS issues

export default async function handler(req, res) {
  // Enable CORS for your frontend domain
  res.setHeader('Access-Control-Allow-Origin', '*'); // In production, replace with your domain
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');

  // Handle preflight requests
  if (req.method === 'OPTIONS') {
    res.status(200).end();
    return;
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const { keyword, instructions } = req.body;

    if (!keyword) {
      return res.status(400).json({ error: 'Keyword is required' });
    }

    // Get Google AI API key from environment variables
    const GOOGLE_AI_API_KEY = process.env.GOOGLE_AI_API_KEY;
    if (!GOOGLE_AI_API_KEY) {
      return res.status(500).json({ error: 'Google AI API key not configured' });
    }

    console.log(`🤖 Generating article for keyword: ${keyword}`);

    // Create the prompt for article generation
    const prompt = `Write a comprehensive, SEO-optimized article about "${keyword}".

Requirements:
- 1000-1500 words minimum
- Include compelling H1, H2, and H3 headings
- Use the keyword naturally throughout (2-3% density)
- Professional, engaging tone
- Include actionable insights
- Add a strong introduction and conclusion
- Make it unique and valuable

${instructions ? `Additional instructions: ${instructions}` : ''}

Write the complete article in markdown format:`;

    // Call Google AI API directly
    const response = await fetch('https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash-latest:generateContent', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': GOOGLE_AI_API_KEY
      },
      body: JSON.stringify({
        contents: [{
          parts: [{
            text: prompt
          }]
        }],
        generationConfig: {
          temperature: 0.7,
          topK: 1,
          topP: 1,
          maxOutputTokens: 2048,
        }
      })
    });

    if (!response.ok) {
      const errorData = await response.text();
      console.error('Google AI API Error:', errorData);
      return res.status(response.status).json({
        error: `Google AI API error: ${response.status}`,
        details: errorData
      });
    }

    const data = await response.json();

    if (!data.candidates || !data.candidates[0] || !data.candidates[0].content) {
      return res.status(500).json({ error: 'Invalid response from Google AI API' });
    }

    const articleContent = data.candidates[0].content.parts[0].text;
    const wordCount = articleContent.split(' ').length;

    console.log(`✅ Generated ${wordCount} words with Google AI`);

    // Return the generated article
    return res.status(200).json({
      success: true,
      article: {
        title: `${keyword}: A Comprehensive Guide`,
        content: articleContent,
        keyword: keyword,
        wordCount: wordCount,
        instructions: instructions || '',
        generatedAt: new Date().toISOString()
      },
      message: 'Article generated successfully!'
    });

  } catch (error) {
    console.error('Article generation error:', error);
    return res.status(500).json({
      error: 'Failed to generate article',
      details: error.message
    });
  }
}