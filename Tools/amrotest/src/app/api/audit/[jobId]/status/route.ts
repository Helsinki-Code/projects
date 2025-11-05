import { NextRequest, NextResponse } from 'next/server'
import { hyperbrowserClient } from '@/lib/hyperbrowser'

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ jobId: string }> }
) {
  try {
    const { jobId } = await params

    const status = await hyperbrowserClient.agents.hyperAgent.getStatus(jobId)

    return NextResponse.json(status)
  } catch (error: any) {
    console.error('Error getting audit status:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to get audit status' },
      { status: 500 }
    )
  }
}
