import { MATCH_SETS, type Item, type MatchSet } from '../content/matching'
import type { Random } from './listenAndPick'
import type { Session } from './progress'

export const MATCH_SKILL = 'match:link'

/** What each level has: how many pairs, pictures or not, and one extra that goes with nothing. */
export const matchPairs = (level: number) => (level <= 1 ? 3 : 5)
export const matchShowsPictures = (level: number) => level < 2
export const matchHasDecoy = (level: number) => level >= 3

export interface Board {
  set: MatchSet
  /** The first side, in order: pair n's first item. */
  left: Item[]
  /** The second side, mixed: each says which pair it belongs to (-1 for the extra one). */
  right: { item: Item; pair: number }[]
}

function shuffle<T>(items: T[], random: Random): T[] {
  const out = [...items]
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    ;[out[i], out[j]] = [out[j], out[i]]
  }
  return out
}

/** The next set: the one done the fewest times, and among those the first (חנוכה first). */
export function nextSet(sessions: Session[]): MatchSet {
  const times = (s: MatchSet) => sessions.filter((x) => x.world === 'match' && x.answers.some((a) => a.itemId.startsWith(`${s.id}-`))).length
  return [...MATCH_SETS].sort((a, b) => times(a) - times(b))[0]
}

export function makeBoard(set: MatchSet, level: number, random: Random): Board {
  const pairs = shuffle(set.pairs.map((p, n) => ({ p, n })), random).slice(0, matchPairs(level))
  const right = pairs.map(({ p }, k) => ({ item: p[1], pair: k }))
  if (matchHasDecoy(level)) right.push({ item: set.decoy, pair: -1 })
  // The second side mixed, so that no pair is straight across (a line to the one opposite would be a guess).
  let mixed = shuffle(right, random)
  for (let tries = 0; tries < 20 && mixed.some((r, k) => r.pair === k); tries++) mixed = shuffle(right, random)
  return { set, left: pairs.map(({ p }) => p[0]), right: mixed }
}

export const pairItem = (set: MatchSet, left: Item) => `${set.id}-${set.pairs.findIndex((p) => p[0] === left) + 1}`
