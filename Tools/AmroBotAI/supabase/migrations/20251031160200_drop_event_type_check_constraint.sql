-- Remove restrictive check constraint on event_type to allow any event types
alter table analytics_events
  drop constraint if exists analytics_events_event_type_check;
