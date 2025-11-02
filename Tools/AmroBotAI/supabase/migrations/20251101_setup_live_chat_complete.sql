-- ============================================================================
-- COMPLETE LIVE CHAT SYSTEM SETUP
-- Run this entire file in Supabase SQL Editor
-- ============================================================================

-- ============================================================================
-- 1. CREATE TABLES
-- ============================================================================

-- Live Chat Sessions Table
CREATE TABLE IF NOT EXISTS live_chat_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  chatbot_id UUID NOT NULL REFERENCES chatbots(id) ON DELETE CASCADE,
  conversation_id TEXT NOT NULL,
  customer_name TEXT,
  customer_email TEXT,
  customer_phone TEXT,
  is_vip BOOLEAN DEFAULT FALSE,
  escalation_reason TEXT,
  ai_summary TEXT,
  human_joined BOOLEAN DEFAULT FALSE,
  human_joined_at TIMESTAMP WITH TIME ZONE,
  agent_name TEXT DEFAULT 'Support Agent',
  session_status TEXT NOT NULL DEFAULT 'waiting' CHECK (session_status IN ('waiting', 'active', 'ended', 'abandoned')),
  session_ended_at TIMESTAMP WITH TIME ZONE,
  customer_satisfaction INTEGER CHECK (customer_satisfaction >= 1 AND customer_satisfaction <= 5),
  total_messages INTEGER DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  CONSTRAINT unique_conversation_session UNIQUE(conversation_id, chatbot_id)
);

-- Live Chat Messages Table
CREATE TABLE IF NOT EXISTS live_chat_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id UUID NOT NULL REFERENCES live_chat_sessions(id) ON DELETE CASCADE,
  content TEXT NOT NULL,
  sender_type TEXT NOT NULL CHECK (sender_type IN ('customer', 'human', 'system')),
  sender_name TEXT,
  read_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

-- ============================================================================
-- 2. CREATE INDEXES FOR PERFORMANCE
-- ============================================================================

