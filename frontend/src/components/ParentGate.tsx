import { useRef, useState } from 'react'

const HOLD_MS = 2000

/**
 * The way into the parent area: a small button that opens only after being held down for two seconds.
 * A young child won't get in by accident; a grown-up is told how on the button itself.
 * Works with a finger, a mouse, and the keyboard (hold Enter or Space).
 */
export function ParentGate({ onOpen }: { onOpen: () => void }) {
  const [holding, setHolding] = useState(false)
  const timer = useRef<number | undefined>(undefined)

  const start = () => {
    if (timer.current) return
    setHolding(true)
    timer.current = window.setTimeout(() => {
      timer.current = undefined
      setHolding(false)
      onOpen()
    }, HOLD_MS)
  }
  const stop = () => {
    clearTimeout(timer.current)
    timer.current = undefined
    setHolding(false)
  }

  return (
    <button
      type="button"
      className={holding ? 'parent-gate holding' : 'parent-gate'}
      onPointerDown={start}
      onPointerUp={stop}
      onPointerLeave={stop}
      onPointerCancel={stop}
      onKeyDown={(e) => {
        if ((e.key === 'Enter' || e.key === ' ') && !e.repeat) {
          e.preventDefault()
          start()
        }
      }}
      onKeyUp={stop}
      onContextMenu={(e) => e.preventDefault()}
      aria-label="אזור ההורים: להחזיק לחוץ שתי שניות"
    >
      <span className="gate-fill" aria-hidden="true" />
      <span className="gate-text">להורים: החזיקו לחוץ</span>
    </button>
  )
}
