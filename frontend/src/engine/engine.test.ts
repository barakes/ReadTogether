import { describe, expect, it } from 'vitest'
import { SYLLABLES } from '../content/syllables'
import { makeRound, makeSession, seeded } from './listenAndPick'

describe('the syllables', () => {
  it('each has its letter and one vowel mark', () => {
    for (const s of SYLLABLES) {
      expect(s.text.startsWith(s.letter)).toBe(true)
      const vowels = [...s.text].filter((c) => c === 'ָ' || c === 'ִ')
      expect(vowels.length).toBe(1)
    }
    expect(new Set(SYLLABLES.map((s) => s.id)).size).toBe(SYLLABLES.length)
  })
})

describe('a round', () => {
  it('has three different cards, and the one heard is among them', () => {
    for (let seed = 1; seed < 50; seed++) {
      for (const target of SYLLABLES) {
        const round = makeRound(target, SYLLABLES, seeded(seed))
        expect(round.options).toHaveLength(3)
        expect(new Set(round.options.map((o) => o.id)).size).toBe(3)
        expect(round.options).toContain(target)
      }
    }
  })

  it('always has the same letter with the other vowel, so the child listens to the vowel', () => {
    for (const target of SYLLABLES) {
      const round = makeRound(target, SYLLABLES, seeded(7))
      expect(round.options.some((o) => o.letter === target.letter && o.vowel !== target.vowel)).toBe(true)
    }
  })

  it('does not always put the right card in the same place', () => {
    const random = seeded(3)
    const places = new Set(SYLLABLES.map((t) => makeRound(t, SYLLABLES, random).options.indexOf(t)))
    expect(places.size).toBeGreaterThan(1)
  })
})

describe('a practice', () => {
  it('asks 10 syllables, none twice', () => {
    const session = makeSession(SYLLABLES, seeded(42))
    expect(session).toHaveLength(10)
    expect(new Set(session.map((r) => r.target.id)).size).toBe(10)
  })
})
