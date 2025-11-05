-- Add calendar_settings column to chatbots table for Calendly/Google Calendar integration

ALTER TABLE chatbots
ADD COLUMN IF NOT EXISTS calendar_settings JSONB DEFAULT NULL;

-- Add comment for documentation
COMMENT ON COLUMN chatbots.calendar_settings IS 'Stores calendar integration settings (Calendly/Google Calendar OAuth tokens and scheduling URLs)';

-- Create index for faster queries
CREATE INDEX IF NOT EXISTS idx_chatbots_calendar_settings ON chatbots USING GIN (calendar_settings);

SELECT 'Calendar settings column added successfully!' as status;
