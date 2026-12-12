import { useCallback, useEffect, useRef, useState } from 'react'

export const MAX_RECORD_SECONDS = 60
const MIN_RECORD_SECONDS = 0.6

export type RecorderState = 'idle' | 'recording'

export interface Recording {
  blob: Blob
  mimeType: string
  seconds: number
}

function pickMimeType(): string {
  for (const t of ['audio/webm;codecs=opus', 'audio/webm', 'audio/ogg;codecs=opus']) {
    if (MediaRecorder.isTypeSupported(t)) return t
  }
  return ''
}

function micErrorMessage(e: unknown): string {
  const name = (e as DOMException)?.name
  if (name === 'NotAllowedError' || name === 'SecurityError') {
    return 'Microphone access is blocked. Allow it in Windows Settings → Privacy & security → Microphone (“Let desktop apps access your microphone”).'
  }
  if (name === 'NotFoundError') return 'No microphone was found.'
  if (name === 'NotReadableError') return 'The microphone is being used by another app.'
  return 'Could not start the microphone.'
}

/** Push-to-talk recorder. Nothing is captured until start() is called; the mic is
 *  released as soon as recording stops or the component unmounts. */
export function useRecorder(onDone: (r: Recording) => void) {
  const [state, setState] = useState<RecorderState>('idle')
  const [elapsed, setElapsed] = useState(0)
  const [error, setError] = useState<string | null>(null)

  const recorder = useRef<MediaRecorder | null>(null)
  const stream = useRef<MediaStream | null>(null)
  const chunks = useRef<Blob[]>([])
  const startedAt = useRef(0)
  const timer = useRef<number | null>(null)
  const cancelled = useRef(false)
  const onDoneRef = useRef(onDone)
  onDoneRef.current = onDone

  const release = useCallback(() => {
    if (timer.current !== null) window.clearInterval(timer.current)
    timer.current = null
    stream.current?.getTracks().forEach((t) => t.stop())
    stream.current = null
    recorder.current = null
    setState('idle')
  }, [])

  const stop = useCallback(() => {
    if (recorder.current?.state === 'recording') recorder.current.stop()
  }, [])

  const cancel = useCallback(() => {
    cancelled.current = true
    stop()
  }, [stop])

  const start = useCallback(async () => {
    if (recorder.current) return
    setError(null)
    try {
      const s = await navigator.mediaDevices.getUserMedia({
        audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true },
        video: false
      })
      const mimeType = pickMimeType()
      const rec = new MediaRecorder(s, { ...(mimeType ? { mimeType } : {}), audioBitsPerSecond: 32_000 })
      stream.current = s
      recorder.current = rec
      chunks.current = []
      cancelled.current = false

      rec.ondataavailable = (e) => {
        if (e.data.size > 0) chunks.current.push(e.data)
      }
      rec.onstop = () => {
        const seconds = (performance.now() - startedAt.current) / 1000
        const type = rec.mimeType || mimeType || 'audio/webm'
        const blob = new Blob(chunks.current, { type })
        chunks.current = []
        release()
        if (cancelled.current) return
        if (seconds < MIN_RECORD_SECONDS || blob.size === 0) {
          setError('That was too short. Click the mic, speak, then click again to stop.')
          return
        }
        onDoneRef.current({ blob, mimeType: type, seconds: Math.min(seconds, MAX_RECORD_SECONDS) })
      }

      startedAt.current = performance.now()
      setElapsed(0)
      rec.start(250)
      setState('recording')
      timer.current = window.setInterval(() => {
        const secs = (performance.now() - startedAt.current) / 1000
        setElapsed(secs)
        if (secs >= MAX_RECORD_SECONDS) stop()
      }, 200)
    } catch (e) {
      release()
      setError(micErrorMessage(e))
    }
  }, [release, stop])

  // Release the mic if the component goes away mid-recording.
  useEffect(
    () => () => {
      cancelled.current = true
      if (recorder.current?.state === 'recording') recorder.current.stop()
      stream.current?.getTracks().forEach((t) => t.stop())
      if (timer.current !== null) window.clearInterval(timer.current)
    },
    []
  )

  return { state, elapsed, error, setError, start, stop, cancel }
}

export async function blobToBase64(blob: Blob): Promise<string> {
  const bytes = new Uint8Array(await blob.arrayBuffer())
  let binary = ''
  const CHUNK = 0x8000
  for (let i = 0; i < bytes.length; i += CHUNK) {
    binary += String.fromCharCode(...bytes.subarray(i, i + CHUNK))
  }
  return btoa(binary)
}

// --- Text-to-speech (local Windows voices, no API cost) ----------------------

export function speak(text: string) {
  if (!('speechSynthesis' in window) || !text.trim()) return
  window.speechSynthesis.cancel()
  const u = new SpeechSynthesisUtterance(text)
  u.rate = 1
  u.lang = 'en-US'
  window.speechSynthesis.speak(u)
}

export function stopSpeaking() {
  if ('speechSynthesis' in window) window.speechSynthesis.cancel()
}
