// "Twins": letters that look alike and get mixed up (the Ministry of Education's list of reading errors):
// ד/ר, ה/ח, ו/ן, ב/כ. For each pair, words with a picture, and the letter that's missing in the word.

export interface TwinPair {
  id: string
  letters: [string, string]
}

export const PAIRS: TwinPair[] = [
  { id: 'dalet-resh', letters: ['ד', 'ר'] },
  { id: 'he-het', letters: ['ה', 'ח'] },
  { id: 'vav-nun', letters: ['ו', 'ן'] },
  { id: 'bet-kaf', letters: ['ב', 'כ'] },
]

export interface Word {
  /** Also the audio file's name: public/audio/w-<id>.mp3 */
  id: string
  /** As the child sees it, with niqqud. */
  text: string
  /** A picture everyone knows, so the child knows the word before reading it. */
  picture: string
  pair: string
  /** The letter that's left out, for the child to pick. */
  letter: string
  /**
   * What the voice is given instead of the text, when it says the text wrong.
   * דֶּלֶת is spelled like the letter's name (דָּלֶת), so the voice reads "dalet"; with ט it can't be the letter.
   * דְּבוֹרָה came out with a "b"; with וו (as in וופל) there's no ב to read hard.
   * בַּרְוָז came out with one ו, or a ב: written as usual, without niqqud (ברווז), it's read right.
   * תַּפּוּחַ came out "tapuha": the voice reads the patah under the last ח after it, not before (patah ganuv).
   */
  say?: string
  /**
   * How it's written without niqqud, when that isn't just the letters: a ו or י is added or doubled
   * (דֹּב → דוב, עִתּוֹן → עיתון, בַּרְוָז → ברווז). Shown at the level without niqqud.
   */
  plain?: string
}

export const WORDS: Word[] = [
  { id: 'dag', text: 'דָּג', picture: '🐟', pair: 'dalet-resh', letter: 'ד' },
  { id: 'dov', text: 'דֹּב', picture: '🐻', pair: 'dalet-resh', letter: 'ד', plain: 'דוב' },
  { id: 'delet', text: 'דֶּלֶת', picture: '🚪', pair: 'dalet-resh', letter: 'ד', say: 'דֶּלֶט' },
  { id: 'dvora', text: 'דְּבוֹרָה', picture: '🐝', pair: 'dalet-resh', letter: 'ד', say: 'דְּווֹרָה' },
  { id: 'regel', text: 'רֶגֶל', picture: '🦵', pair: 'dalet-resh', letter: 'ר' },
  { id: 'rakevet', text: 'רַכֶּבֶת', picture: '🚂', pair: 'dalet-resh', letter: 'ר' },
  { id: 'robot', text: 'רוֹבּוֹט', picture: '🤖', pair: 'dalet-resh', letter: 'ר' },
  { id: 'raketa', text: 'רָקֵטָה', picture: '🚀', pair: 'dalet-resh', letter: 'ר' },

  { id: 'har', text: 'הַר', picture: '⛰️', pair: 'he-het', letter: 'ה' },
  { id: 'banana', text: 'בָּנָנָה', picture: '🍌', pair: 'he-het', letter: 'ה' },
  { id: 'matana', text: 'מַתָּנָה', picture: '🎁', pair: 'he-het', letter: 'ה' },
  { id: 'glida', text: 'גְּלִידָה', picture: '🍦', pair: 'he-het', letter: 'ה' },
  { id: 'hatul', text: 'חָתוּל', picture: '🐱', pair: 'he-het', letter: 'ח' },
  { id: 'halav', text: 'חָלָב', picture: '🥛', pair: 'he-het', letter: 'ח' },
  { id: 'hamaniya', text: 'חַמָּנִיָּה', picture: '🌻', pair: 'he-het', letter: 'ח', plain: 'חמנייה' },
  { id: 'tapuah', text: 'תַּפּוּחַ', picture: '🍎', pair: 'he-het', letter: 'ח', say: 'תפוח' },

  { id: 'vered', text: 'וֶרֶד', picture: '🌹', pair: 'vav-nun', letter: 'ו' },
  { id: 'vafel', text: 'וָפֶל', picture: '🧇', pair: 'vav-nun', letter: 'ו' },
  { id: 'sus', text: 'סוּס', picture: '🐴', pair: 'vav-nun', letter: 'ו' },
  { id: 'shokolad', text: 'שׁוֹקוֹלָד', picture: '🍫', pair: 'vav-nun', letter: 'ו' },
  { id: 'balon', text: 'בָּלוֹן', picture: '🎈', pair: 'vav-nun', letter: 'ן' },
  { id: 'limon', text: 'לִימוֹן', picture: '🍋', pair: 'vav-nun', letter: 'ן' },
  { id: 'shaon', text: 'שָׁעוֹן', picture: '⌚', pair: 'vav-nun', letter: 'ן' },
  { id: 'iton', text: 'עִתּוֹן', picture: '📰', pair: 'vav-nun', letter: 'ן', plain: 'עיתון' },

  { id: 'bayit', text: 'בַּיִת', picture: '🏠', pair: 'bet-kaf', letter: 'ב' },
  { id: 'beitsa', text: 'בֵּיצָה', picture: '🥚', pair: 'bet-kaf', letter: 'ב' },
  { id: 'barvaz', text: 'בַּרְוָז', picture: '🦆', pair: 'bet-kaf', letter: 'ב', say: 'ברווז', plain: 'ברווז' },
  { id: 'bakbuk', text: 'בַּקְבּוּק', picture: '🍼', pair: 'bet-kaf', letter: 'ב' },
  { id: 'kelev', text: 'כֶּלֶב', picture: '🐕', pair: 'bet-kaf', letter: 'כ' },
  { id: 'kochav', text: 'כּוֹכָב', picture: '⭐', pair: 'bet-kaf', letter: 'כ' },
  { id: 'kadur', text: 'כַּדּוּר', picture: '⚽', pair: 'bet-kaf', letter: 'כ' },
  { id: 'kova', text: 'כּוֹבַע', picture: '🎩', pair: 'bet-kaf', letter: 'כ' },
]

/**
 * A word split into letters, each with its niqqud (a letter's marks stay with it).
 * "דָּג" → ["דָּ", "ג"].
 */
export function letters(text: string): string[] {
  const out: string[] = []
  for (const ch of text) {
    const isMark = /[֑-ׇ]/.test(ch)
    if (isMark && out.length > 0) out[out.length - 1] += ch
    else out.push(ch)
  }
  return out
}

/** Where the missing letter is: the first letter of the word that is that letter. */
export function blankIndex(word: Word): number {
  return letters(word.text).findIndex((l) => l[0] === word.letter)
}

/**
 * The word without niqqud, split like letters(text): one piece per letter, so a missing letter is in the same place.
 * Letters added in plain spelling (the second ו of ברווז, the י of עיתון) go with the letter before them.
 */
export function plainParts(word: { text: string; plain?: string }): string[] {
  const parts = letters(word.text)
  if (!word.plain) return parts.map((p) => p.replace(/[֑-ׇ]/g, ''))
  const plain = [...word.plain]
  const out: string[] = []
  let at = 0
  parts.forEach((part, i) => {
    // Skip to this letter in the plain spelling; what's skipped was added, and belongs to the letter before.
    while (at < plain.length && plain[at] !== part[0]) out[i - 1] += plain[at++]
    out[i] = plain[at++] ?? ''
  })
  while (at < plain.length) out[out.length - 1] += plain[at++]
  return out
}