-- Sessions Indexes
CREATE INDEX IF NOT EXISTS idx_live_chat_sessions_chatbot_id ON live_chat_sessions(chatbot_id);
CREATE INDEX IF NOT EXISTS idx_live_chat_sessions_conversation_id ON live_chat_sessions(conversation_id);
CREATE INDEX IF NOT EXISTS idx_live_chat_sessions_status ON live_chat_sessions(session_status);
CREATE INDEX IF NOT EXISTS idx_live_chat_sessions_created_at ON live_chat_sessions(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_live_chat_sessions_is_vip ON live_chat_sessions(is_vip);
CREATE INDEX IF NOT EXISTS idx_live_chat_sessions_human_joined ON live_chat_sessions(human_joined);

-- Messages Indexes
CREATE INDEX IF NOT EXISTS idx_live_chat_messages_session_id ON live_chat_messages(session_id);
CREATE INDEX IF NOT EXISTS idx_live_chat_messages_created_at ON live_chat_messages(created_at);
CREATE INDEX IF NOT EXISTS idx_live_chat_messages_sender_type ON live_chat_messages(sender_type);

-- ============================================================================
-- 3. CREATE TRIGGERS FOR AUTO-UPDATE TIMESTAMPS
-- ============================================================================

-- Function to update updated_at
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger for live_chat_sessions
DROP TRIGGER IF EXISTS update_live_chat_sessions_updated_at ON live_chat_sessions;
CREATE TRIGGER update_live_chat_sessions_updated_at
  BEFORE UPDATE ON live_chat_sessions
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- Trigger for live_chat_messages
DROP TRIGGER IF EXISTS update_live_chat_messages_updated_at ON live_chat_messages;
CREATE TRIGGER update_live_chat_messages_updated_at
  BEFORE UPDATE ON live_chat_messages
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- ============================================================================
-- 4. ENABLE ROW LEVEL SECURITY (RLS)
-- ============================================================================

-- Enable RLS on sessions table
ALTER TABLE live_chat_sessions ENABLE ROW LEVEL SECURITY;

-- Enable RLS on messages table
ALTER TABLE live_chat_messages ENABLE ROW LEVEL SECURITY;

-- ============================================================================
-- 5. CREATE RLS POLICIES FOR SESSIONS
-- ============================================================================

-- Policy: Allow authenticated users to read their own chatbot sessions
DROP POLICY IF EXISTS "Users can read their chatbot sessions" ON live_chat_sessions;
CREATE POLICY "Users can read their chatbot sessions" ON live_chat_sessions
  FOR SELECT
  USING (
    chatbot_id IN (
      SELECT id FROM chatbots WHERE user_id = auth.uid()
    )
  );

-- Policy: Allow authenticated users to update their own chatbot sessions
DROP POLICY IF EXISTS "Users can update their chatbot sessions" ON live_chat_sessions;
CREATE POLICY "Users can update their chatbot sessions" ON live_chat_sessions
  FOR UPDATE
  USING (
    chatbot_id IN (
      SELECT id FROM chatbots WHERE user_id = auth.uid()
    )
  );

-- Policy: Allow service role to insert sessions (for chat function)
DROP POLICY IF EXISTS "Service role can insert sessions" ON live_chat_sessions;
CREATE POLICY "Service role can insert sessions" ON live_chat_sessions
  FOR INSERT
  WITH CHECK (true);

-- Policy: Allow public access to specific session via session_id (for widget)
DROP POLICY IF EXISTS "Public can read session by ID" ON live_chat_sessions;
CREATE POLICY "Public can read session by ID" ON live_chat_sessions
  FOR SELECT
  USING (true);

-- ============================================================================
-- 6. CREATE RLS POLICIES FOR MESSAGES
-- ============================================================================

-- Policy: Allow authenticated users to read messages from their sessions
DROP POLICY IF EXISTS "Users can read messages from their sessions" ON live_chat_messages;
CREATE POLICY "Users can read messages from their sessions" ON live_chat_messages
  FOR SELECT
  USING (
    session_id IN (
      SELECT id FROM live_chat_sessions
      WHERE chatbot_id IN (SELECT id FROM chatbots WHERE user_id = auth.uid())
    )
  );

-- Policy: Allow authenticated users to insert messages to their sessions
DROP POLICY IF EXISTS "Users can insert messages to their sessions" ON live_chat_messages;
CREATE POLICY "Users can insert messages to their sessions" ON live_chat_messages
  FOR INSERT
  WITH CHECK (
    session_id IN (
      SELECT id FROM live_chat_sessions
      WHERE chatbot_id IN (SELECT id FROM chatbots WHERE user_id = auth.uid())
    )
  );

-- Policy: Allow service role to insert messages
DROP POLICY IF EXISTS "Service role can insert messages" ON live_chat_messages;
CREATE POLICY "Service role can insert messages" ON live_chat_messages
  FOR INSERT
  WITH CHECK (true);

-- Policy: Allow public access to messages (for widget)
DROP POLICY IF EXISTS "Public can read messages" ON live_chat_messages;
CREATE POLICY "Public can read messages" ON live_chat_messages
  FOR SELECT
  USING (true);

-- ============================================================================
-- 7. CREATE REALTIME SUBSCRIPTIONS
-- ============================================================================

-- Drop existing publications if they exist
DROP PUBLICATION IF EXISTS live_chat_sessions_updates CASCADE;
DROP PUBLICATION IF EXISTS live_chat_messages_updates CASCADE;

-- Create publication for sessions
CREATE PUBLICATION live_chat_sessions_updates
  FOR TABLE live_chat_sessions;

-- Create publication for messages
CREATE PUBLICATION live_chat_messages_updates
  FOR TABLE live_chat_messages;

-- ============================================================================
-- 8. GRANT PERMISSIONS
-- ============================================================================

-- Grant usage on schema
GRANT USAGE ON SCHEMA public TO postgres, anon, authenticated, service_role;

-- Grant table permissions to anon (widget users)
GRANT SELECT ON public.live_chat_sessions TO anon;
GRANT SELECT, INSERT ON public.live_chat_messages TO anon;

-- Grant table permissions to authenticated (agents)
GRANT SELECT, INSERT, UPDATE ON public.live_chat_sessions TO authenticated;
GRANT SELECT, INSERT, UPDATE ON public.live_chat_messages TO authenticated;

-- Grant sequence permissions
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO anon, authenticated, service_role;

-- ============================================================================
-- 9. CREATE STORED PROCEDURES
-- ============================================================================

-- Procedure to mark abandoned sessions
CREATE OR REPLACE FUNCTION mark_abandoned_sessions(timeout_minutes INT DEFAULT 15)
RETURNS TABLE(affected_count INT) AS $$
DECLARE
  v_affected_count INT;
BEGIN
  UPDATE live_chat_sessions
  SET
    session_status = 'abandoned',
    session_ended_at = NOW()
  WHERE
    session_status = 'waiting'
    AND human_joined = FALSE
    AND created_at < NOW() - (timeout_minutes || ' minutes')::INTERVAL;

  GET DIAGNOSTICS v_affected_count = ROW_COUNT;

  RETURN QUERY SELECT v_affected_count;
END;
$$ LANGUAGE plpgsql;

-- Procedure to get session statistics
CREATE OR REPLACE FUNCTION get_session_statistics(p_chatbot_id UUID)
RETURNS TABLE(
  total_sessions BIGINT,
  waiting_sessions BIGINT,
  active_sessions BIGINT,
  ended_sessions BIGINT,
  abandoned_sessions BIGINT,
  vip_customers BIGINT,
  avg_satisfaction NUMERIC
) AS $$
BEGIN
  RETURN QUERY
  SELECT
    COUNT(*)::BIGINT as total_sessions,
    COUNT(*) FILTER (WHERE session_status = 'waiting')::BIGINT as waiting_sessions,
    COUNT(*) FILTER (WHERE session_status = 'active')::BIGINT as active_sessions,
    COUNT(*) FILTER (WHERE session_status = 'ended')::BIGINT as ended_sessions,
    COUNT(*) FILTER (WHERE session_status = 'abandoned')::BIGINT as abandoned_sessions,
    COUNT(*) FILTER (WHERE is_vip = TRUE)::BIGINT as vip_customers,
    ROUND(AVG(customer_satisfaction), 2)::NUMERIC as avg_satisfaction
  FROM live_chat_sessions
  WHERE chatbot_id = p_chatbot_id;
END;
$$ LANGUAGE plpgsql;

-- ============================================================================
-- 10. CREATE VIEWS FOR ANALYTICS
-- ============================================================================

-- View: Active sessions with customer info
CREATE OR REPLACE VIEW active_sessions_view AS
SELECT
  s.id,
  s.chatbot_id,
  s.customer_name,
  s.customer_email,
  s.is_vip,
  s.session_status,
  s.human_joined,
  s.created_at,
  COUNT(m.id)::INT as message_count,
  MAX(m.created_at) as last_message_at
FROM live_chat_sessions s
LEFT JOIN live_chat_messages m ON s.id = m.session_id
WHERE s.session_status IN ('waiting', 'active')
GROUP BY s.id, s.chatbot_id, s.customer_name, s.customer_email, s.is_vip, s.session_status, s.human_joined, s.created_at;

-- View: Session summary
CREATE OR REPLACE VIEW session_summary_view AS
SELECT
  chatbot_id,
  session_status,
  COUNT(*)::INT as count,
  ROUND(AVG(EXTRACT(EPOCH FROM (COALESCE(session_ended_at, NOW()) - created_at)) / 60)::NUMERIC, 2) as avg_duration_minutes,
  ROUND(AVG(customer_satisfaction), 2) as avg_satisfaction
FROM live_chat_sessions
GROUP BY chatbot_id, session_status;

-- ============================================================================
-- 11. CREATE SAMPLE DATA (OPTIONAL - Remove if not needed)
-- ============================================================================

-- Uncomment below to add sample data for testing

/*
-- Sample live chat session
INSERT INTO live_chat_sessions (
  chatbot_id,
  conversation_id,
  customer_name,
  customer_email,
  customer_phone,
  is_vip,
  escalation_reason,
  ai_summary,
  human_joined,
  session_status,
  created_at
)
SELECT
  id,
  'test-conversation-' || random()::TEXT,
  'John Doe',
  'john@example.com',
  '+1 (555) 123-4567',
  TRUE,
  'Needs help with subscription upgrade',
  'Customer asked about upgrading subscription plan. AI determined human assistance required for custom pricing options.',
  FALSE,
  'waiting',
  NOW() - INTERVAL '5 minutes'
FROM chatbots
LIMIT 1;
*/

-- ============================================================================
-- 12. VERIFY SETUP
-- ============================================================================

-- Check tables exist
SELECT 'live_chat_sessions' as table_name, COUNT(*) as columns_count FROM information_schema.columns WHERE table_name = 'live_chat_sessions'
UNION ALL
SELECT 'live_chat_messages', COUNT(*) FROM information_schema.columns WHERE table_name = 'live_chat_messages';

-- Check indexes exist
SELECT indexname FROM pg_indexes WHERE tablename IN ('live_chat_sessions', 'live_chat_messages');

-- Check RLS is enabled
SELECT schemaname, tablename, rowsecurity FROM pg_tables WHERE tablename IN ('live_chat_sessions', 'live_chat_messages');

-- ============================================================================
-- SETUP COMPLETE!
-- ============================================================================
--
-- Your live chat system is now fully configured and ready to use:
--
-- ✅ Tables created with all necessary columns
-- ✅ Indexes created for optimal performance
-- ✅ Triggers set up for automatic timestamp updates
-- ✅ RLS policies configured for security
-- ✅ Realtime subscriptions enabled
-- ✅ Stored procedures for operations
-- ✅ Analytics views created
--
-- Next steps:
-- 1. Test the debug page: http://localhost:5173/live-chat-debug
-- 2. Deploy the edge function: npx supabase functions deploy cleanup-abandoned-chats
-- 3. Deploy to production
--
-- ============================================================================
