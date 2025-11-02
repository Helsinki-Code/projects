-- ============================================================================
-- SUPPORT TICKETS SYSTEM
-- Complete ticketing workflow with priorities and assignments
-- ============================================================================

-- Create support_tickets table
CREATE TABLE IF NOT EXISTS support_tickets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  chatbot_id UUID NOT NULL REFERENCES chatbots(id) ON DELETE CASCADE,
  ticket_number TEXT NOT NULL UNIQUE,

  -- Customer information
  customer_name TEXT NOT NULL,
  customer_email TEXT NOT NULL,
  customer_phone TEXT,

  -- Ticket details
  subject TEXT NOT NULL,
  description TEXT NOT NULL,
  priority INTEGER NOT NULL DEFAULT 3 CHECK (priority >= 1 AND priority <= 5),
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'in_progress', 'waiting_customer', 'resolved', 'closed')),
  category TEXT,

  -- Assignment
  assigned_to UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  assigned_team_member_id UUID REFERENCES team_members(id) ON DELETE SET NULL,
  assigned_at TIMESTAMP WITH TIME ZONE,
  assigned_by UUID REFERENCES auth.users(id),

  -- Metadata
  conversation_id TEXT,
  ai_summary TEXT,
  internal_notes TEXT,

  -- Timestamps
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  resolved_at TIMESTAMP WITH TIME ZONE,
  closed_at TIMESTAMP WITH TIME ZONE
);

-- Create ticket_comments table for communication
CREATE TABLE IF NOT EXISTS ticket_comments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  ticket_id UUID NOT NULL REFERENCES support_tickets(id) ON DELETE CASCADE,
  author_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  author_name TEXT NOT NULL,
  author_email TEXT,
  comment_type TEXT NOT NULL DEFAULT 'comment' CHECK (comment_type IN ('comment', 'internal_note', 'status_change')),
  content TEXT NOT NULL,
  is_internal BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

