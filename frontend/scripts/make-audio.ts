// Makes the app's audio files with ElevenLabs, once: every syllable, every word, and every line the helper says.
// Files that are already there are skipped, so running it again only makes what's new.
//
//   $env:ELEVENLABS_API_KEY = "..."   (PowerShell; only for this window, never in a file)
//   npm run audio                      make what's missing
//   npm run audio -- --dry             only list what would be made
//   npm run audio -- --force ma mi     make these again (after changing a text or the voice)

import { existsSync, mkdirSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { LINES } from '../src/content/lines.ts'
import { EVERY_SYLLABLE } from '../src/content/syllables.ts'
import { BLEND_WORDS, LONG_WORDS, partFile } from '../src/content/blend.ts'
import { READ_SENTENCES } from '../src/content/sentences.ts'
import { WORDS } from '../src/content/twins.ts'
import { TRACE_LETTERS, letterFile } from '../src/content/writing.ts'
import { SPELL_WORDS } from '../src/content/spelling.ts'
import { STORIES, sentenceFile, spokenSentence, spokenWord, storyWordFile, wordsOf } from '../src/content/stories.ts'

const VOICE_ID = process.env.VOICE_ID ?? 'cgSgspJ2msm6clMCkdW9' // Jessica, one of ElevenLabs' own voices (free plans can use those through the API)
const MODEL = process.env.MODEL ?? 'eleven_v3'
const OUT = join(dirname(fileURLToPath(import.meta.url)), '..', 'public', 'audio')

const args = process.argv.slice(2)
const dry = args.includes('--dry')
const force = args.includes('--force')
const only = args.filter((a) => !a.startsWith('--'))

// What to say, and the file it goes to. A syllable is said with its vowel letter (מָה, not מָ):
// voices say an open syllable more exactly that way.
const items = [
  ...EVERY_SYLLABLE.map((s) => ({ file: s.id, text: s.say })),
  ...Object.values(LINES).map((l) => ({ file: l.file, text: l.text })),
  ...WORDS.map((w) => ({ file: `w-${w.id}`, text: w.say ?? w.text })),
  ...[...BLEND_WORDS, ...LONG_WORDS].map((w) => ({ file: `w-${w.id}`, text: w.say ?? w.text })),
  ...[...BLEND_WORDS, ...LONG_WORDS].flatMap((w) => w.parts.map((p, i) => ({ file: partFile(w, i), text: p.say }))),
  // Spelling detectives: each word (those also in other worlds are made once).
  ...SPELL_WORDS.map((w) => ({ file: `w-${w.id}`, text: w.say ?? w.text })),
  // Writing: each letter's name.
  ...TRACE_LETTERS.map((l) => ({ file: letterFile(l), text: l.name })),
  // Stories: every sentence whole, and every word alone (for tapping), each word once.
  // Read aloud's sentences are kept as one more story.
  ...[...STORIES, READ_SENTENCES].flatMap((story) => story.sentences.map((s, i) => ({ file: sentenceFile(story, i), text: spokenSentence(s) }))),
  ...[...STORIES, READ_SENTENCES].flatMap((story) => story.sentences.flatMap((s) => wordsOf(s).map((w) => ({ file: storyWordFile(w), text: spokenWord(w) })))),
]
  // A word in two worlds (banana, limon) has one file.
  .filter((item, i, all) => all.findIndex((other) => other.file === item.file) === i).filter((i) => only.length === 0 || only.includes(i.file))

const todo = items.filter((i) => force || !existsSync(join(OUT, `${i.file}.mp3`)))
const characters = todo.reduce((sum, i) => sum + i.text.length, 0)
console.log(`${todo.length} files to make (${characters} characters), ${items.length - todo.length} already there.`)

if (dry) {
  for (const i of todo) console.log(`  ${i.file}.mp3  ←  ${i.text}`)
  process.exit(0)
}

const key = process.env.ELEVENLABS_API_KEY
if (!key) {
  console.error('ELEVENLABS_API_KEY is not set. In PowerShell: $env:ELEVENLABS_API_KEY = "..." (only for this window).')
  process.exit(1)
}

mkdirSync(OUT, { recursive: true })
for (const item of todo) {
  const response = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${VOICE_ID}?output_format=mp3_44100_128`, {
    method: 'POST',
    headers: { 'xi-api-key': key, 'Content-Type': 'application/json', Accept: 'audio/mpeg' },
    body: JSON.stringify({
      text: item.text,
      model_id: MODEL,
      // Steady and clear rather than dramatic: it's for a child learning sounds.
      voice_settings: { stability: 0.7, similarity_boost: 0.8 },
    }),
  })
  if (!response.ok) {
    // The error never includes the key; ElevenLabs says what went wrong (a wrong key, no credits, an unknown model...).
    console.error(`Stopped at ${item.file}: ${response.status} ${await response.text()}`)
    process.exit(1)
  }
  writeFileSync(join(OUT, `${item.file}.mp3`), Buffer.from(await response.arrayBuffer()))
  console.log(`  ✓ ${item.file}.mp3  ${item.text}`)
}
console.log('Done.')
