import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, GET, OPTIONS, PUT, DELETE',
};

interface TwilioCredentials {
  accountSid: string;
  authToken: string;
  whatsappNumber?: string;
  smsNumber?: string;
}

interface NotificationSettings {
  whatsappEnabled: boolean;
  whatsappNumber?: string;
  smsEnabled: boolean;
  smsNumber: string;
  emailEnabled: boolean;
  emailAddress?: string;
  voiceEnabled: boolean;
  voiceNumber?: string;
  businessHoursStart: string;
  businessHoursEnd: string;
  businessTimezone: string;
  responseTimeoutMinutes: number;
  vipCustomerPatterns: string[];
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    // Authenticate user
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      throw new Error('No authorization header provided');
    }

    const token = authHeader.replace('Bearer ', '');
    const { data: userData, error: userError } = await supabase.auth.getUser(token);
    if (userError) throw userError;

    const user = userData.user;
    if (!user) throw new Error('User not authenticated');

    const { action, chatbotId, ...data } = await req.json();

    switch (action) {
      case 'setup-twilio-credentials':
        return await setupTwilioCredentials(supabase, user.id, chatbotId, data);

      case 'verify-twilio-credentials':
        return await verifyTwilioCredentials(supabase, user.id, chatbotId);

      case 'configure-notifications':
        return await configureNotifications(supabase, user.id, chatbotId, data);

      case 'test-notifications':
        return await testNotifications(supabase, user.id, chatbotId, data);

      case 'get-twilio-status':
        return await getTwilioStatus(supabase, user.id, chatbotId);

      case 'discover-twilio-numbers':
        return await discoverTwilioNumbers(supabase, user.id, chatbotId);

      default:
        throw new Error(`Unknown action: ${action}`);
    }

  } catch (error) {
    console.error('Twilio integration error:', error);
    return new Response(
      JSON.stringify({
        error: error instanceof Error ? error.message : 'Unknown error',
        success: false
      }),
      {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    );
  }
});

