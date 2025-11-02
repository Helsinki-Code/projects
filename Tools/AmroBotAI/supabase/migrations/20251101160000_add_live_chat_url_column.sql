-- ============================================================================
-- ADD MISSING live_chat_url COLUMN TO live_chat_sessions TABLE
-- ============================================================================

-- Add the live_chat_url column to store the dynamic live chat URL
ALTER TABLE live_chat_sessions
ADD COLUMN IF NOT EXISTS live_chat_url TEXT;

-- Create index for efficient lookups
CREATE INDEX IF NOT EXISTS idx_live_chat_sessions_live_chat_url
ON live_chat_sessions(live_chat_url);

-- ============================================================================
-- VERIFICATION
-- ============================================================================

-- Verify column exists
SELECT column_name, data_type FROM information_schema.columns
WHERE table_name = 'live_chat_sessions' AND column_name = 'live_chat_url';

-- ============================================================================
-- DONE!
-- ============================================================================
-- The live_chat_url column has been added successfully.
-- Now the live-chat-handoff function can store unique URLs for each session.
