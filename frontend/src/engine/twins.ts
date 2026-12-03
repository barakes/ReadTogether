import { PAIRS, WORDS, type Word } from '../content/twins'
import type { Random } from './listenAndPick'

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

/**
 * A practice of 8 words: two from each pair, one with each of its letters, so both letters of a pair
 * are asked about. The order is mixed, so the same pair doesn't come twice in a row too often.
 */
export function makeTwinSession(random: Random): TwinRound[] {
  const chosen: Word[] = []
  for (const pair of PAIRS) {
    for (const letter of pair.letters) {
      const words = WORDS.filter((w) => w.pair === pair.id && w.letter === letter)
      chosen.push(words[Math.floor(random() * words.length)])
    }
  }
  // Mix (Fisher–Yates).
  for (let i = chosen.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    ;[chosen[i], chosen[j]] = [chosen[j], chosen[i]]
  }
  return chosen.map((w) => makeTwinRound(w, random))
}
