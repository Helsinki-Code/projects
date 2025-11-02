-- Fix team_members RLS policies to allow team members to read their own record

-- Drop existing policies
DROP POLICY IF EXISTS "Team members can view teams they belong to" ON team_members;
DROP POLICY IF EXISTS "Chatbot owners can manage their team members" ON team_members;

-- New policies

-- 1. Team members can read their own record
CREATE POLICY "Team members can view their own record" ON team_members
  FOR SELECT
  USING (
    auth.uid() IS NOT NULL AND (
      -- They can see themselves by email
      email = auth.email()
      OR
      -- Or if they're the owner
      owner_id = auth.uid()
      OR
      -- Or if it's their chatbot
      chatbot_id IN (SELECT id FROM chatbots WHERE user_id = auth.uid())
    )
  );

-- 2. Owners can manage their team members
CREATE POLICY "Owners can manage team members" ON team_members
  FOR ALL
  USING (
    chatbot_id IN (SELECT id FROM chatbots WHERE user_id = auth.uid())
    OR owner_id = auth.uid()
  )
  WITH CHECK (
    chatbot_id IN (SELECT id FROM chatbots WHERE user_id = auth.uid())
    OR owner_id = auth.uid()
  );

-- Grant permissions
GRANT ALL ON team_members TO authenticated, service_role;

SELECT 'Team members RLS policies fixed' as status;
