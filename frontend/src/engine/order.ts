import { SEQUENCES, type SequenceStory } from '../content/sequences'
import type { Random } from './listenAndPick'
import type { Session } from './progress'

export const ORDER_SKILL = 'story:order'
export const RETELL_SKILL = 'story:retell'
export const TITLE_SKILL = 'story:title'

/** What each level shows. Level 1: the first card is already in place. Level 3: no pictures. */
export const firstCardGiven = (level: number) => level < 2
export const orderShowsPictures = (level: number) => level < 3

/** The next story: the one done the fewest times. */
export function nextSequence(sessions: Session[], random: Random): SequenceStory {
  const times = (s: SequenceStory) =>
    sessions.filter((x) => x.world === 'order' && x.answers.some((a) => a.itemId === s.id)).length
  const fewest = Math.min(...SEQUENCES.map(times))
  const candidates = SEQUENCES.filter((s) => times(s) === fewest)
  return candidates[Math.floor(random() * candidates.length)]
}

/** The cards' places (0 = first), mixed so that no card is already where it belongs (except a given first one). */
export function mixCards(count: number, random: Random, keepFirst: boolean): number[] {
  const start = keepFirst ? 1 : 0
  for (;;) {
    const rest = Array.from({ length: count - start }, (_, i) => i + start)
    for (let i = rest.length - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1))
      ;[rest[i], rest[j]] = [rest[j], rest[i]]
    }
    const order = keepFirst ? [0, ...rest] : rest
    if (order.every((card, place) => (keepFirst && place === 0) || card !== place)) return order
  }
}

/**
 * Checking the child's order: `picked[n]` is the card they put n-th.
 * The cards in their right place stay; the others go back, to be placed again.
 */
export function check(picked: number[]): { right: number[]; done: boolean } {
  const right = picked.filter((card, place) => card === place)
  return { right, done: right.length === picked.length }
}
