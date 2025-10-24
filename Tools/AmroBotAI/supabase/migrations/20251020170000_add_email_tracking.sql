-- Add email tracking fields to live_chat_sessions
ALTER TABLE live_chat_sessions
ADD COLUMN owner_id UUID REFERENCES auth.users(id),
ADD COLUMN email_sent BOOLEAN DEFAULT FALSE,
ADD COLUMN email_sent_at TIMESTAMPTZ,
ADD COLUMN resend_message_id TEXT;

-- Add comment to explain the new fields
COMMENT ON COLUMN live_chat_sessions.owner_id IS 'Reference to the chatbot owner who should receive notifications';
COMMENT ON COLUMN live_chat_sessions.email_sent IS 'Whether email notification was sent successfully';
COMMENT ON COLUMN live_chat_sessions.email_sent_at IS 'Timestamp when email notification was sent';
COMMENT ON COLUMN live_chat_sessions.resend_message_id IS 'Resend API message ID for tracking email delivery';