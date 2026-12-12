import { useEffect, useState } from 'react'
import { transcribeAudio } from '../lib/ai'
import { MAX_RECORD_SECONDS, useRecorder } from '../lib/voice'

function fmt(s: number) {
  const n = Math.floor(s)
  return `${Math.floor(n / 60)}:${String(n % 60).padStart(2, '0')}`
}

/** Click to start listening, click again to stop. Esc cancels. The transcript is
 *  handed back for the learner to review/edit before anything is sent. */
export default function MicButton({
  onTranscript,
  disabled
}: {
  onTranscript: (text: string) => void
  disabled?: boolean
}) {
  const [transcribing, setTranscribing] = useState(false)
  const rec = useRecorder(async ({ blob, mimeType, seconds }) => {
    setTranscribing(true)
    try {
      const text = await transcribeAudio(blob, mimeType, seconds)
      if (text) onTranscript(text)
      else rec.setError('I didn’t catch any speech. Try again a little closer to the mic.')
    } catch (e) {
      rec.setError((e as Error).message)
    } finally {
      setTranscribing(false)
    }
  })

  const recording = rec.state === 'recording'

  useEffect(() => {
    if (!recording) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') rec.cancel()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [recording, rec])

  return (
    <div className="space-y-1">
      <button
        type="button"
        disabled={disabled || transcribing}
        onClick={() => (recording ? rec.stop() : rec.start())}
        aria-pressed={recording}
        aria-label={recording ? 'Stop recording' : 'Ask by voice'}
        className={`flex items-center gap-2 rounded-md px-3 py-2 text-sm font-medium ring-1 transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${
          recording
            ? 'bg-red-600 text-white ring-red-600 hover:bg-red-700'
            : 'bg-white text-slate-700 ring-slate-300 hover:bg-slate-50'
        }`}
      >
        {recording ? (
          <>
            <span className="relative flex h-2.5 w-2.5">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-white opacity-75" />
              <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-white" />
            </span>
            Listening {fmt(rec.elapsed)} / {fmt(MAX_RECORD_SECONDS)} — click to stop
          </>
        ) : transcribing ? (
          'Transcribing…'
        ) : (
          <>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
              <rect x="9" y="2" width="6" height="12" rx="3" />
              <path d="M5 10a7 7 0 0 0 14 0M12 17v5" strokeLinecap="round" />
            </svg>
            Ask by voice
          </>
        )}
      </button>
      {recording && <p className="text-xs text-slate-500">Microphone is on. Press Esc to cancel.</p>}
      {rec.error && <p className="text-xs text-red-600">{rec.error}</p>}
    </div>
  )
}
