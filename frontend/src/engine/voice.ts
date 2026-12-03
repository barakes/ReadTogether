import { LINES } from '../content/lines'
import { SYLLABLES, type Syllable } from '../content/syllables'
import { BLEND_WORDS, type BlendWord, partFile } from '../content/blend'
import { WORDS } from '../content/twins'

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
  for (const s of SYLLABLES) void load(s.id)
  for (const line of Object.values(LINES)) void load(line.file)
  for (const w of WORDS) void load(`w-${w.id}`)
  for (const w of BLEND_WORDS) {
    void load(`w-${w.id}`)
    w.parts.forEach((_, i) => void load(partFile(w, i)))
  }
}

/** The browser reads Hebrew text aloud, if it has a Hebrew voice. */
function speak(text: string): void {
  if (!('speechSynthesis' in window)) return
  speechSynthesis.cancel()
  const utterance = new SpeechSynthesisUtterance(text)
  utterance.lang = 'he-IL'
  utterance.rate = 0.8 // slower, for a child
  const hebrew = speechSynthesis.getVoices().find((v) => v.lang.startsWith('he'))
  if (hebrew) utterance.voice = hebrew
  speechSynthesis.speak(utterance)
}

let asked = 0

/** Plays a sound, stopping whatever was playing. */
async function play(file: string, fallback: string): Promise<void> {
  const mine = ++asked
  try {
    current?.stop()
  } catch {
    // It had already ended.
  }
  current = null
  if ('speechSynthesis' in window) speechSynthesis.cancel()
  const buffer = await load(file)
  if (mine !== asked) return // another sound was asked for while this one loaded
  if (!buffer) {
    speak(fallback)
    return
  }
  const ctx = audio()
  if (ctx.state !== 'running') await ctx.resume()
  const source = ctx.createBufferSource()
  source.buffer = buffer
  source.connect(ctx.destination)
  source.start(ctx.currentTime + LEAD_IN)
  current = source
}

export function playSyllable(syllable: Syllable): void {
  void play(syllable.id, syllable.say)
}

/** A word of any world: its file is public/audio/w-<id>.mp3 */
export function playWord(word: { id: string; text: string }): void {
  void play(`w-${word.id}`, word.text)
}

/** One syllable card of a word in "Blend". */
export function playPart(word: BlendWord, index: number): void {
  void play(partFile(word, index), word.parts[index].say)
}

export function say(line: keyof typeof LINES): void {
  void play(LINES[line].file, LINES[line].text)
}
