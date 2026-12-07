import { TRACE_LETTERS, type TraceLetter } from '../content/writing'
import type { Random } from './listenAndPick'

// Checking a traced letter. The letter and the child's drawing are both laid on a coarse grid (GRID × GRID cells):
// how much of the letter the drawing covers, and how much of the drawing is off the letter.
// A coarse grid and a thick finger make it forgiving: a child's line is never exact, and needn't be.

export const GRID = 40

/** Enough of the letter is covered... */
export const COVER_ENOUGH = 0.82
/** ...and little of the drawing is off it. */
export const OFF_AT_MOST = 0.18
/** So much off the letter that it's scribbling: start again. */
export const OFF_TOO_MUCH = 0.45
/** Colouring the letter in isn't writing it: a drawing far bigger than the letter's own line starts again. */
export const INK_AT_MOST = 2.4
/** How far beside the letter (in cells) a line still counts as on it. */
const NEAR = 1

export type Mask = Uint8Array // GRID*GRID, 1 where filled

export const emptyMask = (): Mask => new Uint8Array(GRID * GRID)

/** Marks the cells within `radius` cells of the point (x, y), both in cells. */
export function paint(mask: Mask, x: number, y: number, radius: number) {
  const r = Math.ceil(radius)
  for (let dy = -r; dy <= r; dy++)
    for (let dx = -r; dx <= r; dx++) {
      const cx = Math.round(x) + dx
      const cy = Math.round(y) + dy
      if (cx < 0 || cy < 0 || cx >= GRID || cy >= GRID) continue
      if (dx * dx + dy * dy <= radius * radius) mask[cy * GRID + cx] = 1
    }
}

/** Marks a line from one point to the next, so a fast finger leaves no gaps. */
export function paintLine(mask: Mask, x0: number, y0: number, x1: number, y1: number, radius: number) {
  const steps = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) * 2))
  for (let i = 0; i <= steps; i++) paint(mask, x0 + ((x1 - x0) * i) / steps, y0 + ((y1 - y0) * i) / steps, radius)
}

/** The letter, a little wider: drawing just beside the line still counts as on it. */
export function widen(mask: Mask, by: number): Mask {
  const out = emptyMask()
  for (let y = 0; y < GRID; y++) for (let x = 0; x < GRID; x++) if (mask[y * GRID + x]) paint(out, x, y, by)
  return out
}

export interface Score {
  /** How much of the letter the drawing covers, 0 to 1. */
  cover: number
  /** How much of the drawing is off the letter, 0 to 1. */
  off: number
  /** How big the drawing is next to the letter: 1 is the letter's own size. */
  ink: number
}

export function score(letter: Mask, drawing: Mask): Score {
  // Near in both directions: a line beside the letter is on it, and a letter cell beside the line is covered.
  // (A finger goes along the middle of a thick letter; it shouldn't have to fill it in.)
  const near = widen(letter, NEAR)
  const reach = widen(drawing, NEAR)
  let inLetter = 0
  let covered = 0
  let drawn = 0
  let off = 0
  for (let i = 0; i < letter.length; i++) {
    if (letter[i]) {
      inLetter++
      if (reach[i]) covered++
    }
    if (drawing[i]) {
      drawn++
      if (!near[i]) off++
    }
  }
  return { cover: inLetter ? covered / inLetter : 0, off: drawn ? off / drawn : 0, ink: inLetter ? drawn / inLetter : 0 }
}

export type Verdict = 'done' | 'scribble' | 'more'

export function verdict(s: Score): Verdict {
  if (s.off > OFF_TOO_MUCH || s.ink > INK_AT_MOST) return 'scribble'
  if (s.cover >= COVER_ENOUGH && s.off <= OFF_AT_MOST) return 'done'
  return 'more'
}

/** How many letters a practice has. */
export const WRITE_ROUNDS = 4

/** 4 letters: two whole pairs, so the child draws both letters that get mixed up, one after the other. */
export function makeWriteSession(random: Random): TraceLetter[] {
  const pairs = [...new Set(TRACE_LETTERS.map((l) => l.pair))]
  for (let i = pairs.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    ;[pairs[i], pairs[j]] = [pairs[j], pairs[i]]
  }
  return pairs.slice(0, WRITE_ROUNDS / 2).flatMap((p) => TRACE_LETTERS.filter((l) => l.pair === p))
}

export const writeSkill = (l: TraceLetter) => `write:${l.pair}`

/** The filled cells' box: left, top, right, bottom. */
function box(mask: Mask) {
  let l = GRID, t = GRID, r = -1, b = -1
  for (let y = 0; y < GRID; y++)
    for (let x = 0; x < GRID; x++)
      if (mask[y * GRID + x]) {
        l = Math.min(l, x)
        t = Math.min(t, y)
        r = Math.max(r, x)
        b = Math.max(b, y)
      }
  return r < 0 ? null : { l, t, r, b }
}

export type Stroke = { x: number; y: number }[]

/** About half a letter's line, in cells: a letter's box reaches this far past the middle of its lines. */
const HALF_LINE = 1.5

/**
 * Writing from memory, on an empty board, the letter can be anywhere and any size: the finger's path is moved and
 * stretched onto the letter's place (middle of line onto middle of line), then drawn again, and checked.
 * Only the shape counts.
 */
export function fitTo(strokes: Stroke[], letter: Mask, radius: number): Mask {
  const points = strokes.flat()
  const to = box(letter)
  if (points.length === 0 || !to) return emptyMask()
  const l = Math.min(...points.map((p) => p.x)), r = Math.max(...points.map((p) => p.x))
  const t = Math.min(...points.map((p) => p.y)), b = Math.max(...points.map((p) => p.y))
  const [tl, tr, tt, tb] = [to.l + HALF_LINE, to.r - HALF_LINE, to.t + HALF_LINE, to.b - HALF_LINE]
  const sx = (tr - tl) / Math.max(0.5, r - l)
  const sy = (tb - tt) / Math.max(0.5, b - t)
  const map = (p: { x: number; y: number }) => ({ x: tl + (p.x - l) * sx, y: tt + (p.y - t) * sy })
  const out = emptyMask()
  for (const stroke of strokes) {
    const moved = stroke.map(map)
    moved.forEach((p, i) => {
      const prev = moved[Math.max(0, i - 1)]
      paintLine(out, prev.x, prev.y, p.x, p.y, radius)
    })
  }
  return out
}
