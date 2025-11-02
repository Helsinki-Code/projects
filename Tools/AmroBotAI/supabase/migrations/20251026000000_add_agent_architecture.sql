-- =====================================================
-- AMROBOT AI: MODULAR AGENT ARCHITECTURE MIGRATION
-- Adds support for: Appointments, Tickets, Agent Tools
-- =====================================================

-- =====================================================
-- 1. APPOINTMENTS TABLE (Calendar Integration)
-- =====================================================
CREATE TABLE IF NOT EXISTS appointments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  chatbot_id UUID NOT NULL REFERENCES chatbots(id) ON DELETE CASCADE,
  conversation_id UUID REFERENCES conversations(id) ON DELETE SET NULL,

  -- Customer Information
  customer_name TEXT,
  customer_email TEXT,
  customer_phone TEXT,

  -- Appointment Details
  title TEXT NOT NULL DEFAULT 'Customer Meeting',
  description TEXT,
  start_time TIMESTAMPTZ NOT NULL,
  end_time TIMESTAMPTZ NOT NULL,
  timezone TEXT DEFAULT 'UTC',
  duration_minutes INTEGER NOT NULL DEFAULT 30,

  -- Calendar Provider Integration
  calendar_provider TEXT CHECK (calendar_provider IN ('google', 'outlook', 'calendly', 'manual')),
  external_event_id TEXT, -- ID from Google/Outlook
  meeting_link TEXT, -- Zoom/Meet/Teams link

  -- Status Management
  status TEXT NOT NULL DEFAULT 'scheduled' CHECK (status IN ('scheduled', 'confirmed', 'cancelled', 'completed', 'no-show', 'rescheduled')),
  confirmation_sent BOOLEAN DEFAULT FALSE,
  reminder_sent BOOLEAN DEFAULT FALSE,

  -- Metadata
  booking_method TEXT DEFAULT 'ai-agent' CHECK (booking_method IN ('ai-agent', 'manual', 'widget', 'api')),
  metadata JSONB DEFAULT '{}'::jsonb,

  -- Timestamps
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  confirmed_at TIMESTAMPTZ,
  cancelled_at TIMESTAMPTZ,
  completed_at TIMESTAMPTZ
);

-- Indexes for appointments
CREATE INDEX idx_appointments_chatbot_id ON appointments(chatbot_id);
CREATE INDEX idx_appointments_conversation_id ON appointments(conversation_id);
CREATE INDEX idx_appointments_customer_email ON appointments(customer_email);
CREATE INDEX idx_appointments_start_time ON appointments(start_time);
CREATE INDEX idx_appointments_status ON appointments(status);
CREATE INDEX idx_appointments_created_at ON appointments(created_at DESC);

-- Enable RLS
ALTER TABLE appointments ENABLE ROW LEVEL SECURITY;

-- RLS Policies for appointments
CREATE POLICY "Users can view appointments for their chatbots"
  ON appointments FOR SELECT
  USING (
    chatbot_id IN (
      SELECT id FROM chatbots WHERE user_id = auth.uid()
    )
  );

CREATE POLICY "Users can create appointments for their chatbots"
  ON appointments FOR INSERT
  WITH CHECK (
    chatbot_id IN (
      SELECT id FROM chatbots WHERE user_id = auth.uid()
    )
  );

CREATE POLICY "Users can update appointments for their chatbots"
  ON appointments FOR UPDATE
  USING (
    chatbot_id IN (
      SELECT id FROM chatbots WHERE user_id = auth.uid()
    )
  );

