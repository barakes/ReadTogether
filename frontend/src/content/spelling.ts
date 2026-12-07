import { letters } from './twins.ts'

// "Spelling detectives": letters that sound the same, so hearing the word doesn't tell which to write.
// The commonest spelling mistakes of grades 2-3: עוּגָה or אוּגָה? טָוָס or תָּוָס? The child has to know the word.

export interface SoundGroup {
  id: string
  /** The letters to choose from, as shown on the tiles. */
  letters: string[]
  /** For the parent: what gets mixed up. */
  label: string
}

export const GROUPS: SoundGroup[] = [
  { id: 'alef-he-ayin', letters: ['א', 'ה', 'ע'], label: 'א / ה / ע' },
  { id: 'het-chaf', letters: ['ח', 'כ'], label: 'ח / כ' },
  { id: 'kaf-kuf', letters: ['כ', 'ק'], label: 'כּ / ק' },
  { id: 'tet-tav', letters: ['ט', 'ת'], label: 'ט / ת' },
  { id: 'vet-vav', letters: ['ב', 'ו'], label: 'ב / ו' },
  { id: 'samech-sin', letters: ['ס', 'שׂ'], label: 'ס / שׂ' },
]

const DAGESH = 'ּ'
const SIN_DOT = 'ׂ'
const HOLAM = 'ֹ'

/**
 * Which sound group a letter (with its marks) belongs to, if any. It depends on the marks:
 * כּ with a dagesh sounds like ק, כ without one like ח; ב without a dagesh sounds like ו; ש with the dot on the left is שׂ.
 * A ו that's a vowel (וּ, וֹ) isn't a letter you write instead of ב.
 */
export function groupOf(letter: string): string | null {
  const base = letter[0]
  const has = (mark: string) => letter.includes(mark)
  if ('אהע'.includes(base)) return 'alef-he-ayin'
  if (base === 'ח') return 'het-chaf'
  if (base === 'כ' || base === 'ך') return has(DAGESH) ? 'kaf-kuf' : 'het-chaf'
  if (base === 'ק') return 'kaf-kuf'
  if ('טת'.includes(base)) return 'tet-tav'
  if (base === 'ב') return has(DAGESH) ? null : 'vet-vav'
  if (base === 'ו') return has(DAGESH) || has(HOLAM) || letter.length === 1 ? null : 'vet-vav'
  if (base === 'ס') return 'samech-sin'
  if (base === 'ש') return has(SIN_DOT) ? 'samech-sin' : null
  return null
}

/** How a letter shows on a choice tile: the letter alone (and שׂ with its dot, so it isn't שׁ). */
export const tileOf = (letter: string) => (letter[0] === 'ש' ? 'שׂ' : letter[0] === 'ך' ? 'כ' : letter[0])

export interface SpellWord {
  /** Also its audio file, public/audio/w-<id>.mp3, shared with the other worlds when they have the same word. */
  id: string
  text: string
  picture: string
  /** Which letters (places in letters(text)) can be the missing one: every letter that sounds like another. */
  blanks: number[]
  /** How it's written without niqqud, when that isn't just the letters (טָוָס → טווס). See twins.ts. */
  plain?: string
  /** What the voice is given instead of the text, when it says the text wrong. */
  say?: string
}

const w = (id: string, text: string, picture: string, more: { plain?: string; say?: string } = {}): SpellWord => ({
  id,
  text,
  picture,
  blanks: letters(text).flatMap((l, i) => (groupOf(l) ? [i] : [])),
  ...more,
})

export const SPELL_WORDS: SpellWord[] = [
  // א / ה / ע
  w('ets', 'עֵץ', '🌳'),
  w('uga', 'עוּגָה', '🎂'),
  w('arye', 'אַרְיֵה', '🦁'),
  w('har', 'הַר', '⛰️'),
  w('achbar', 'עַכְבָּר', '🐭'),
  w('ozen', 'אֹזֶן', '👂', { plain: 'אוזן' }),
  w('ayin', 'עַיִן', '👁️'),
  w('even', 'אֶבֶן', '🪨'),
  w('anan', 'עָנָן', '☁️'),
  w('aviron', 'אֲוִירוֹן', '✈️', { plain: 'אווירון' }),
  w('anavim', 'עֲנָבִים', '🍇'),
  // ח / כ
  w('hatul', 'חָתוּל', '🐱'),
  w('lehem', 'לֶחֶם', '🍞'),
  w('halon', 'חַלּוֹן', '🪟'),
  w('mechonit', 'מְכוֹנִית', '🚗'),
  w('halav', 'חָלָב', '🥛'),
  w('ochel', 'אֹכֶל', '🍽️', { plain: 'אוכל' }),
  w('kochav', 'כּוֹכָב', '⭐'),
  // כּ / ק
  w('kadur', 'כַּדּוּר', '⚽'),
  w('kelev', 'כֶּלֶב', '🐕'),
  w('kof', 'קוֹף', '🐒'),
  w('keshet', 'קֶשֶׁת', '🌈'),
  w('kipod', 'קִיפּוֹד', '🦔'),
  w('kos', 'כּוֹס', '🥤'),
  w('kise', 'כִּסֵּא', '🪑', { plain: 'כיסא' }),
  w('tik', 'תִּיק', '🎒'),
  // ט / ת
  w('tavas', 'טָוָס', '🦚', { plain: 'טווס', say: 'טווס' }),
  w('tut', 'תּוּת', '🍓'),
  w('tabaat', 'טַבַּעַת', '💍'),
  w('tapuz', 'תַּפּוּז', '🍊'),
  w('til', 'טִיל', '🚀'),
  w('traktor', 'טְרַקְטוֹר', '🚜'),
  // ב / ו
  w('vered', 'וֶרֶד', '🌹'),
  w('gvina', 'גְּבִינָה', '🧀'),
  w('kova', 'כּוֹבַע', '🎩'),
  w('zeev', 'זְאֵב', '🐺'),
  w('dvash', 'דְּבַשׁ', '🍯'),
  w('vafel', 'וָפֶל', '🧇'),
  // ס / שׂ
  w('sus', 'סוּס', '🐴'),
  w('smicha', 'שְׂמִיכָה', '🛏️'),
  w('savta', 'סַבְתָּא', '👵', { say: 'סבתא' }),
  w('sefer', 'סֵפֶר', '📖'),
  w('sira', 'סִירָה', '⛵'),
  w('misparayim', 'מִסְפָּרַיִם', '✂️', { plain: 'מספריים' }),
]

/** The letter that's missing at a blank, and its group. */
export function blankAt(word: SpellWord, place: number) {
  const letter = letters(word.text)[place]
  return { letter, group: groupOf(letter)!, tile: tileOf(letter) }
}

/** The word without niqqud, as in the books of grade 3 and up. */
export const withoutNiqqud = (text: string) => text.replace(/[֑-ׇ]/g, '')
