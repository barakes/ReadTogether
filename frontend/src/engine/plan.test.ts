import { describe, expect, it } from 'vitest'
import { PAIRS } from '../content/twins'
import { SYLLABLES } from '../content/syllables'
import { LISTEN_ROUNDS, seeded, makeSession } from './listenAndPick'
import { share, UNKNOWN_WEIGHT, weightOf } from './plan'
import { makeTwinSession } from './twins'

describe('sharing rounds by weight', () => {
  it('always adds up, and gives each at least the minimum', () => {
    const c = share(8, ['a', 'b', 'c', 'd'], { a: 1.1, b: 0.2, c: 0.2, d: 0.2 }, 1)
    expect(Object.values(c).reduce((x, y) => x + y)).toBe(8)
    expect(c).toEqual({ a: 5, b: 1, c: 1, d: 1 })
  })

  it('equal weights share equally', () => {
    expect(share(8, ['a', 'b', 'c', 'd'], { a: 0.5, b: 0.5, c: 0.5, d: 0.5 }, 1)).toEqual({ a: 2, b: 2, c: 2, d: 2 })
  })

  it('a skill not practised yet counts as not known', () => {
    expect(weightOf({}, 'pair:he-het')).toBe(UNKNOWN_WEIGHT)
    expect(weightOf(undefined, 'pair:he-het')).toBe(UNKNOWN_WEIGHT)
  })
})

const hardDaletResh = { 'pair:dalet-resh': 1.0, 'pair:he-het': 0.25, 'pair:vav-nun': 0.25, 'pair:bet-kaf': 0.25 }

describe('twins with a plan', () => {
  it('asks the hard pair more, every pair at least once, 8 words', () => {
    for (let seed = 1; seed < 30; seed++) {
      const session = makeTwinSession(seeded(seed), hardDaletResh)
      expect(session).toHaveLength(8)
      const per = (id: string) => session.filter((r) => r.word.pair === id).length
      expect(per('dalet-resh')).toBeGreaterThanOrEqual(4)
      for (const p of PAIRS) expect(per(p.id)).toBeGreaterThanOrEqual(1)
    }
  })

  it('the hard pair asks about both its letters', () => {
    const session = makeTwinSession(seeded(3), hardDaletResh)
    const letters = new Set(session.filter((r) => r.word.pair === 'dalet-resh').map((r) => r.word.letter))
    expect(letters.size).toBe(2)
  })
})

describe('listen and pick with a plan', () => {
  it('the hard vowel gets more rounds, the other at least 3', () => {
    for (let seed = 1; seed < 30; seed++) {
      const session = makeSession(SYLLABLES, seeded(seed), { 'vowel:hiriq': 1.0, 'vowel:kamatz': 0.2 })
      expect(session).toHaveLength(LISTEN_ROUNDS)
      const hiriq = session.filter((r) => r.target.vowel === 'hiriq').length
      expect(hiriq).toBeGreaterThan(LISTEN_ROUNDS / 2)
      expect(session.length - hiriq).toBeGreaterThanOrEqual(3)
    }
  })

  it('without a plan, 10 different syllables, 5 of each vowel', () => {
    for (let seed = 1; seed < 30; seed++) {
      const session = makeSession(SYLLABLES, seeded(seed))
      expect(session).toHaveLength(LISTEN_ROUNDS)
      expect(new Set(session.map((r) => r.target.id)).size).toBe(LISTEN_ROUNDS)
      expect(session.filter((r) => r.target.vowel === 'kamatz')).toHaveLength(5)
    }
  })

  it('practices differ from each other', () => {
    const ids = (seed: number) => makeSession(SYLLABLES, seeded(seed)).map((r) => r.target.id).sort().join()
    expect(ids(1)).not.toBe(ids(2))
  })
})