-- =====================================================
-- 2. TICKETS TABLE (Support Request Management)
-- =====================================================
CREATE TABLE IF NOT EXISTS tickets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  ticket_number TEXT UNIQUE NOT NULL, -- Human-readable: TKT-20251026-001

  chatbot_id UUID NOT NULL REFERENCES chatbots(id) ON DELETE CASCADE,
  conversation_id UUID REFERENCES conversations(id) ON DELETE SET NULL,

  -- Customer Information
  customer_name TEXT,
  customer_email TEXT,
  customer_phone TEXT,
  customer_company TEXT,

  -- Ticket Details
  subject TEXT NOT NULL,
  description TEXT NOT NULL,
  category TEXT DEFAULT 'general' CHECK (category IN ('sales', 'support', 'technical', 'billing', 'general', 'feedback', 'bug', 'feature-request')),
  priority TEXT DEFAULT 'medium' CHECK (priority IN ('low', 'medium', 'high', 'urgent', 'critical')),

  -- Assignment
  assigned_to UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  assigned_at TIMESTAMPTZ,

  -- Status Management
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'assigned', 'in-progress', 'waiting-customer', 'waiting-internal', 'resolved', 'closed', 'cancelled')),

  -- AI Context
  ai_summary TEXT, -- AI-generated summary of conversation
  ai_sentiment TEXT CHECK (ai_sentiment IN ('positive', 'neutral', 'negative', 'frustrated', 'urgent')),
  ai_suggested_category TEXT,
  escalation_reason TEXT,

  -- Customer Classification
  is_vip BOOLEAN DEFAULT FALSE,
  customer_lifetime_value NUMERIC(10, 2),

  -- Conversation Context
  message_history JSONB DEFAULT '[]'::jsonb, -- Last 10 messages
  conversation_metadata JSONB DEFAULT '{}'::jsonb,

  -- Resolution
  resolution_notes TEXT,
  resolved_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  resolved_at TIMESTAMPTZ,
  resolution_time_minutes INTEGER,
  customer_satisfaction_score INTEGER CHECK (customer_satisfaction_score BETWEEN 1 AND 5),

  -- SLA Tracking
  sla_due_at TIMESTAMPTZ,
  sla_breached BOOLEAN DEFAULT FALSE,
  first_response_at TIMESTAMPTZ,
  first_response_time_minutes INTEGER,

  -- Metadata
  tags TEXT[] DEFAULT ARRAY[]::TEXT[],
  metadata JSONB DEFAULT '{}'::jsonb,

  -- Timestamps
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Auto-generate ticket numbers
CREATE OR REPLACE FUNCTION generate_ticket_number()
RETURNS TRIGGER AS $$
BEGIN
  NEW.ticket_number := 'TKT-' || TO_CHAR(NOW(), 'YYYYMMDD') || '-' || LPAD((
    SELECT COUNT(*) + 1
    FROM tickets
    WHERE DATE(created_at) = DATE(NOW())
  )::TEXT, 4, '0');
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER set_ticket_number
BEFORE INSERT ON tickets
FOR EACH ROW
WHEN (NEW.ticket_number IS NULL)
EXECUTE FUNCTION generate_ticket_number();

-- Indexes for tickets
CREATE INDEX idx_tickets_chatbot_id ON tickets(chatbot_id);
CREATE INDEX idx_tickets_conversation_id ON tickets(conversation_id);
CREATE INDEX idx_tickets_customer_email ON tickets(customer_email);
CREATE INDEX idx_tickets_status ON tickets(status);
CREATE INDEX idx_tickets_priority ON tickets(priority);
CREATE INDEX idx_tickets_assigned_to ON tickets(assigned_to);
CREATE INDEX idx_tickets_created_at ON tickets(created_at DESC);
CREATE INDEX idx_tickets_ticket_number ON tickets(ticket_number);
CREATE INDEX idx_tickets_category ON tickets(category);

-- Enable RLS
ALTER TABLE tickets ENABLE ROW LEVEL SECURITY;

-- RLS Policies for tickets
CREATE POLICY "Users can view tickets for their chatbots"
  ON tickets FOR SELECT
  USING (
    chatbot_id IN (
      SELECT id FROM chatbots WHERE user_id = auth.uid()
    )
    OR assigned_to = auth.uid()
  );

CREATE POLICY "Users can create tickets for their chatbots"
  ON tickets FOR INSERT
  WITH CHECK (
    chatbot_id IN (
      SELECT id FROM chatbots WHERE user_id = auth.uid()
    )
  );

