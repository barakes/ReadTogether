import { describe, expect, it } from 'vitest'
import { seeded } from './listenAndPick'
import { READ_ROUNDS, makeReadSession, readSkill } from './readAloud'

describe('read aloud', () => {
  it('6 different words, at least one of three syllables', () => {
    for (let seed = 1; seed < 40; seed++) {
      const words = makeReadSession(seeded(seed))
      expect(words).toHaveLength(READ_ROUNDS)
      expect(new Set(words.map((w) => w.id)).size).toBe(READ_ROUNDS)
      expect(words.some((w) => w.parts.length === 3)).toBe(true)
    }
  })

  it('a word practises reading its number of syllables', () => {
    const words = makeReadSession(seeded(1))
    for (const w of words) expect(readSkill(w)).toBe(`read:${w.parts.length}`)
  })
})
