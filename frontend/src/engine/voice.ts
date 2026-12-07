import { LINES } from '../content/lines'
import { EVERY_SYLLABLE, type Syllable } from '../content/syllables'
import { BLEND_WORDS, LONG_WORDS, type BlendWord, partFile } from '../content/blend'
import { READ_SENTENCES } from '../content/sentences'
import { WORDS } from '../content/twins'
import { SPELL_WORDS } from '../content/spelling'
import { TRACE_LETTERS, type TraceLetter, letterFile } from '../content/writing'
import { STORIES, type Story, sentenceFile, spokenSentence, spokenWord, storyWordFile, wordsOf } from '../content/stories'

// Playing sounds, through the browser's audio engine (Web Audio).
//
// Two things cut the start of a sound, and a syllable is short enough that what's cut is the letter itself
// ("מָה" heard as "אָה"): a file that's only fetched when it's needed, and speakers that go to sleep in silence
// and take a moment to wake (Bluetooth earphones above all). So: every file is loaded and decoded in advance
// (preload), the audio engine stays on for the whole practice, and each sound starts a moment after it's asked for.
//
// A file that isn't there (not recorded yet) is said by the browser's own Hebrew voice instead.

const LEAD_IN = 0.12 // seconds of quiet before each sound, so the speakers are awake when it starts

let context: AudioContext | null = null
let current: AudioBufferSourceNode | null = null
const buffers = new Map<string, Promise<AudioBuffer | null>>()

function audio(): AudioContext {
  context ??= new AudioContext()
  return context
}

/** Fetches and decodes a file once; null when it isn't there. */
function load(file: string): Promise<AudioBuffer | null> {
  let buffer = buffers.get(file)
  if (!buffer) {
    buffer = fetch(`/audio/${file}.mp3`)
      .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(String(r.status)))))
      .then((data) => audio().decodeAudioData(data))
      .catch(() => null)
    buffers.set(file, buffer)
  }
  return buffer
}

/**
 * Call it from a tap (the "let's start" button): browsers only turn sound on after the user does something.
 * It also loads every sound of the practice, so none has to wait to be fetched.
 */
export function prepareSounds(): void {
  void audio().resume()
  for (const s of EVERY_SYLLABLE) void load(s.id)
  for (const line of Object.values(LINES)) void load(line.file)
  for (const w of WORDS) void load(`w-${w.id}`)
  for (const w of [...BLEND_WORDS, ...LONG_WORDS]) {
    void load(`w-${w.id}`)
    w.parts.forEach((_, i) => void load(partFile(w, i)))
  }
  for (const l of TRACE_LETTERS) void load(letterFile(l))
  for (const w of SPELL_WORDS) void load(`w-${w.id}`)
  for (const story of [...STORIES, READ_SENTENCES])
    story.sentences.forEach((s, i) => {
      void load(sentenceFile(story, i))
      for (const w of wordsOf(s)) void load(storyWordFile(w))
    })
}

/**
 * A sound's promise says how it ended: true when it played to its end, false when the next sound cut it off.
 * The screens wait for it before going on (so "well done!" is heard whole), and only repeat a sound
 * after "let's hear it again" if nothing else was played meanwhile.
 * It never waits more than LONGEST, so a sound that never reports its end can't hold the practice.
 */
const LONGEST = 6000

const limited = (sound: Promise<boolean>) =>
  Promise.race([sound, new Promise<boolean>((resolve) => setTimeout(() => resolve(true), LONGEST))])

/** The browser reads Hebrew text aloud, if it has a Hebrew voice. */
function speak(text: string): Promise<boolean> {
  if (!('speechSynthesis' in window)) return Promise.resolve(true)
  speechSynthesis.cancel()
  const utterance = new SpeechSynthesisUtterance(text)
  utterance.lang = 'he-IL'
  utterance.rate = 0.8 // slower, for a child
  const hebrew = speechSynthesis.getVoices().find((v) => v.lang.startsWith('he'))
  if (hebrew) utterance.voice = hebrew
  return new Promise((resolve) => {
    utterance.onend = () => resolve(true)
    utterance.onerror = () => resolve(false)
    speechSynthesis.speak(utterance)
  })
}

let asked = 0

/** Plays a sound, stopping whatever was playing. */
async function play(file: string, fallback: string): Promise<boolean> {
  const mine = ++asked
  try {
    current?.stop()
  } catch {
    // It had already ended.
  }
  current = null
  if ('speechSynthesis' in window) speechSynthesis.cancel()
  const buffer = await load(file)
  if (mine !== asked) return false // another sound was asked for while this one loaded
  if (!buffer) return speak(fallback)
  const ctx = audio()
  if (ctx.state !== 'running') await ctx.resume()
  const source = ctx.createBufferSource()
  source.buffer = buffer
  source.connect(ctx.destination)
  const ended = new Promise<boolean>((resolve) => {
    // Stopping a sound also ends it; it ended on its own only if it's still the one playing.
    source.onended = () => resolve(current === source && mine === asked)
  })
  source.start(ctx.currentTime + LEAD_IN)
  current = source
  return ended
}

/** Stops whatever is playing or about to play (leaving a practice in the middle). */
export function stopSounds(): void {
  asked++
  try {
    current?.stop()
  } catch {
    // It had already ended.
  }
  current = null
  if ('speechSynthesis' in window) speechSynthesis.cancel()
}

export function playSyllable(syllable: Syllable): Promise<boolean> {
  return limited(play(syllable.id, syllable.say))
}

/** A word of any world: its file is public/audio/w-<id>.mp3 */
export function playWord(word: { id: string; text: string; say?: string }): Promise<boolean> {
  return limited(play(`w-${word.id}`, word.say ?? word.text))
}

/** One syllable card of a word in "Blend". */
export function playPart(word: BlendWord, index: number): Promise<boolean> {
  return limited(play(partFile(word, index), word.parts[index].say))
}

/** Any sound by its file, with what the browser's voice says if the file isn't there. */
export function playSound(sound: { file: string; say: string }): Promise<boolean> {
  return limited(play(sound.file, sound.say))
}

export function say(line: keyof typeof LINES): Promise<boolean> {
  return limited(play(LINES[line].file, LINES[line].text))
}

/** One sentence of a story, whole. */
export function playSentence(story: Story, index: number): Promise<boolean> {
  return limited(play(sentenceFile(story, index), spokenSentence(story.sentences[index])))
}

/** One word of a story, tapped by the child. */
export function playStoryWord(word: string): Promise<boolean> {
  return limited(play(storyWordFile(word), spokenWord(word)))
}

/** A letter's name ("דָּלֶת"), in "Writing". */
export function playLetter(letter: TraceLetter): Promise<boolean> {
  return limited(play(letterFile(letter), letter.name))
}