CREATE POLICY "Users can update tickets for their chatbots or assigned tickets"
  ON tickets FOR UPDATE
  USING (
    chatbot_id IN (
      SELECT id FROM chatbots WHERE user_id = auth.uid()
    )
    OR assigned_to = auth.uid()
  );

-- =====================================================
-- 3. AGENT_TOOLS TABLE (Tool Configuration per Chatbot)
-- =====================================================
CREATE TABLE IF NOT EXISTS agent_tools (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  chatbot_id UUID NOT NULL REFERENCES chatbots(id) ON DELETE CASCADE,

  -- Tool Configuration
  tool_name TEXT NOT NULL CHECK (tool_name IN ('knowledge_base', 'calendar', 'ticket', 'email', 'sms', 'crm', 'analytics', 'custom')),
  tool_enabled BOOLEAN DEFAULT TRUE,
  tool_priority INTEGER DEFAULT 10, -- Lower = higher priority

  -- Tool Settings
  configuration JSONB DEFAULT '{}'::jsonb,
  /* Example configurations:
    calendar: {
      "provider": "google",
      "calendar_id": "primary",
      "business_hours": {"start": "09:00", "end": "17:00"},
      "timezone": "America/New_York",
      "default_duration": 30,
      "buffer_minutes": 15
    }
    ticket: {
      "auto_create_threshold": "medium",
      "default_category": "support",
      "sla_hours": 24,
      "notification_emails": ["support@example.com"]
    }
  */

  -- Access Control
  requires_auth BOOLEAN DEFAULT FALSE,
  allowed_plans TEXT[] DEFAULT ARRAY['professional', 'enterprise']::TEXT[],

  -- Usage Tracking
  usage_count INTEGER DEFAULT 0,
  last_used_at TIMESTAMPTZ,

  -- Metadata
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),

  UNIQUE(chatbot_id, tool_name)
);

-- Indexes for agent_tools
CREATE INDEX idx_agent_tools_chatbot_id ON agent_tools(chatbot_id);
CREATE INDEX idx_agent_tools_tool_name ON agent_tools(tool_name);
CREATE INDEX idx_agent_tools_enabled ON agent_tools(tool_enabled);

-- Enable RLS
ALTER TABLE agent_tools ENABLE ROW LEVEL SECURITY;

-- RLS Policies for agent_tools
CREATE POLICY "Users can view tools for their chatbots"
  ON agent_tools FOR SELECT
  USING (
    chatbot_id IN (
      SELECT id FROM chatbots WHERE user_id = auth.uid()
    )
  );

CREATE POLICY "Users can manage tools for their chatbots"
  ON agent_tools FOR ALL
  USING (
    chatbot_id IN (
      SELECT id FROM chatbots WHERE user_id = auth.uid()
    )
  );

-- =====================================================
-- 4. AGENT_LOGS TABLE (Tool Execution Tracking)
-- =====================================================
CREATE TABLE IF NOT EXISTS agent_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  chatbot_id UUID NOT NULL REFERENCES chatbots(id) ON DELETE CASCADE,
  conversation_id UUID REFERENCES conversations(id) ON DELETE SET NULL,

  -- Tool Execution
  tool_name TEXT NOT NULL,
  tool_action TEXT NOT NULL, -- 'check_availability', 'book_appointment', 'create_ticket', etc.

  -- Input/Output
  input_parameters JSONB,
  output_result JSONB,

  -- Execution Metadata
  execution_status TEXT CHECK (execution_status IN ('success', 'failure', 'partial', 'timeout')),
  execution_time_ms INTEGER,
  error_message TEXT,

  -- Context
  user_query TEXT,
  ai_decision_reasoning TEXT,

  -- Timestamps
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Indexes for agent_logs
CREATE INDEX idx_agent_logs_chatbot_id ON agent_logs(chatbot_id);
CREATE INDEX idx_agent_logs_conversation_id ON agent_logs(conversation_id);
CREATE INDEX idx_agent_logs_tool_name ON agent_logs(tool_name);
CREATE INDEX idx_agent_logs_created_at ON agent_logs(created_at DESC);

