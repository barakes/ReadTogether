import { BLEND_WORDS, LONG_WORDS, type BlendWord } from '../content/blend'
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

export function makeBlendRound(word: BlendWord, random: Random, from: BlendWord[] = BLEND_WORDS): BlendRound {
  const others = shuffle(from.filter((w) => w.id !== word.id), random).slice(0, 2)
  return { word, pictures: shuffle([word, ...others], random) }
}

/** Blend's levels: 1 as it was; 2 the whole word isn't said, the child joins the syllables alone; 3 longer words. */
export const blendHearsWord = (level: number) => level !== 2
export const blendWords = (level: number) => (level >= 3 ? LONG_WORDS : BLEND_WORDS)

/** A practice of 6 words (each round is longer than in the other worlds), none twice. */
export function makeBlendSession(random: Random, level = 1): BlendRound[] {
  const words = blendWords(level)
  return shuffle(words, random).slice(0, 6).map((w) => makeBlendRound(w, random, words))
}
