import { describe, expect, it } from 'vitest'
import { BLEND_WORDS, LONG_WORDS } from '../content/blend'
import { SPELL_WORDS } from '../content/spelling'
import { WORDS } from '../content/twins'
import { blendHearsWord, makeBlendSession } from './blend'
import { seeded } from './listenAndPick'

describe('the words', () => {
  it('the cards, put together, are exactly the word', () => {
    for (const w of [...BLEND_WORDS, ...LONG_WORDS]) expect(w.parts.map((p) => p.text).join(''), w.id).toBe(w.text)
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
    const all = [...BLEND_WORDS, ...LONG_WORDS]
    expect(new Set(all.map((w) => w.id)).size).toBe(all.length)
    expect(new Set(all.map((w) => w.picture)).size).toBe(all.length)
  })

  it('the long words: two to four cards, each with a vowel to hear, and most with a shva', () => {
    for (const w of LONG_WORDS) {
      expect(w.parts.length).toBeGreaterThanOrEqual(2)
      expect(w.parts.length).toBeLessThanOrEqual(4)
      for (const p of w.parts) expect(p.text, `${w.id}: ${p.text}`).toMatch(/[ֱ-ֻ]|ו/)
      // A closed syllable is given to the voice without its shva (but a final ך is always written with one).
      for (const p of w.parts) expect(p.say.replace('ךְ', 'ך'), `${w.id}: ${p.say}`).not.toContain('ְ')
    }
    expect(LONG_WORDS.filter((w) => w.text.includes('ְ')).length).toBeGreaterThan(LONG_WORDS.length / 2)
    expect(LONG_WORDS.some((w) => w.parts.length === 4)).toBe(true)
  })

  it('a word in several worlds is the same word in all of them (one audio file)', () => {
    const all = [...BLEND_WORDS, ...LONG_WORDS, ...WORDS, ...SPELL_WORDS]
    for (const w of all) {
      const same = all.filter((o) => o.id === w.id)
      for (const o of same) expect(o.text, w.id).toBe(w.text)
    }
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

describe('the levels', () => {
  it('level 2 never says the word whole before the picture; levels 1 and 3 do', () => {
    expect(blendHearsWord(1)).toBe(true)
    expect(blendHearsWord(2)).toBe(false)
    expect(blendHearsWord(3)).toBe(true)
  })

  it('level 3 is long words, with long words as the other pictures too', () => {
    const ids = new Set(LONG_WORDS.map((w) => w.id))
    for (let seed = 1; seed < 20; seed++) {
      for (const r of makeBlendSession(seeded(seed), 3)) {
        expect(ids.has(r.word.id)).toBe(true)
        for (const p of r.pictures) expect(ids.has(p.id)).toBe(true)
      }
    }
  })
})
