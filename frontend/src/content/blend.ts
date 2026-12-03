// "Blend": a word in syllable cards; the child taps them in order, hears each one, and they join into the word.
// For a child who knows every sound but can't put them together (the Ministry of Education's error analysis
// calls it a phonological processing weakness). Words without shva, so every syllable is easy to hear alone.

export interface BlendPart {
  /** As written in the word, with niqqud. */
  text: string
  /** What the voice says for it alone: an open syllable with its vowel letter reads more exactly (בָּה for בָּ). */
  say: string
}

export interface BlendWord {
  /** Also the audio file's name: public/audio/w-<id>.mp3 (shared with the other worlds' words). */
  id: string
  text: string
  picture: string
  parts: BlendPart[]
}

const p = (text: string, say = text): BlendPart => ({ text, say })

export const BLEND_WORDS: BlendWord[] = [
  { id: 'banana', text: 'בָּנָנָה', picture: '🍌', parts: [p('בָּ', 'בָּה'), p('נָ', 'נָה'), p('נָה')] },
  { id: 'dubi', text: 'דֻּבִּי', picture: '🧸', parts: [p('דֻּ', 'דּוּ'), p('בִּי')] },
  { id: 'mita', text: 'מִטָּה', picture: '🛏️', parts: [p('מִ', 'מִי'), p('טָּה')] },
  { id: 'kova', text: 'כּוֹבַע', picture: '🎩', parts: [p('כּוֹ'), p('בַע')] },
  { id: 'aba', text: 'אַבָּא', picture: '👨', parts: [p('אַ', 'אָה'), p('בָּא')] },
  { id: 'shaon', text: 'שָׁעוֹן', picture: '⌚', parts: [p('שָׁ', 'שָׁה'), p('עוֹן')] },
  { id: 'kadur', text: 'כַּדּוּר', picture: '⚽', parts: [p('כַּ', 'כָּה'), p('דּוּר')] },
  { id: 'gamal', text: 'גָּמָל', picture: '🐪', parts: [p('גָּ', 'גָּה'), p('מָל')] },
  { id: 'limon', text: 'לִימוֹן', picture: '🍋', parts: [p('לִי'), p('מוֹן')] },
  { id: 'uga', text: 'עוּגָה', picture: '🎂', parts: [p('עוּ'), p('גָה')] },
  { id: 'sira', text: 'סִירָה', picture: '⛵', parts: [p('סִי'), p('רָה')] },
  { id: 'gezer', text: 'גֶּזֶר', picture: '🥕', parts: [p('גֶּ', 'גֶּה'), p('זֶר')] },
]

/** The audio file of one card: public/audio/s-<word>-<n>.mp3 */
export const partFile = (word: BlendWord, index: number) => `s-${word.id}-${index + 1}`
