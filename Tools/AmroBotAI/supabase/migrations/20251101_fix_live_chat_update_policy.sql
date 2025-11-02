-- ============================================================================
-- FIX: Allow agents to update sessions they own (via chatbot ownership)
-- ============================================================================

-- Drop ALL old update policies (including duplicates)
DROP POLICY IF EXISTS "Owners can update their own sessions" ON live_chat_sessions;
DROP POLICY IF EXISTS "Users can update their chatbot sessions" ON live_chat_sessions;
DROP POLICY IF EXISTS "Owners can update their chatbot sessions" ON live_chat_sessions;

-- Create new unified policy: Allow updates if user owns the chatbot OR already owns the session
CREATE POLICY "Owners can update their chatbot sessions" ON live_chat_sessions
  FOR UPDATE
  USING (
    -- User owns the session
    owner_id = auth.uid()
    OR
    -- User owns the chatbot (allows first-time join)
    chatbot_id IN (
      SELECT id FROM chatbots WHERE user_id = auth.uid()
    )
  );

-- Verify the policy was created
SELECT
  schemaname,
  tablename,
  policyname,
  permissive,
  roles,
  cmd
FROM pg_policies
WHERE tablename = 'live_chat_sessions' AND cmd = 'UPDATE'
ORDER BY policyname;
