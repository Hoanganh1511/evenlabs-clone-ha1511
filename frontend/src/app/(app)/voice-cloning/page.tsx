'use client'

import { useState, useRef } from 'react'
import { trpc } from '@/lib/trpc'
import { Button } from '@/components/ui/button'
import { Separator } from '@/components/ui/separator'
import { cn } from '@/lib/utils'
import {
  Mic2, Upload, Trash2, Loader2, CheckCircle2,
  Clock, AlertCircle, Plus, X,
} from 'lucide-react'

const STATUS_CONFIG = {
  processing: { label: 'Processing', icon: Clock, className: 'text-amber-500' },
  ready:      { label: 'Ready',      icon: CheckCircle2, className: 'text-green-600' },
  failed:     { label: 'Failed',     icon: AlertCircle, className: 'text-destructive' },
}

export default function VoiceCloningPage() {
  const [showForm, setShowForm] = useState(false)
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [file, setFile] = useState<File | null>(null)
  const [uploading, setUploading] = useState(false)
  const [dragOver, setDragOver] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)

  const utils = trpc.useUtils()
  const { data: voices, isLoading } = trpc.voices.list.useQuery()

  const getUploadUrl = trpc.voices.getUploadUrl.useMutation()
  const createVoice = trpc.voices.create.useMutation({
    onSuccess: () => {
      utils.voices.list.invalidate()
      setShowForm(false)
      setName('')
      setDescription('')
      setFile(null)
    },
  })
  const deleteVoice = trpc.voices.delete.useMutation({
    onSuccess: () => utils.voices.list.invalidate(),
  })

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!file || !name.trim()) return
    setUploading(true)
    try {
      const { uploadUrl, key } = await getUploadUrl.mutateAsync({
        filename: file.name,
        contentType: file.type,
      })
      await fetch(uploadUrl, { method: 'PUT', body: file, headers: { 'Content-Type': file.type } })
      await createVoice.mutateAsync({ name: name.trim(), description: description.trim() || undefined, r2Key: key })
    } finally {
      setUploading(false)
    }
  }

  function handleDrop(e: React.DragEvent) {
    e.preventDefault()
    setDragOver(false)
    const dropped = e.dataTransfer.files[0]
    if (dropped && dropped.type.startsWith('audio/')) setFile(dropped)
  }

  return (
    <div className="max-w-2xl mx-auto px-6 py-10 space-y-6">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Voice Cloning</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Clone a voice from a 30–60 second audio sample
          </p>
        </div>
        {!showForm && (
          <Button size="sm" onClick={() => setShowForm(true)}>
            <Plus className="mr-1.5 h-3.5 w-3.5" />
            Add voice
          </Button>
        )}
      </div>

      {/* Upload form */}
      {showForm && (
        <form onSubmit={handleSubmit} className="rounded-lg border border-border p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-medium">New voice</h2>
            <button type="button" onClick={() => setShowForm(false)} className="text-muted-foreground hover:text-foreground">
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Name</label>
            <input
              className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
              placeholder="e.g. My Voice"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
              Description <span className="normal-case font-normal">(optional)</span>
            </label>
            <input
              className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
              placeholder="e.g. Deep male, calm tone"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Audio sample</label>
            <div
              className={cn(
                'rounded-lg border-2 border-dashed p-8 text-center cursor-pointer transition-colors',
                dragOver ? 'border-foreground bg-secondary' : 'border-border hover:border-foreground/30',
                file && 'border-foreground/40 bg-secondary/50'
              )}
              onClick={() => fileRef.current?.click()}
              onDragOver={(e) => { e.preventDefault(); setDragOver(true) }}
              onDragLeave={() => setDragOver(false)}
              onDrop={handleDrop}
            >
              {file ? (
                <div className="flex items-center justify-center gap-2 text-sm">
                  <Mic2 className="h-4 w-4 text-foreground" />
                  <span className="font-medium">{file.name}</span>
                  <span className="text-muted-foreground">({(file.size / 1024 / 1024).toFixed(1)} MB)</span>
                  <button
                    type="button"
                    onClick={(e) => { e.stopPropagation(); setFile(null) }}
                    className="ml-1 text-muted-foreground hover:text-destructive"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              ) : (
                <div className="space-y-2">
                  <Upload className="h-6 w-6 mx-auto text-muted-foreground" />
                  <p className="text-sm text-muted-foreground">
                    Drop audio file here or <span className="text-foreground underline">browse</span>
                  </p>
                  <p className="text-xs text-muted-foreground">MP3, WAV, M4A · 30–60 seconds recommended</p>
                </div>
              )}
              <input
                ref={fileRef}
                type="file"
                accept="audio/*"
                className="hidden"
                onChange={(e) => e.target.files?.[0] && setFile(e.target.files[0])}
              />
            </div>
          </div>

          <div className="flex gap-2 pt-1">
            <Button type="submit" disabled={!file || !name.trim() || uploading} className="flex-1">
              {uploading
                ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" />Uploading...</>
                : 'Create voice'}
            </Button>
            <Button type="button" variant="outline" onClick={() => setShowForm(false)}>Cancel</Button>
          </div>
        </form>
      )}

      <Separator />

      {isLoading && (
        <div className="flex items-center gap-2 text-sm text-muted-foreground py-8 justify-center">
          <Loader2 className="h-4 w-4 animate-spin" /> Loading voices...
        </div>
      )}

      {voices && voices.length === 0 && !showForm && (
        <div className="flex flex-col items-center py-16 text-center">
          <Mic2 className="h-8 w-8 text-muted-foreground/40 mb-3" />
          <p className="text-sm text-muted-foreground">No cloned voices yet</p>
          <p className="text-xs text-muted-foreground mt-1">Upload a sample to create your first voice</p>
        </div>
      )}

      {voices && voices.length > 0 && (
        <div className="space-y-2">
          {voices.map((voice: any) => {
            const status = STATUS_CONFIG[voice.status as keyof typeof STATUS_CONFIG] ?? STATUS_CONFIG.processing
            const StatusIcon = status.icon
            return (
              <div
                key={voice.id}
                className="group flex items-center gap-4 rounded-lg border border-border px-4 py-3 hover:bg-secondary/40 transition-colors"
              >
                <div className="h-9 w-9 rounded-full bg-secondary flex items-center justify-center shrink-0 text-sm font-semibold">
                  {voice.name[0].toUpperCase()}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium">{voice.name}</p>
                  {voice.description && (
                    <p className="text-xs text-muted-foreground truncate">{voice.description}</p>
                  )}
                </div>
                <div className={cn('flex items-center gap-1 text-xs shrink-0', status.className)}>
                  <StatusIcon className="h-3.5 w-3.5" />
                  {status.label}
                </div>
                <Button
                  size="icon"
                  variant="ghost"
                  className="h-7 w-7 opacity-0 group-hover:opacity-100 transition-opacity text-muted-foreground hover:text-destructive"
                  disabled={deleteVoice.isPending}
                  onClick={() => deleteVoice.mutate({ id: voice.id })}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
