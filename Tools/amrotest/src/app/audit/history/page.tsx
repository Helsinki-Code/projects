'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { motion } from 'framer-motion'
import {
  CheckCircleIcon,
  XCircleIcon,
  ClockIcon,
  EyeIcon,
  TrashIcon,
} from '@heroicons/react/24/outline'
import { auditStorage } from '@/lib/auditStorage'
import { AuditTask } from '@/types'

export default function AuditHistory() {
  const [audits, setAudits] = useState<AuditTask[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    loadAudits()
  }, [])

  const loadAudits = () => {
    const storedAudits = auditStorage.getAll()
    setAudits(storedAudits)
    setLoading(false)
  }

  const deleteAudit = (jobId: string) => {
    if (confirm('Are you sure you want to delete this audit?')) {
      auditStorage.delete(jobId)
      loadAudits()
    }
  }

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'completed':
        return (
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-500/10 text-green-400 border border-green-500/30">
            <CheckCircleIcon className="h-4 w-4 mr-1" />
            Completed
          </span>
        )
      case 'failed':
        return (
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-red-500/10 text-red-400 border border-red-500/30">
            <XCircleIcon className="h-4 w-4 mr-1" />
            Failed
          </span>
        )
      case 'in_progress':
        return (
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-neon-cyan/10 text-neon-cyan border border-neon-cyan/30">
            <ClockIcon className="h-4 w-4 mr-1 animate-pulse" />
            In Progress
          </span>
        )
      default:
        return (
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-gray-500/10 text-gray-400 border border-gray-500/30">
            <ClockIcon className="h-4 w-4 mr-1" />
            Pending
          </span>
        )
    }
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="space-y-8"
      >
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-white gradient-text">
              Audit History
            </h1>
            <p className="mt-2 text-gray-400">
              View and manage your past audits
            </p>
          </div>
          <Link
            href="/audit/new"
            className="px-6 py-3 text-sm font-semibold text-dark-bg bg-neon-cyan rounded-md shadow-neon-cyan hover:shadow-neon-cyan-lg transition-all duration-300"
          >
            New Audit
          </Link>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-12">
            <div className="inline-block animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-neon-cyan"></div>
          </div>
        ) : audits.length === 0 ? (
          <div className="bg-dark-card border border-dark-border rounded-lg p-12 text-center">
            <div className="mx-auto h-24 w-24 text-gray-600 mb-4">
              <svg
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                aria-hidden="true"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                />
              </svg>
            </div>
            <h3 className="text-lg font-medium text-white mb-2">
              No audits yet
            </h3>
            <p className="text-gray-400 mb-6">
              Get started by creating your first UX audit
            </p>
            <Link
              href="/audit/new"
              className="inline-flex items-center px-6 py-3 text-sm font-semibold text-dark-bg bg-neon-cyan rounded-md shadow-neon-cyan hover:shadow-neon-cyan-lg transition-all duration-300"
            >
              Create First Audit
            </Link>
          </div>
        ) : (
          <div className="bg-dark-card border border-dark-border rounded-lg overflow-hidden">
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-dark-border">
                <thead className="bg-dark-bg">
                  <tr>
                    <th
                      scope="col"
                      className="px-6 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider"
                    >
                      URL
                    </th>
                    <th
                      scope="col"
                      className="px-6 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider"
                    >
                      Task
                    </th>
                    <th
                      scope="col"
                      className="px-6 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider"
                    >
                      Status
                    </th>
                    <th
                      scope="col"
                      className="px-6 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider"
                    >
                      Created
                    </th>
                    <th
                      scope="col"
                      className="px-6 py-3 text-center text-xs font-medium text-gray-400 uppercase tracking-wider"
                    >
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-dark-border">
                  {audits.map((audit) => (
                    <tr key={audit.id} className="hover:bg-dark-bg/50">
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-300">
                        {audit.url}
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-300">
                        <div className="max-w-xs truncate">{audit.task}</div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        {getStatusBadge(audit.status)}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-400">
                        {new Date(audit.createdAt).toLocaleDateString()}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm">
                        <div className="flex items-center justify-center space-x-3">
                          <Link
                            href={`/audit/${audit.jobId}`}
                            className="text-neon-cyan hover:text-cyan-400 font-medium flex items-center space-x-1"
                          >
                            <EyeIcon className="h-4 w-4" />
                            <span>View</span>
                          </Link>
                          <button
                            onClick={() => deleteAudit(audit.jobId!)}
                            className="text-red-400 hover:text-red-300 font-medium flex items-center space-x-1"
                          >
                            <TrashIcon className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </motion.div>
    </div>
  )
}
