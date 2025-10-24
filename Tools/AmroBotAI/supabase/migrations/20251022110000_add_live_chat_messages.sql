-- Create live_chat_messages table for real-time messaging
CREATE TABLE live_chat_messages (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  session_id UUID NOT NULL REFERENCES live_chat_sessions(id) ON DELETE CASCADE,
  content TEXT NOT NULL,
  sender_type TEXT NOT NULL CHECK (sender_type IN ('customer', 'human', 'system')),
  sender_name TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create indexes for performance
CREATE INDEX idx_live_chat_messages_session_id ON live_chat_messages(session_id);
CREATE INDEX idx_live_chat_messages_created_at ON live_chat_messages(created_at);

-- Enable Row Level Security
ALTER TABLE live_chat_messages ENABLE ROW LEVEL SECURITY;

-- Create RLS policy to allow access to messages in sessions the user can access
CREATE POLICY "Live chat messages access policy" ON live_chat_messages
  FOR ALL USING (
    -- Allow access if user can access the session
    session_id IN (
      SELECT id FROM live_chat_sessions
      WHERE chatbot_id IN (
        SELECT id FROM chatbots WHERE user_id = auth.uid()
      ) OR true  -- Allow public access for customers
    )
  );

-- Add trigger to update updated_at
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_live_chat_messages_updated_at
    BEFORE UPDATE ON live_chat_messages
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- Add comment
COMMENT ON TABLE live_chat_messages IS 'Stores real-time messages for live chat sessions';