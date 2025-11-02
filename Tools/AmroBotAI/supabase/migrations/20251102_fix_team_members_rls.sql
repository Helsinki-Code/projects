-- ============================================================================
-- FIX: team_members RLS policies - Remove auth.users query
-- ============================================================================

-- Drop the problematic policy that queries auth.users
DROP POLICY IF EXISTS "Team members can view their own record" ON team_members;

-- Recreate without querying auth.users - just check if authenticated
CREATE POLICY "Team members can view teams they belong to" ON team_members
  FOR SELECT
  USING (
    -- User owns the chatbot
    chatbot_id IN (
      SELECT id FROM chatbots WHERE user_id = auth.uid()
    )
    OR
    -- User is the owner of this team member record
    owner_id = auth.uid()
  );

-- Verify policies
SELECT
  schemaname,
  tablename,
  policyname,
  permissive,
  roles,
  cmd
FROM pg_policies
WHERE tablename = 'team_members'
ORDER BY policyname;
