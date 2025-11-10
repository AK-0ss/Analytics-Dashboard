import type { Metadata } from 'next'
import { Inter } from 'next/font/google'
import './globals.css'
import Link from 'next/link'
import { LayoutDashboard, MessageSquare, Search, User } from 'lucide-react'
import { Input } from '@/components/ui/input'

const inter = Inter({ subsets: ['latin'] })

export const metadata: Metadata = {
  title: 'Analytics Dashboard',
  description: 'Full-stack analytics dashboard with AI-powered chat',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en">
      <body className={inter.className}>
        <div className="flex h-screen bg-background">
          {/* Sidebar */}
          <aside className="w-64 border-r bg-card">
            <div className="flex h-full flex-col">
              <div className="p-6">
                <h1 className="text-2xl font-bold">Analytics</h1>
              </div>
              <nav className="flex-1 space-y-1 px-3">
                <Link
                  href="/"
                  className="flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium hover:bg-accent transition-colors"
                >
                  <LayoutDashboard className="h-5 w-5" />
                  Dashboard
                </Link>
                <Link
                  href="/chat"
                  className="flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium hover:bg-accent transition-colors"
                >
                  <MessageSquare className="h-5 w-5" />
                  Chat with Data
                </Link>
              </nav>
            </div>
          </aside>

          {/* Main content */}
          <div className="flex-1 overflow-auto flex flex-col">
            {/* Top header bar */}
            <header className="border-b bg-card/50 backdrop-blur supports-[backdrop-filter]:bg-card/60">
              <div className="px-6 h-14 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <h2 className="text-lg font-semibold">Flowbit AI Dashboard</h2>
                </div>
                <div className="flex items-center gap-3 w-1/3">
                  <div className="relative w-full">
                    <Search className="absolute left-2 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input placeholder="Search..." className="pl-8 h-9" />
                  </div>
                  <div className="h-8 w-8 rounded-full bg-muted flex items-center justify-center">
                    <User className="h-4 w-4 text-muted-foreground" />
                  </div>
                </div>
              </div>
            </header>

            <main className="flex-1">
              {children}
            </main>
          </div>
        </div>
      </body>
    </html>
  )
}
