import { PAIRS, WORDS, type Word } from '../content/twins'
import type { Random } from './listenAndPick'
import { share, type Weights } from './plan'

// "Twins": the child sees a picture and a word with one letter missing, hears the word,
// and picks the missing letter out of two that look alike.

export interface TwinRound {
  word: Word
  /** The two look-alike letters, in the order shown. */
  options: [string, string]
}

const pairOf = (word: Word) => PAIRS.find((p) => p.id === word.pair)!

export function makeTwinRound(word: Word, random: Random): TwinRound {
  const [a, b] = pairOf(word).letters
  return { word, options: random() < 0.5 ? [a, b] : [b, a] }
}

/** How many words a practice asks. */
export const TWIN_ROUNDS = 8

/**
 * A practice of 8 words. Without a plan: two from each pair, one with each of its letters.
 * With a plan: a hard pair gets more words, every pair at least one, and a pair's words alternate
 * between its two letters (so both are asked about). The same word comes again only once all
 * the pair's words for that letter were used. The order is mixed.
 */
export function makeTwinSession(random: Random, weights?: Weights): TwinRound[] {
  const counts = weights
    ? share(TWIN_ROUNDS, PAIRS.map((p) => `pair:${p.id}`), weights, 1)
    : Object.fromEntries(PAIRS.map((p) => [`pair:${p.id}`, 2]))
  const chosen: Word[] = []
  for (const pair of PAIRS) {
    const n = counts[`pair:${pair.id}`]
    // Each pair starts with a random one of its letters, so a pair asked once isn't always the same letter.
    const first = random() < 0.5 ? 0 : 1
    const left: Record<string, Word[]> = {}
    for (let k = 0; k < n; k++) {
      const letter = pair.letters[(first + k) % 2]
      if (!left[letter]?.length) left[letter] = WORDS.filter((w) => w.pair === pair.id && w.letter === letter)
      const words = left[letter]
      chosen.push(words.splice(Math.floor(random() * words.length), 1)[0])
    }
  }
  // Mix (Fisher–Yates).
  for (let i = chosen.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    ;[chosen[i], chosen[j]] = [chosen[j], chosen[i]]
  }
  return chosen.map((w) => makeTwinRound(w, random))
}
