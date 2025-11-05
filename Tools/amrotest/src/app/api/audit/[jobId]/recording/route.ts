import { NextRequest, NextResponse } from 'next/server'
import { hyperbrowserClient } from '@/lib/hyperbrowser'

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ jobId: string }> }
) {
  try {
    const { jobId } = await params

    // Get the full audit result to extract sessionId
    const auditResult = await hyperbrowserClient.agents.hyperAgent.get(jobId)

    if (!auditResult.data?.sessionId) {
      return NextResponse.json(
        { error: 'No session ID found for this audit' },
        { status: 404 }
      )
    }

    const sessionId = auditResult.data.sessionId

    // Fetch both web recording and video recording URLs
    const webRecording = await hyperbrowserClient.sessions.getRecordingURL(sessionId)
    const videoRecording = await hyperbrowserClient.sessions.getVideoRecordingURL(sessionId)

    return NextResponse.json({
      webRecording,
      videoRecording,
    })
  } catch (error: any) {
    console.error('Error fetching recordings:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to fetch recordings' },
      { status: 500 }
    )
  }
}
