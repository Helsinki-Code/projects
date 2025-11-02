-- ============================================================================
-- FIX LIVE CHAT MISSING COLUMNS
-- Add missing columns to live_chat_sessions table
-- ============================================================================

-- Add owner_id column to track chatbot owner
ALTER TABLE live_chat_sessions
ADD COLUMN IF NOT EXISTS owner_id UUID REFERENCES auth.users(id);

-- Add live_chat_url column to store the chat URL
ALTER TABLE live_chat_sessions
ADD COLUMN IF NOT EXISTS live_chat_url TEXT;

-- Add email tracking columns
ALTER TABLE live_chat_sessions
ADD COLUMN IF NOT EXISTS email_sent BOOLEAN DEFAULT FALSE;

ALTER TABLE live_chat_sessions
ADD COLUMN IF NOT EXISTS email_sent_at TIMESTAMP WITH TIME ZONE;

ALTER TABLE live_chat_sessions
ADD COLUMN IF NOT EXISTS resend_message_id TEXT;

-- Create index on owner_id for performance
CREATE INDEX IF NOT EXISTS idx_live_chat_sessions_owner_id ON live_chat_sessions(owner_id);

-- Add comments for documentation
COMMENT ON COLUMN live_chat_sessions.owner_id IS 'Reference to the chatbot owner who should receive notifications';
COMMENT ON COLUMN live_chat_sessions.live_chat_url IS 'Direct URL to the live chat interface for this session';
COMMENT ON COLUMN live_chat_sessions.email_sent IS 'Whether notification email was sent to the owner';
COMMENT ON COLUMN live_chat_sessions.email_sent_at IS 'Timestamp when notification email was sent';
COMMENT ON COLUMN live_chat_sessions.resend_message_id IS 'Resend email service message ID for tracking';

-- Update RLS policies to include owner_id
DROP POLICY IF EXISTS "Owners can read their own sessions" ON live_chat_sessions;
CREATE POLICY "Owners can read their own sessions" ON live_chat_sessions
  FOR SELECT
  USING (owner_id = auth.uid());

DROP POLICY IF EXISTS "Owners can update their own sessions" ON live_chat_sessions;
CREATE POLICY "Owners can update their own sessions" ON live_chat_sessions
  FOR UPDATE
  USING (owner_id = auth.uid());

-- Grant necessary permissions
GRANT SELECT, UPDATE ON live_chat_sessions TO authenticated;

-- ============================================================================
-- VERIFY COLUMNS EXIST
-- ============================================================================
SELECT column_name, data_type, is_nullable
FROM information_schema.columns
WHERE table_name = 'live_chat_sessions'
  AND column_name IN ('owner_id', 'live_chat_url', 'email_sent', 'email_sent_at', 'resend_message_id')
ORDER BY column_name;
