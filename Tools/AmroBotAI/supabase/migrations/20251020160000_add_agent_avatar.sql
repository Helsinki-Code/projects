-- Add agent avatar URL column to chatbot_settings
ALTER TABLE chatbot_settings
ADD COLUMN agent_avatar_url TEXT;

-- Add comment to explain the field
COMMENT ON COLUMN chatbot_settings.agent_avatar_url IS 'Avatar URL for human agents in live chat';