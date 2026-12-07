import type { WorldId } from '../themes/themes'

// What the child practised, kept on this device (until the server, in week 3).
// Only exercises and tries: no name, no voice, nothing about the child.

export interface Answer {
  /** What was asked: a syllable or a word. */
  itemId: string
  /** The skill it practises (content/skills.ts). */
  skill: string
  /** 1 = right the first time. */
  tries: number
}

export interface Session {
  world: WorldId
  /** When it ended (ISO time). */
  at: string
  answers: Answer[]
  /** The sticker it earned, as it looked then (each friend has its own). */
  sticker?: string
  /** Which of the account's children practised (none without an account). */
  child?: number
}

const KEY = 'readtogether.sessions'
const KEEP = 200

export function loadSessions(): Session[] {
  try {
    const data = JSON.parse(localStorage.getItem(KEY) ?? '[]')
    return Array.isArray(data) ? data : []
  } catch {
    return []
  }
}

export function saveSession(session: Session): void {
  try {
    localStorage.setItem(KEY, JSON.stringify([...loadSessions(), session].slice(-KEEP)))
  } catch {
    // Storage blocked or full: the practice still works, it just isn't remembered.
  }
}

export interface SkillStats {
  skill: string
  asked: number
  firstTry: number
}

/**
 * For each skill practised since `from`: how many times it was asked, and how many of those were right first time.
 * Skills practised more come first.
 */
export function skillStats(sessions: Session[], from: Date): SkillStats[] {
  const bySkill = new Map<string, SkillStats>()
  for (const session of sessions) {
    if (new Date(session.at) < from) continue
    for (const a of session.answers) {
      const s = bySkill.get(a.skill) ?? { skill: a.skill, asked: 0, firstTry: 0 }
      s.asked++
      if (a.tries === 1) s.firstTry++
      bySkill.set(a.skill, s)
    }
  }
  return [...bySkill.values()].sort((a, b) => b.asked - a.asked)
}

/**
 * What's still hard: asked at least 3 times, and right first time less than 70% of the time.
 * The hardest first; at most `limit`.
 */
export function stillHard(stats: SkillStats[], limit = 2): SkillStats[] {
  return stats
    .filter((s) => s.asked >= 3 && s.firstTry / s.asked < 0.7)
    .sort((a, b) => a.firstTry / a.asked - b.firstTry / b.asked)
    .slice(0, limit)
}

/** How many practices since `from`, in each world. */
export function practicesBy(sessions: Session[], from: Date): Record<WorldId, number> {
  const count: Record<WorldId, number> = { listen: 0, twins: 0, blend: 0, read: 0, story: 0, write: 0, spell: 0, order: 0, match: 0 }
  for (const s of sessions) if (new Date(s.at) >= from) count[s.world]++
  return count
}

/** A page of the sticker album. */
export const ALBUM_PAGE = 12

/** The stickers a child earned on this device, oldest first. Without an account: the practices kept without a child. */
export function stickersOf(sessions: Session[], child: number | null): string[] {
  return sessions.filter((s) => s.sticker && (s.child ?? null) === child).map((s) => s.sticker!)
}

/** Room for every sticker, and a few empty places for the next ones: always some of the page left to fill. */
export function albumSlots(count: number): number {
  return (Math.floor(count / ALBUM_PAGE) + 1) * ALBUM_PAGE
}

/** The practices of one child on this device (without an account: those kept without a child). */
export const sessionsOf = (sessions: Session[], child: number | null) =>
  sessions.filter((s) => (s.child ?? null) === child)
