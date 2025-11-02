-- ============================================================================
-- TEAM MEMBERS & MULTI-AGENT SUPPORT
-- ============================================================================

-- Create team_members table
CREATE TABLE IF NOT EXISTS team_members (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  chatbot_id UUID NOT NULL REFERENCES chatbots(id) ON DELETE CASCADE,
  owner_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'agent' CHECK (role IN ('agent', 'manager', 'admin')),
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  UNIQUE(chatbot_id, email)
);

-- Create live_chat_participants table (for multi-agent support)
CREATE TABLE IF NOT EXISTS live_chat_participants (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id UUID NOT NULL REFERENCES live_chat_sessions(id) ON DELETE CASCADE,
  agent_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  team_member_id UUID REFERENCES team_members(id) ON DELETE SET NULL,
  agent_name TEXT NOT NULL,
  agent_email TEXT NOT NULL,
  joined_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  left_at TIMESTAMP WITH TIME ZONE,
  is_active BOOLEAN DEFAULT TRUE,
  invited_by UUID REFERENCES auth.users(id),
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_team_members_chatbot_id ON team_members(chatbot_id);
CREATE INDEX IF NOT EXISTS idx_team_members_owner_id ON team_members(owner_id);
CREATE INDEX IF NOT EXISTS idx_team_members_email ON team_members(email);
CREATE INDEX IF NOT EXISTS idx_live_chat_participants_session_id ON live_chat_participants(session_id);
CREATE INDEX IF NOT EXISTS idx_live_chat_participants_agent_id ON live_chat_participants(agent_id);

-- RLS Policies
ALTER TABLE team_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE live_chat_participants ENABLE ROW LEVEL SECURITY;

-- Team members policies
DROP POLICY IF EXISTS "Owners can manage their team members" ON team_members;
CREATE POLICY "Owners can manage their team members" ON team_members
  FOR ALL
  USING (owner_id = auth.uid());

DROP POLICY IF EXISTS "Team members can view their own record" ON team_members;
CREATE POLICY "Team members can view their own record" ON team_members
  FOR SELECT
  USING (
    email IN (
      SELECT email FROM auth.users WHERE id = auth.uid()
    )
  );

-- Live chat participants policies
DROP POLICY IF EXISTS "Participants can view their sessions" ON live_chat_participants;
CREATE POLICY "Participants can view their sessions" ON live_chat_participants
  FOR SELECT
  USING (
    agent_id = auth.uid() OR
    session_id IN (
      SELECT id FROM live_chat_sessions
      WHERE owner_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "Agents can insert participants" ON live_chat_participants;
CREATE POLICY "Agents can insert participants" ON live_chat_participants
  FOR INSERT
  WITH CHECK (
    session_id IN (
      SELECT id FROM live_chat_sessions
      WHERE owner_id = auth.uid() OR
      id IN (SELECT session_id FROM live_chat_participants WHERE agent_id = auth.uid())
    )
  );

-- Grants
GRANT ALL ON team_members TO authenticated;
GRANT ALL ON live_chat_participants TO authenticated;

-- Function to auto-update timestamps
CREATE OR REPLACE FUNCTION update_team_members_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS update_team_members_updated_at ON team_members;
CREATE TRIGGER update_team_members_updated_at
  BEFORE UPDATE ON team_members
  FOR EACH ROW
  EXECUTE FUNCTION update_team_members_updated_at();

-- ============================================================================
-- VERIFICATION
-- ============================================================================
SELECT 'Team members table created' as status,
  COUNT(*) as column_count
FROM information_schema.columns
WHERE table_name = 'team_members';

SELECT 'Live chat participants table created' as status,
  COUNT(*) as column_count
FROM information_schema.columns
WHERE table_name = 'live_chat_participants';
