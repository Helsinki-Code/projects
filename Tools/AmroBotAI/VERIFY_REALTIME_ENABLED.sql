-- ============================================================================
-- VERIFY AND ENABLE SUPABASE REALTIME
-- Run this to ensure real-time subscriptions work properly
-- ============================================================================

-- Check if publications exist
SELECT
  pubname as publication_name,
  puballtables as all_tables
FROM pg_publication
WHERE pubname IN ('live_chat_messages_updates', 'live_chat_sessions_updates', 'supabase_realtime');

-- Ensure live_chat_messages is in realtime publication
DO $$
BEGIN
  -- Check if supabase_realtime publication exists
  IF EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime') THEN
    -- Add live_chat_messages to realtime if not already there
    ALTER PUBLICATION supabase_realtime ADD TABLE live_chat_messages;
    ALTER PUBLICATION supabase_realtime ADD TABLE live_chat_sessions;
    ALTER PUBLICATION supabase_realtime ADD TABLE live_chat_participants;
    RAISE NOTICE 'Tables added to supabase_realtime publication';
  ELSE
    RAISE NOTICE 'supabase_realtime publication does not exist - this is OK if using custom publications';
  END IF;
EXCEPTION
  WHEN duplicate_object THEN
    RAISE NOTICE 'Tables already in realtime publication';
END $$;

-- Verify REPLICA IDENTITY is set (required for realtime DELETE events)
ALTER TABLE live_chat_messages REPLICA IDENTITY FULL;
ALTER TABLE live_chat_sessions REPLICA IDENTITY FULL;
ALTER TABLE live_chat_participants REPLICA IDENTITY FULL;

-- Check table permissions for realtime
SELECT
  tablename,
  has_table_privilege('anon', schemaname || '.' || tablename, 'SELECT') as anon_can_select,
  has_table_privilege('authenticated', schemaname || '.' || tablename, 'SELECT') as authenticated_can_select
FROM pg_tables
WHERE tablename IN ('live_chat_messages', 'live_chat_sessions', 'live_chat_participants')
  AND schemaname = 'public';

SELECT '✅ Realtime verification complete!' as status,
  'Check the output above to ensure all tables have proper permissions' as note;
