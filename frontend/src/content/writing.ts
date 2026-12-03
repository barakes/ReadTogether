// With .ts, so the audio script (run by Node directly) can load this file too.
import { PAIRS, WORDS, type Word } from './twins.ts'

// "Writing": tracing a letter with a finger. The letters are the look-alike pairs of "Twins" (ד/ר, ה/ח, ו/ן, ב/כ):
// drawing the small difference (the corner of ד, the gap in ה) helps the hand and the eye tell them apart.

export interface TraceLetter {
  /** Also the audio file of its name: public/audio/l-<id>.mp3 */
  id: string
  letter: string
  /** Its name, with niqqud, as the voice says it. */
  name: string
  pair: string
}

export const TRACE_LETTERS: TraceLetter[] = [
  { id: 'dalet', letter: 'ד', name: 'דָּלֶת', pair: 'dalet-resh' },
  { id: 'resh', letter: 'ר', name: 'רֵישׁ', pair: 'dalet-resh' },
  { id: 'he', letter: 'ה', name: 'הֵא', pair: 'he-het' },
  { id: 'het', letter: 'ח', name: 'חֵית', pair: 'he-het' },
  { id: 'vav', letter: 'ו', name: 'וָו', pair: 'vav-nun' },
  { id: 'nun-sofit', letter: 'ן', name: 'נוּן סוֹפִית', pair: 'vav-nun' },
  { id: 'bet', letter: 'ב', name: 'בֵּית', pair: 'bet-kaf' },
  { id: 'kaf', letter: 'כ', name: 'כַּף', pair: 'bet-kaf' },
]

export const letterFile = (l: TraceLetter) => `l-${l.id}`

/** A word with the letter, from "Twins", shown with its picture once the letter is drawn. */
export const exampleWords = (l: TraceLetter): Word[] => WORDS.filter((w) => w.letter === l.letter)

/** Every pair has both its letters here. */
export const allPairsCovered = () => PAIRS.every((p) => p.letters.every((x) => TRACE_LETTERS.some((l) => l.letter === x)))
