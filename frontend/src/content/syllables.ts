// The first syllables: ten letters, each with kamatz (a) and hiriq (i).
// These two vowels sound very different, so they're a good start; more vowels come later.

export type Vowel = 'kamatz' | 'hiriq'

export interface Syllable {
  /** Also the audio file's name: public/audio/<id>.mp3 */
  id: string
  /** As the child sees it, with niqqud. */
  text: string
  letter: string
  vowel: Vowel
  /**
   * For the stand-in voice only (the browser's), until the recorded audio is in:
   * an open syllable reads better with its vowel letter (מִי rather than מִ).
   */
  say: string
}

const KAMATZ = 'ָ'
const HIRIQ = 'ִ'
const DAGESH = 'ּ'
const SHIN_DOT = 'ׁ'

const make = (id: string, letter: string, marks: string, vowel: Vowel, say: string): Syllable => ({
  id,
  text: letter + marks + (vowel === 'kamatz' ? KAMATZ : HIRIQ),
  letter,
  vowel,
  say,
})

export const SYLLABLES: Syllable[] = [
  make('ma', 'מ', '', 'kamatz', 'מָה'),
  make('mi', 'מ', '', 'hiriq', 'מִי'),
  make('la', 'ל', '', 'kamatz', 'לָה'),
  make('li', 'ל', '', 'hiriq', 'לִי'),
  make('ba', 'ב', DAGESH, 'kamatz', 'בָּה'),
  make('bi', 'ב', DAGESH, 'hiriq', 'בִּי'),
  make('sha', 'ש', SHIN_DOT, 'kamatz', 'שָׁה'),
  make('shi', 'ש', SHIN_DOT, 'hiriq', 'שִׁי'),
  make('ra', 'ר', '', 'kamatz', 'רָה'),
  make('ri', 'ר', '', 'hiriq', 'רִי'),
  make('na', 'נ', '', 'kamatz', 'נָה'),
  make('ni', 'נ', '', 'hiriq', 'נִי'),
  make('sa', 'ס', '', 'kamatz', 'סָה'),
  make('si', 'ס', '', 'hiriq', 'סִי'),
  make('ta', 'ת', DAGESH, 'kamatz', 'תָּה'),
  make('ti', 'ת', DAGESH, 'hiriq', 'תִּי'),
  make('da', 'ד', DAGESH, 'kamatz', 'דָּה'),
  make('di', 'ד', DAGESH, 'hiriq', 'דִּי'),
  make('pa', 'פ', DAGESH, 'kamatz', 'פָּה'),
  make('pi', 'פ', DAGESH, 'hiriq', 'פִּי'),
]
