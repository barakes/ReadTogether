import { describe, expect, it } from 'vitest'
import { TRACE_LETTERS, allPairsCovered, exampleWords } from '../content/writing'
import { seeded } from './listenAndPick'
import { GRID, WRITE_ROUNDS, emptyMask, makeWriteSession, paintLine, score, verdict } from './trace'

// A made-up letter for the tests: an upside-down L, like a ר, along the top and down the left side.
function letterMask() {
  const m = emptyMask()
  paintLine(m, 8, 8, 32, 8, 1.5)
  paintLine(m, 32, 8, 32, 34, 1.5)
  return m
}

describe('checking a traced letter', () => {
  it('a drawing along the letter is done', () => {
    const d = emptyMask()
    paintLine(d, 9, 9, 31, 9, 2.5)
    paintLine(d, 31, 9, 31, 33, 2.5)
    expect(verdict(score(letterMask(), d))).toBe('done')
  })

  it('half the letter is not yet done', () => {
    const d = emptyMask()
    paintLine(d, 8, 8, 32, 8, 2.5)
    expect(verdict(score(letterMask(), d))).toBe('more')
  })

  it('a scribble across the page is caught', () => {
    const d = emptyMask()
    for (let y = 2; y < GRID; y += 6) paintLine(d, 0, y, GRID - 1, y, 2)
    expect(verdict(score(letterMask(), d))).toBe('scribble')
  })

  it('a line just beside the letter still counts', () => {
    const d = emptyMask()
    paintLine(d, 8, 10, 30, 10, 2.5)
    paintLine(d, 30, 10, 30, 34, 2.5)
    expect(score(letterMask(), d).off).toBeLessThan(0.3)
  })
})

describe('the letters', () => {
  it('both letters of every pair, each with a word to show', () => {
    expect(allPairsCovered()).toBe(true)
    for (const l of TRACE_LETTERS) expect(exampleWords(l).length).toBeGreaterThan(0)
  })

  it('a practice is two whole pairs', () => {
    for (let seed = 1; seed < 20; seed++) {
      const letters = makeWriteSession(seeded(seed))
      expect(letters).toHaveLength(WRITE_ROUNDS)
      expect(new Set(letters.map((l) => l.pair)).size).toBe(2)
    }
  })
})
