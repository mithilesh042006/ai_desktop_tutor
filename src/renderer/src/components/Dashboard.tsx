import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react'
import type { User } from '@supabase/supabase-js'
import type { LearningLevel } from '@shared/types'
import { supabase } from '../lib/supabase'
import { createSession, deleteSession, getSettings, listSessions, updateSettings, type SessionRow } from '../lib/db'
import type { ActiveLesson } from '../App'
import MicButton from './MicButton'
import { Button, Card, ErrorNote } from './ui'

const STATUS_STYLE: Record<SessionRow['status'], string> = {
  in_progress: 'bg-amber-100 text-amber-800',
  paused: 'bg-slate-100 text-slate-700',
  completed: 'bg-emerald-100 text-emerald-800',
  failed: 'bg-red-100 text-red-700'
}

const EXAMPLES = [
  'How do I open the integrated terminal?',
  'Teach me how to create a new file and save it',
  'How do I install an extension?'
]

export default function Dashboard({ user, onStart }: { user: User; onStart: (l: ActiveLesson) => void }) {
  const [question, setQuestion] = useState('')
  const [allowScreenshots, setAllowScreenshots] = useState(true)
  const [level, setLevel] = useState<LearningLevel>('beginner')
  const [readAloud, setReadAloud] = useState(false)
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  const [sessions, setSessions] = useState<SessionRow[]>([])
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const refresh = useCallback(async () => {
    try {
      setSessions(await listSessions())
    } catch (e) {
      setError((e as Error).message)
    }
  }, [])

  useEffect(() => {
    refresh()
    getSettings()
      .then((s) => {
        setLevel(s.learning_level)
        setReadAloud(s.voice_response_enabled)
      })
      .catch(() => {})
  }, [refresh])

  function addTranscript(text: string) {
    setQuestion((q) => (q.trim() ? `${q.trim()} ${text}` : text))
    // Put focus back in the box so the learner can review/correct before starting.
    requestAnimationFrame(() => textareaRef.current?.focus())
  }

  async function toggleReadAloud(on: boolean) {
    setReadAloud(on)
    try {
      await updateSettings({ voice_response_enabled: on }, user.id)
    } catch (e) {
      setError((e as Error).message)
    }
  }

  async function start(e: FormEvent) {
    e.preventDefault()
    const q = question.trim()
    if (!q) return
    setBusy(true)
    setError(null)
    try {
      const session = await createSession(q)
      onStart({ session, question: q, allowScreenshots, readAloud })
    } catch (err) {
      setError((err as Error).message)
      setBusy(false)
    }
  }

  async function changeLevel(l: LearningLevel) {
    setLevel(l)
    try {
      await updateSettings({ learning_level: l }, user.id)
    } catch (e) {
      setError((e as Error).message)
    }
  }

  async function remove(id: string) {
    if (!confirm('Delete this session and all its steps?')) return
    try {
      await deleteSession(id)
      refresh()
    } catch (e) {
      setError((e as Error).message)
    }
  }

  return (
    <div className="mx-auto flex h-full max-w-xl flex-col gap-4 overflow-y-auto p-4">
      <header className="flex items-center justify-between">
        <div>
          <h1 className="text-lg font-semibold">Desktop Tutor</h1>
          <p className="text-xs text-slate-500">{user.email}</p>
        </div>
        <Button variant="ghost" onClick={() => supabase.auth.signOut()}>
          Sign out
        </Button>
      </header>

      <Card>
        <form onSubmit={start} className="space-y-3">
          <label className="block text-sm font-medium text-slate-700" htmlFor="q">
            What do you want to learn in VS Code?
          </label>
          <textarea
            ref={textareaRef}
            id="q"
            rows={3}
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            maxLength={2000}
            placeholder="Type or use “Ask by voice”, e.g. How do I open the integrated terminal?"
            className="w-full resize-none rounded-md border border-slate-300 px-3 py-2 text-sm outline-none focus:border-indigo-500"
          />
          <MicButton onTranscript={addTranscript} disabled={busy} />
          <div className="flex flex-wrap gap-1.5">
            {EXAMPLES.map((ex) => (
              <button
                key={ex}
                type="button"
                onClick={() => setQuestion(ex)}
                className="rounded-full bg-slate-100 px-2.5 py-1 text-xs text-slate-600 hover:bg-slate-200"
              >
                {ex}
              </button>
            ))}
          </div>

          <div className="flex items-center justify-between gap-3 text-sm">
            <label className="flex items-center gap-2">
              <span className="text-slate-600">Level</span>
              <select
                value={level}
                onChange={(e) => changeLevel(e.target.value as LearningLevel)}
                className="rounded-md border border-slate-300 px-2 py-1"
              >
                <option value="beginner">Beginner</option>
                <option value="intermediate">Intermediate</option>
                <option value="advanced">Advanced</option>
              </select>
            </label>
            <label className="flex items-center gap-2 text-slate-600">
              <input type="checkbox" checked={readAloud} onChange={(e) => toggleReadAloud(e.target.checked)} />
              Read steps aloud
            </label>
          </div>

          <label className="flex items-start gap-2 rounded-md bg-slate-50 p-2 text-xs text-slate-600">
            <input
              type="checkbox"
              checked={allowScreenshots}
              onChange={(e) => setAllowScreenshots(e.target.checked)}
              className="mt-0.5"
            />
            <span>
              Allow screenshots of my current screen to be sent to the AI (Google Gemini) when I start the lesson or
              press “Check” / “Show me where”. Screenshots are not saved. Close anything private first.
            </span>
          </label>

          <ErrorNote message={error} />
          <Button type="submit" disabled={busy || !question.trim()} className="w-full">
            {busy ? 'Starting…' : 'Start lesson'}
          </Button>
        </form>
      </Card>

      <section>
        <h2 className="mb-2 text-sm font-semibold text-slate-700">Recent sessions</h2>
        {sessions.length === 0 ? (
          <p className="text-sm text-slate-500">No sessions yet.</p>
        ) : (
          <ul className="space-y-2">
            {sessions.map((s) => (
              <li key={s.id} className="flex items-center gap-3 rounded-md bg-white p-3 ring-1 ring-slate-200">
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{s.title}</p>
                  <p className="text-xs text-slate-500">{new Date(s.started_at).toLocaleString()}</p>
                </div>
                <span className={`rounded-full px-2 py-0.5 text-xs ${STATUS_STYLE[s.status]}`}>
                  {s.status.replace('_', ' ')}
                </span>
                <Button variant="danger" className="px-2 py-1 text-xs" onClick={() => remove(s.id)}>
                  Delete
                </Button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}
