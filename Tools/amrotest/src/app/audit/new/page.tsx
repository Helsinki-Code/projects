'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { motion } from 'framer-motion'
import toast from 'react-hot-toast'
import {
  GlobeAltIcon,
  CpuChipIcon,
  ShieldCheckIcon,
  EyeSlashIcon,
} from '@heroicons/react/24/outline'

export default function NewAudit() {
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [formData, setFormData] = useState({
    url: '',
    task: '',
    maxSteps: 20,
    useProxy: false,
    solveCaptchas: false,
    useStealth: true,
  })

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!formData.url || !formData.task) {
      toast.error('Please fill in all required fields')
      return
    }

    setLoading(true)

    try {
      const response = await fetch('/api/audit/start', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(formData),
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || 'Failed to start audit')
      }

      // Save audit to local storage
      if (typeof window !== 'undefined') {
        const { auditStorage } = await import('@/lib/auditStorage')
        auditStorage.save({
          id: data.jobId,
          jobId: data.jobId,
          url: formData.url,
          task: formData.task,
          status: 'in_progress',
          liveUrl: data.liveUrl,
          createdAt: new Date(data.createdAt),
        })
      }

      toast.success('Audit started successfully!')
      router.push(`/audit/${data.jobId}`)
    } catch (error: any) {
      toast.error(error.message || 'Failed to start audit')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 lg:px-8">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="space-y-8"
      >
        <div>
          <h1 className="text-3xl font-bold text-white gradient-text">
            Create New Audit
          </h1>
          <p className="mt-2 text-gray-400">
            Define a UX audit task and let our AI agents test your application
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* URL Input */}
          <div className="bg-dark-card p-6 rounded-lg border border-dark-border">
            <label
              htmlFor="url"
              className="block text-sm font-medium text-gray-300"
            >
              Website URL <span className="text-red-500">*</span>
            </label>
            <div className="mt-2 relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <GlobeAltIcon className="h-5 w-5 text-gray-500" />
              </div>
              <input
                type="url"
                id="url"
                required
                value={formData.url}
                onChange={(e) =>
                  setFormData({ ...formData, url: e.target.value })
                }
                placeholder="https://example.com"
                className="block w-full pl-10 pr-3 py-3 border border-dark-border rounded-md bg-dark-bg text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-neon-cyan focus:border-transparent"
              />
            </div>
            <p className="mt-2 text-sm text-gray-500">
              The URL of the website you want to audit
            </p>
          </div>

          {/* Task Description */}
          <div className="bg-dark-card p-6 rounded-lg border border-dark-border">
            <label
              htmlFor="task"
              className="block text-sm font-medium text-gray-300"
            >
              Audit Task <span className="text-red-500">*</span>
            </label>
            <div className="mt-2">
              <textarea
                id="task"
                required
                rows={4}
                value={formData.task}
                onChange={(e) =>
                  setFormData({ ...formData, task: e.target.value })
                }
                placeholder="e.g., Sign up for a new account, create a project, and invite a team member"
                className="block w-full px-3 py-3 border border-dark-border rounded-md bg-dark-bg text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-neon-cyan focus:border-transparent"
              />
            </div>
            <p className="mt-2 text-sm text-gray-500">
              Describe what the AI agent should do on your website
            </p>
          </div>

          {/* Max Steps */}
          <div className="bg-dark-card p-6 rounded-lg border border-dark-border">
            <label
              htmlFor="maxSteps"
              className="block text-sm font-medium text-gray-300"
            >
              Maximum Steps
            </label>
            <div className="mt-2 flex items-center space-x-4">
              <input
                type="range"
                id="maxSteps"
                min="10"
                max="50"
                step="5"
                value={formData.maxSteps}
                onChange={(e) =>
                  setFormData({ ...formData, maxSteps: parseInt(e.target.value) })
                }
                className="flex-1"
              />
              <span className="text-neon-cyan font-bold text-lg w-12 text-center">
                {formData.maxSteps}
              </span>
            </div>
            <p className="mt-2 text-sm text-gray-500">
              Maximum number of actions the agent can take
            </p>
          </div>

          {/* Advanced Options */}
          <div className="bg-dark-card p-6 rounded-lg border border-dark-border space-y-4">
            <h3 className="text-lg font-medium text-white flex items-center">
              <CpuChipIcon className="h-5 w-5 mr-2 text-neon-cyan" />
              Advanced Options
            </h3>

            <div className="space-y-3">
              <label className="flex items-center space-x-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={formData.useStealth}
                  onChange={(e) =>
                    setFormData({ ...formData, useStealth: e.target.checked })
                  }
                  className="h-4 w-4 rounded border-dark-border bg-dark-bg text-neon-cyan focus:ring-neon-cyan"
                />
                <EyeSlashIcon className="h-5 w-5 text-gray-400" />
                <span className="text-sm text-gray-300">
                  Enable Stealth Mode
                </span>
              </label>

              <label className="flex items-center space-x-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={formData.solveCaptchas}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      solveCaptchas: e.target.checked,
                    })
                  }
                  className="h-4 w-4 rounded border-dark-border bg-dark-bg text-neon-cyan focus:ring-neon-cyan"
                />
                <ShieldCheckIcon className="h-5 w-5 text-gray-400" />
                <span className="text-sm text-gray-300">
                  Solve CAPTCHAs Automatically
                </span>
              </label>

              <label className="flex items-center space-x-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={formData.useProxy}
                  onChange={(e) =>
                    setFormData({ ...formData, useProxy: e.target.checked })
                  }
                  className="h-4 w-4 rounded border-dark-border bg-dark-bg text-neon-cyan focus:ring-neon-cyan"
                />
                <GlobeAltIcon className="h-5 w-5 text-gray-400" />
                <span className="text-sm text-gray-300">Use Proxy</span>
              </label>
            </div>
          </div>

          {/* Submit Button */}
          <div className="flex items-center justify-end space-x-4">
            <button
              type="button"
              onClick={() => router.push('/')}
              className="px-6 py-3 text-sm font-medium text-gray-300 hover:text-white transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-8 py-3 text-sm font-semibold text-dark-bg bg-neon-cyan rounded-md shadow-neon-cyan hover:shadow-neon-cyan-lg transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? (
                <span className="flex items-center">
                  <svg
                    className="animate-spin -ml-1 mr-3 h-5 w-5 text-dark-bg"
                    xmlns="http://www.w3.org/2000/svg"
                    fill="none"
                    viewBox="0 0 24 24"
                  >
                    <circle
                      className="opacity-25"
                      cx="12"
                      cy="12"
                      r="10"
                      stroke="currentColor"
                      strokeWidth="4"
                    ></circle>
                    <path
                      className="opacity-75"
                      fill="currentColor"
                      d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                    ></path>
                  </svg>
                  Starting Audit...
                </span>
              ) : (
                'Start Audit'
              )}
            </button>
          </div>
        </form>
      </motion.div>
    </div>
  )
}
