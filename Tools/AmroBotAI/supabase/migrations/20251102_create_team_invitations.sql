-- ============================================================================
-- TEAM MEMBER INVITATIONS SYSTEM
-- Track invitation status with acceptance/rejection workflow
-- ============================================================================

-- Create team_invitations table
CREATE TABLE IF NOT EXISTS team_invitations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  chatbot_id UUID NOT NULL REFERENCES chatbots(id) ON DELETE CASCADE,
  owner_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,

  -- Invitee details
  email TEXT NOT NULL,
  name TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('agent', 'manager', 'admin')),

  -- Invitation status
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'accepted', 'rejected', 'expired')),

  -- Tracking
  invitation_token TEXT NOT NULL UNIQUE DEFAULT gen_random_uuid()::TEXT,
  invited_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  responded_at TIMESTAMP WITH TIME ZONE,
  expires_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT (NOW() + INTERVAL '7 days'),

  -- Email tracking
  email_sent BOOLEAN DEFAULT FALSE,
  email_sent_at TIMESTAMP WITH TIME ZONE,
  resend_message_id TEXT,

  -- Metadata
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

-- Add status column to team_members
ALTER TABLE team_members
ADD COLUMN IF NOT EXISTS invitation_status TEXT DEFAULT 'active'
CHECK (invitation_status IN ('pending', 'active', 'rejected'));

-- Add invitation_id reference
ALTER TABLE team_members
ADD COLUMN IF NOT EXISTS invitation_id UUID REFERENCES team_invitations(id) ON DELETE SET NULL;

-- Indexes
CREATE INDEX IF NOT EXISTS idx_team_invitations_chatbot_id ON team_invitations(chatbot_id);
CREATE INDEX IF NOT EXISTS idx_team_invitations_owner_id ON team_invitations(owner_id);
CREATE INDEX IF NOT EXISTS idx_team_invitations_email ON team_invitations(email);
CREATE INDEX IF NOT EXISTS idx_team_invitations_status ON team_invitations(status);
CREATE INDEX IF NOT EXISTS idx_team_invitations_token ON team_invitations(invitation_token);

-- Auto-update timestamps
CREATE OR REPLACE FUNCTION update_invitation_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS update_team_invitations_updated_at ON team_invitations;
CREATE TRIGGER update_team_invitations_updated_at
  BEFORE UPDATE ON team_invitations
  FOR EACH ROW
  EXECUTE FUNCTION update_invitation_updated_at();

-- Enable RLS
ALTER TABLE team_invitations ENABLE ROW LEVEL SECURITY;

-- RLS Policies
DROP POLICY IF EXISTS "Owners can manage their invitations" ON team_invitations;
CREATE POLICY "Owners can manage their invitations" ON team_invitations
  FOR ALL
  USING (owner_id = auth.uid());

DROP POLICY IF EXISTS "Public can view invitations by token" ON team_invitations;
CREATE POLICY "Public can view invitations by token" ON team_invitations
  FOR SELECT
  USING (true);

DROP POLICY IF EXISTS "Service role can create invitations" ON team_invitations;
CREATE POLICY "Service role can create invitations" ON team_invitations
  FOR INSERT
  WITH CHECK (true);

-- Grants
GRANT ALL ON team_invitations TO authenticated, service_role;

-- Function to accept invitation
CREATE OR REPLACE FUNCTION accept_team_invitation(
  invitation_token_param TEXT,
  user_id_param UUID
)
RETURNS JSON AS $$
DECLARE
  invitation_record RECORD;
  team_member_id UUID;
BEGIN
  -- Get invitation
  SELECT * INTO invitation_record
  FROM team_invitations
  WHERE invitation_token = invitation_token_param
    AND status = 'pending'
    AND expires_at > NOW();

  IF NOT FOUND THEN
    RETURN json_build_object(
      'success', false,
      'error', 'Invalid or expired invitation'
    );
  END IF;

  -- Update invitation status
  UPDATE team_invitations
  SET
    status = 'accepted',
    responded_at = NOW()
  WHERE id = invitation_record.id;

  -- Update or create team member
  INSERT INTO team_members (
    chatbot_id,
    owner_id,
    name,
    email,
    role,
    is_active,
    invitation_status,
    invitation_id
  ) VALUES (
    invitation_record.chatbot_id,
    invitation_record.owner_id,
    invitation_record.name,
    invitation_record.email,
    invitation_record.role,
    true,
    'active',
    invitation_record.id
  )
  ON CONFLICT (chatbot_id, email)
  DO UPDATE SET
    is_active = true,
    invitation_status = 'active',
    invitation_id = invitation_record.id
  RETURNING id INTO team_member_id;

  RETURN json_build_object(
    'success', true,
    'team_member_id', team_member_id,
    'chatbot_id', invitation_record.chatbot_id
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to reject invitation
CREATE OR REPLACE FUNCTION reject_team_invitation(
  invitation_token_param TEXT
)
RETURNS JSON AS $$
DECLARE
  invitation_record RECORD;
BEGIN
  -- Get invitation
  SELECT * INTO invitation_record
  FROM team_invitations
  WHERE invitation_token = invitation_token_param
    AND status = 'pending'
    AND expires_at > NOW();

  IF NOT FOUND THEN
    RETURN json_build_object(
      'success', false,
      'error', 'Invalid or expired invitation'
    );
  END IF;

  -- Update invitation status
  UPDATE team_invitations
  SET
    status = 'rejected',
    responded_at = NOW()
  WHERE id = invitation_record.id;

  -- Update team member if exists
  UPDATE team_members
  SET
    invitation_status = 'rejected',
    is_active = false
  WHERE invitation_id = invitation_record.id;

  RETURN json_build_object(
    'success', true,
    'message', 'Invitation rejected'
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Verification
SELECT 'Team invitations system created' as status,
  (SELECT COUNT(*) FROM information_schema.columns WHERE table_name = 'team_invitations') as invitation_columns;
