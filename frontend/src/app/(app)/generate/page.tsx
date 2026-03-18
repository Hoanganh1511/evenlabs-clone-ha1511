'use client'

import { useState } from 'react'
import { trpc } from '@/lib/trpc'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { cn } from '@/lib/utils'
import { Play, Pause, Download, Loader2 } from 'lucide-react'

const VOICES = [
  { id: 'alloy',   name: 'Alloy',   description: 'Neutral' },
  { id: 'echo',    name: 'Echo',    description: 'Deep' },
  { id: 'fable',   name: 'Fable',   description: 'Expressive' },
  { id: 'onyx',    name: 'Onyx',    description: 'Resonant' },
  { id: 'nova',    name: 'Nova',    description: 'Warm' },
  { id: 'shimmer', name: 'Shimmer', description: 'Clear' },
]
const MAX_CHARS = 5000

export default function GeneratePage() {
  const [text, setText] = useState('')
  const [selectedVoice, setSelectedVoice] = useState(VOICES[0].id)
  const [audioUrl, setAudioUrl] = useState<string | null>(null)
  const [isPlaying, setIsPlaying] = useState(false)
  const [audioEl, setAudioEl] = useState<HTMLAudioElement | null>(null)

  const generate = trpc.tts.generate.useMutation({
    onSuccess: (data) => { setAudioUrl(data.url); setIsPlaying(false) },
  })

  function handlePlayPause() {
    if (!audioEl) return
    if (isPlaying) { audioEl.pause(); setIsPlaying(false) }
    else { audioEl.play(); setIsPlaying(true) }
  }
  function handleAudioRef(el: HTMLAudioElement | null) {
    setAudioEl(el)
    if (el) el.onended = () => setIsPlaying(false)
  }
  function handleDownload() {
    if (!audioUrl) return
    const a = document.createElement('a')
    a.href = audioUrl
    a.download = `speech-${Date.now()}.mp3`
    a.click()
  }

  return (
    <div className="max-w-2xl mx-auto px-6 py-10 space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Text to Speech</h1>
        <p className="text-sm text-muted-foreground mt-1">Convert text to natural-sounding audio</p>
      </div>

      <div className="space-y-2">
        <label className="text-sm font-medium">Voice</label>
        <div className="grid grid-cols-3 gap-2">
          {VOICES.map((voice) => (
            <button
              key={voice.id}
              onClick={() => setSelectedVoice(voice.id)}
              className={cn(
                'flex flex-col items-start rounded-lg border px-3 py-2.5 text-left text-sm transition-colors',
                selectedVoice === voice.id
                  ? 'border-foreground bg-secondary'
                  : 'border-border hover:border-foreground/30 hover:bg-secondary/50'
              )}
            >
              <span className="font-medium">{voice.name}</span>
              <span className="text-xs text-muted-foreground">{voice.description}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <label className="text-sm font-medium">Text</label>
          <span className="text-xs text-muted-foreground">
            {text.length.toLocaleString()} / {MAX_CHARS.toLocaleString()}
          </span>
        </div>
        <Textarea
          className="min-h-[200px] resize-none text-sm"
          placeholder="Enter the text you want to convert to speech..."
          value={text}
          onChange={(e) => setText(e.target.value.slice(0, MAX_CHARS))}
        />
      </div>

      <Button
        className="w-full" size="lg"
        disabled={!text.trim() || generate.isPending}
        onClick={() => generate.mutate({ text, voiceId: selectedVoice })}
      >
        {generate.isPending
          ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" />Generating...</>
          : 'Generate Speech'}
      </Button>

      {generate.error && (
        <p className="text-sm text-destructive border border-destructive/30 rounded-md px-3 py-2">
          {generate.error.message}
        </p>
      )}

      {audioUrl && (
        <div className="rounded-lg border border-border bg-secondary/30 px-4 py-3 flex items-center gap-3">
          <Button size="icon" variant="outline" className="h-9 w-9 rounded-full shrink-0" onClick={handlePlayPause}>
            {isPlaying ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
          </Button>
          <div className="flex-1">
            <p className="text-xs text-muted-foreground">
              {VOICES.find((v) => v.id === selectedVoice)?.name} · Generated
            </p>
            <div className="mt-1 h-1.5 rounded-full bg-border" />
          </div>
          <Button size="icon" variant="ghost" className="h-8 w-8" onClick={handleDownload}>
            <Download className="h-3.5 w-3.5" />
          </Button>
          <audio ref={handleAudioRef} src={audioUrl} className="hidden" />
        </div>
      )}
    </div>
  )
}
