import type { Metadata } from 'next'
import { Inter } from 'next/font/google'
import './globals.css'
import { TRPCProvider } from '@/providers/trpc-provider'

const font = Inter({ subsets: ['latin'] })

export const metadata: Metadata = {
  title: 'EvenLabs Clone',
  description: 'Self-hosted text-to-speech platform',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className={font.className}>
        <TRPCProvider>{children}</TRPCProvider>
      </body>
    </html>
  )
}
