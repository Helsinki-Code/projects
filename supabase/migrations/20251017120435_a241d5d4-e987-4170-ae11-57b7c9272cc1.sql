-- Enable pg_cron extension if not already enabled
CREATE EXTENSION IF NOT EXISTS pg_cron;

-- Grant necessary permissions
GRANT USAGE ON SCHEMA cron TO postgres;
GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA cron TO postgres;

-- Schedule the crawl checker to run every hour
SELECT cron.schedule(
  'auto-recrawl-websites',
  '0 * * * *', -- Every hour at minute 0
  $$
  SELECT net.http_post(
    url:='https://xlxhrkqfjnckjnquktyv.supabase.co/functions/v1/schedule-crawls',
    headers:='{"Content-Type": "application/json", "Authorization": "Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InhseGhya3Fmam5ja2pucXVrdHl2Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjA2MzMyNDAsImV4cCI6MjA3NjIwOTI0MH0.RBjwHUsUzMTyVqILw-WnFxiIR5szGa5KB6F8jTK_SWg"}'::jsonb,
    body:='{}'::jsonb
  ) as request_id;
  $$
);