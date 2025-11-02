-- ============================================================================
-- FIX ALL REAL-TIME ISSUES
-- 1. Fix support_tickets RLS for team members to view their assigned tickets
-- 2. Verify team_members RLS is correct
-- ============================================================================

-- Fix 1: Support Tickets RLS - Allow team members to view tickets assigned to them
DROP POLICY IF EXISTS "Assigned agents can view their tickets" ON support_tickets;
CREATE POLICY "Team members can view assigned tickets" ON support_tickets
  FOR SELECT
  USING (
    -- If assigned directly to user
    assigned_to = auth.uid()
    OR
    -- If assigned to team member record that matches this user's email
    assigned_team_member_id IN (
      SELECT id FROM team_members
      WHERE email = auth.email() AND is_active = true
    )
  );

-- Fix 2: Team members can also update their assigned tickets
DROP POLICY IF EXISTS "Team members can update assigned tickets" ON support_tickets;
CREATE POLICY "Team members can update assigned tickets" ON support_tickets
  FOR UPDATE
  USING (
    assigned_team_member_id IN (
      SELECT id FROM team_members
      WHERE email = auth.email() AND is_active = true
    )
  )
  WITH CHECK (
    assigned_team_member_id IN (
      SELECT id FROM team_members
      WHERE email = auth.email() AND is_active = true
    )
  );

-- Fix 3: Ticket comments - team members can view comments on their assigned tickets
DROP POLICY IF EXISTS "Users can view comments on their tickets" ON ticket_comments;
CREATE POLICY "Users can view comments on their tickets" ON ticket_comments
  FOR SELECT
  USING (
    ticket_id IN (
      SELECT id FROM support_tickets
      WHERE chatbot_id IN (SELECT id FROM chatbots WHERE user_id = auth.uid())
        OR assigned_to = auth.uid()
        OR assigned_team_member_id IN (
          SELECT id FROM team_members
          WHERE email = auth.email() AND is_active = true
        )
    )
  );

-- Fix 4: Team members can add comments to their assigned tickets
DROP POLICY IF EXISTS "Users can add comments to their tickets" ON ticket_comments;
CREATE POLICY "Users can add comments to their tickets" ON ticket_comments
  FOR INSERT
  WITH CHECK (
    ticket_id IN (
      SELECT id FROM support_tickets
      WHERE chatbot_id IN (SELECT id FROM chatbots WHERE user_id = auth.uid())
        OR assigned_to = auth.uid()
        OR assigned_team_member_id IN (
          SELECT id FROM team_members
          WHERE email = auth.email() AND is_active = true
        )
    )
  );

SELECT 'Support tickets RLS policies fixed for team members' as status;
