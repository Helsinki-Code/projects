import { NextRequest, NextResponse } from 'next/server'
import { hyperbrowserClient } from '@/lib/hyperbrowser'

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ jobId: string }> }
) {
  try {
    const { jobId } = await params

    const result = await hyperbrowserClient.agents.hyperAgent.get(jobId)

    return NextResponse.json(result)
  } catch (error: any) {
    console.error('Error getting audit result:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to get audit result' },
      { status: 500 }
    )
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ jobId: string }> }
) {
  try {
    const { jobId } = await params

    await hyperbrowserClient.agents.hyperAgent.stop(jobId)

    return NextResponse.json({ success: true })
  } catch (error: any) {
    console.error('Error stopping audit:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to stop audit' },
      { status: 500 }
    )
  }
}
