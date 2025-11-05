import { NextRequest, NextResponse } from 'next/server'
import { hyperbrowserClient } from '@/lib/hyperbrowser'

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { url, task, maxSteps, useProxy, solveCaptchas, useStealth } = body

    if (!url || !task) {
      return NextResponse.json(
        { error: 'URL and task are required' },
        { status: 400 }
      )
    }

    // Start HyperAgent task - Use EXACT user query without modification
    // This ensures the AI follows the user's instructions precisely
    const result = await hyperbrowserClient.agents.hyperAgent.start({
      task: `Go to ${url}. ${task}`, // Use exact user task
      maxSteps: maxSteps || 20,
      llm: 'gpt-4o',
      keepBrowserOpen: false,
      sessionOptions: {
        useProxy: useProxy || false,
        solveCaptchas: solveCaptchas || false,
        useStealth: useStealth !== undefined ? useStealth : true,
        enableWebRecording: true,
        enableVideoWebRecording: true,
      },
    })

    // Return audit details including session info
    return NextResponse.json({
      jobId: result.jobId,
      liveUrl: result.liveUrl,
      status: 'started',
      url,
      task,
      createdAt: new Date().toISOString(),
    })
  } catch (error: any) {
    console.error('Error starting audit:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to start audit' },
      { status: 500 }
    )
  }
}
