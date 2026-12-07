import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import type { MatchSet } from '../content/matching'
import { MATCH_SKILL, makeBoard, matchShowsPictures, pairItem } from '../engine/matching'
import type { Answer } from '../engine/progress'
import { say } from '../engine/voice'
import { Helper } from '../themes/Helper'
import type { Mood } from '../themes/Owl'

type Pick = { side: 'left' | 'right'; index: number }
type Line = { x1: number; y1: number; x2: number; y2: number }

/**
 * "Connect": two columns, the child joins what goes together. Tap one thing, then the thing it goes with:
 * a right pair is joined by a line and stays; a wrong one lets go quietly. At level 3 one thing on the second side
 * goes with nothing, so the last pair isn't just what's left.
 */
export function Match({ set, level, onDone }: { set: MatchSet; level: number; onDone: (answers: Answer[]) => void }) {
  const board = useMemo(() => makeBoard(set, level, Math.random), [set, level])
  const pictures = matchShowsPictures(level)
  const [picked, setPicked] = useState<Pick | null>(null)
  // joined[k] = the right-side index joined to left item k.
  const [joined, setJoined] = useState<Record<number, number>>({})
  const [shake, setShake] = useState<Pick | null>(null)
  const [tries, setTries] = useState<Record<number, number>>({})
  const [lines, setLines] = useState<Line[]>([])
  const [mood, setMood] = useState<Mood>('listening')
  const area = useRef<HTMLDivElement>(null)
  const leftRefs = useRef<(HTMLButtonElement | null)[]>([])
  const rightRefs = useRef<(HTMLButtonElement | null)[]>([])
  const done = Object.keys(joined).length === board.left.length

  useEffect(() => {
    void say('match')
  }, [])

  // The lines, from the inner edge of one to the inner edge of the other; again whenever the layout changes.
  const measure = useCallback(() => {
    const box = area.current?.getBoundingClientRect()
    if (!box) return
    setLines(
      Object.entries(joined).map(([k, r]) => {
        const a = leftRefs.current[Number(k)]!.getBoundingClientRect()
        const b = rightRefs.current[r]!.getBoundingClientRect()
        // In Hebrew the first column is on the right: its inner edge is its left side.
        return { x1: a.left - box.left, y1: a.top + a.height / 2 - box.top, x2: b.right - box.left, y2: b.top + b.height / 2 - box.top }
      }),
    )
  }, [joined])

  useLayoutEffect(() => {
    measure()
    window.addEventListener('resize', measure)
    return () => window.removeEventListener('resize', measure)
  }, [measure])

  function tap(side: 'left' | 'right', index: number) {
    if (done) return
    if (side === 'left' && index in joined) return
    if (side === 'right' && Object.values(joined).includes(index)) return
    if (!picked || picked.side === side) {
      setPicked({ side, index })
      return
    }
    const left = side === 'left' ? index : picked.index
    const right = side === 'right' ? index : picked.index
    setPicked(null)
    setTries((t) => ({ ...t, [left]: (t[left] ?? 0) + 1 }))
    if (board.right[right].pair !== left) {
      setShake({ side, index })
      setTimeout(() => setShake(null), 400)
      void say('tryAgain')
      return
    }
    const now = { ...joined, [left]: right }
    setJoined(now)
    if (Object.keys(now).length === board.left.length) {
      setMood('cheering')
      void say('yes')
    }
  }

  function finish() {
    onDone(
      board.left.map((item, k) => ({ itemId: pairItem(set, item), skill: MATCH_SKILL, tries: tries[k] ?? 1 })),
    )
  }

  const cls = (side: 'left' | 'right', index: number, isJoined: boolean) =>
    [
      'match-item',
      isJoined ? 'joined' : '',
      picked?.side === side && picked.index === index ? 'picked' : '',
      shake?.side === side && shake.index === index ? 'shake' : '',
    ].join(' ')

  return (
    <main className="practice">
      <Helper mood={mood} size={84} />
      <h2 className="match-title">{set.title}</h2>
      <div className="match-area" ref={area}>
        <svg className="match-lines" aria-hidden="true">
          {lines.map((l, k) => (
            <line key={k} x1={l.x1} y1={l.y1} x2={l.x2} y2={l.y2} />
          ))}
        </svg>
        <ul className="match-column">
          {board.left.map((item, k) => (
            <li key={k}>
              <button ref={(el) => void (leftRefs.current[k] = el)} type="button" className={cls('left', k, k in joined)} onClick={() => tap('left', k)}>
                {pictures && item.picture && <span aria-hidden="true">{item.picture}</span>} {item.text}
              </button>
            </li>
          ))}
        </ul>
        <ul className="match-column">
          {board.right.map((r, k) => (
            <li key={k}>
              <button
                ref={(el) => void (rightRefs.current[k] = el)}
                type="button"
                className={cls('right', k, Object.values(joined).includes(k))}
                onClick={() => tap('right', k)}
              >
                {pictures && r.item.picture && <span aria-hidden="true">{r.item.picture}</span>} {r.item.text}
              </button>
            </li>
          ))}
        </ul>
      </div>
      {done && (
        <button type="button" className="big" onClick={finish}>
          סִיַּמְנוּ
        </button>
      )}
    </main>
  )
}
