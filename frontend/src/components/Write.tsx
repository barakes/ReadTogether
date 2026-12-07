import { type PointerEvent, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { type TraceLetter, exampleWords } from '../content/writing'
import type { Word } from '../content/twins'
import { GRID, type Mask, type Stroke, emptyMask, fitTo, makeWriteSession, paintLine, score, verdict, writeSkill } from '../engine/trace'
import { playLetter, playWord, say } from '../engine/voice'
import { Helper } from '../themes/Helper'
import type { Answer } from '../engine/progress'
import type { Mood } from '../themes/Owl'

const MAX_TRIES = 3
/** How thick the finger's line is, in grid cells (out of GRID). */
const FINGER = 1.8
/** From memory (level 3): how long the letter shows before it's hidden, in ms. */
const PEEK_MS = 1800
const FONT = '"Noto Sans Hebrew", sans-serif'

const cssVar = (name: string) => getComputedStyle(document.documentElement).getPropertyValue(name).trim()

/** The letter drawn big in the board, and laid on the grid: which cells of the board it fills. */
function letterMask(letter: string): Mask {
  const scale = 4
  const size = GRID * scale
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = size
  const ctx = canvas.getContext('2d')!
  drawLetter(ctx, letter, size, '#000')
  const pixels = ctx.getImageData(0, 0, size, size).data
  const mask = emptyMask()
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++)
      if (pixels[(y * size + x) * 4 + 3] > 100) mask[Math.floor(y / scale) * GRID + Math.floor(x / scale)] = 1
  return mask
}

function drawLetter(ctx: CanvasRenderingContext2D, letter: string, size: number, color: string, outline = false) {
  ctx.font = `600 ${size * 0.78}px ${FONT}`
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  if (outline) {
    // Only the letter's edge, dashed: the child sees where it goes, but has to make the line themselves.
    ctx.strokeStyle = color
    ctx.lineWidth = size / 160
    ctx.setLineDash([size / 60, size / 70])
    ctx.strokeText(letter, size / 2, size * 0.5)
    ctx.setLineDash([])
    return
  }
  ctx.fillStyle = color
  ctx.fillText(letter, size / 2, size * 0.5)
}

/**
 * "Writing": the letter is shown big on a board; the child writes it with a finger.
 * Level 1: over the whole letter, pale. Level 2: only its dashed edge. Level 3: it shows for a moment and is hidden,
 * and the child writes it from memory, anywhere on the board and any size: only the shape is checked.
 * When enough of it is covered, it fills with colour, its name is said, and a word with it is shown.
 * A scribble isn't scolded: the board clears and the child tries again. After three tries it's shown, and on to the next.
 */
