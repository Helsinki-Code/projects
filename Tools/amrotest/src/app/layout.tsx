import type { Metadata } from 'next'
import { Inter } from 'next/font/google'
import './globals.css'
import Navbar from '@/components/Navbar'
import { Toaster } from 'react-hot-toast'

const inter = Inter({ subsets: ['latin'] })

export const metadata: Metadata = {
  title: 'AmroTest - AI-Powered UX Auditing',
  description: 'Automated UX testing and auditing powered by AI agents',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en">
      <body className={inter.className}>
        <div className="min-h-screen bg-dark-bg">
          <Navbar />
          <main>{children}</main>
          <Toaster
            position="top-right"
            toastOptions={{
              style: {
                background: '#151520',
                color: '#fff',
                border: '1px solid #00ffff',
              },
              success: {
                iconTheme: {
                  primary: '#00ffff',
                  secondary: '#151520',
                },
              },
            }}
          />
        </div>
      </body>
    </html>
  )
}
