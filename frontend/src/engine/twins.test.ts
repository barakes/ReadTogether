import { describe, expect, it } from 'vitest'
import { PAIRS, WORDS, blankIndex, letters } from '../content/twins'
import { seeded } from './listenAndPick'
import { makeTwinSession } from './twins'

describe('the words', () => {
  it('a letter keeps its niqqud', () => {
    expect(letters('דָּג')).toEqual(['דָּ', 'ג'])
    expect(letters('בָּנָנָה')).toEqual(['בָּ', 'נָ', 'נָ', 'ה'])
  })

  it('every word has its missing letter, and the letter is one of its pair', () => {
    for (const w of WORDS) {
      expect(blankIndex(w), w.id).toBeGreaterThanOrEqual(0)
      expect(PAIRS.find((p) => p.id === w.pair)!.letters).toContain(w.letter)
    }
    expect(new Set(WORDS.map((w) => w.id)).size).toBe(WORDS.length)
  })

  it('the letter left out is the one the word asks about', () => {
    for (const w of WORDS) expect(letters(w.text)[blankIndex(w)][0]).toBe(w.letter)
  })

  it('the missing letter is found in the right place', () => {
    const banana = WORDS.find((w) => w.id === 'banana')!
    expect(blankIndex(banana)).toBe(3) // the last letter, ה
  })
})

describe('a practice', () => {
  it('asks 8 words: from each pair, one with each letter', () => {
    for (let seed = 1; seed < 20; seed++) {
      const session = makeTwinSession(seeded(seed))
      expect(session).toHaveLength(8)
      for (const pair of PAIRS) {
        const asked = session.filter((r) => r.word.pair === pair.id).map((r) => r.word.letter).sort()
        expect(asked).toEqual([...pair.letters].sort())
      }
      for (const r of session) expect([...r.options].sort()).toEqual([...PAIRS.find((p) => p.id === r.word.pair)!.letters].sort())
    }
  })
})
