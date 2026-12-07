import { BLEND_WORDS, LONG_WORDS, partFile, type BlendWord } from '../content/blend'
import { READ_SENTENCES } from '../content/sentences'
import { sentenceFile, spokenSentence, spokenWord, storyWordFile, wordsOf } from '../content/stories'
import type { Random } from './listenAndPick'

// "Read aloud": the child reads a word (or a sentence) aloud, the parent says if it was right.
// Level 1: words of 2-3 syllables without shva (Blend's: already split and recorded, so help comes syllable by syllable).
// Level 2: longer words, most with a shva. Level 3: short sentences; help comes word by word.
// Level 4: words without niqqud, as in third grade's books; the help brings the niqqud back.

/** How many words a practice has. */
export const READ_ROUNDS = 6

/** After this many tries the word is read to the child, and the practice moves on. */
export const MAX_TRIES = 3

/** A sound: its file in public/audio, and what the browser's voice says if the file isn't there. */
export interface Sound {
  file: string
  say: string
}

/** One thing to read: what's shown, and its pieces (syllables, or a sentence's words) for help. */
export interface ReadItem {
  id: string
  /** As shown first: with niqqud, or without it at level 4. */
  shown: string
  picture: string
  /** Shown one by one when help is needed, always with niqqud. */
  pieces: { text: string; sound: Sound }[]
  whole: Sound
  skill: string
}

/** The skill a word practises: reading a word of 2 or 3 syllables. */
export const readSkill = (word: BlendWord) => `read:${word.parts.length}`

/** The word without niqqud: as given, or its letters alone. */
export const plainOf = (word: BlendWord) => word.plain ?? word.text.replace(/[֑-ׇ]/g, '')

export function wordItem(word: BlendWord, plain = false): ReadItem {
  return {
    id: word.id,
    shown: plain ? plainOf(word) : word.text,
    picture: word.picture,
    pieces: word.parts.map((p, i) => ({ text: p.text, sound: { file: partFile(word, i), say: p.say } })),
    whole: { file: `w-${word.id}`, say: word.say ?? word.text },
    skill: plain ? 'read:plain' : readSkill(word),
  }
}

export function sentenceItem(index: number): ReadItem {
  const sentence = READ_SENTENCES.sentences[index]
  return {
    id: `sentence-${index + 1}`,
    shown: sentence.text,
    picture: sentence.picture,
    pieces: wordsOf(sentence).map((w) => ({ text: w, sound: { file: storyWordFile(w), say: spokenWord(w) } })),
    whole: { file: sentenceFile(READ_SENTENCES, index), say: spokenSentence(sentence) },
    skill: 'read:sentence',
  }
}

const shuffle = <T,>(items: T[], random: Random): T[] => {
  const out = [...items]
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    ;[out[i], out[j]] = [out[j], out[i]]
  }
  return out
}

/** 6 different words, with at least one of `longest` syllables, so there's something to grow into. */
function pick(words: BlendWord[], random: Random, longest: number): BlendWord[] {
  const shuffled = shuffle(words, random)
  const chosen = shuffled.slice(0, READ_ROUNDS)
  if (!chosen.some((w) => w.parts.length === longest)) chosen[chosen.length - 1] = shuffled.find((w) => w.parts.length === longest)!
  return chosen
}

/** Level 1's words: 6 different, at least one of three syllables. */
export const makeReadSession = (random: Random): BlendWord[] => pick(BLEND_WORDS, random, 3)

export function makeReadItems(random: Random, level = 1): ReadItem[] {
  if (level === 2) return pick(LONG_WORDS, random, 4).map((w) => wordItem(w))
  if (level === 3)
    return shuffle(READ_SENTENCES.sentences.map((_, i) => i), random)
      .slice(0, READ_ROUNDS)
      .map(sentenceItem)
  if (level >= 4) {
    // Half short words, half long ones.
    const words = [...shuffle(BLEND_WORDS, random).slice(0, 3), ...shuffle(LONG_WORDS, random).slice(0, 3)]
    return shuffle(words, random).map((w) => wordItem(w, true))
  }
  return makeReadSession(random).map((w) => wordItem(w))
}
