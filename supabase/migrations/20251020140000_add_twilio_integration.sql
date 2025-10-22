-- Add Twilio integration and notification system
-- Migration: 20251020140000_add_twilio_integration.sql

-- Create table for storing encrypted Twilio credentials
CREATE TABLE IF NOT EXISTS twilio_credentials (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  chatbot_id UUID NOT NULL REFERENCES chatbots(id) ON DELETE CASCADE,
  account_sid TEXT NOT NULL,
  auth_token_encrypted TEXT NOT NULL,
  encryption_key_hash TEXT NOT NULL,
  webhook_secret TEXT NOT NULL DEFAULT gen_random_uuid()::text,
  whatsapp_number TEXT,
  sms_number TEXT,
  is_verified BOOLEAN DEFAULT false,
  last_verified_at TIMESTAMP,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW(),
  UNIQUE(chatbot_id)
);

-- Create table for notification settings
CREATE TABLE IF NOT EXISTS notification_settings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  chatbot_id UUID NOT NULL REFERENCES chatbots(id) ON DELETE CASCADE,
  whatsapp_enabled BOOLEAN DEFAULT false,
  whatsapp_number TEXT,
  whatsapp_priority INTEGER DEFAULT 1,
  sms_enabled BOOLEAN DEFAULT true,
  sms_number TEXT NOT NULL,
  sms_priority INTEGER DEFAULT 2,
  email_enabled BOOLEAN DEFAULT true,
  email_address TEXT,
  email_priority INTEGER DEFAULT 3,
  voice_enabled BOOLEAN DEFAULT false,
  voice_number TEXT,
  voice_priority INTEGER DEFAULT 4,
  business_hours_start TIME DEFAULT '09:00',
  business_hours_end TIME DEFAULT '17:00',
  business_timezone TEXT DEFAULT 'GMT',
  response_timeout_minutes INTEGER DEFAULT 5,
  vip_customer_patterns JSONB DEFAULT '[]',
  escalation_rules JSONB DEFAULT '{}',
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW(),
  UNIQUE(chatbot_id)
);

-- Create table for live chat sessions
CREATE TABLE IF NOT EXISTS live_chat_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  chatbot_id UUID NOT NULL REFERENCES chatbots(id) ON DELETE CASCADE,
  conversation_id TEXT NOT NULL,
  customer_name TEXT,
  customer_email TEXT,
  customer_phone TEXT,
  is_vip BOOLEAN DEFAULT false,
  escalation_reason TEXT,
  ai_summary TEXT,
  human_joined BOOLEAN DEFAULT false,
  human_joined_at TIMESTAMP,
  session_ended_at TIMESTAMP,
  total_messages INTEGER DEFAULT 0,
  customer_satisfaction INTEGER, -- 1-5 rating
  session_status TEXT DEFAULT 'waiting' CHECK (session_status IN ('waiting', 'active', 'ended', 'abandoned')),
  live_chat_url TEXT,
  notifications_sent JSONB DEFAULT '[]',
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- Create table for notification logs
CREATE TABLE IF NOT EXISTS notification_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  live_chat_session_id UUID NOT NULL REFERENCES live_chat_sessions(id) ON DELETE CASCADE,
  notification_type TEXT NOT NULL CHECK (notification_type IN ('whatsapp', 'sms', 'email', 'voice', 'push')),
  recipient TEXT NOT NULL,
  message_content TEXT,
  twilio_message_id TEXT,
  delivery_status TEXT DEFAULT 'sent' CHECK (delivery_status IN ('sent', 'delivered', 'failed', 'read')),
  error_message TEXT,
  sent_at TIMESTAMP DEFAULT NOW(),
  delivered_at TIMESTAMP,
  read_at TIMESTAMP
);

