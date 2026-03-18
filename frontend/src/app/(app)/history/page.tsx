'use client'

import { trpc } from '@/lib/trpc'
import { Button } from '@/components/ui/button'
import { Play, Download, Loader2, FileAudio } from 'lucide-react'

function formatDate(date: Date | string) {
  return new Date(date).toLocaleDateString('en-US', {
    month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit',
  })
}

export default function HistoryPage() {
  const { data, isLoading, error } = trpc.tts.getHistory.useQuery()

  return (
    <div className="max-w-2xl mx-auto px-6 py-10 space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">History</h1>
        <p className="text-sm text-muted-foreground mt-1">Your generated audio files</p>
      </div>

      {isLoading && (
        <div className="flex items-center gap-2 text-sm text-muted-foreground py-10 justify-center">
          <Loader2 className="h-4 w-4 animate-spin" /> Loading...
        </div>
      )}

      {error && (
        <p className="text-sm text-destructive border border-destructive/30 rounded-md px-3 py-2">
          {error.message}
        </p>
      )}

      {data && data.length === 0 && (
        <div className="flex flex-col items-center justify-center py-20 text-center">
          <FileAudio className="h-8 w-8 text-muted-foreground/40 mb-3" />
          <p className="text-sm text-muted-foreground">No audio files yet</p>
        </div>
      )}

      {data && data.length > 0 && (
        <div className="space-y-2">
          {data.map((item: any) => (
            <div
              key={item.id}
              className="group flex items-center gap-3 rounded-lg border border-border px-4 py-3 hover:bg-secondary/40 transition-colors"
            >
              <Button
                size="icon"
                variant="ghost"
                className="h-8 w-8 rounded-full shrink-0"
                onClick={() => new Audio(item.fileUrl).play()}
              >
                <Play className="h-3.5 w-3.5" />
              </Button>

              <div className="flex-1 min-w-0">
                <p className="text-sm truncate">
                  {item.text?.slice(0, 80) ?? 'Untitled'}{item.text?.length > 80 ? '…' : ''}
                </p>
                <p className="text-xs text-muted-foreground mt-0.5">
                  {formatDate(item.createdAt)} · {item.voiceId} · {item.charCount?.toLocaleString()} chars
                </p>
              </div>

              <Button
                size="icon"
                variant="ghost"
                className="h-7 w-7 opacity-0 group-hover:opacity-100 transition-opacity"
                onClick={() => {
                  const a = document.createElement('a')
                  a.href = item.fileUrl
                  a.download = `speech-${item.id}.mp3`
                  a.click()
                }}
              >
                <Download className="h-3.5 w-3.5" />
              </Button>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