export function Write({ onDone, level = 1 }: { onDone: (answers: Answer[]) => void; level?: number }) {
  const letters = useMemo(() => makeWriteSession(Math.random), [])
  const [index, setIndex] = useState(0)
  const [tries, setTries] = useState(1)
  const [solved, setSolved] = useState(false)
  const [example, setExample] = useState<Word | null>(null)
  const [answers, setAnswers] = useState<Answer[]>([])
  const [fontReady, setFontReady] = useState(false)
  const [hidden, setHidden] = useState(false)
  const fromMemory = level >= 3
  const current: TraceLetter = letters[index]
  const mood: Mood = solved ? 'cheering' : 'listening'

  const canvas = useRef<HTMLCanvasElement>(null)
  const drawing = useRef<Mask>(emptyMask())
  const strokes = useRef<Stroke[]>([])
  const last = useRef<{ x: number; y: number } | null>(null)
  const target = useRef<Mask>(emptyMask())

  // The letter's shape is only right once its font is loaded.
  useEffect(() => {
    document.fonts
      .load(`600 100px ${FONT}`, 'דרהחוןבכ')
      .catch(() => undefined)
      .then(() => setFontReady(true))
  }, [])

  const paintBoard = useCallback(
    (filled: boolean, hide = false) => {
      const c = canvas.current
      if (!c) return
      const ctx = c.getContext('2d')!
      const size = c.width
      ctx.clearRect(0, 0, size, size)
      if (filled && fromMemory) {
        // From memory, the child's own letter is what's coloured in, wherever it was written.
      } else if (filled) {
        drawLetter(ctx, current.letter, size, cssVar('--accent'))
        return
      } else if (!hide) {
        drawLetter(ctx, current.letter, size, level === 2 ? cssVar('--muted') : cssVar('--guide'), level === 2)
      }
      ctx.strokeStyle = cssVar('--accent')
      ctx.lineWidth = (size / GRID) * FINGER * 1.5
      ctx.lineCap = 'round'
      ctx.lineJoin = 'round'
      for (const stroke of strokes.current) {
        ctx.beginPath()
        stroke.forEach((p, i) => (i ? ctx.lineTo((p.x * size) / GRID, (p.y * size) / GRID) : ctx.moveTo((p.x * size) / GRID, (p.y * size) / GRID)))
        if (stroke.length === 1) ctx.lineTo((stroke[0].x * size) / GRID + 0.1, (stroke[0].y * size) / GRID)
        ctx.stroke()
      }
    },
    [current, level, fromMemory],
  )

  const clear = useCallback(
    (hide = false) => {
      drawing.current = emptyMask()
      strokes.current = []
      last.current = null
      paintBoard(false, hide)
    },
    [paintBoard],
  )

  // From memory: the letter shows for a moment, then the board is empty.
  const peek = useCallback(() => {
    setHidden(false)
    clear(false)
    return window.setTimeout(() => {
      setHidden(true)
      clear(true)
    }, PEEK_MS)
  }, [clear])

  // Each new letter: a clean board, and its name said.
  useEffect(() => {
    if (!fontReady) return
    target.current = letterMask(current.letter)
    setTries(1)
    setSolved(false)
    setExample(null)
    let timer = 0
    if (fromMemory) timer = peek()
    else clear()
    let gone = false
    if (index === 0) say('trace').then((whole) => whole && !gone && playLetter(current))
    else void playLetter(current)
    return () => {
      gone = true
      window.clearTimeout(timer)
    }
  }, [index, current, fontReady, clear, fromMemory, peek])

  function point(e: PointerEvent<HTMLCanvasElement>) {
    const box = e.currentTarget.getBoundingClientRect()
    return { x: ((e.clientX - box.left) / box.width) * GRID, y: ((e.clientY - box.top) / box.height) * GRID }
  }

  function down(e: PointerEvent<HTMLCanvasElement>) {
    if (solved) return
    e.currentTarget.setPointerCapture(e.pointerId)
    const p = point(e)
    last.current = p
    strokes.current.push([p])
    paintLine(drawing.current, p.x, p.y, p.x, p.y, FINGER)
    paintBoard(false, hidden)
  }

  function move(e: PointerEvent<HTMLCanvasElement>) {
    if (!last.current || solved) return
    const p = point(e)
    paintLine(drawing.current, last.current.x, last.current.y, p.x, p.y, FINGER)
    strokes.current[strokes.current.length - 1].push(p)
    last.current = p
    paintBoard(false, hidden)
  }

  function up() {
    if (!last.current || solved) return
    last.current = null
    const mine = fromMemory ? fitTo(strokes.current, target.current, FINGER) : drawing.current
    const v = verdict(score(target.current, mine))
    if (v === 'done') finish(tries)
    else if (v === 'scribble') again()
  }

  function again() {
    if (tries >= MAX_TRIES) {
      finish(MAX_TRIES)
      return
    }
    setTries(tries + 1)
    // From memory, a new try shows the letter again for a moment.
    if (fromMemory) peek()
    else clear()
    void say('tryAgain')
  }

  function finish(triesNow: number) {
    setSolved(true)
    paintBoard(true)
    if (fromMemory) {
      // Their own letter, in colour, and the real one beside it below (the example word shows it).
      const c = canvas.current
      const ctx = c?.getContext('2d')
      if (c && ctx) {
        ctx.strokeStyle = cssVar('--accent')
        ctx.lineWidth = (c.width / GRID) * FINGER * 1.5
        ctx.lineCap = 'round'
        ctx.lineJoin = 'round'
        for (const stroke of strokes.current) {
          ctx.beginPath()
          stroke.forEach((p, i) => (i ? ctx.lineTo((p.x * c.width) / GRID, (p.y * c.width) / GRID) : ctx.moveTo((p.x * c.width) / GRID, (p.y * c.width) / GRID)))
          ctx.stroke()
        }
      }
    }
    const words = exampleWords(current)
    const word = words[Math.floor(Math.random() * words.length)]
    setExample(word)
    const all = [...answers, { itemId: current.id, skill: writeSkill(current), tries: triesNow }]
    setAnswers(all)
    playLetter(current)
      .then((whole) => (whole ? playWord(word) : false))
      .then(() =>
        setTimeout(() => {
          if (index + 1 < letters.length) setIndex(index + 1)
          else onDone(all)
        }, 900),
      )
  }

  return (
    <main className="practice">
      <div className="progress" aria-label={`אות ${index + 1} מתוך ${letters.length}`}>
        {letters.map((l, i) => <span key={l.id} className={i < index ? 'dot done' : i === index ? 'dot now' : 'dot'} />)}
      </div>
      <Helper mood={mood} size={90} />
      <canvas
        ref={canvas}
        className="trace-board"
        width={480}
        height={480}
        aria-label={`עקבו באצבע אחרי האות ${current.letter}`}
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={up}
      />
      <div className="trace-under">
        {example ? (
          <p className="trace-example">
            <span aria-hidden="true">{example.picture}</span> {example.text}
          </p>
        ) : (
          <div className="row">
            <button type="button" className="big small secondary" onClick={again}>
              <span aria-hidden="true">🧽</span> לִמְחֹק
            </button>
            {fromMemory && hidden && (
              <button type="button" className="big small secondary" onClick={() => void peek()}>
                <span aria-hidden="true">👀</span> לְהָצִיץ
              </button>
            )}
          </div>
        )}
      </div>
    </main>
  )
}

