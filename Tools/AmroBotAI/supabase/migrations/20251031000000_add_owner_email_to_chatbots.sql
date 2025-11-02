-- Add owner_email field to chatbots table
-- This allows users to set a custom email for receiving notifications
-- (e.g., support@company.com instead of their personal email)

ALTER TABLE chatbots ADD COLUMN IF NOT EXISTS owner_email TEXT;

-- Create index for email lookups
CREATE INDEX IF NOT EXISTS idx_chatbots_owner_email ON chatbots(owner_email);

-- Add comment
COMMENT ON COLUMN chatbots.owner_email IS 'Custom email address for receiving ticket and appointment notifications (optional, defaults to user account email)';
