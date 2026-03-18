'use client'

import Link from 'next/link'
import { Zap, Mic2, History } from 'lucide-react'
import { authClient } from '@/lib/auth-client'
import { TopNav } from '@/components/top-nav'

export default function LandingPage() {
  const { data: session } = authClient.useSession()
  const isLoggedIn = !!session?.user

  return (
    <div className="min-h-screen bg-background flex flex-col">
      {/* Header — TopNav nếu đã login, header đơn giản nếu chưa */}
      {isLoggedIn ? (
        <TopNav />
      ) : (
        <header className="border-b border-border">
          <div className="max-w-2xl mx-auto px-6 h-14 flex items-center justify-between w-full">
            <div className="flex items-center gap-2">
              <div className="flex h-6 w-6 items-center justify-center rounded bg-foreground">
                <Zap className="h-3.5 w-3.5 text-background" />
              </div>
              <span className="text-sm font-semibold">EvenLabs</span>
            </div>
            <div className="flex items-center gap-2">
              <Link href="/login" className="px-3 py-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors">
                Sign in
              </Link>
              <Link href="/register" className="px-3 py-1.5 rounded-md bg-foreground text-background text-sm font-medium hover:bg-foreground/90 transition-colors">
                Register
              </Link>
            </div>
          </div>
        </header>
      )}

      {/* Hero */}
      <main className="flex-1 flex flex-col items-center justify-center px-6 text-center py-24">
        <div className="max-w-2xl mx-auto space-y-6">
          <h1 className="text-4xl font-bold tracking-tight leading-tight">
            Text to Speech,<br />powered by AI
          </h1>
          <p className="text-lg text-muted-foreground max-w-md mx-auto">
            Convert any text into natural-sounding audio. Clone voices, generate speech, and download instantly.
          </p>
          <div className="flex items-center justify-center gap-3 pt-2">
            {isLoggedIn ? (
              <Link
                href="/generate"
                className="px-5 py-2.5 rounded-md bg-foreground text-background text-sm font-medium hover:bg-foreground/90 transition-colors"
              >
                Go to app
              </Link>
            ) : (
              <>
                <Link
                  href="/register"
                  className="px-5 py-2.5 rounded-md bg-foreground text-background text-sm font-medium hover:bg-foreground/90 transition-colors"
                >
                  Start for free
                </Link>
                <Link
                  href="/login"
                  className="px-5 py-2.5 rounded-md border border-border text-sm font-medium hover:bg-secondary transition-colors"
                >
                  Sign in
                </Link>
              </>
            )}
          </div>
          <p className="text-xs text-muted-foreground">Free plan includes 10,000 characters/month</p>
        </div>

        {/* Features */}
        <div className="mt-20 grid grid-cols-1 md:grid-cols-3 gap-6 max-w-2xl mx-auto w-full">
          {[
            { icon: Zap,     title: 'Text to Speech', desc: 'Convert text to audio with 6+ built-in voices instantly.' },
            { icon: Mic2,    title: 'Voice Cloning',  desc: 'Upload a 30-second sample to clone any voice.' },
            { icon: History, title: 'History',        desc: 'All your generated audio saved and ready to replay.' },
          ].map(({ icon: Icon, title, desc }) => (
            <div key={title} className="rounded-lg border border-border p-5 text-left">
              <div className="h-8 w-8 rounded-md bg-secondary flex items-center justify-center mb-3">
                <Icon className="h-4 w-4" />
              </div>
              <p className="text-sm font-medium mb-1">{title}</p>
              <p className="text-xs text-muted-foreground leading-relaxed">{desc}</p>
            </div>
          ))}
        </div>
      </main>

      <footer className="border-t border-border py-5 text-center text-xs text-muted-foreground">
        © {new Date().getFullYear()} EvenLabs. Self-hosted text-to-speech platform.
      </footer>
    </div>
  )
}
