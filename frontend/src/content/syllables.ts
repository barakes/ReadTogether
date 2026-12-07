// The syllables of "listen and pick", by level.
// Level 1: ten letters, each with kamatz (a) and hiriq (i): two vowels that sound very different, a good start.
// Level 2: the same letters with every vowel: also holam (o), shuruk (u) and segol (e).
// Level 3: letters that sound alike (ב/פ, ד/ת, ג/ק, ז/ס), the same vowel on both: the child listens to the letter.

export type Vowel = 'kamatz' | 'hiriq' | 'holam' | 'shuruk' | 'segol'

export interface Syllable {
  /** Also the audio file's name: public/audio/<id>.mp3 */
  id: string
  /** As the child sees it, with niqqud. */
  text: string
  letter: string
  vowel: Vowel
  /**
   * What the voice is given: an open syllable reads more exactly with its vowel letter (מִי rather than מִ).
   */
  say: string
}

const DAGESH = 'ּ'
const SHIN_DOT = 'ׁ'

// How each vowel is written after the letter, and what's added for the voice.
const WRITTEN: Record<Vowel, string> = { kamatz: 'ָ', hiriq: 'ִ', holam: 'וֹ', shuruk: 'וּ', segol: 'ֶ' }
const SAID: Record<Vowel, string> = { kamatz: 'ָה', hiriq: 'ִי', holam: 'וֹ', shuruk: 'וּ', segol: 'ֶה' }
const LATIN: Record<Vowel, string> = { kamatz: 'a', hiriq: 'i', holam: 'o', shuruk: 'u', segol: 'e' }

interface Letter {
  /** Its sound in Latin letters, for the file name: ma, mi, mo... */
  latin: string
  letter: string
  marks: string
}

const make = (l: Letter, vowel: Vowel): Syllable => ({
  id: l.latin + LATIN[vowel],
  text: l.letter + l.marks + WRITTEN[vowel],
  letter: l.letter,
  vowel,
  say: l.letter + l.marks + SAID[vowel],
})

const L = (latin: string, letter: string, marks = ''): Letter => ({ latin, letter, marks })

/** The ten letters of levels 1 and 2. */
const LETTERS: Letter[] = [
  L('m', 'מ'),
  L('l', 'ל'),
  L('b', 'ב', DAGESH),
  L('sh', 'ש', SHIN_DOT),
  L('r', 'ר'),
  L('n', 'נ'),
  L('s', 'ס'),
  L('t', 'ת', DAGESH),
  L('d', 'ד', DAGESH),
  L('p', 'פ', DAGESH),
]

/** Level 1: kamatz and hiriq. */
export const SYLLABLES: Syllable[] = LETTERS.flatMap((l) => [make(l, 'kamatz'), make(l, 'hiriq')])

/** Level 2: every vowel. */
export const ALL_VOWELS: Syllable[] = LETTERS.flatMap((l) => (['kamatz', 'hiriq', 'holam', 'shuruk', 'segol'] as Vowel[]).map((v) => make(l, v)))

/** Level 3: pairs of letters that sound alike; the skill is "sound:<id>". */
export interface SoundPair {
  id: string
  letters: [string, string]
}

export const SOUND_PAIRS: SoundPair[] = [
  { id: 'b-p', letters: ['ב', 'פ'] },
  { id: 'd-t', letters: ['ד', 'ת'] },
  { id: 'g-k', letters: ['ג', 'ק'] },
  { id: 'z-s', letters: ['ז', 'ס'] },
]

const SOUND_LETTERS: Letter[] = [...LETTERS.filter((l) => 'בפדתס'.includes(l.letter)), L('g', 'ג', DAGESH), L('k', 'ק'), L('z', 'ז')]

export const SOUND_ALIKE: Syllable[] = SOUND_LETTERS.flatMap((l) => [make(l, 'kamatz'), make(l, 'hiriq')])

export const pairOf = (letter: string) => SOUND_PAIRS.find((p) => p.letters.includes(letter))

/** Every syllable of every level, each once: for recording and loading. */
export const EVERY_SYLLABLE: Syllable[] = [...ALL_VOWELS, ...SOUND_ALIKE].filter(
  (s, i, all) => all.findIndex((o) => o.id === s.id) === i,
)