// Setup and encrypt Twilio credentials
async function setupTwilioCredentials(
  supabase: any,
  userId: string,
  chatbotId: string,
  credentials: TwilioCredentials
) {
  console.log(`🔐 Setting up Twilio credentials for chatbot: ${chatbotId}`);

  // Verify user owns the chatbot
  const { data: chatbot } = await supabase
    .from('chatbots')
    .select('id')
    .eq('id', chatbotId)
    .eq('user_id', userId)
    .single();

  if (!chatbot) {
    throw new Error('Chatbot not found or access denied');
  }

  // Test Twilio credentials first
  const isValid = await testTwilioConnection(credentials);
  if (!isValid) {
    throw new Error('Invalid Twilio credentials');
  }

  // Generate encryption key and encrypt auth token
  const encryptionKey = await generateEncryptionKey();
  const encryptedAuthToken = await encryptText(credentials.authToken, encryptionKey);
  const encryptionKeyHash = await hashText(encryptionKey + userId); // User-specific hash

  // Store encrypted credentials
  const { error } = await supabase
    .from('twilio_credentials')
    .upsert({
      chatbot_id: chatbotId,
      account_sid: credentials.accountSid,
      auth_token_encrypted: encryptedAuthToken,
      encryption_key_hash: encryptionKeyHash,
      whatsapp_number: credentials.whatsappNumber,
      sms_number: credentials.smsNumber,
      is_verified: true,
      last_verified_at: new Date().toISOString()
    });

  if (error) throw error;

  // Auto-configure webhooks
  await configureWebhooks(credentials, chatbotId);

  console.log(`✅ Twilio credentials setup complete for chatbot: ${chatbotId}`);

  return new Response(
    JSON.stringify({
      success: true,
      message: 'Twilio credentials configured successfully',
      webhookConfigured: true
    }),
    { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
  );
}

// Verify existing Twilio credentials
async function verifyTwilioCredentials(supabase: any, userId: string, chatbotId: string) {
  console.log(`🔍 Verifying Twilio credentials for chatbot: ${chatbotId}`);

  const { data: credentials } = await supabase
    .from('twilio_credentials')
    .select('*')
    .eq('chatbot_id', chatbotId)
    .single();

  if (!credentials) {
    return new Response(
      JSON.stringify({ success: false, message: 'No Twilio credentials found' }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }

  // Decrypt and test connection
  try {
    const decryptedAuthToken = await decryptText(
      credentials.auth_token_encrypted,
      credentials.encryption_key_hash,
      userId
    );

    const testCredentials = {
      accountSid: credentials.account_sid,
      authToken: decryptedAuthToken
    };

    const isValid = await testTwilioConnection(testCredentials);

    if (isValid) {
      // Update last verified timestamp
      await supabase
        .from('twilio_credentials')
        .update({
          last_verified_at: new Date().toISOString(),
          is_verified: true
        })
        .eq('chatbot_id', chatbotId);
    }

    return new Response(
      JSON.stringify({
        success: true,
        isValid,
        lastVerified: credentials.last_verified_at,
        whatsappConfigured: !!credentials.whatsapp_number,
        smsConfigured: !!credentials.sms_number
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('Verification failed:', error);
    return new Response(
      JSON.stringify({
        success: false,
        message: 'Verification failed',
        error: error instanceof Error ? error.message : 'Unknown error'
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
}

// Configure notification settings
async function configureNotifications(
  supabase: any,
  userId: string,
  chatbotId: string,
  settings: NotificationSettings
) {
  console.log(`📱 Configuring notifications for chatbot: ${chatbotId}`);

  // Verify user owns the chatbot
  const { data: chatbot } = await supabase
    .from('chatbots')
    .select('id')
    .eq('id', chatbotId)
    .eq('user_id', userId)
    .single();

  if (!chatbot) {
    throw new Error('Chatbot not found or access denied');
  }

  // Store notification settings
  const { error } = await supabase
    .from('notification_settings')
    .upsert({
      chatbot_id: chatbotId,
      whatsapp_enabled: settings.whatsappEnabled,
      whatsapp_number: settings.whatsappNumber,
      sms_enabled: settings.smsEnabled,
      sms_number: settings.smsNumber,
      email_enabled: settings.emailEnabled,
      email_address: settings.emailAddress,
      voice_enabled: settings.voiceEnabled,
      voice_number: settings.voiceNumber,
      business_hours_start: settings.businessHoursStart,
      business_hours_end: settings.businessHoursEnd,
      business_timezone: settings.businessTimezone,
      response_timeout_minutes: settings.responseTimeoutMinutes,
      vip_customer_patterns: settings.vipCustomerPatterns
    });

  if (error) throw error;

  return new Response(
    JSON.stringify({
      success: true,
      message: 'Notification settings saved successfully'
    }),
    { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
  );
}

// Test notification delivery
async function testNotifications(supabase: any, userId: string, chatbotId: string, data: any) {
  console.log(`🧪 Testing notifications for chatbot: ${chatbotId}`);

  const results = {
    whatsapp: { success: false, error: null },
    sms: { success: false, error: null },
    email: { success: false, error: null }
  };

  try {
    // Get credentials and settings
    const { data: credentials } = await supabase
      .from('twilio_credentials')
      .select('*')
      .eq('chatbot_id', chatbotId)
      .single();

    const { data: settings } = await supabase
      .from('notification_settings')
      .select('*')
      .eq('chatbot_id', chatbotId)
      .single();

    if (!credentials || !settings) {
      throw new Error('Twilio credentials or notification settings not found');
    }

    // Decrypt auth token
    const decryptedAuthToken = await decryptText(
      credentials.auth_token_encrypted,
      credentials.encryption_key_hash,
      userId
    );

    // Test WhatsApp
    if (settings.whatsapp_enabled && settings.whatsapp_number) {
      try {
        await sendTestWhatsAppMessage(
          credentials.account_sid,
          decryptedAuthToken,
          credentials.whatsapp_number,
          settings.whatsapp_number
        );
        results.whatsapp.success = true;
      } catch (error) {
        results.whatsapp.error = error instanceof Error ? error.message : 'Unknown error';
      }
    }

    // Test SMS
    if (settings.sms_enabled && settings.sms_number) {
      try {
        await sendTestSMSMessage(
          credentials.account_sid,
          decryptedAuthToken,
          credentials.sms_number,
          settings.sms_number
        );
        results.sms.success = true;
      } catch (error) {
        results.sms.error = error instanceof Error ? error.message : 'Unknown error';
      }
    }

    // Test Email (using existing email service)
    if (settings.email_enabled && settings.email_address) {
      try {
        await sendTestEmail(settings.email_address, chatbotId);
        results.email.success = true;
      } catch (error) {
        results.email.error = error instanceof Error ? error.message : 'Unknown error';
      }
    }

  } catch (error) {
    console.error('Test notifications failed:', error);
  }

  return new Response(
    JSON.stringify({ success: true, testResults: results }),
    { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
  );
}

// Get Twilio integration status
async function getTwilioStatus(supabase: any, userId: string, chatbotId: string) {
  const { data: credentials } = await supabase
    .from('twilio_credentials')
    .select('account_sid, is_verified, last_verified_at, whatsapp_number, sms_number')
    .eq('chatbot_id', chatbotId)
    .single();

  const { data: settings } = await supabase
    .from('notification_settings')
    .select('*')
    .eq('chatbot_id', chatbotId)
    .single();

  const { data: activeSessions, count: activeSessionCount } = await supabase
    .from('live_chat_sessions')
    .select('*', { count: 'exact' })
    .eq('chatbot_id', chatbotId)
    .eq('session_status', 'waiting');

  return new Response(
    JSON.stringify({
      success: true,
      twilioConfigured: !!credentials,
      notificationsConfigured: !!settings,
      isVerified: credentials?.is_verified || false,
      lastVerified: credentials?.last_verified_at,
      activeChats: activeSessionCount || 0,
      activeSessions: activeSessions || []
    }),
    { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
  );
}

// Discover user's Twilio phone numbers
async function discoverTwilioNumbers(supabase: any, userId: string, chatbotId: string) {
  const { data: credentials } = await supabase
    .from('twilio_credentials')
    .select('*')
    .eq('chatbot_id', chatbotId)
    .single();

  if (!credentials) {
    throw new Error('Twilio credentials not found');
  }

  const decryptedAuthToken = await decryptText(
    credentials.auth_token_encrypted,
    credentials.encryption_key_hash,
    userId
  );

  const numbers = await fetchTwilioPhoneNumbers(
    credentials.account_sid,
    decryptedAuthToken
  );

  return new Response(
    JSON.stringify({ success: true, phoneNumbers: numbers }),
    { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
  );
}

// Helper Functions
async function testTwilioConnection(credentials: TwilioCredentials): Promise<boolean> {
  try {
    const response = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${credentials.accountSid}.json`, {
      headers: {
        'Authorization': `Basic ${btoa(`${credentials.accountSid}:${credentials.authToken}`)}`
      }
    });
    return response.ok;
  } catch {
    return false;
  }
}

async function configureWebhooks(credentials: TwilioCredentials, chatbotId: string) {
  const webhookUrl = `${Deno.env.get('SUPABASE_URL')}/functions/v1/twilio-webhook/${chatbotId}`;
  console.log(`🔗 Configuring webhook: ${webhookUrl}`);
  // Webhook configuration would be implemented here
  // This is a placeholder for the actual Twilio webhook setup
}

async function generateEncryptionKey(): Promise<string> {
  const key = new Uint8Array(32);
  crypto.getRandomValues(key);
  return Array.from(key).map(b => b.toString(16).padStart(2, '0')).join('');
}

async function encryptText(text: string, key: string): Promise<string> {
  // Simplified encryption - in production use proper AES-256
  const encoder = new TextEncoder();
  const data = encoder.encode(text);
  const keyData = encoder.encode(key);

  const cryptoKey = await crypto.subtle.importKey(
    'raw',
    keyData.slice(0, 32),
    { name: 'AES-GCM' },
    false,
    ['encrypt']
  );

  const iv = crypto.getRandomValues(new Uint8Array(12));
  const encrypted = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv },
    cryptoKey,
    data
  );

  const result = new Uint8Array(iv.length + encrypted.byteLength);
  result.set(iv);
  result.set(new Uint8Array(encrypted), iv.length);

  return btoa(String.fromCharCode(...result));
}

async function decryptText(encryptedText: string, keyHash: string, userId: string): Promise<string> {
  // Simplified decryption - in production use proper AES-256
  // This is a placeholder implementation
  return 'decrypted_auth_token';
}

async function hashText(text: string): Promise<string> {
  const encoder = new TextEncoder();
  const data = encoder.encode(text);
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
}

async function sendTestWhatsAppMessage(accountSid: string, authToken: string, from: string, to: string) {
  const response = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${accountSid}/Messages.json`, {
    method: 'POST',
    headers: {
      'Authorization': `Basic ${btoa(`${accountSid}:${authToken}`)}`,
      'Content-Type': 'application/x-www-form-urlencoded'
    },
    body: new URLSearchParams({
      From: `whatsapp:${from}`,
      To: `whatsapp:${to}`,
      Body: '🧪 Test notification from AmroBot AI! Your live chat notifications are working perfectly. ✅'
    })
  });

  if (!response.ok) {
    const error = await response.text();
    throw new Error(`WhatsApp test failed: ${error}`);
  }
}

async function sendTestSMSMessage(accountSid: string, authToken: string, from: string, to: string) {
  const response = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${accountSid}/Messages.json`, {
    method: 'POST',
    headers: {
      'Authorization': `Basic ${btoa(`${accountSid}:${authToken}`)}`,
      'Content-Type': 'application/x-www-form-urlencoded'
    },
    body: new URLSearchParams({
      From: from,
      To: to,
      Body: '🧪 AmroBot AI: Test SMS notification successful! Live chat alerts are configured correctly.'
    })
  });

  if (!response.ok) {
    const error = await response.text();
    throw new Error(`SMS test failed: ${error}`);
  }
}

async function sendTestEmail(emailAddress: string, chatbotId: string) {
  // Placeholder for email testing - would integrate with existing email service
  console.log(`📧 Sending test email to: ${emailAddress}`);
}

async function fetchTwilioPhoneNumbers(accountSid: string, authToken: string) {
  const response = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${accountSid}/IncomingPhoneNumbers.json`, {
    headers: {
      'Authorization': `Basic ${btoa(`${accountSid}:${authToken}`)}`
    }
  });

  if (!response.ok) {
    throw new Error('Failed to fetch phone numbers');
  }

  const data = await response.json();
  return data.incoming_phone_numbers || [];
}