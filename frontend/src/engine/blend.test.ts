import { describe, expect, it } from 'vitest'
import { BLEND_WORDS } from '../content/blend'
import { makeBlendSession } from './blend'
import { seeded } from './listenAndPick'

describe('the words', () => {
  it('the cards, put together, are exactly the word', () => {
    for (const w of BLEND_WORDS) expect(w.parts.map((p) => p.text).join(''), w.id).toBe(w.text)
  })

  it('two or three cards, every one with a vowel to hear, and no shva', () => {
    for (const w of BLEND_WORDS) {
      expect(w.parts.length).toBeGreaterThanOrEqual(2)
      expect(w.parts.length).toBeLessThanOrEqual(3)
      expect(w.text).not.toContain('ְ')
      for (const p of w.parts) expect(p.text, `${w.id}: ${p.text}`).toMatch(/[ֱ-ֻ]|ו/)
    }
  })

  it('every word has its own id and picture', () => {
    expect(new Set(BLEND_WORDS.map((w) => w.id)).size).toBe(BLEND_WORDS.length)
    expect(new Set(BLEND_WORDS.map((w) => w.picture)).size).toBe(BLEND_WORDS.length)
  })
})

describe('a practice', () => {
  it('6 different words, each with three different pictures, its own among them', () => {
    for (let seed = 1; seed < 30; seed++) {
      const session = makeBlendSession(seeded(seed))
      expect(session).toHaveLength(6)
      expect(new Set(session.map((r) => r.word.id)).size).toBe(6)
      for (const r of session) {
        expect(r.pictures).toHaveLength(3)
        expect(new Set(r.pictures.map((p) => p.id)).size).toBe(3)
        expect(r.pictures).toContain(r.word)
      }
    }
  })
})
