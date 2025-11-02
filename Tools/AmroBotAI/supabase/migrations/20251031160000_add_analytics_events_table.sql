-- Create analytics_events table for tracking widget events
create table if not exists analytics_events (
  id uuid primary key default gen_random_uuid(),
  chatbot_id uuid not null references chatbots(id),
  event_type text not null,
  session_id text not null,
  metadata jsonb,
  duration_ms integer,
  user_agent text,
  page_url text,
  device_type text,
  browser text,
  os text,
  geolocation jsonb,
  created_at timestamp with time zone default now(),
  updated_at timestamp with time zone default now()
);