-- Add indexes for performance
CREATE INDEX IF NOT EXISTS idx_twilio_credentials_chatbot_id ON twilio_credentials(chatbot_id);
CREATE INDEX IF NOT EXISTS idx_notification_settings_chatbot_id ON notification_settings(chatbot_id);
CREATE INDEX IF NOT EXISTS idx_live_chat_sessions_chatbot_id ON live_chat_sessions(chatbot_id);
CREATE INDEX IF NOT EXISTS idx_live_chat_sessions_status ON live_chat_sessions(session_status, created_at);
CREATE INDEX IF NOT EXISTS idx_notification_logs_session_id ON notification_logs(live_chat_session_id);
CREATE INDEX IF NOT EXISTS idx_notification_logs_status ON notification_logs(delivery_status, sent_at);

-- Add RLS policies
ALTER TABLE twilio_credentials ENABLE ROW LEVEL SECURITY;
ALTER TABLE notification_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE live_chat_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE notification_logs ENABLE ROW LEVEL SECURITY;

-- RLS policies for twilio_credentials
CREATE POLICY "Users can manage their own Twilio credentials" ON twilio_credentials
  FOR ALL USING (
    chatbot_id IN (
      SELECT id FROM chatbots WHERE user_id = auth.uid()
    )
  );

-- RLS policies for notification_settings
CREATE POLICY "Users can manage their own notification settings" ON notification_settings
  FOR ALL USING (
    chatbot_id IN (
      SELECT id FROM chatbots WHERE user_id = auth.uid()
    )
  );

-- RLS policies for live_chat_sessions
CREATE POLICY "Users can view their own live chat sessions" ON live_chat_sessions
  FOR ALL USING (
    chatbot_id IN (
      SELECT id FROM chatbots WHERE user_id = auth.uid()
    )
  );

-- RLS policies for notification_logs
CREATE POLICY "Users can view their own notification logs" ON notification_logs
  FOR ALL USING (
    live_chat_session_id IN (
      SELECT id FROM live_chat_sessions WHERE chatbot_id IN (
        SELECT id FROM chatbots WHERE user_id = auth.uid()
      )
    )
  );

-- Create functions for encryption/decryption (placeholder - will be handled in application)
CREATE OR REPLACE FUNCTION update_twilio_credentials_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION update_notification_settings_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION update_live_chat_sessions_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create triggers
CREATE TRIGGER twilio_credentials_updated_at
  BEFORE UPDATE ON twilio_credentials
  FOR EACH ROW EXECUTE FUNCTION update_twilio_credentials_updated_at();

CREATE TRIGGER notification_settings_updated_at
  BEFORE UPDATE ON notification_settings
  FOR EACH ROW EXECUTE FUNCTION update_notification_settings_updated_at();

CREATE TRIGGER live_chat_sessions_updated_at
  BEFORE UPDATE ON live_chat_sessions
  FOR EACH ROW EXECUTE FUNCTION update_live_chat_sessions_updated_at();

-- Add comments for documentation
COMMENT ON TABLE twilio_credentials IS 'Encrypted Twilio credentials for each chatbot';
COMMENT ON TABLE notification_settings IS 'Multi-channel notification preferences for live chat handoffs';
COMMENT ON TABLE live_chat_sessions IS 'Active and historical live chat sessions between customers and business owners';
COMMENT ON TABLE notification_logs IS 'Audit log of all notifications sent during live chat sessions';

COMMENT ON COLUMN twilio_credentials.auth_token_encrypted IS 'AES-256 encrypted Twilio Auth Token';
COMMENT ON COLUMN twilio_credentials.webhook_secret IS 'Secret for validating Twilio webhook signatures';
COMMENT ON COLUMN notification_settings.vip_customer_patterns IS 'Array of email patterns for VIP customer identification';
COMMENT ON COLUMN live_chat_sessions.live_chat_url IS 'Unique URL for business owner to join the live chat';
COMMENT ON COLUMN notification_logs.twilio_message_id IS 'Twilio message SID for tracking delivery status';