import type { Syllable, Vowel } from '../content/syllables'
import { share, type Weights } from './plan'

// "Listen and pick": the child hears a syllable and picks it from three cards.

export interface Round {
  target: Syllable
  /** Three cards, in the order they're shown. */
  options: Syllable[]
}

/** A random number in [0, 1). Passed in, so tests can be repeated exactly. */
export type Random = () => number

const shuffle = <T,>(items: T[], random: Random): T[] => {
  const out = [...items]
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    ;[out[i], out[j]] = [out[j], out[i]]
  }
  return out
}

/**
 * The three cards: the syllable heard; the same letter with the other vowel (so the child must
 * listen to the vowel, not just the letter); and one more syllable of another letter.
 */
export function makeRound(target: Syllable, all: Syllable[], random: Random): Round {
  const sameLetter = all.find((s) => s.letter === target.letter && s.vowel !== target.vowel)
  const others = all.filter((s) => s.letter !== target.letter)
  const third = others[Math.floor(random() * others.length)]
  const options = [target, ...(sameLetter ? [sameLetter] : []), third].slice(0, 3)
  return { target, options: shuffle(options, random) }
}

/** How many rounds a practice has (there are more syllables than that, so practices differ). */
export const LISTEN_ROUNDS = 10

/** How few rounds each vowel gets, however well it's known. */
export const MIN_PER_VOWEL = 3

/**
 * A practice of 10 rounds, split between the vowels: evenly without a plan, by their weights with one
 * (at least 3 each). Within a vowel, every syllable comes before any comes again, in a random order.
 */
export function makeSession(all: Syllable[], random: Random, weights?: Weights): Round[] {
  const vowels = [...new Set(all.map((s) => s.vowel))] as Vowel[]
  const counts = share(LISTEN_ROUNDS, vowels.map((v) => `vowel:${v}`), weights ?? {}, MIN_PER_VOWEL)
  const targets: Syllable[] = []
  for (const v of vowels) {
    const own = all.filter((s) => s.vowel === v)
    let bag: Syllable[] = []
    for (let k = 0; k < counts[`vowel:${v}`]; k++) {
      if (!bag.length) bag = shuffle(own, random)
      targets.push(bag.pop()!)
    }
  }
  return shuffle(targets, random).map((target) => makeRound(target, all, random))
}

/** A random function that always gives the same numbers for the same seed (for tests). */
export function seeded(seed: number): Random {
  let state = seed >>> 0
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0
    return state / 2 ** 32
  }
}
