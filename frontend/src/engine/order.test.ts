import { describe, expect, it } from 'vitest'
import { SEQUENCES } from '../content/sequences'
import { seeded } from './listenAndPick'
import { check, mixCards, nextSequence } from './order'

describe('put the story in order', () => {
  it('every story: 5 or 6 cards, every word pointed, exactly one right title', () => {
    expect(new Set(SEQUENCES.map((s) => s.id)).size).toBe(SEQUENCES.length)
    for (const s of SEQUENCES) {
      expect(s.cards.length).toBeGreaterThanOrEqual(5)
      expect(s.cards.length).toBeLessThanOrEqual(6)
      expect(s.titles.filter((t) => t.right)).toHaveLength(1)
      const words = [...s.cards.map((c) => c.text), ...s.titles.map((t) => t.text), s.why, ...s.homework].join(' ').split(/\s+/)
      for (const w of words) {
        const bare = w.replace(/[.,!?:"]/g, '')
        if (bare) expect(bare, `${s.id}: ${w}`).toMatch(/[ְ-ׇ]|ו/)
      }
    }
  })

  it('the mixed cards: none already in its place (but the first, when it is given)', () => {
    for (let seed = 1; seed < 40; seed++) {
      const free = mixCards(6, seeded(seed), false)
      expect([...free].sort()).toEqual([0, 1, 2, 3, 4, 5])
      free.forEach((card, place) => expect(card).not.toBe(place))
      const given = mixCards(5, seeded(seed), true)
      expect(given[0]).toBe(0)
      given.slice(1).forEach((card, i) => expect(card).not.toBe(i + 1))
    }
  })

  it('checking keeps the cards in their right place', () => {
    expect(check([0, 2, 1, 3])).toEqual({ right: [0, 3], done: false })
    expect(check([0, 1, 2]).done).toBe(true)
  })

  it('the next story is one done the fewest times', () => {
    const done = (id: string) => ({ world: 'order' as const, at: '2026-12-07T10:00:00Z', answers: [{ itemId: id, skill: 'story:order', tries: 1 }] })
    const sessions = SEQUENCES.slice(1).map((s) => done(s.id))
    expect(nextSequence(sessions, seeded(1)).id).toBe(SEQUENCES[0].id)
  })
})
