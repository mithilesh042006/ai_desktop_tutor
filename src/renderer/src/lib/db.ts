// Thin data layer over Supabase. RLS enforces ownership; user_id defaults to auth.uid().
import type { LearningLevel, LessonPlan, LessonStep } from '@shared/types'
import { supabase } from './supabase'

export interface SessionRow {
  id: string
  title: string
  initial_question: string | null
  status: 'in_progress' | 'paused' | 'completed' | 'failed'
  started_at: string
  ended_at: string | null
}

export interface StepRow {
  id: string
  step_number: number
  status: 'pending' | 'completed' | 'failed' | 'skipped'
}

function check<T>(res: { data: T; error: { message: string } | null }): T {
  if (res.error) throw new Error(res.error.message)
  return res.data
}

export interface Settings {
  learning_level: LearningLevel
  voice_response_enabled: boolean
}

const DEFAULT_SETTINGS: Settings = { learning_level: 'beginner', voice_response_enabled: false }

export async function getSettings(): Promise<Settings> {
  const res = await supabase.from('user_settings').select('learning_level, voice_response_enabled').maybeSingle()
  return { ...DEFAULT_SETTINGS, ...(res.data as Partial<Settings> | null) }
}

export async function updateSettings(patch: Partial<Settings>, userId: string) {
  check(await supabase.from('user_settings').update(patch).eq('user_id', userId))
}

export async function listSessions(): Promise<SessionRow[]> {
  return check(
    await supabase
      .from('sessions')
      .select('id, title, initial_question, status, started_at, ended_at')
      .order('started_at', { ascending: false })
      .limit(20)
  ) as SessionRow[]
}

export async function createSession(question: string): Promise<SessionRow> {
  return check(
    await supabase
      .from('sessions')
      .insert({
        title: question.slice(0, 120),
        initial_question: question,
        application_name: 'Visual Studio Code',
        mode: 'guided'
      })
      .select('id, title, initial_question, status, started_at, ended_at')
      .single()
  ) as SessionRow
}

export async function endSession(id: string, status: 'completed' | 'failed' | 'paused') {
  check(
    await supabase
      .from('sessions')
      .update({ status, ended_at: status === 'paused' ? null : new Date().toISOString() })
      .eq('id', id)
  )
}

export async function deleteSession(id: string) {
  check(await supabase.from('sessions').delete().eq('id', id))
}

export async function saveLesson(sessionId: string, plan: LessonPlan): Promise<{ lessonId: string; steps: StepRow[] }> {
  const lesson = check(
    await supabase
      .from('lessons')
      .insert({
        session_id: sessionId,
        title: plan.lesson_title,
        objective: plan.objective,
        difficulty: plan.difficulty,
        sequence_number: 1
      })
      .select('id')
      .single()
  ) as { id: string }

  const steps = check(
    await supabase
      .from('lesson_steps')
      .insert(
        plan.steps.map((s: LessonStep) => ({
          lesson_id: lesson.id,
          step_number: s.step_number,
          title: s.title,
          instruction: s.instruction,
          explanation: s.explanation,
          target_description: s.target.description,
          verification_type: s.verification.type,
          expected_result: { expected: s.verification.expected, recovery: s.recovery }
        }))
      )
      .select('id, step_number, status')
      .order('step_number')
  ) as StepRow[]

  return { lessonId: lesson.id, steps }
}

export async function recordVerification(
  stepId: string,
  outcome: 'completed' | 'not_completed' | 'incorrect' | 'ambiguous' | 'user_confirmed',
  method: 'vision' | 'user',
  confidence: number | null,
  explanation: string
) {
  check(
    await supabase.from('step_verifications').insert({
      step_id: stepId,
      outcome,
      verification_method: method,
      confidence,
      explanation: explanation.slice(0, 2000)
    })
  )
}

export async function setStepStatus(stepId: string, status: StepRow['status']) {
  check(
    await supabase
      .from('lesson_steps')
      .update({ status, completed_at: status === 'completed' ? new Date().toISOString() : null })
      .eq('id', stepId)
  )
}

export async function completeLesson(lessonId: string) {
  check(await supabase.from('lessons').update({ status: 'completed' }).eq('id', lessonId))
}

export async function bumpProgress(topic: string, lessonId: string, level: LearningLevel) {
  const existing = await supabase
    .from('learning_progress')
    .select('id, completed_lessons')
    .eq('topic', topic)
    .maybeSingle()
  const now = new Date().toISOString()
  if (existing.data) {
    check(
      await supabase
        .from('learning_progress')
        .update({
          completed_lessons: existing.data.completed_lessons + 1,
          last_lesson_id: lessonId,
          last_studied_at: now
        })
        .eq('id', existing.data.id)
    )
  } else {
    check(
      await supabase
        .from('learning_progress')
        .insert({ topic, level, completed_lessons: 1, last_lesson_id: lessonId, last_studied_at: now })
    )
  }
}

export async function logEvent(sessionId: string, eventType: string, eventData: Record<string, unknown> = {}) {
  // Best-effort; never block the lesson on logging.
  await supabase.from('session_events').insert({ session_id: sessionId, event_type: eventType, event_data: eventData })
}
