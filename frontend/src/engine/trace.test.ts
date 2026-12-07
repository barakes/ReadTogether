import { describe, expect, it } from 'vitest'
import { TRACE_LETTERS, allPairsCovered, exampleWords } from '../content/writing'
import { seeded } from './listenAndPick'
import { GRID, WRITE_ROUNDS, emptyMask, fitTo, makeWriteSession, paintLine, score, verdict } from './trace'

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
    paintLine(d, 8, 8, 32, 8, 1.8)
    paintLine(d, 32, 8, 32, 34, 1.8)
    expect(verdict(score(letterMask(), d))).toBe('done')
  })

  it('half the letter is not yet done', () => {
    const d = emptyMask()
    paintLine(d, 8, 8, 32, 8, 1.8)
    expect(verdict(score(letterMask(), d))).toBe('more')
  })

  it('a scribble across the page is caught', () => {
    const d = emptyMask()
    for (let y = 2; y < GRID; y += 6) paintLine(d, 0, y, GRID - 1, y, 2)
    expect(verdict(score(letterMask(), d))).toBe('scribble')
  })

  it('a line just beside the letter still counts, one far from it does not', () => {
    const near = emptyMask()
    paintLine(near, 8, 9, 31, 9, 1.8)
    paintLine(near, 31, 9, 31, 34, 1.8)
    expect(verdict(score(letterMask(), near))).toBe('done')
    const far = emptyMask()
    paintLine(far, 8, 14, 26, 14, 1.8)
    paintLine(far, 26, 14, 26, 34, 1.8)
    expect(verdict(score(letterMask(), far))).not.toBe('done')
  })

  it('colouring the letter in, a big blob over it, is not writing it', () => {
    const blob = emptyMask()
    for (let y = 4; y < 38; y += 2) paintLine(blob, 4, y, 36, y, 1.8)
    expect(verdict(score(letterMask(), blob))).toBe('scribble')
  })

  it('from memory: the same shape, smaller and elsewhere, is fitted onto the letter and counts', () => {
    const small = [[{ x: 2, y: 2 }, { x: 14, y: 2 }, { x: 14, y: 15 }]]
    expect(verdict(score(letterMask(), fitTo(small, letterMask(), 1.8)))).toBe('done')
    // An L the other way round: along the bottom and up the left side.
    const wrongShape = [[{ x: 14, y: 15 }, { x: 2, y: 15 }, { x: 2, y: 2 }]]
    expect(verdict(score(letterMask(), fitTo(wrongShape, letterMask(), 1.8)))).not.toBe('done')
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
