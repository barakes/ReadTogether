import { describe, expect, it } from 'vitest'
import { BLEND_WORDS } from '../content/blend'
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

  it('every letter has four words, each with its own picture', () => {
    for (const p of PAIRS) for (const l of p.letters) expect(WORDS.filter((w) => w.letter === l), l).toHaveLength(4)
    expect(new Set(WORDS.map((w) => w.picture)).size).toBe(WORDS.length)
  })

  it('a word used in two worlds is the same word in both (they share one audio file)', () => {
    for (const w of WORDS) {
      const other = BLEND_WORDS.find((b) => b.id === w.id)
      if (other) expect(other.text, w.id).toBe(w.text)
    }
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

describe('twins: levels', () => {
  it('level 1: the two letters of the pair; from level 2: every look-alike, always with the right one', async () => {
    const { makeTwinSession, LOOK_ALIKE } = await import('./twins')
    const { seeded } = await import('./listenAndPick')
    for (const r of makeTwinSession(seeded(2), undefined, 1)) expect(r.options).toHaveLength(2)
    for (const r of makeTwinSession(seeded(2), undefined, 2)) {
      expect([...r.options].sort()).toEqual([...LOOK_ALIKE[r.word.pair]].sort())
      expect(r.options).toContain(r.word.letter)
    }
  })
})
