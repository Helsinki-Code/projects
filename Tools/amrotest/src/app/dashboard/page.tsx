'use client'

import { motion } from 'framer-motion'
import Link from 'next/link'
import {
  ChartBarIcon,
  ClockIcon,
  CheckCircleIcon,
  XCircleIcon,
} from '@heroicons/react/24/outline'

export default function Dashboard() {
  // This would normally come from an API
  const stats = [
    {
      name: 'Total Audits',
      value: '0',
      icon: ChartBarIcon,
      color: 'text-neon-cyan',
      bgColor: 'bg-neon-cyan/10',
      borderColor: 'border-neon-cyan/30',
    },
    {
      name: 'In Progress',
      value: '0',
      icon: ClockIcon,
      color: 'text-yellow-400',
      bgColor: 'bg-yellow-400/10',
      borderColor: 'border-yellow-400/30',
    },
    {
      name: 'Completed',
      value: '0',
      icon: CheckCircleIcon,
      color: 'text-green-400',
      bgColor: 'bg-green-400/10',
      borderColor: 'border-green-400/30',
    },
    {
      name: 'Failed',
      value: '0',
      icon: XCircleIcon,
      color: 'text-red-400',
      bgColor: 'bg-red-400/10',
      borderColor: 'border-red-400/30',
    },
  ]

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
              Dashboard
            </h1>
            <p className="mt-2 text-gray-400">
              Overview of your UX audit activities
            </p>
          </div>
          <Link
            href="/audit/new"
            className="px-6 py-3 text-sm font-semibold text-dark-bg bg-neon-cyan rounded-md shadow-neon-cyan hover:shadow-neon-cyan-lg transition-all duration-300"
          >
            New Audit
          </Link>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {stats.map((stat, index) => (
            <motion.div
              key={stat.name}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.1 }}
              className={`bg-dark-card p-6 rounded-lg border ${stat.borderColor} hover:shadow-lg transition-shadow`}
            >
              <div className="flex items-center">
                <div className={`flex-shrink-0 ${stat.bgColor} p-3 rounded-lg`}>
                  <stat.icon className={`h-6 w-6 ${stat.color}`} />
                </div>
                <div className="ml-5 w-0 flex-1">
                  <dl>
                    <dt className="text-sm font-medium text-gray-400 truncate">
                      {stat.name}
                    </dt>
                    <dd className="text-2xl font-bold text-white">
                      {stat.value}
                    </dd>
                  </dl>
                </div>
              </div>
            </motion.div>
          ))}
        </div>

        {/* Recent Activity */}
        <div className="bg-dark-card border border-dark-border rounded-lg p-6">
          <h2 className="text-xl font-semibold text-white mb-4">
            Recent Activity
          </h2>
          <div className="text-center py-12">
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
                  d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2"
                />
              </svg>
            </div>
            <h3 className="text-lg font-medium text-white mb-2">
              No recent activity
            </h3>
            <p className="text-gray-400 mb-6">
              Start your first audit to see activity here
            </p>
            <Link
              href="/audit/new"
              className="inline-flex items-center px-6 py-3 text-sm font-semibold text-dark-bg bg-neon-cyan rounded-md shadow-neon-cyan hover:shadow-neon-cyan-lg transition-all duration-300"
            >
              Create First Audit
            </Link>
          </div>
        </div>

        {/* Quick Actions */}
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          <motion.div
            whileHover={{ scale: 1.02 }}
            className="bg-gradient-to-br from-dark-card to-dark-bg p-6 rounded-lg border border-neon-cyan/30 cursor-pointer"
          >
            <Link href="/audit/new" className="block">
              <h3 className="text-lg font-semibold text-white mb-2">
                Start New Audit
              </h3>
              <p className="text-gray-400 text-sm">
                Launch a new AI-powered UX audit for your application
              </p>
            </Link>
          </motion.div>

          <motion.div
            whileHover={{ scale: 1.02 }}
            className="bg-gradient-to-br from-dark-card to-dark-bg p-6 rounded-lg border border-dark-border cursor-pointer"
          >
            <Link href="/audit/history" className="block">
              <h3 className="text-lg font-semibold text-white mb-2">
                View History
              </h3>
              <p className="text-gray-400 text-sm">
                Review past audits and their results
              </p>
            </Link>
          </motion.div>

          <motion.div
            whileHover={{ scale: 1.02 }}
            className="bg-gradient-to-br from-dark-card to-dark-bg p-6 rounded-lg border border-dark-border cursor-pointer opacity-60"
          >
            <div className="block">
              <h3 className="text-lg font-semibold text-white mb-2">
                Analytics (Coming Soon)
              </h3>
              <p className="text-gray-400 text-sm">
                Detailed insights and trends from your audits
              </p>
            </div>
          </motion.div>
        </div>
      </motion.div>
    </div>
  )
}
