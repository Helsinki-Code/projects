/**
 * Supabase Edge Function: Cleanup Abandoned Chats
 * Runs periodically to mark abandoned sessions and clean up old data
 * Triggers: Every hour via cron job
 */

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.38.1'

const supabaseUrl = Deno.env.get('SUPABASE_URL') || ''
const supabaseServiceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || ''

const supabase = createClient(supabaseUrl, supabaseServiceRoleKey)

// Configuration
const ABANDONED_TIMEOUT_MINUTES = 15 // Mark as abandoned after 15 minutes of inactivity
const CLEANUP_AFTER_DAYS = 30 // Archive/delete sessions older than 30 days
const MAX_BATCH_SIZE = 100 // Process in batches

interface LiveChatSession {
  id: string
  session_status: string
  created_at: string
  human_joined_at?: string
  session_ended_at?: string
}

export const handler = async (req: Request): Promise<Response> => {
  try {
    console.log('🧹 Starting cleanup of abandoned chats...')

    // 1. Mark sessions waiting for too long as abandoned
    await markAbandonedSessions()

    // 2. Archive old ended sessions
    await archiveOldSessions()

    // 3. Generate cleanup report
    const report = await generateCleanupReport()

    return new Response(
      JSON.stringify({
        success: true,
        message: 'Cleanup completed successfully',
        report,
      }),
      {
        headers: { 'Content-Type': 'application/json' },
        status: 200,
      }
    )
  } catch (error) {
    console.error('❌ Cleanup error:', error)
    return new Response(
      JSON.stringify({
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      }),
      {
        headers: { 'Content-Type': 'application/json' },
        status: 500,
      }
    )
  }
}

async function markAbandonedSessions(): Promise<void> {
  try {
    const cutoffTime = new Date(Date.now() - ABANDONED_TIMEOUT_MINUTES * 60000).toISOString()

    // Find sessions that are still waiting and haven't had agent join
    const { data: abandonedSessions, error: fetchError } = await supabase
      .from('live_chat_sessions')
      .select('id, created_at')
      .eq('session_status', 'waiting')
      .eq('human_joined', false)
      .lt('created_at', cutoffTime)
      .limit(MAX_BATCH_SIZE)

    if (fetchError) throw fetchError

    if (abandonedSessions && abandonedSessions.length > 0) {
      console.log(`📊 Found ${abandonedSessions.length} abandoned sessions`)

      const sessionIds = abandonedSessions.map((s: LiveChatSession) => s.id)

      // Update sessions to abandoned status
      const { error: updateError } = await supabase
        .from('live_chat_sessions')
        .update({
          session_status: 'abandoned',
          session_ended_at: new Date().toISOString(),
        })
        .in('id', sessionIds)

      if (updateError) throw updateError

      // Add system message to each abandoned session
      const systemMessages = sessionIds.map((sessionId: string) => ({
        session_id: sessionId,
        content: '⏱️ This chat session expired due to inactivity. Please start a new chat to continue.',
        sender_type: 'system',
        sender_name: 'System',
      }))

      const { error: messageError } = await supabase
        .from('live_chat_messages')
        .insert(systemMessages)

      if (messageError) {
        console.warn('⚠️ Warning: Could not insert system messages:', messageError)
      }

      console.log(`✅ Marked ${sessionIds.length} sessions as abandoned`)
    }
  } catch (error) {
    console.error('Error marking abandoned sessions:', error)
    throw error
  }
}

async function archiveOldSessions(): Promise<void> {
  try {
    const cutoffDate = new Date(Date.now() - CLEANUP_AFTER_DAYS * 24 * 60 * 60000).toISOString()

    // Find old ended sessions
    const { data: oldSessions, error: fetchError } = await supabase
      .from('live_chat_sessions')
      .select('id, session_ended_at')
      .eq('session_status', 'ended')
      .lt('session_ended_at', cutoffDate)
      .limit(MAX_BATCH_SIZE)

    if (fetchError) throw fetchError

    if (oldSessions && oldSessions.length > 0) {
      console.log(`🗂️ Found ${oldSessions.length} old sessions to archive`)

      const sessionIds = oldSessions.map((s: LiveChatSession) => s.id)

      // Note: In production, you'd archive to a separate table or storage
      // For now, we'll just clean old messages if needed
      // const { error: cleanError } = await supabase
      //   .from('live_chat_messages')
      //   .delete()
      //   .in('session_id', sessionIds)

      console.log(`📦 Sessions ready for archival: ${sessionIds.length}`)
    }
  } catch (error) {
    console.error('Error archiving old sessions:', error)
    throw error
  }
}

async function generateCleanupReport(): Promise<Record<string, any>> {
  try {
    // Get current statistics
    const { data: sessionStats, error: statsError } = await supabase
      .from('live_chat_sessions')
      .select('session_status')

    if (statsError) throw statsError

    const stats = {
      total: sessionStats?.length || 0,
      waiting: sessionStats?.filter((s: LiveChatSession) => s.session_status === 'waiting').length || 0,
      active: sessionStats?.filter((s: LiveChatSession) => s.session_status === 'active').length || 0,
      ended: sessionStats?.filter((s: LiveChatSession) => s.session_status === 'ended').length || 0,
      abandoned: sessionStats?.filter((s: LiveChatSession) => s.session_status === 'abandoned').length || 0,
    }

    return {
      timestamp: new Date().toISOString(),
      statistics: stats,
      cleanupConfig: {
        abandonedTimeoutMinutes: ABANDONED_TIMEOUT_MINUTES,
        archiveAfterDays: CLEANUP_AFTER_DAYS,
      },
    }
  } catch (error) {
    console.error('Error generating report:', error)
    return {
      timestamp: new Date().toISOString(),
      error: 'Could not generate report',
    }
  }
}
