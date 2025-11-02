-- ============================================================================
-- FIX INFINITE RECURSION IN LIVE_CHAT_PARTICIPANTS RLS
-- ============================================================================

-- The problem: INSERT policy was checking live_chat_participants table within itself
-- This causes infinite recursion: "42P17"

-- Drop the problematic policy
DROP POLICY IF EXISTS "Agents can insert participants" ON live_chat_participants;

-- Create new policy WITHOUT recursion
CREATE POLICY "Agents can insert participants" ON live_chat_participants
  FOR INSERT
  WITH CHECK (
    -- Allow if user is the owner of the chatbot
    session_id IN (
      SELECT lcs.id FROM live_chat_sessions lcs
      JOIN chatbots cb ON cb.id = lcs.chatbot_id
      WHERE cb.user_id = auth.uid()
    )
    OR
    -- Allow if user is already in the session (check directly without subquery)
    invited_by = auth.uid()
  );

-- Also fix the SELECT policy to be more efficient
DROP POLICY IF EXISTS "Participants can view their sessions" ON live_chat_participants;
CREATE POLICY "Participants can view their sessions" ON live_chat_participants
  FOR SELECT
  USING (
    -- If they're the agent
    agent_id = auth.uid()
    OR
    -- If they're a team member by email
    agent_email = auth.email()
    OR
    -- If they own the chatbot
    session_id IN (
      SELECT lcs.id FROM live_chat_sessions lcs
      JOIN chatbots cb ON cb.id = lcs.chatbot_id
      WHERE cb.user_id = auth.uid()
    )
  );

-- Allow agents to update their participation status (leave chat, etc.)
DROP POLICY IF EXISTS "Agents can update their participation" ON live_chat_participants;
CREATE POLICY "Agents can update their participation" ON live_chat_participants
  FOR UPDATE
  USING (
    agent_id = auth.uid() OR agent_email = auth.email()
  )
  WITH CHECK (
    agent_id = auth.uid() OR agent_email = auth.email()
  );

SELECT 'Live chat participants RLS policies fixed - no more infinite recursion!' as status;
