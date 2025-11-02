-- ============================================================================
-- ADD MISSING agent_name COLUMN
-- ============================================================================

-- Add agent_name column if it doesn't exist
ALTER TABLE live_chat_sessions
ADD COLUMN IF NOT EXISTS agent_name TEXT DEFAULT 'Support Agent';

-- Add comment for documentation
COMMENT ON COLUMN live_chat_sessions.agent_name IS 'Display name of the agent handling this session';

-- Verify the column was added
SELECT column_name, data_type, column_default, is_nullable
FROM information_schema.columns
WHERE table_name = 'live_chat_sessions'
  AND column_name = 'agent_name';
