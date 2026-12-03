import { type PointerEvent, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { type TraceLetter, exampleWords } from '../content/writing'
import type { Word } from '../content/twins'
import { GRID, type Mask, emptyMask, makeWriteSession, paintLine, score, verdict, writeSkill } from '../engine/trace'
import { playLetter, playWord, say } from '../engine/voice'
import { Helper } from '../themes/Helper'
import type { Answer } from '../engine/progress'
import type { Mood } from '../themes/Owl'

const MAX_TRIES = 3
/** How thick the finger's line is, in grid cells (out of GRID): thick, so a child's line covers the letter. */
const FINGER = 2.4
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

function drawLetter(ctx: CanvasRenderingContext2D, letter: string, size: number, color: string) {
  ctx.fillStyle = color
  ctx.font = `600 ${size * 0.78}px ${FONT}`
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText(letter, size / 2, size * 0.5)
}

/**
 * "Writing": the letter is shown big and pale on a board; the child goes over it with a finger.
 * When enough of it is covered, it fills with colour, its name is said, and a word with it is shown.
 * A scribble isn't scolded: the board clears and the child tries again. After three tries it's shown, and on to the next.
 */
export function Write({ onDone }: { onDone: (answers: Answer[]) => void }) {
  const letters = useMemo(() => makeWriteSession(Math.random), [])
  const [index, setIndex] = useState(0)
  const [tries, setTries] = useState(1)
  const [solved, setSolved] = useState(false)
  const [example, setExample] = useState<Word | null>(null)
  const [answers, setAnswers] = useState<Answer[]>([])
  const [fontReady, setFontReady] = useState(false)
  const current: TraceLetter = letters[index]
  const mood: Mood = solved ? 'cheering' : 'listening'

  const canvas = useRef<HTMLCanvasElement>(null)
  const drawing = useRef<Mask>(emptyMask())
  const strokes = useRef<{ x: number; y: number }[][]>([])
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
    (filled: boolean) => {
      const c = canvas.current
      if (!c) return
      const ctx = c.getContext('2d')!
      const size = c.width
      ctx.clearRect(0, 0, size, size)
      drawLetter(ctx, current.letter, size, filled ? cssVar('--accent') : cssVar('--guide'))
      if (filled) return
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
    [current],
  )

  const clear = useCallback(() => {
    drawing.current = emptyMask()
    strokes.current = []
    last.current = null
    paintBoard(false)
  }, [paintBoard])

  // Each new letter: a clean board, and its name said.
  useEffect(() => {
    if (!fontReady) return
    target.current = letterMask(current.letter)
    setTries(1)
    setSolved(false)
    setExample(null)
    clear()
    let gone = false
    if (index === 0) say('trace').then((whole) => whole && !gone && playLetter(current))
    else void playLetter(current)
    return () => {
      gone = true
    }
  }, [index, current, fontReady, clear])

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
    paintBoard(false)
  }

  function move(e: PointerEvent<HTMLCanvasElement>) {
    if (!last.current || solved) return
    const p = point(e)
    paintLine(drawing.current, last.current.x, last.current.y, p.x, p.y, FINGER)
    strokes.current[strokes.current.length - 1].push(p)
    last.current = p
    paintBoard(false)
  }

  function up() {
    if (!last.current || solved) return
    last.current = null
    const v = verdict(score(target.current, drawing.current))
    if (v === 'done') finish(tries)
    else if (v === 'scribble') again()
  }

  function again() {
    if (tries >= MAX_TRIES) {
      finish(MAX_TRIES)
      return
    }
    setTries(tries + 1)
    clear()
    void say('tryAgain')
  }

  function finish(triesNow: number) {
    setSolved(true)
    paintBoard(true)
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
          <button type="button" className="big small secondary" onClick={again}>
            <span aria-hidden="true">🧽</span> לִמְחֹק
          </button>
        )}
      </div>
    </main>
  )
}

