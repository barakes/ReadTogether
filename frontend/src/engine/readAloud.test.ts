import { describe, expect, it } from 'vitest'
import { BLEND_WORDS, LONG_WORDS } from '../content/blend'
import { READ_SENTENCES } from '../content/sentences'
import { seeded } from './listenAndPick'
import { READ_ROUNDS, makeReadItems, makeReadSession, plainOf, readSkill } from './readAloud'

const NIQQUD = /[ְ-ׇ]/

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

  it('every level: 6 different things to read, each with pieces to help and a sound for the whole', () => {
    for (let level = 1; level <= 4; level++) {
      for (let seed = 1; seed < 20; seed++) {
        const items = makeReadItems(seeded(seed), level)
        expect(items, `level ${level}`).toHaveLength(READ_ROUNDS)
        expect(new Set(items.map((i) => i.id)).size).toBe(READ_ROUNDS)
        for (const i of items) {
          expect(i.pieces.length).toBeGreaterThanOrEqual(2)
          expect(i.id).toMatch(/^[a-z0-9-]{1,40}$/) // as the server takes it
          for (const p of i.pieces) expect(p.text).toMatch(NIQQUD) // help always has niqqud
        }
      }
    }
  })

  it('level 2: long words, at least one of four syllables', () => {
    const items = makeReadItems(seeded(3), 2)
    const long = new Set(LONG_WORDS.map((w) => w.id))
    for (const i of items) expect(long.has(i.id)).toBe(true)
    expect(items.some((i) => i.pieces.length === 4)).toBe(true)
  })

  it('level 3: sentences, helped word by word', () => {
    for (const i of makeReadItems(seeded(4), 3)) {
      expect(i.skill).toBe('read:sentence')
      expect(i.pieces.map((p) => p.text).join(' ')).toBe(i.shown)
      expect(i.whole.file).toMatch(/^t-read-\d+$/)
    }
  })

  it('level 4: no niqqud at all, and the help brings it back', () => {
    for (const i of makeReadItems(seeded(5), 4)) {
      expect(i.shown).not.toMatch(NIQQUD)
      expect(i.skill).toBe('read:plain')
    }
  })

  it('a word without niqqud keeps every letter, and adds only the ones plain spelling adds', () => {
    for (const w of [...BLEND_WORDS, ...LONG_WORDS]) {
      const letters = [...w.text.replace(NIQQUD, '').replace(/[ְ-ׇ]/g, '')]
      const plain = [...plainOf(w)]
      let k = 0
      for (const ch of plain) if (ch === letters[k]) k++
      expect(k, `${w.id}: ${plainOf(w)}`).toBe(letters.length)
      expect(plain.every((ch) => letters.includes(ch) || 'וי'.includes(ch)), w.id).toBe(true)
    }
  })
})

describe('the sentences', () => {
  it('two or three words, every word with niqqud, each sentence with its own picture', () => {
    for (const s of READ_SENTENCES.sentences) {
      const words = s.text.split(' ')
      expect(words.length).toBeGreaterThanOrEqual(2)
      expect(words.length).toBeLessThanOrEqual(3)
      for (const w of words) expect(w, s.text).toMatch(NIQQUD)
    }
    const pictures = READ_SENTENCES.sentences.map((s) => s.picture)
    expect(new Set(pictures).size).toBe(pictures.length)
  })
})
