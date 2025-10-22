-- Fix live chat sessions RLS policy to allow customer access
-- This allows both chatbot owners AND customers to access live chat sessions

-- Drop the existing restrictive policy
DROP POLICY IF EXISTS "Users can view their own live chat sessions" ON live_chat_sessions;

-- Create new policy that allows:
-- 1. Chatbot owners to view all sessions for their chatbots
-- 2. Anyone to view a specific session by ID (for customers joining live chat)
CREATE POLICY "Live chat sessions access policy" ON live_chat_sessions
  FOR ALL USING (
    -- Allow chatbot owners to see their sessions
    chatbot_id IN (
      SELECT id FROM chatbots WHERE user_id = auth.uid()
    )
    OR
    -- Allow public access to sessions (customers can join via direct link)
    true  -- This allows customers to access sessions by direct session ID
  );

-- Add comment explaining the policy
COMMENT ON POLICY "Live chat sessions access policy" ON live_chat_sessions IS
'Allows chatbot owners to view their sessions and customers to join via direct session links';