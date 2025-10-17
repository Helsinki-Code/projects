-- Enhance analytics_events table with detailed tracking columns
ALTER TABLE analytics_events 
ADD COLUMN IF NOT EXISTS duration_ms BIGINT,
ADD COLUMN IF NOT EXISTS user_agent TEXT,
ADD COLUMN IF NOT EXISTS page_url TEXT,
ADD COLUMN IF NOT EXISTS geolocation JSONB,
ADD COLUMN IF NOT EXISTS device_type TEXT,
ADD COLUMN IF NOT EXISTS browser TEXT,
ADD COLUMN IF NOT EXISTS os TEXT,
ADD COLUMN IF NOT EXISTS country TEXT,
ADD COLUMN IF NOT EXISTS city TEXT;

-- Create indexes for fast queries
CREATE INDEX IF NOT EXISTS idx_analytics_events_chatbot_time 
ON analytics_events(chatbot_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_analytics_events_type 
ON analytics_events(event_type, chatbot_id);

CREATE INDEX IF NOT EXISTS idx_analytics_events_session 
ON analytics_events(session_id, created_at);

-- Create aggregated analytics table for performance
CREATE TABLE IF NOT EXISTS analytics_summary (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  chatbot_id UUID NOT NULL REFERENCES chatbots(id) ON DELETE CASCADE,
  period_start TIMESTAMP WITH TIME ZONE NOT NULL,
  period_end TIMESTAMP WITH TIME ZONE NOT NULL,
  total_widget_loads INT DEFAULT 0,
  total_chat_opens INT DEFAULT 0,
  total_conversations INT DEFAULT 0,
  total_messages INT DEFAULT 0,
  avg_session_duration_ms BIGINT DEFAULT 0,
  avg_messages_per_conversation DECIMAL(10,2) DEFAULT 0,
  avg_response_time_ms BIGINT DEFAULT 0,
  engagement_rate DECIMAL(5,2) DEFAULT 0,
  satisfaction_score DECIMAL(3,2) DEFAULT 0,
  top_questions JSONB DEFAULT '[]'::jsonb,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Enable RLS on analytics_summary
ALTER TABLE analytics_summary ENABLE ROW LEVEL SECURITY;

-- Create policy for analytics_summary
CREATE POLICY "Chatbot owners can view analytics summary"
ON analytics_summary FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM chatbots 
    WHERE chatbots.id = analytics_summary.chatbot_id 
    AND chatbots.user_id = auth.uid()
  )
);

-- Add user feedback table
CREATE TABLE IF NOT EXISTS conversation_feedback (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id UUID REFERENCES conversations(id) ON DELETE CASCADE,
  rating INT CHECK (rating >= 1 AND rating <= 5),
  feedback_text TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Enable RLS on conversation_feedback
ALTER TABLE conversation_feedback ENABLE ROW LEVEL SECURITY;

-- Allow anyone to create feedback
CREATE POLICY "Anyone can create feedback"
ON conversation_feedback FOR INSERT
WITH CHECK (true);

-- Chatbot owners can view feedback
CREATE POLICY "Chatbot owners can view feedback"
ON conversation_feedback FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM conversations c
    JOIN chatbots cb ON cb.id = c.chatbot_id
    WHERE c.id = conversation_feedback.conversation_id
    AND cb.user_id = auth.uid()
  )
);

-- Enable realtime for conversations
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables 
    WHERE pubname = 'supabase_realtime' 
    AND tablename = 'conversations'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE conversations;
  END IF;
END $$;

-- Enable realtime for messages
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables 
    WHERE pubname = 'supabase_realtime' 
    AND tablename = 'messages'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE messages;
  END IF;
END $$;