-- Enable RLS
ALTER TABLE agent_logs ENABLE ROW LEVEL SECURITY;

-- RLS Policies for agent_logs
CREATE POLICY "Users can view logs for their chatbots"
  ON agent_logs FOR SELECT
  USING (
    chatbot_id IN (
      SELECT id FROM chatbots WHERE user_id = auth.uid()
    )
  );

-- =====================================================
-- 5. UPDATE CHATBOTS TABLE (Add Agent Config)
-- =====================================================
ALTER TABLE chatbots ADD COLUMN IF NOT EXISTS agent_config JSONB DEFAULT '{
  "orchestration_mode": "auto",
  "max_tool_calls": 5,
  "tool_timeout_seconds": 30,
  "fallback_to_human": true,
  "confidence_threshold": 0.7
}'::jsonb;

ALTER TABLE chatbots ADD COLUMN IF NOT EXISTS calendar_integration JSONB DEFAULT NULL;
/* Structure:
{
  "provider": "google",
  "calendar_id": "primary",
  "access_token": "encrypted_token",
  "refresh_token": "encrypted_token",
  "business_hours": {
    "monday": {"start": "09:00", "end": "17:00"},
    "tuesday": {"start": "09:00", "end": "17:00"},
    ...
  },
  "timezone": "America/New_York",
  "booking_settings": {
    "min_notice_hours": 24,
    "max_days_ahead": 30,
    "default_duration": 30,
    "buffer_minutes": 15
  }
}
*/

-- =====================================================
-- 6. UPDATE UPDATED_AT TRIGGERS
-- =====================================================
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_appointments_updated_at
BEFORE UPDATE ON appointments
FOR EACH ROW
EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_tickets_updated_at
BEFORE UPDATE ON tickets
FOR EACH ROW
EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_agent_tools_updated_at
BEFORE UPDATE ON agent_tools
FOR EACH ROW
EXECUTE FUNCTION update_updated_at_column();

-- =====================================================
-- 7. HELPFUL VIEWS
-- =====================================================

-- Open tickets summary
CREATE OR REPLACE VIEW open_tickets_summary AS
SELECT
  chatbot_id,
  COUNT(*) as total_open,
  COUNT(*) FILTER (WHERE priority = 'urgent' OR priority = 'critical') as urgent_count,
  COUNT(*) FILTER (WHERE sla_breached = TRUE) as sla_breached_count,
  AVG(EXTRACT(EPOCH FROM (NOW() - created_at)) / 60)::INTEGER as avg_open_time_minutes
FROM tickets
WHERE status IN ('open', 'assigned', 'in-progress')
GROUP BY chatbot_id;

-- Upcoming appointments
CREATE OR REPLACE VIEW upcoming_appointments AS
SELECT
  a.*,
  c.name as chatbot_name,
  c.user_id
FROM appointments a
JOIN chatbots c ON a.chatbot_id = c.id
WHERE a.start_time >= NOW()
  AND a.status IN ('scheduled', 'confirmed')
ORDER BY a.start_time ASC;

-- =====================================================
-- 8. GRANT PERMISSIONS
-- =====================================================
GRANT ALL ON appointments TO authenticated;
GRANT ALL ON tickets TO authenticated;
GRANT ALL ON agent_tools TO authenticated;
GRANT ALL ON agent_logs TO authenticated;
GRANT SELECT ON open_tickets_summary TO authenticated;
GRANT SELECT ON upcoming_appointments TO authenticated;

-- =====================================================
-- 9. INITIAL DATA - DEFAULT AGENT TOOLS
-- =====================================================
-- This will be populated via the application when chatbots are created

COMMENT ON TABLE appointments IS 'Stores calendar appointments booked through AI agents';
COMMENT ON TABLE tickets IS 'Structured support tickets with SLA tracking and assignment';
COMMENT ON TABLE agent_tools IS 'Configurable tools available to each chatbot agent';
COMMENT ON TABLE agent_logs IS 'Execution logs for agent tool usage and debugging';
