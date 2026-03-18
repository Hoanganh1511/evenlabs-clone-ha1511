interface TTSOptions {
  text: string
  voiceId: string
  format: 'mp3' | 'wav' | 'ogg'
}

// Self-hosted TTS inference server (Coqui TTS / StyleTTS2 / Kokoro / etc.)
// Must expose POST /synthesize and GET /voices
export async function generateSpeech(options: TTSOptions): Promise<Buffer> {
  const response = await fetch(`${process.env.TTS_MODEL_URL}/synthesize`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      text: options.text,
      voice_id: options.voiceId,
      output_format: options.format,
    }),
  })

  if (!response.ok) {
    throw new Error(`TTS model error: ${response.status} ${response.statusText}`)
  }

  return Buffer.from(await response.arrayBuffer())
}

export async function listVoices(): Promise<{ id: string; name: string; language: string }[]> {
  const response = await fetch(`${process.env.TTS_MODEL_URL}/voices`)
  if (!response.ok) throw new Error('Failed to fetch voices')
  return response.json() as Promise<{ id: string; name: string; language: string }[]>
}
