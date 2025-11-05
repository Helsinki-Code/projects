'use client'

import Link from 'next/link'
import { motion } from 'framer-motion'
import {
  SparklesIcon,
  CpuChipIcon,
  ChartBarIcon,
  EyeIcon,
  ClockIcon,
  ShieldCheckIcon,
} from '@heroicons/react/24/outline'

export default function Home() {
  const features = [
    {
      name: 'AI-Powered Testing',
      description:
        'Leverage advanced AI agents to test your application like real users, identifying UX issues that traditional testing misses.',
      icon: CpuChipIcon,
    },
    {
      name: 'Goal-Oriented Audits',
      description:
        'Define high-level tasks and let AI agents navigate your application intelligently, adapting to changes automatically.',
      icon: SparklesIcon,
    },
    {
      name: 'Comprehensive Reports',
      description:
        'Get detailed reports with screenshots, recordings, performance metrics, and actionable insights.',
      icon: ChartBarIcon,
    },
    {
      name: 'Live Monitoring',
      description:
        'Watch AI agents interact with your application in real-time through live view streaming.',
      icon: EyeIcon,
    },
    {
      name: 'Fast & Scalable',
      description:
        'Run multiple audits in parallel across different browsers, devices, and geographic locations.',
      icon: ClockIcon,
    },
    {
      name: 'Security First',
      description:
        'Built-in support for authentication, CAPTCHA solving, and secure credential management.',
      icon: ShieldCheckIcon,
    },
  ]

  return (
    <div className="relative isolate overflow-hidden">
      {/* Hero Section */}
      <div className="mx-auto max-w-7xl px-6 pb-24 pt-10 sm:pb-32 lg:flex lg:px-8 lg:py-20">
        <div className="mx-auto max-w-2xl lg:mx-0 lg:max-w-xl lg:flex-shrink-0 lg:pt-8">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
          >
            <div className="mt-24 sm:mt-32 lg:mt-16">
              <span className="inline-flex space-x-6">
                <span className="rounded-full bg-neon-cyan/10 px-3 py-1 text-sm font-semibold leading-6 text-neon-cyan ring-1 ring-inset ring-neon-cyan/20">
                  What's new
                </span>
                <span className="inline-flex items-center space-x-2 text-sm font-medium leading-6 text-gray-300">
                  <span>Just shipped v1.0</span>
                </span>
              </span>
            </div>
            <h1 className="mt-10 text-4xl font-bold tracking-tight text-white sm:text-6xl">
              AI-Powered{' '}
              <span className="gradient-text glow-text">UX Auditing</span>
            </h1>
            <p className="mt-6 text-lg leading-8 text-gray-300">
              Automate your user experience testing with intelligent AI agents
              that interact with your application like real users. Get
              comprehensive insights, identify UX issues, and improve your
              product faster.
            </p>
            <div className="mt-10 flex items-center gap-x-6">
              <Link
                href="/audit/new"
                className="rounded-md bg-neon-cyan px-6 py-3 text-sm font-semibold text-dark-bg shadow-neon-cyan hover:shadow-neon-cyan-lg transition-all duration-300 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neon-cyan"
              >
                Start Free Audit
              </Link>
              <Link
                href="/dashboard"
                className="text-sm font-semibold leading-6 text-neon-cyan hover:text-cyan-400 transition-colors"
              >
                View Dashboard <span aria-hidden="true">→</span>
              </Link>
            </div>
          </motion.div>
        </div>
        <div className="mx-auto mt-16 flex max-w-2xl sm:mt-24 lg:ml-10 lg:mr-0 lg:mt-0 lg:max-w-none lg:flex-none xl:ml-32">
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.6, delay: 0.2 }}
            className="max-w-3xl flex-none sm:max-w-5xl lg:max-w-none"
          >
            <div className="rounded-xl bg-dark-card/50 p-2 ring-1 ring-neon-cyan/30 lg:p-4">
              <div className="relative overflow-hidden rounded-lg bg-gray-900 shadow-2xl">
                <div className="flex items-center gap-x-2 border-b border-gray-800 bg-gray-900/50 px-4 py-3">
                  <div className="h-3 w-3 rounded-full bg-red-500"></div>
                  <div className="h-3 w-3 rounded-full bg-yellow-500"></div>
                  <div className="h-3 w-3 rounded-full bg-green-500"></div>
                </div>
                <div className="p-6 text-sm text-gray-300">
                  <pre className="overflow-x-auto">
                    <code>
{`{
  "task": "Sign up and create first project",
  "status": "in_progress",
  "steps_completed": 8,
  "findings": [
    "Signup button difficult to find",
    "Email validation too strict",
    "No progress indicators"
  ]
}`}
                    </code>
                  </pre>
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </div>

      {/* Features Section */}
      <div className="mx-auto max-w-7xl px-6 lg:px-8 pb-24">
        <div className="mx-auto max-w-2xl lg:text-center">
          <motion.h2
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-base font-semibold leading-7 text-neon-cyan"
          >
            Test Smarter
          </motion.h2>
          <motion.p
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: 0.1 }}
            className="mt-2 text-3xl font-bold tracking-tight text-white sm:text-4xl"
          >
            Everything you need to audit your UX
          </motion.p>
          <motion.p
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: 0.2 }}
            className="mt-6 text-lg leading-8 text-gray-300"
          >
            Our AI agents provide qualitative feedback at the scale and speed
            of automation, moving beyond simple functional tests to evaluate
            actual user experience.
          </motion.p>
        </div>
        <div className="mx-auto mt-16 max-w-2xl sm:mt-20 lg:mt-24 lg:max-w-none">
          <dl className="grid max-w-xl grid-cols-1 gap-x-8 gap-y-16 lg:max-w-none lg:grid-cols-3">
            {features.map((feature, index) => (
              <motion.div
                key={feature.name}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: index * 0.1 }}
                className="flex flex-col bg-dark-card p-6 rounded-lg border border-dark-border hover:border-neon-cyan/50 transition-colors duration-300"
              >
                <dt className="flex items-center gap-x-3 text-base font-semibold leading-7 text-white">
                  <feature.icon
                    className="h-5 w-5 flex-none text-neon-cyan"
                    aria-hidden="true"
                  />
                  {feature.name}
                </dt>
                <dd className="mt-4 flex flex-auto flex-col text-base leading-7 text-gray-300">
                  <p className="flex-auto">{feature.description}</p>
                </dd>
              </motion.div>
            ))}
          </dl>
        </div>
      </div>

      {/* CTA Section */}
      <div className="mx-auto max-w-7xl px-6 lg:px-8 pb-24">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="relative isolate overflow-hidden bg-gradient-to-br from-dark-card to-dark-bg px-6 py-24 text-center shadow-2xl rounded-2xl border border-neon-cyan/30"
        >
          <h2 className="mx-auto max-w-2xl text-3xl font-bold tracking-tight text-white sm:text-4xl">
            Ready to improve your UX?
          </h2>
          <p className="mx-auto mt-6 max-w-xl text-lg leading-8 text-gray-300">
            Start your first AI-powered audit today and discover UX issues you
            never knew existed.
          </p>
          <div className="mt-10 flex items-center justify-center gap-x-6">
            <Link
              href="/audit/new"
              className="rounded-md bg-neon-cyan px-6 py-3 text-sm font-semibold text-dark-bg shadow-neon-cyan hover:shadow-neon-cyan-lg transition-all duration-300"
            >
              Get started
            </Link>
            <Link
              href="/audit/history"
              className="text-sm font-semibold leading-6 text-white hover:text-neon-cyan transition-colors"
            >
              View examples <span aria-hidden="true">→</span>
            </Link>
          </div>
        </motion.div>
      </div>
    </div>
  )
}
