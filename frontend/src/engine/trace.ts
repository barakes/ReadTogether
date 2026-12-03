import { TRACE_LETTERS, type TraceLetter } from '../content/writing'
import type { Random } from './listenAndPick'

// Checking a traced letter. The letter and the child's drawing are both laid on a coarse grid (GRID × GRID cells):
// how much of the letter the drawing covers, and how much of the drawing is off the letter.
// A coarse grid and a thick finger make it forgiving: a child's line is never exact, and needn't be.

export const GRID = 40

/** Enough of the letter is covered... */
export const COVER_ENOUGH = 0.72
/** ...and not too much of the drawing is off it. */
export const OFF_AT_MOST = 0.3
/** So much off the letter that it's scribbling: start again. */
export const OFF_TOO_MUCH = 0.55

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
}

export function score(letter: Mask, drawing: Mask): Score {
  const near = widen(letter, 2)
  let inLetter = 0
  let covered = 0
  let drawn = 0
  let off = 0
  for (let i = 0; i < letter.length; i++) {
    if (letter[i]) {
      inLetter++
      if (drawing[i]) covered++
    }
    if (drawing[i]) {
      drawn++
      if (!near[i]) off++
    }
  }
  return { cover: inLetter ? covered / inLetter : 0, off: drawn ? off / drawn : 0 }
}

export type Verdict = 'done' | 'scribble' | 'more'

export function verdict(s: Score): Verdict {
  if (s.off > OFF_TOO_MUCH) return 'scribble'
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
