import { beforeEach, describe, expect, it } from 'vitest'
import { type Session, albumSlots, loadSessions, sessionsOf, stickersOf, practicesBy, saveSession, skillStats, stillHard } from './progress'

const session = (world: Session['world'], at: string, answers: [string, number][]): Session => ({
  world,
  at,
  answers: answers.map(([skill, tries], i) => ({ itemId: `i${i}`, skill, tries })),
})

const WEEK_AGO = new Date('2026-12-01T00:00:00Z')

describe('what was practised', () => {
  const sessions = [
    session('twins', '2026-11-20T10:00:00Z', [['pair:dalet-resh', 3]]), // before the week: not counted
    session('twins', '2026-12-02T10:00:00Z', [['pair:dalet-resh', 2], ['pair:dalet-resh', 1], ['pair:he-het', 1]]),
    session('twins', '2026-12-03T10:00:00Z', [['pair:dalet-resh', 2], ['pair:he-het', 1], ['pair:he-het', 1]]),
    session('listen', '2026-12-03T11:00:00Z', [['vowel:kamatz', 1]]),
  ]

  it('counts each skill since a date: asked, and right the first time', () => {
    expect(skillStats(sessions, WEEK_AGO)).toEqual([
      { skill: 'pair:dalet-resh', asked: 3, firstTry: 1 },
      { skill: 'pair:he-het', asked: 3, firstTry: 3 },
      { skill: 'vowel:kamatz', asked: 1, firstTry: 1 },
    ])
  })

  it('what is still hard: only skills asked enough, below 70%', () => {
    expect(stillHard(skillStats(sessions, WEEK_AGO)).map((s) => s.skill)).toEqual(['pair:dalet-resh'])
  })

  it('practices per world', () => {
    expect(practicesBy(sessions, WEEK_AGO)).toEqual({ listen: 1, twins: 2, blend: 0, read: 0, story: 0, write: 0, spell: 0, order: 0, match: 0 })
  })
})

describe('kept on the device', () => {
  beforeEach(() => {
    const store = new Map<string, string>()
    globalThis.localStorage = {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => void store.set(k, v),
    } as Storage
  })

  it('saves and loads', () => {
    saveSession(session('blend', '2026-12-03T10:00:00Z', [['blend:2', 1]]))
    expect(loadSessions()).toHaveLength(1)
  })

  it('works without storage at all (a blocked browser)', () => {
    globalThis.localStorage = {
      getItem: () => {
        throw new Error('blocked')
      },
      setItem: () => {
        throw new Error('blocked')
      },
    } as unknown as Storage
    expect(() => saveSession(session('blend', '2026-12-03T10:00:00Z', []))).not.toThrow()
    expect(loadSessions()).toEqual([])
  })
})

describe('the sticker album', () => {
  const s = (sticker: string, child?: number): Session => ({ world: 'twins', at: '2026-12-03T10:00:00Z', answers: [], sticker, child })

  it("shows each child's own stickers, in the order they were earned", () => {
    const sessions = [s('🦊'), s('🐢', 1), s('🦔'), s('🚀', 2), { world: 'listen', at: '2026-12-01T10:00:00Z', answers: [] } as Session]
    expect(stickersOf(sessions, null)).toEqual(['🦊', '🦔'])
    expect(stickersOf(sessions, 1)).toEqual(['🐢'])
  })

  it('always leaves empty places to fill', () => {
    expect(albumSlots(0)).toBe(12)
    expect(albumSlots(11)).toBe(12)
    expect(albumSlots(12)).toBe(24)
  })
})

describe("one child's practices", () => {
  it('keeps each child apart, and the ones without an account apart from both', () => {
    const s = (child?: number): Session => ({ world: 'twins', at: '2026-12-03T10:00:00Z', answers: [], child })
    const all = [s(), s(1), s(2), s(1)]
    expect(sessionsOf(all, 1)).toHaveLength(2)
    expect(sessionsOf(all, null)).toHaveLength(1)
  })
})
