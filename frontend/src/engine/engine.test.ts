import { describe, expect, it } from 'vitest'
import { ALL_VOWELS, EVERY_SYLLABLE, SOUND_ALIKE, SYLLABLES, pairOf } from '../content/syllables'
import { listenSkill, makeRound, makeSession, seeded } from './listenAndPick'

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

describe('level 2: every vowel', () => {
  it('has four different cards: the one heard, its letter with two other vowels, and another letter', () => {
    for (let seed = 1; seed < 20; seed++) {
      for (const round of makeSession(SYLLABLES, seeded(seed), undefined, 2)) {
        const { target, options } = round
        expect(options).toHaveLength(4)
        expect(new Set(options.map((o) => o.id)).size).toBe(4)
        expect(options).toContain(target)
        expect(options.filter((o) => o.letter === target.letter)).toHaveLength(3)
        expect(new Set(options.map((o) => o.vowel)).size).toBeGreaterThanOrEqual(3)
      }
    }
  })

  it('practises all five vowels', () => {
    const session = makeSession(SYLLABLES, seeded(5), undefined, 2)
    expect(new Set(session.map((r) => r.target.vowel)).size).toBe(5)
    expect(session).toHaveLength(10)
  })

  it('writes holam and shuruk with a vav, as in first books', () => {
    expect(ALL_VOWELS.find((s) => s.id === 'mo')!.text).toBe('מוֹ')
    expect(ALL_VOWELS.find((s) => s.id === 'mu')!.text).toBe('מוּ')
    expect(ALL_VOWELS.find((s) => s.id === 'me')!.say).toBe('מֶה')
  })
})

describe('level 3: letters that sound alike', () => {
  it('always shows the letter that sounds alike, with the same vowel', () => {
    for (let seed = 1; seed < 20; seed++) {
      for (const { target, options } of makeSession(SYLLABLES, seeded(seed), undefined, 3)) {
        expect(options).toHaveLength(3)
        expect(new Set(options.map((o) => o.id)).size).toBe(3)
        const partner = pairOf(target.letter)!.letters.find((l) => l !== target.letter)
        expect(options.some((o) => o.letter === partner && o.vowel === target.vowel)).toBe(true)
      }
    }
  })

  it('reports the pair as the skill, and gives the hard pair more rounds', () => {
    const target = SOUND_ALIKE.find((s) => s.id === 'ga')!
    expect(listenSkill(target, 3)).toBe('sound:g-k')
    const session = makeSession(SYLLABLES, seeded(9), { 'sound:z-s': 1.2, 'sound:b-p': 0.2, 'sound:d-t': 0.2, 'sound:g-k': 0.2 }, 3)
    const zs = session.filter((r) => listenSkill(r.target, 3) === 'sound:z-s').length
    expect(zs).toBeGreaterThanOrEqual(4)
  })
})

describe('every syllable', () => {
  it('has its own file name, and the first level keeps its old ones', () => {
    expect(new Set(EVERY_SYLLABLE.map((s) => s.id)).size).toBe(EVERY_SYLLABLE.length)
    expect(SYLLABLES.map((s) => s.id).join()).toBe('ma,mi,la,li,ba,bi,sha,shi,ra,ri,na,ni,sa,si,ta,ti,da,di,pa,pi')
  })
})
