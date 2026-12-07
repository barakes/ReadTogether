import { describe, expect, it } from 'vitest'
import { MATCH_SETS } from '../content/matching'
import { seeded } from './listenAndPick'
import { makeBoard, matchPairs, nextSet, pairItem } from './matching'

describe('connect', () => {
  it('every set: 5 pairs and an extra, every word pointed (single letters aside), ids the server takes', () => {
    expect(new Set(MATCH_SETS.map((s) => s.id)).size).toBe(MATCH_SETS.length)
    for (const s of MATCH_SETS) {
      expect(s.pairs).toHaveLength(5)
      const texts = [s.title, s.decoy.text, ...s.pairs.flat().map((x) => x.text)]
      for (const w of texts.join(' ').split(/\s+/)) {
        const bare = w.replace(/[.,!?:]/g, '')
        if (bare.length > 1) expect(bare, `${s.id}: ${w}`).toMatch(/[ְ-ׇ]|ו/)
      }
      s.pairs.forEach((p) => expect(pairItem(s, p[0])).toMatch(/^[a-z0-9-]{1,40}$/))
    }
  })

  it('a board: the right number of pairs, each on the second side once, the extra only at level 3', () => {
    for (let seed = 1; seed < 20; seed++)
      for (const level of [1, 2, 3]) {
        const b = makeBoard(MATCH_SETS[0], level, seeded(seed))
        expect(b.left).toHaveLength(matchPairs(level))
        const pairs = b.right.map((r) => r.pair).sort((x, y) => x - y)
        const expected = Array.from({ length: matchPairs(level) }, (_, k) => k)
        expect(pairs).toEqual(level >= 3 ? [-1, ...expected] : expected)
      }
  })

  it('Hanukkah comes first, then the sets not done yet', () => {
    expect(nextSet([]).id).toBe('hanukkah')
    const done = { world: 'match' as const, at: '2026-12-07T10:00:00Z', answers: [{ itemId: 'hanukkah-1', skill: 'match:link', tries: 1 }] }
    expect(nextSet([done]).id).not.toBe('hanukkah')
  })
})
