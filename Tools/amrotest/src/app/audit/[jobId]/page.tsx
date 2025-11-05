'use client'

import { use, useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { motion } from 'framer-motion'
import toast from 'react-hot-toast'
import {
  CheckCircleIcon,
  XCircleIcon,
  ClockIcon,
  EyeIcon,
  StopCircleIcon,
  FilmIcon,
  PhotoIcon,
} from '@heroicons/react/24/outline'
import { AuditResult } from '@/types'
import { auditStorage } from '@/lib/auditStorage'

export default function AuditDetailPage({
  params,
}: {
  params: Promise<{ jobId: string }>
}) {
  const resolvedParams = use(params)
  const router = useRouter()
  const [audit, setAudit] = useState<AuditResult | null>(null)
  const [loading, setLoading] = useState(true)
  const [stopping, setStopping] = useState(false)
  const [recordings, setRecordings] = useState<any>(null)
  const [loadingRecordings, setLoadingRecordings] = useState(false)

  useEffect(() => {
    fetchAuditStatus()
    const interval = setInterval(fetchAuditStatus, 5000) // Poll every 5 seconds

    return () => clearInterval(interval)
  }, [resolvedParams.jobId])

  const fetchAuditStatus = async () => {
    try {
      const response = await fetch(`/api/audit/${resolvedParams.jobId}/status`)
      const data = await response.json()

      setAudit(data)

      // Update local storage
      auditStorage.update(resolvedParams.jobId, {
        status: data.status,
        finalResult: data.data?.finalResult,
        steps: data.data?.steps?.length,
      })

      // Stop polling if completed or failed
      if (data.status === 'completed' || data.status === 'failed') {
        fetchFullResult()
        fetchRecordings()
      }
    } catch (error: any) {
      console.error('Error fetching audit status:', error)
      toast.error('Failed to fetch audit status')
    } finally {
      setLoading(false)
    }
  }

  const fetchFullResult = async () => {
    try {
      const response = await fetch(`/api/audit/${resolvedParams.jobId}`)
      const data = await response.json()
      setAudit(data)

      // Update local storage with final data
      if (data.status === 'completed') {
        auditStorage.update(resolvedParams.jobId, {
          status: 'completed',
          completedAt: new Date(),
          finalResult: data.data?.finalResult,
          steps: data.data?.steps?.length,
          sessionId: data.data?.sessionId,
        })
      } else if (data.status === 'failed') {
        auditStorage.update(resolvedParams.jobId, {
          status: 'failed',
          error: data.error,
          completedAt: new Date(),
        })
      }
    } catch (error: any) {
      console.error('Error fetching audit result:', error)
    }
  }

  const fetchRecordings = async () => {
    setLoadingRecordings(true)
    try {
      const response = await fetch(`/api/audit/${resolvedParams.jobId}/recording`)
      const data = await response.json()
      setRecordings(data)

      // Update local storage with recording URLs
      auditStorage.update(resolvedParams.jobId, {
        recordingUrl: data.webRecording?.recordingUrl,
        videoRecordingUrl: data.videoRecording?.recordingUrl,
      })
    } catch (error: any) {
      console.error('Error fetching recordings:', error)
    } finally {
      setLoadingRecordings(false)
    }
  }

  const stopAudit = async () => {
    setStopping(true)
    try {
      await fetch(`/api/audit/${resolvedParams.jobId}`, {
        method: 'DELETE',
      })
      toast.success('Audit stopped')
      fetchAuditStatus()
    } catch (error: any) {
      toast.error('Failed to stop audit')
    } finally {
      setStopping(false)
    }
  }

  const getStatusIcon = () => {
    switch (audit?.status) {
      case 'completed':
        return <CheckCircleIcon className="h-8 w-8 text-green-500" />
      case 'failed':
        return <XCircleIcon className="h-8 w-8 text-red-500" />
      case 'in_progress':
        return <ClockIcon className="h-8 w-8 text-neon-cyan animate-pulse" />
      default:
        return <ClockIcon className="h-8 w-8 text-gray-500" />
    }
  }

  const getStatusText = () => {
    switch (audit?.status) {
      case 'completed':
        return 'Completed'
      case 'failed':
        return 'Failed'
      case 'in_progress':
        return 'In Progress'
      default:
        return 'Pending'
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="inline-block animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-neon-cyan"></div>
          <p className="mt-4 text-gray-400">Loading audit details...</p>
        </div>
      </div>
    )
  }

  if (!audit) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <p className="text-gray-400">Audit not found</p>
        </div>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="space-y-8"
      >
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-white gradient-text">
              Audit Details
            </h1>
            <p className="mt-2 text-sm text-gray-400">Job ID: {resolvedParams.jobId}</p>
          </div>
          <div className="flex items-center space-x-4">
            {audit.status === 'in_progress' && (
              <button
                onClick={stopAudit}
                disabled={stopping}
                className="flex items-center space-x-2 px-4 py-2 text-sm font-medium text-red-400 border border-red-400 rounded-md hover:bg-red-400/10 transition-colors disabled:opacity-50"
              >
                <StopCircleIcon className="h-5 w-5" />
                <span>{stopping ? 'Stopping...' : 'Stop Audit'}</span>
              </button>
            )}
          </div>
        </div>

        {/* Status Card */}
        <div className="bg-dark-card p-6 rounded-lg border border-dark-border">
          <div className="flex items-center space-x-4">
            {getStatusIcon()}
            <div className="flex-1">
              <h3 className="text-xl font-semibold text-white">
                Status: {getStatusText()}
              </h3>
              {audit.data?.steps && (
                <p className="mt-1 text-sm text-gray-400">
                  Steps completed: {audit.data.steps.length}
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Live View */}
        {audit.liveUrl && audit.status === 'in_progress' && (
          <div className="bg-dark-card p-6 rounded-lg border border-neon-cyan/30">
            <div className="flex items-center space-x-2 mb-4">
              <EyeIcon className="h-5 w-5 text-neon-cyan" />
              <h2 className="text-xl font-semibold text-white">Live View</h2>
              <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-neon-cyan/10 text-neon-cyan border border-neon-cyan/30">
                <span className="mr-1 h-2 w-2 rounded-full bg-neon-cyan animate-pulse"></span>
                LIVE
              </span>
            </div>
            <div className="aspect-video rounded-lg overflow-hidden bg-gray-900">
              <iframe
                src={audit.liveUrl}
                className="w-full h-full"
                title="Live Audit View"
                allow="fullscreen"
              />
            </div>
          </div>
        )}

        {/* Results */}
        {audit.status === 'completed' && audit.data?.finalResult && (
          <div className="bg-dark-card p-6 rounded-lg border border-dark-border">
            <h2 className="text-xl font-semibold text-white mb-4">
              Audit Results
            </h2>
            <div className="prose prose-invert max-w-none">
              <div className="bg-dark-bg p-4 rounded-md border border-dark-border">
                <pre className="whitespace-pre-wrap text-sm text-gray-300">
                  {audit.data.finalResult}
                </pre>
              </div>
            </div>
          </div>
        )}

        {/* Error */}
        {audit.status === 'failed' && audit.error && (
          <div className="bg-red-900/20 border border-red-500/50 p-6 rounded-lg">
            <div className="flex items-start space-x-3">
              <XCircleIcon className="h-6 w-6 text-red-500 flex-shrink-0 mt-0.5" />
              <div>
                <h3 className="text-lg font-semibold text-red-400">
                  Audit Failed
                </h3>
                <p className="mt-2 text-sm text-red-300">{audit.error}</p>
              </div>
            </div>
          </div>
        )}

        {/* Steps */}
        {audit.data?.steps && audit.data.steps.length > 0 && (
          <div className="bg-dark-card p-6 rounded-lg border border-dark-border">
            <h2 className="text-xl font-semibold text-white mb-4">
              Execution Steps ({audit.data.steps.length})
            </h2>
            <div className="space-y-3 max-h-96 overflow-y-auto">
              {audit.data.steps.map((step: any, index: number) => (
                <div
                  key={index}
                  className="bg-dark-bg p-3 rounded-md border border-dark-border"
                >
                  <div className="flex items-start space-x-3">
                    <span className="inline-flex items-center justify-center h-6 w-6 rounded-full bg-neon-cyan/10 text-neon-cyan text-xs font-medium flex-shrink-0">
                      {index + 1}
                    </span>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm text-gray-300">
                        {step.action || step.description || JSON.stringify(step)}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Actions */}
        <div className="flex items-center justify-end space-x-4">
          <button
            onClick={() => router.push('/audit/history')}
            className="px-6 py-3 text-sm font-medium text-gray-300 hover:text-white transition-colors"
          >
            View History
          </button>
          <button
            onClick={() => router.push('/audit/new')}
            className="px-6 py-3 text-sm font-semibold text-dark-bg bg-neon-cyan rounded-md shadow-neon-cyan hover:shadow-neon-cyan-lg transition-all duration-300"
          >
            New Audit
          </button>
        </div>
      </motion.div>
    </div>
  )
}
