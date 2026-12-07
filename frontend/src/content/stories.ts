// Short stories: a few sentences about one of the friends, read by the child, sentence by sentence,
// with the parent listening. Short words, simple vowels, and a picture for each sentence.

export interface Sentence {
  /** As the child sees it, with niqqud. */
  text: string
  picture: string
}

export interface Story {
  /** Also part of the audio files' names: public/audio/t-<id>-<n>.mp3 for each sentence. */
  id: string
  title: string
  sentences: Sentence[]
}

const s = (text: string, picture: string): Sentence => ({ text, picture })

export const STORIES: Story[] = [
  {
    id: 'owl-garden',
    title: 'יַנְשׁוּפִי בַּגִּנָּה',
    sentences: [
      s('יַנְשׁוּפִי בָּא לַגִּנָּה.', '🌳'),
      s('בַּגִּנָּה יֵשׁ סוּס.', '🐴'),
      s('הַסּוּס אוֹכֵל תַּפּוּחַ.', '🍎'),
      s('יַנְשׁוּפִי אוֹמֵר: שָׁלוֹם, סוּס!', '👋'),
    ],
  },
  {
    id: 'owl-cake',
    title: 'עוּגָה לְאַבָּא',
    sentences: [
      s('אַבָּא בָּא הַבַּיְתָה.', '🏠'),
      s('יַנְשׁוּפִי שָׂמֵחַ.', '😊'),
      s('הִנֵּה עוּגָה לְאַבָּא!', '🎂'),
      s('אַבָּא אוֹמֵר: תּוֹדָה!', '💛'),
    ],
  },
  {
    id: 'ball-pitch',
    title: 'כַּדּוּרִי בַּמִּגְרָשׁ',
    sentences: [
      s('כַּדּוּרִי בַּמִּגְרָשׁ.', '🏟️'),
      s('כַּדּוּרִי רָץ וְרָץ.', '💨'),
      s('הוֹפּ! כַּדּוּרִי קוֹפֵץ.', '⚽'),
      s('גּוֹל! כַּדּוּרִי שָׂמֵחַ.', '🥅'),
    ],
  },
  {
    id: 'ball-dog',
    title: 'כַּדּוּרִי וְהַכֶּלֶב',
    sentences: [
      s('כֶּלֶב בָּא לַמִּגְרָשׁ.', '🐕'),
      s('הַכֶּלֶב רוֹצֶה לָרוּץ.', '🐾'),
      s('כַּדּוּרִי וְהַכֶּלֶב רָצִים.', '🏃'),
      s('אֵיזֶה כֵּיף!', '😄'),
    ],
  },
  {
    id: 'robot-moon',
    title: 'רוֹבּוֹטִי בֶּחָלָל',
    sentences: [
      s('רוֹבּוֹטִי בָּרָקֵטָה.', '🚀'),
      s('הָרָקֵטָה עָפָה לְמַעְלָה.', '☁️'),
      s('הִנֵּה יָרֵחַ!', '🌕'),
      s('רוֹבּוֹטִי אוֹמֵר: שָׁלוֹם, יָרֵחַ!', '👋'),
    ],
  },
  {
    id: 'robot-star',
    title: 'כּוֹכָב קָטָן',
    sentences: [
      s('בַּלַּיְלָה יֵשׁ כּוֹכָבִים.', '✨'),
      s('כּוֹכָב אֶחָד קָטָן.', '⭐'),
      s('רוֹבּוֹטִי רוֹאֶה אֶת הַכּוֹכָב.', '🤖'),
      s('לַיְלָה טוֹב, כּוֹכָב!', '🌙'),
    ],
  },
]

/** The audio file of a whole sentence. */
export const sentenceFile = (story: Story, index: number) => `t-${story.id}-${index + 1}`

/** A word without the punctuation around it: what the voice says when the word is tapped. */
export const bare = (word: string) => word.replace(/[.,!?:]/g, '')

/**
 * The audio file of one word in a story. Named by the word itself (a short hash), so a word in several
 * stories ("יַנְשׁוּפִי", "בָּא") is recorded once.
 */
export function storyWordFile(word: string): string {
  let h = 5381
  for (const ch of bare(word)) h = ((h * 33) ^ ch.codePointAt(0)!) >>> 0
  return `x-${h.toString(36)}`
}

/** The words of a sentence, as shown (with their punctuation). */
export const wordsOf = (sentence: Sentence) => sentence.text.split(' ')

/**
 * Words the voice says wrong with niqqud, and the spelling it's given instead. A patah under a last ח or ע
 * (patah ganuv) is said before the letter, but the voice says it after: תַּפּוּחַ came out "tapuha".
 * Without niqqud these everyday words are read right.
 */
export const SPOKEN: Record<string, string> = {
  'תַּפּוּחַ': 'תפוח',
  'יָרֵחַ': 'ירח',
  'שָׂמֵחַ': 'שמח',
}

/** What the voice is given for a word tapped in a story. */
export const spokenWord = (word: string) => SPOKEN[bare(word)] ?? bare(word)

/** What the voice is given for a whole sentence: the same, with those words swapped. */
export const spokenSentence = (sentence: Sentence) =>
  wordsOf(sentence)
    .map((w) => (SPOKEN[bare(w)] ? w.replace(bare(w), SPOKEN[bare(w)]) : w))
    .join(' ')
