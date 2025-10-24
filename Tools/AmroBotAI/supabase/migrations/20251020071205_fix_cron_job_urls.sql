-- Update the cron job to use the new project URL and API key
SELECT cron.unschedule('auto-recrawl-websites');

-- Schedule the crawl checker with new project details
SELECT cron.schedule(
  'auto-recrawl-websites',
  '0 * * * *', -- Every hour at minute 0
  $$
  SELECT net.http_post(
    url:='https://rtwbvyjnyosxerrcrlkh.supabase.co/functions/v1/schedule-crawls',
    headers:='{"Content-Type": "application/json", "Authorization": "Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InJ0d2J2eWpueW9zeGVycmNybGtoIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjA5MDA3NTAsImV4cCI6MjA3NjQ3Njc1MH0.GLtDnjljMxnifg7Zh1llLadmzTV2bz706N3ZCr3-iJs"}'::jsonb,
    body:='{}'::jsonb
  ) as request_id;
  $$
);