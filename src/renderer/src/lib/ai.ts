import { FunctionsHttpError } from '@supabase/supabase-js'
import type { LearningLevel, LessonPlan, LessonStep, Screenshot, VerifyResult } from '@shared/types'
import { supabase } from './supabase'
import { blobToBase64 } from './voice'

const ERRORS: Record<string, string> = {
  daily_limit_reached: 'You reached today’s AI request limit. Try again tomorrow.',
  model_rate_limited: 'The AI service is busy. Wait a moment and try again.',
  model_failed: 'The AI could not produce a usable answer. Try rephrasing.',
  unauthorized: 'Your sign-in expired. Please sign in again.',
  invalid_screenshot: 'The screenshot could not be sent.',
  invalid_audio: 'The recording could not be sent (max 60 seconds).',
  server_not_configured: 'The AI backend is not configured yet.'
}

async function invoke<T>(body: Record<string, unknown>): Promise<T> {
  const { data, error } = await supabase.functions.invoke('ai-teaching', { body })
  if (error) {
    let code = ''
    if (error instanceof FunctionsHttpError) {
      try {
        code = (await error.context.json())?.error ?? ''
      } catch {
        /* ignore */
      }
    }
    throw new Error(ERRORS[code] ?? `AI request failed${code ? ` (${code})` : ''}.`)
  }
  return data as T
}

function toWire(s: Screenshot | null) {
  return s ? { mime_type: s.mime_type, data: s.data, width: s.width, height: s.height } : undefined
}

function isPlan(v: unknown): v is LessonPlan {
  const p = v as LessonPlan
  return (
    !!p &&
    typeof p.lesson_title === 'string' &&
    Array.isArray(p.steps) &&
    p.steps.length > 0 &&
    p.steps.every((s) => typeof s.instruction === 'string' && typeof s.title === 'string')
  )
}

export async function planLesson(question: string, level: LearningLevel, screenshot: Screenshot | null) {
  const data = await invoke<unknown>({ mode: 'plan', question, learning_level: level, screenshot: toWire(screenshot) })
  if (!isPlan(data)) throw new Error('The AI returned an unexpected lesson format.')
  return data
}

export async function transcribeAudio(blob: Blob, mimeType: string, seconds: number): Promise<string> {
  const data = await invoke<{ text?: unknown }>({
    mode: 'transcribe',
    audio: { mime_type: mimeType.split(';')[0], data: await blobToBase64(blob), duration_seconds: seconds }
  })
  return typeof data?.text === 'string' ? data.text.trim() : ''
}

export interface LocateResult {
  found: boolean
  box_2d?: [number, number, number, number]
  confidence: number
  note: string
}

export async function locateTarget(question: string, step: LessonStep, screenshot: Screenshot) {
  const data = await invoke<LocateResult>({
    mode: 'locate',
    question,
    step: { title: step.title, instruction: step.instruction, expected: step.verification.expected },
    target_description: step.target.description || step.instruction,
    screenshot: toWire(screenshot)
  })
  if (!data || typeof data.found !== 'boolean') throw new Error('The AI returned an unexpected locate result.')
  return data
}

export async function verifyStep(question: string, step: LessonStep, screenshot: Screenshot) {
  const data = await invoke<VerifyResult>({
    mode: 'verify',
    question,
    step: { title: step.title, instruction: step.instruction, expected: step.verification.expected },
    screenshot: toWire(screenshot)
  })
  const outcomes = ['completed', 'not_completed', 'incorrect', 'ambiguous']
  if (!data || !outcomes.includes(data.outcome)) throw new Error('The AI returned an unexpected check result.')
  return data
}
