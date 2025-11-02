-- ============================================================================
-- VERIFICATION SCRIPT FOR LIVE CHAT FIXES
-- Run this in Supabase SQL Editor to verify everything is set up correctly
-- ============================================================================

-- Check 1: Verify all required columns exist in live_chat_sessions
SELECT 'CHECK 1: Required columns in live_chat_sessions' as check_name;
SELECT column_name, data_type, is_nullable
FROM information_schema.columns
WHERE table_name = 'live_chat_sessions'
  AND column_name IN (
    'id', 'chatbot_id', 'conversation_id', 'owner_id', 'live_chat_url',
    'customer_name', 'customer_email', 'escalation_reason', 'ai_summary',
    'email_sent', 'email_sent_at', 'resend_message_id',
    'session_status', 'human_joined', 'human_joined_at', 'agent_name'
  )
ORDER BY column_name;

-- Expected: Should show 17 rows with all these columns
-- ✅ If you see all columns, the migration worked!
-- ❌ If any are missing, run the migration again

SELECT '---' as separator;

-- Check 2: Verify indexes exist for performance
SELECT 'CHECK 2: Performance indexes' as check_name;
SELECT indexname, tablename
FROM pg_indexes
WHERE tablename IN ('live_chat_sessions', 'live_chat_messages')
  AND schemaname = 'public'
ORDER BY tablename, indexname;

-- Expected: Should show indexes on chatbot_id, owner_id, session_id, etc.

SELECT '---' as separator;

-- Check 3: Verify RLS policies are enabled
SELECT 'CHECK 3: Row Level Security policies' as check_name;
SELECT schemaname, tablename, rowsecurity
FROM pg_tables
WHERE tablename IN ('live_chat_sessions', 'live_chat_messages')
  AND schemaname = 'public';

-- Expected: rowsecurity should be 't' (true) for both tables

SELECT '---' as separator;

-- Check 4: Check for any existing live chat sessions
SELECT 'CHECK 4: Existing live chat sessions' as check_name;
SELECT
  id,
  chatbot_id,
  customer_name,
  session_status,
  human_joined,
  CASE
    WHEN owner_id IS NULL THEN '❌ MISSING'
    ELSE '✅ SET'
  END as owner_id_status,
  CASE
    WHEN live_chat_url IS NULL THEN '❌ MISSING'
    ELSE '✅ SET'
  END as url_status,
  created_at
FROM live_chat_sessions
ORDER BY created_at DESC
LIMIT 5;

-- Expected: If you have sessions, owner_id and live_chat_url should show ✅ SET
-- If they show ❌ MISSING, those are old sessions created before the fix

SELECT '---' as separator;

-- Check 5: Verify live_chat_messages table
SELECT 'CHECK 5: Message history capability' as check_name;
SELECT column_name, data_type
FROM information_schema.columns
WHERE table_name = 'live_chat_messages'
  AND column_name IN ('id', 'session_id', 'content', 'sender_type', 'sender_name', 'created_at')
ORDER BY column_name;

-- Expected: Should show 6 columns
-- This is where the chat history will be stored

SELECT '---' as separator;

-- Check 6: Test query to see if we can join sessions with messages
SELECT 'CHECK 6: Test join (sessions + messages)' as check_name;
SELECT
  s.id as session_id,
  s.customer_name,
  COUNT(m.id) as message_count,
  MAX(m.created_at) as last_message_at
FROM live_chat_sessions s
LEFT JOIN live_chat_messages m ON s.id = m.session_id
GROUP BY s.id, s.customer_name
ORDER BY s.created_at DESC
LIMIT 5;

-- Expected: Should run without errors and show message counts
-- New sessions should have message_count > 0 (the chat history)

SELECT '---' as separator;

-- ============================================================================
-- FINAL SUMMARY
-- ============================================================================
SELECT 'VERIFICATION COMPLETE!' as status;

-- If all checks passed, your database is ready! ✅
-- Next: Deploy the Edge Functions and test the flow
