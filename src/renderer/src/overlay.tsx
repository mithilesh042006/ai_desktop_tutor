// Transparent, click-through overlay: AI cursor + highlight + instruction card.
// It only draws. All decisions come from the main window via the main process.
import { StrictMode, useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import type { OverlayState } from '@shared/types'
import './styles.css'

function Overlay() {
  const [state, setState] = useState<OverlayState | null>(null)
  const [size, setSize] = useState({ w: window.innerWidth, h: window.innerHeight })

  useEffect(() => window.tutor.overlay.onState(setState), [])
  useEffect(() => {
    const onResize = () => setSize({ w: window.innerWidth, h: window.innerHeight })
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [])

  if (!state) return null

  // box_2d is [ymin, xmin, ymax, xmax] in 0-1000 over the captured display,
  // and this window covers exactly that display, so map straight to CSS px.
  const rect = state.box
    ? {
        left: (state.box[1] / 1000) * size.w,
        top: (state.box[0] / 1000) * size.h,
        width: ((state.box[3] - state.box[1]) / 1000) * size.w,
        height: ((state.box[2] - state.box[0]) / 1000) * size.h
      }
    : null

  const PAD = 6
  const CARD_W = 340
  let card: { left: number; top: number }
  if (rect) {
    const below = rect.top + rect.height + 16
    const top = below + 140 < size.h ? below : Math.max(16, rect.top - 156)
    card = { left: Math.min(Math.max(16, rect.left), size.w - CARD_W - 16), top }
  } else {
    card = { left: size.w - CARD_W - 24, top: size.h - 200 }
  }

  return (
    <div className="pointer-events-none fixed inset-0">
      {rect && (
        <>
          <div
            className="tutor-highlight absolute rounded-md border-[3px] border-indigo-500"
            style={{ left: rect.left - PAD, top: rect.top - PAD, width: rect.width + PAD * 2, height: rect.height + PAD * 2 }}
          />
          {/* AI cursor: distinct from the real pointer (purple, labelled) */}
          <div
            className="tutor-cursor absolute"
            style={{ left: rect.left + rect.width / 2, top: rect.top + rect.height / 2 }}
          >
            <svg width="28" height="28" viewBox="0 0 24 24" className="drop-shadow-lg">
              <path d="M3 2l7 19 2.5-7.5L20 11z" fill="#6366f1" stroke="white" strokeWidth="1.5" strokeLinejoin="round" />
            </svg>
            <span className="ml-5 -mt-1 inline-block rounded bg-indigo-600 px-1.5 py-0.5 text-[10px] font-semibold text-white">
              Tutor
            </span>
          </div>
        </>
      )}

      <div
        className="absolute rounded-lg bg-slate-900/90 p-3 text-white shadow-xl ring-1 ring-white/10"
        style={{ left: card.left, top: card.top, width: CARD_W }}
      >
        <p className="text-[11px] font-medium uppercase tracking-wide text-indigo-300">
          Step {state.stepNumber} / {state.totalSteps}
        </p>
        <p className="text-sm font-semibold">{state.title}</p>
        <p className="mt-1 text-sm text-slate-200">{state.instruction}</p>
        {!rect && <p className="mt-1 text-[11px] text-slate-400">Target not highlighted — see the tutor window.</p>}
        <p className="mt-2 text-[10px] text-slate-400">Ctrl+Shift+H to hide</p>
      </div>
    </div>
  )
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Overlay />
  </StrictMode>
)
