-- ============================================================================
-- FIX: Allow anonymous users (customers) to INSERT messages in live chat
-- ============================================================================

-- Policy: Allow anonymous users to insert messages to any session
-- This is needed for the customer widget to send messages
DROP POLICY IF EXISTS "Public can insert messages" ON live_chat_messages;
CREATE POLICY "Public can insert messages" ON live_chat_messages
  FOR INSERT
  WITH CHECK (true);

-- Verify the policy was created
SELECT
  schemaname,
  tablename,
  policyname,
  permissive,
  roles,
  cmd
FROM pg_policies
WHERE tablename = 'live_chat_messages'
ORDER BY policyname;
