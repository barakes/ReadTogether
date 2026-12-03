import { BLEND_WORDS, type BlendWord } from '../content/blend'
import type { Random } from './listenAndPick'

export interface BlendRound {
  word: BlendWord
  /** Three pictures to pick from, one of them the word's, in the order shown. */
  pictures: BlendWord[]
}

const shuffle = <T,>(items: T[], random: Random): T[] => {
  const out = [...items]
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    ;[out[i], out[j]] = [out[j], out[i]]
  }
  return out
}

export function makeBlendRound(word: BlendWord, random: Random): BlendRound {
  const others = shuffle(BLEND_WORDS.filter((w) => w.id !== word.id), random).slice(0, 2)
  return { word, pictures: shuffle([word, ...others], random) }
}

/** A practice of 6 words (each round is longer than in the other worlds), none twice. */
export function makeBlendSession(random: Random): BlendRound[] {
  return shuffle(BLEND_WORDS, random).slice(0, 6).map((w) => makeBlendRound(w, random))
}