-- Create ticket_attachments table
CREATE TABLE IF NOT EXISTS ticket_attachments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  ticket_id UUID NOT NULL REFERENCES support_tickets(id) ON DELETE CASCADE,
  file_name TEXT NOT NULL,
  file_url TEXT NOT NULL,
  file_size INTEGER,
  file_type TEXT,
  uploaded_by UUID REFERENCES auth.users(id),
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_support_tickets_chatbot_id ON support_tickets(chatbot_id);
CREATE INDEX IF NOT EXISTS idx_support_tickets_status ON support_tickets(status);
CREATE INDEX IF NOT EXISTS idx_support_tickets_priority ON support_tickets(priority);
CREATE INDEX IF NOT EXISTS idx_support_tickets_assigned_to ON support_tickets(assigned_to);
CREATE INDEX IF NOT EXISTS idx_support_tickets_customer_email ON support_tickets(customer_email);
CREATE INDEX IF NOT EXISTS idx_support_tickets_created_at ON support_tickets(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_ticket_comments_ticket_id ON ticket_comments(ticket_id);
CREATE INDEX IF NOT EXISTS idx_ticket_attachments_ticket_id ON ticket_attachments(ticket_id);

-- Function to generate ticket number
CREATE OR REPLACE FUNCTION generate_ticket_number()
RETURNS TRIGGER AS $$
BEGIN
  NEW.ticket_number := 'TKT-' || TO_CHAR(NOW(), 'YYYYMMDD') || '-' || LPAD(NEXTVAL('ticket_number_seq')::TEXT, 5, '0');
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create sequence for ticket numbers
CREATE SEQUENCE IF NOT EXISTS ticket_number_seq START 1;

-- Trigger to auto-generate ticket number
DROP TRIGGER IF EXISTS generate_ticket_number_trigger ON support_tickets;
CREATE TRIGGER generate_ticket_number_trigger
  BEFORE INSERT ON support_tickets
  FOR EACH ROW
  WHEN (NEW.ticket_number IS NULL)
  EXECUTE FUNCTION generate_ticket_number();

-- Function to auto-update timestamps
CREATE OR REPLACE FUNCTION update_ticket_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();

  -- Auto-set resolved_at when status becomes resolved
  IF NEW.status = 'resolved' AND OLD.status != 'resolved' THEN
    NEW.resolved_at = NOW();
  END IF;

  -- Auto-set closed_at when status becomes closed
  IF NEW.status = 'closed' AND OLD.status != 'closed' THEN
    NEW.closed_at = NOW();
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS update_support_tickets_updated_at ON support_tickets;
CREATE TRIGGER update_support_tickets_updated_at
  BEFORE UPDATE ON support_tickets
  FOR EACH ROW
  EXECUTE FUNCTION update_ticket_updated_at();

-- Enable RLS
ALTER TABLE support_tickets ENABLE ROW LEVEL SECURITY;
ALTER TABLE ticket_comments ENABLE ROW LEVEL SECURITY;
ALTER TABLE ticket_attachments ENABLE ROW LEVEL SECURITY;

-- RLS Policies for support_tickets
DROP POLICY IF EXISTS "Chatbot owners can manage their tickets" ON support_tickets;
CREATE POLICY "Chatbot owners can manage their tickets" ON support_tickets
  FOR ALL
  USING (
    chatbot_id IN (
      SELECT id FROM chatbots WHERE user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "Assigned agents can view their tickets" ON support_tickets;
CREATE POLICY "Assigned agents can view their tickets" ON support_tickets
  FOR SELECT
  USING (
    assigned_to = auth.uid() OR
    assigned_team_member_id IN (
      SELECT id FROM team_members WHERE owner_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "Service role can create tickets" ON support_tickets;
CREATE POLICY "Service role can create tickets" ON support_tickets
  FOR INSERT
  WITH CHECK (true);

-- RLS Policies for ticket_comments
DROP POLICY IF EXISTS "Users can view comments on their tickets" ON ticket_comments;
CREATE POLICY "Users can view comments on their tickets" ON ticket_comments
  FOR SELECT
  USING (
    ticket_id IN (
      SELECT id FROM support_tickets
      WHERE chatbot_id IN (SELECT id FROM chatbots WHERE user_id = auth.uid())
        OR assigned_to = auth.uid()
    )
  );

DROP POLICY IF EXISTS "Users can add comments to their tickets" ON ticket_comments;
CREATE POLICY "Users can add comments to their tickets" ON ticket_comments
  FOR INSERT
  WITH CHECK (
    ticket_id IN (
      SELECT id FROM support_tickets
      WHERE chatbot_id IN (SELECT id FROM chatbots WHERE user_id = auth.uid())
        OR assigned_to = auth.uid()
    )
  );

-- RLS Policies for ticket_attachments
DROP POLICY IF EXISTS "Users can view attachments on their tickets" ON ticket_attachments;
CREATE POLICY "Users can view attachments on their tickets" ON ticket_attachments
  FOR ALL
  USING (
    ticket_id IN (
      SELECT id FROM support_tickets
      WHERE chatbot_id IN (SELECT id FROM chatbots WHERE user_id = auth.uid())
        OR assigned_to = auth.uid()
    )
  );

-- Grants
GRANT ALL ON support_tickets TO authenticated, service_role;
GRANT ALL ON ticket_comments TO authenticated, service_role;
GRANT ALL ON ticket_attachments TO authenticated, service_role;
GRANT USAGE, SELECT ON ticket_number_seq TO authenticated, service_role;

-- Create view for ticket statistics
CREATE OR REPLACE VIEW ticket_statistics AS
SELECT
  chatbot_id,
  COUNT(*) as total_tickets,
  COUNT(*) FILTER (WHERE status = 'open') as open_tickets,
  COUNT(*) FILTER (WHERE status = 'in_progress') as in_progress_tickets,
  COUNT(*) FILTER (WHERE status = 'resolved') as resolved_tickets,
  COUNT(*) FILTER (WHERE status = 'closed') as closed_tickets,
  ROUND(AVG(priority), 2) as avg_priority,
  COUNT(*) FILTER (WHERE priority >= 4) as high_priority_tickets,
  ROUND(AVG(EXTRACT(EPOCH FROM (resolved_at - created_at)) / 3600)::NUMERIC, 2) as avg_resolution_hours
FROM support_tickets
GROUP BY chatbot_id;

-- ============================================================================
-- VERIFICATION
-- ============================================================================
SELECT 'Support tickets system created' as status,
  (SELECT COUNT(*) FROM information_schema.columns WHERE table_name = 'support_tickets') as ticket_columns,
  (SELECT COUNT(*) FROM information_schema.columns WHERE table_name = 'ticket_comments') as comment_columns;
