import { useEffect, useRef, useState } from 'react'
import type { Box2D, LessonPlan, Screenshot } from '@shared/types'
import type { ActiveLesson } from '../App'
import { locateTarget, planLesson, verifyStep } from '../lib/ai'
import {
  bumpProgress,
  completeLesson,
  endSession,
  getSettings,
  logEvent,
  recordVerification,
  saveLesson,
  setStepStatus,
  type StepRow
} from '../lib/db'
import { speak, stopSpeaking } from '../lib/voice'
import { Button, Card, ErrorNote } from './ui'

/** Below this the highlight is not shown: better no pointer than a wrong one. */
const MIN_BOX_CONFIDENCE = 0.5
const TOPIC = 'Visual Studio Code'

type Phase = 'planning' | 'active' | 'finished' | 'error'
type Busy = null | 'check' | 'locate' | 'confirm' | 'skip' | 'end'
type Feedback = { tone: 'success' | 'warn' | 'info'; text: string; hint?: string; ambiguous?: boolean }

const TONE: Record<Feedback['tone'], string> = {
  success: 'bg-emerald-50 text-emerald-800',
  warn: 'bg-amber-50 text-amber-900',
  info: 'bg-slate-100 text-slate-700'
}

export default function Workspace({ lesson, onExit }: { lesson: ActiveLesson; onExit: () => void }) {
  const { session, question, allowScreenshots, readAloud } = lesson
  const [phase, setPhase] = useState<Phase>('planning')
  const [plan, setPlan] = useState<LessonPlan | null>(null)
  const [rows, setRows] = useState<StepRow[]>([])
  const [lessonId, setLessonId] = useState<string | null>(null)
  const [idx, setIdx] = useState(0)
  const [busy, setBusy] = useState<Busy>(null)
  const [error, setError] = useState<string | null>(null)
  const [feedback, setFeedback] = useState<Feedback | null>(null)
  const [highlight, setHighlight] = useState<{ box: Box2D; displayId: number } | null>(null)
  const [overlayOn, setOverlayOn] = useState(true)
  const started = useRef(false)

  const step = plan?.steps[idx]
  const row = rows[idx]

  // --- Start: capture (if allowed) -> plan -> persist ----------------------
  useEffect(() => {
    if (started.current) return // StrictMode runs effects twice in dev
    started.current = true
    ;(async () => {
      try {
        const level = (await getSettings()).learning_level
        let shot: Screenshot | null = null
        if (allowScreenshots) shot = await window.tutor.captureScreen()
        const p = await planLesson(question, level, shot)
        const saved = await saveLesson(session.id, p)
        setPlan(p)
        setRows(saved.steps)
        setLessonId(saved.lessonId)
        const first = p.steps[0]
        if (shot && first.target.box_2d && first.target.confidence >= MIN_BOX_CONFIDENCE) {
          setHighlight({ box: first.target.box_2d, displayId: shot.displayId })
        }
        setPhase('active')
        logEvent(session.id, 'lesson_planned', { steps: p.steps.length, screenshot: !!shot })
      } catch (e) {
        setError((e as Error).message)
        setPhase('error')
      }
    })()
  }, [allowScreenshots, question, session.id])

  // --- Keep the overlay in sync --------------------------------------------
  useEffect(() => {
    if (phase !== 'active' || !step || !plan) {
      window.tutor.overlay.update(null)
      return
    }
    window.tutor.overlay.update({
      stepNumber: idx + 1,
      totalSteps: plan.steps.length,
      title: step.title,
      instruction: step.instruction,
      box: highlight?.box,
      displayId: highlight?.displayId
    })
  }, [phase, step, plan, idx, highlight])

  useEffect(() => window.tutor.overlay.onVisibility(setOverlayOn), [])
  useEffect(
    () => () => {
      window.tutor.overlay.update(null)
      stopSpeaking()
    },
    []
  )

  // --- Read aloud: each new step, and AI feedback --------------------------
  useEffect(() => {
    if (readAloud && phase === 'active' && step) speak(`Step ${idx + 1}. ${step.instruction}`)
  }, [readAloud, phase, step, idx])

  useEffect(() => {
    if (readAloud && feedback && feedback.tone !== 'success') {
      speak([feedback.text, feedback.hint].filter(Boolean).join(' '))
    }
  }, [readAloud, feedback])

  useEffect(() => {
    if (readAloud && phase === 'finished') speak('Lesson complete. Well done!')
  }, [readAloud, phase])

  // --- Actions --------------------------------------------------------------
  async function advance(status: 'completed' | 'skipped') {
    if (!row || !plan) return
    await setStepStatus(row.id, status)
    setRows((r) => r.map((x, i) => (i === idx ? { ...x, status } : x)))
    setHighlight(null) // old coordinates are stale once the screen changes
    if (idx + 1 < plan.steps.length) {
      setIdx(idx + 1)
    } else {
      if (lessonId) {
        await completeLesson(lessonId)
        await bumpProgress(TOPIC, lessonId, plan.difficulty).catch(() => {})
      }
      await endSession(session.id, 'completed')
      setPhase('finished')
    }
  }

  async function run(kind: Exclude<Busy, null>, fn: () => Promise<void>) {
    setBusy(kind)
    setError(null)
    try {
      await fn()
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setBusy(null)
    }
  }

  const check = () =>
    run('check', async () => {
      if (!step || !row) return
      const shot = await window.tutor.captureScreen()
      const r = await verifyStep(question, step, shot)
      await recordVerification(row.id, r.outcome, 'vision', r.confidence, r.explanation)
      if (r.outcome === 'completed') {
        setFeedback({ tone: 'success', text: r.explanation || 'Nice — that step is done.' })
        await advance('completed')
      } else {
        setFeedback({
          tone: r.outcome === 'ambiguous' ? 'info' : 'warn',
          text: r.explanation || 'That doesn’t look finished yet.',
          hint: r.hint || step.recovery,
          ambiguous: r.outcome === 'ambiguous'
        })
      }
    })

  const confirmDone = () =>
    run('confirm', async () => {
      if (!row) return
      await recordVerification(row.id, 'user_confirmed', 'user', null, 'Learner confirmed completion.')
      setFeedback({ tone: 'success', text: 'Marked as done.' })
      await advance('completed')
    })

  const skip = () =>
    run('skip', async () => {
      setFeedback({ tone: 'info', text: 'Step skipped.' })
      await advance('skipped')
    })

  const locate = () =>
    run('locate', async () => {
      if (!step) return
      const shot = await window.tutor.captureScreen()
      const r = await locateTarget(question, step, shot)
      if (r.found && r.box_2d && r.confidence >= MIN_BOX_CONFIDENCE) {
        setHighlight({ box: r.box_2d, displayId: shot.displayId })
        setFeedback(null)
      } else {
        setHighlight(null)
        setFeedback({
          tone: 'info',
          text: r.note || `I couldn’t find it precisely on screen. Look for: ${step.target.description}`
        })
      }
    })

  const leave = () =>
    run('end', async () => {
      if (phase === 'active' || phase === 'planning') await endSession(session.id, 'paused')
      if (phase === 'error') await endSession(session.id, 'failed')
      window.tutor.overlay.update(null)
      onExit()
    })

  // --- Render ---------------------------------------------------------------
  return (
    <div className="mx-auto flex h-full max-w-xl flex-col gap-3 overflow-y-auto p-4">
      <header className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-xs uppercase tracking-wide text-slate-500">Lesson</p>
          <h1 className="truncate text-base font-semibold">{plan?.lesson_title ?? question}</h1>
          {plan?.objective && <p className="text-sm text-slate-600">{plan.objective}</p>}
        </div>
        <Button variant="ghost" onClick={leave} disabled={busy !== null}>
          {phase === 'finished' ? 'Done' : 'End'}
        </Button>
      </header>

      {phase === 'planning' && (
        <Card>
          <p className="text-sm text-slate-600">
            {allowScreenshots ? 'Looking at your screen and preparing your lesson…' : 'Preparing your lesson…'}
          </p>
        </Card>
      )}

      {phase === 'error' && (
        <Card className="space-y-3">
          <ErrorNote message={error} />
          <Button variant="secondary" onClick={leave}>
            Back to dashboard
          </Button>
        </Card>
      )}

      {phase === 'finished' && plan && (
        <Card className="space-y-2">
          <h2 className="font-semibold text-emerald-700">Lesson complete 🎉</h2>
          <p className="text-sm text-slate-600">
            You finished {rows.filter((r) => r.status === 'completed').length} of {plan.steps.length} steps
            {rows.some((r) => r.status === 'skipped') ? ' (some skipped)' : ''}.
          </p>
          <p className="text-sm text-slate-600">
            Practice idea: close what you opened and try the whole task again without the tutor.
          </p>
        </Card>
      )}

      {phase === 'active' && plan && step && (
        <>
          <ol className="flex gap-1" aria-label="Progress">
            {plan.steps.map((s, i) => (
              <li
                key={s.step_number}
                title={s.title}
                className={`h-1.5 flex-1 rounded-full ${
                  rows[i]?.status === 'completed'
                    ? 'bg-emerald-500'
                    : rows[i]?.status === 'skipped'
                      ? 'bg-slate-300'
                      : i === idx
                        ? 'bg-indigo-500'
                        : 'bg-slate-200'
                }`}
              />
            ))}
          </ol>

          <Card className="space-y-3">
            <div>
              <p className="text-xs font-medium text-indigo-600">
                Step {idx + 1} of {plan.steps.length}
              </p>
              <div className="flex items-start justify-between gap-2">
                <h2 className="text-base font-semibold">{step.title}</h2>
                <button
                  type="button"
                  onClick={() => speak(`${step.instruction} ${step.explanation}`)}
                  aria-label="Read this step aloud"
                  title="Read aloud"
                  className="rounded p-1 text-slate-500 hover:bg-slate-100 hover:text-slate-800"
                >
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
                    <path d="M11 5 6 9H2v6h4l5 4V5zM15.5 8.5a5 5 0 0 1 0 7M19 5a10 10 0 0 1 0 14" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </button>
              </div>
            </div>
            <p className="text-sm">{step.instruction}</p>
            <p className="rounded-md bg-slate-50 p-2 text-sm text-slate-600">
              <span className="font-medium text-slate-700">Why: </span>
              {step.explanation}
            </p>
            {step.target.description && (
              <p className="text-xs text-slate-500">
                Look for: {step.target.description}
                {!highlight && allowScreenshots && ' — press “Show me where” to highlight it.'}
              </p>
            )}
            {step.requires_confirmation && (
              <p className="rounded-md bg-amber-50 p-2 text-xs text-amber-900">
                ⚠ This step changes something on your computer. Read it carefully before doing it.
              </p>
            )}

            {feedback && (
              <div className={`rounded-md p-2 text-sm ${TONE[feedback.tone]}`}>
                <p>{feedback.text}</p>
                {feedback.hint && <p className="mt-1 text-xs opacity-90">Hint: {feedback.hint}</p>}
              </div>
            )}
            <ErrorNote message={error} />

            <div className="flex flex-wrap gap-2">
              {allowScreenshots && (
                <Button onClick={check} disabled={busy !== null}>
                  {busy === 'check' ? 'Checking…' : 'Check my work'}
                </Button>
              )}
              <Button
                variant={allowScreenshots ? 'secondary' : 'primary'}
                onClick={confirmDone}
                disabled={busy !== null}
              >
                {feedback?.ambiguous ? 'It’s done — continue' : 'I did it'}
              </Button>
              {allowScreenshots && (
                <Button variant="secondary" onClick={locate} disabled={busy !== null}>
                  {busy === 'locate' ? 'Looking…' : 'Show me where'}
                </Button>
              )}
              <Button variant="ghost" onClick={skip} disabled={busy !== null}>
                Skip
              </Button>
            </div>
          </Card>

          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>
              Overlay {overlayOn ? 'on' : 'hidden'} · <kbd className="rounded bg-slate-200 px-1">Ctrl+Shift+H</kbd>{' '}
              toggles it
            </span>
            <button className="text-indigo-600 hover:underline" onClick={() => window.tutor.overlay.setVisible(!overlayOn)}>
              {overlayOn ? 'Hide overlay' : 'Show overlay'}
            </button>
          </div>
        </>
      )}
    </div>
  )
}
