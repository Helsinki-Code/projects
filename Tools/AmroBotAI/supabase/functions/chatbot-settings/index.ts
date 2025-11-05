/**
 * Chatbot Settings API
 * Public endpoint to fetch chatbot appearance settings for widget
 * CORS enabled for cross-origin widget embedding
 */

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

// CORS headers - allow specific origins for widget embedding
const getCorsHeaders = (origin?: string) => {
  // List of allowed origins for widget embedding
  const allowedOrigins = [
    'https://www.onlinetestplus.com',
    'https://onlinetestplus.com',
    'https://test.amrobotai.com',
    'https://amrobotai.com',
    'http://localhost:3000',
    'http://localhost:8080',
  ];

  // Check if origin is allowed, otherwise allow all (for development)
  const allowedOrigin = origin && allowedOrigins.includes(origin) 
    ? origin 
    : '*';

  const headers: Record<string, string> = {
    "Access-Control-Allow-Origin": allowedOrigin,
    "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
    "Access-Control-Allow-Methods": "GET, OPTIONS",
    "Content-Type": "application/json",
  };

  // Only add credentials header for specific origins (not wildcard)
  if (allowedOrigin !== '*') {
    headers["Access-Control-Allow-Credentials"] = "true";
  }

  return headers;
};

Deno.serve(async (req) => {
  // Get origin from request for CORS
  const origin = req.headers.get('origin');
  const corsHeaders = getCorsHeaders(origin || undefined);

  // Handle CORS preflight requests FIRST - before any other logic
  if (req.method === 'OPTIONS') {
    return new Response(null, { 
      status: 204,
      headers: {
        ...corsHeaders,
        'Access-Control-Max-Age': '86400',
      }
    });
  }

  try {
    // Extract bot ID from URL path
    const url = new URL(req.url);
    const pathParts = url.pathname.split('/');
    const botId = pathParts[pathParts.length - 1];

    console.log('Chatbot settings request for bot ID:', botId, 'Origin:', origin);

    if (!botId || botId === 'chatbot-settings') {
      return new Response(
        JSON.stringify({ error: 'Bot ID is required' }),
        {
          status: 400,
          headers: corsHeaders
        }
      );
    }

    // Default settings to return if anything fails
    const defaultSettings = {
      theme_color: '#3b82f6',
      position: 'bottom-right',
      avatar_url: null,
      welcome_message: 'Hi! How can I help you today?',
      placeholder_text: 'Type your message...',
      bot_name_display: 'AmroBOT AI',
      show_branding: true,
    };

    // Try to create Supabase client
    const supabaseUrl = Deno.env.get('SUPABASE_URL');
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');

    if (!supabaseUrl || !supabaseKey) {
      console.warn('Supabase credentials not found, returning defaults');
      return new Response(
        JSON.stringify(defaultSettings),
        {
          status: 200,
          headers: corsHeaders
        }
      );
    }

    const supabase = createClient(supabaseUrl, supabaseKey);

    // Fetch chatbot settings from chatbot_settings table (NOT chatbots table!)
    let settings = null;
    let chatbotName = null;
    
    try {
      const { data: settingsData, error: settingsError } = await supabase
        .from('chatbot_settings')
        .select('theme_color, position, avatar_url, welcome_message, placeholder_text, bot_name_display, show_branding')
        .eq('chatbot_id', botId)
        .maybeSingle(); // Use maybeSingle() instead of single() to avoid error when no rows

      if (settingsData) {
        settings = settingsData;
      } else if (settingsError && settingsError.code !== 'PGRST116') {
        console.error('Error fetching chatbot settings:', settingsError);
      }

      // Also fetch chatbot name from chatbots table
      const { data: chatbotData, error: chatbotError } = await supabase
        .from('chatbots')
        .select('name')
        .eq('id', botId)
        .maybeSingle(); // Use maybeSingle() to avoid error when no rows

      if (chatbotData) {
        chatbotName = chatbotData.name;
      }
    } catch (dbError) {
      console.error('Database query error:', dbError);
      // Continue with defaults if database query fails
    }

    // Return chatbot settings (merge with defaults if settings don't exist)
    return new Response(
      JSON.stringify({
        theme_color: settings?.theme_color || defaultSettings.theme_color,
        position: settings?.position || defaultSettings.position,
        avatar_url: settings?.avatar_url || defaultSettings.avatar_url,
        welcome_message: settings?.welcome_message || defaultSettings.welcome_message,
        placeholder_text: settings?.placeholder_text || defaultSettings.placeholder_text,
        bot_name_display: settings?.bot_name_display || chatbotName || defaultSettings.bot_name_display,
        show_branding: settings?.show_branding !== undefined ? settings.show_branding : defaultSettings.show_branding,
      }),
      {
        status: 200,
        headers: corsHeaders
      }
    );
  } catch (error) {
    console.error('Error in chatbot-settings function:', error);
    // Get origin again in case it wasn't captured earlier
    const errorOrigin = req.headers.get('origin');
    const errorCorsHeaders = getCorsHeaders(errorOrigin || undefined);
    
    return new Response(
      JSON.stringify({ 
        error: 'Internal server error',
        message: error instanceof Error ? error.message : 'Unknown error'
      }),
      { 
        status: 500, 
        headers: errorCorsHeaders
      }
    );
  }
});

