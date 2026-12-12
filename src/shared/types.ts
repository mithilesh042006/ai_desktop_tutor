// Types shared by main, preload and renderer. No runtime imports here.

export type LearningLevel = 'beginner' | 'intermediate' | 'advanced'

/** [ymin, xmin, ymax, xmax], each 0-1000, relative to the captured screenshot. */
export type Box2D = [number, number, number, number]

export interface LessonStep {
  step_number: number
  title: string
  instruction: string
  explanation: string
  target: { description: string; box_2d?: Box2D; confidence: number }
  verification: { type: 'visible_state' | 'user_confirmation'; expected: string }
  recovery: string
  requires_confirmation: boolean
}

export interface LessonPlan {
  lesson_title: string
  objective: string
  difficulty: LearningLevel
  steps: LessonStep[]
}

export type VerifyOutcome = 'completed' | 'not_completed' | 'incorrect' | 'ambiguous'

export interface VerifyResult {
  outcome: VerifyOutcome
  confidence: number
  explanation: string
  hint: string
}

export interface Screenshot {
  mime_type: 'image/jpeg'
  /** base64, no data: prefix */
  data: string
  width: number
  height: number
  /** id of the display that was captured, so the overlay can match it */
  displayId: number
}

/** What the overlay should draw. null = nothing. */
export interface OverlayState {
  stepNumber: number
  totalSteps: number
  title: string
  instruction: string
  /** Highlight box, normalized 0-1000 over the captured display. Omitted if unknown/low confidence. */
  box?: Box2D
  /** Display the box refers to. */
  displayId?: number
}

/** API exposed to renderers as window.tutor (see preload). */
export interface TutorApi {
  authStorage: {
    getItem(key: string): Promise<string | null>
    setItem(key: string, value: string): Promise<void>
    removeItem(key: string): Promise<void>
  }
  captureScreen(): Promise<Screenshot>
  overlay: {
    update(state: OverlayState | null): void
    setVisible(visible: boolean): void
    onState(cb: (state: OverlayState | null) => void): () => void
    onVisibility(cb: (visible: boolean) => void): () => void
  }
}
