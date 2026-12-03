import { BLEND_WORDS, type BlendWord } from '../content/blend'
import type { Random } from './listenAndPick'

// "Read aloud": the child reads a word aloud, the parent says if it was right.
// The words are Blend's (no shva, already split into syllables and recorded), so help can come syllable by syllable.

/** How many words a practice has. */
export const READ_ROUNDS = 6

/** After this many tries the word is read to the child, and the practice moves on. */
export const MAX_TRIES = 3

/** The skill a word practises: reading a word of 2 or 3 syllables. */
export const readSkill = (word: BlendWord) => `read:${word.parts.length}`

/** 6 different words, at least one of three syllables, so there's something to grow into. */
export function makeReadSession(random: Random): BlendWord[] {
  const shuffled = [...BLEND_WORDS]
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    ;[shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]]
  }
  const chosen = shuffled.slice(0, READ_ROUNDS)
  if (!chosen.some((w) => w.parts.length === 3)) chosen[chosen.length - 1] = shuffled.find((w) => w.parts.length === 3)!
  return chosen
}
