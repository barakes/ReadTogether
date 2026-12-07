import { ALL_VOWELS, SOUND_ALIKE, pairOf, type Syllable } from '../content/syllables'
import { share, type Weights } from './plan'

// "Listen and pick": the child hears a syllable and picks it from the cards.
// Level 1: kamatz or hiriq, three cards. Level 2: every vowel, four cards. Level 3: letters that sound alike.

export interface Round {
  target: Syllable
  /** Three cards, in the order they're shown. */
  options: Syllable[]
}

/** A random number in [0, 1). Passed in, so tests can be repeated exactly. */
export type Random = () => number

const shuffle = <T,>(items: T[], random: Random): T[] => {
  const out = [...items]
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    ;[out[i], out[j]] = [out[j], out[i]]
  }
  return out
}

/**
 * The three cards: the syllable heard; the same letter with the other vowel (so the child must
 * listen to the vowel, not just the letter); and one more syllable of another letter.
 */
export function makeRound(target: Syllable, all: Syllable[], random: Random): Round {
  const sameLetter = all.find((s) => s.letter === target.letter && s.vowel !== target.vowel)
  const others = all.filter((s) => s.letter !== target.letter)
  const third = others[Math.floor(random() * others.length)]
  const options = [target, ...(sameLetter ? [sameLetter] : []), third].slice(0, 3)
  return { target, options: shuffle(options, random) }
}

/** How many rounds a practice has (there are more syllables than that, so practices differ). */
export const LISTEN_ROUNDS = 10

/** How few rounds each vowel gets, however well it's known (level 1). */
export const MIN_PER_VOWEL = 3

/** How few rounds each skill gets at levels 2 and 3, where there are more skills to share the rounds. */
export const MIN_PER_SKILL = 2

/**
 * Level 2's four cards: the syllable heard, the same letter with two other vowels, and another letter
 * with the same vowel (so neither the letter nor the vowel alone is enough).
 */
export function makeVowelRound(target: Syllable, all: Syllable[], random: Random): Round {
  const sameLetter = shuffle(all.filter((s) => s.letter === target.letter && s.vowel !== target.vowel), random).slice(0, 2)
  const others = all.filter((s) => s.letter !== target.letter && s.vowel === target.vowel)
  const fourth = others[Math.floor(random() * others.length)]
  return { target, options: shuffle([target, ...sameLetter, fourth], random) }
}

/**
 * Level 3's three cards: the syllable heard, the letter that sounds like it with the same vowel (בָּ or פָּ?),
 * and the heard letter with the other vowel.
 */
export function makeSoundRound(target: Syllable, all: Syllable[], random: Random): Round {
  const pair = pairOf(target.letter)!
  const partner = pair.letters.find((l) => l !== target.letter)!
  const alike = all.find((s) => s.letter === partner && s.vowel === target.vowel)!
  const otherVowel = all.find((s) => s.letter === target.letter && s.vowel !== target.vowel)!
  return { target, options: shuffle([target, alike, otherVowel], random) }
}

/** The skill an answer practises, at each level. */
export const listenSkill = (target: Syllable, level: number) =>
  level >= 3 ? `sound:${pairOf(target.letter)!.id}` : `vowel:${target.vowel}`

/**
 * A practice of 10 rounds, split between the skills: evenly without a plan, by their weights with one
 * (a minimum each). Within a skill, every syllable comes before any comes again, in a random order.
 * `all` is level 1's syllables (passed in, for tests); the other levels have their own.
 */
export function makeSession(all: Syllable[], random: Random, weights?: Weights, level = 1): Round[] {
  const pool = level >= 3 ? SOUND_ALIKE : level === 2 ? ALL_VOWELS : all
  const skillOf = (s: Syllable) => listenSkill(s, level)
  const skills = [...new Set(pool.map(skillOf))]
  const counts = share(LISTEN_ROUNDS, skills, weights ?? {}, level === 1 ? MIN_PER_VOWEL : MIN_PER_SKILL)
  const targets: Syllable[] = []
  for (const skill of skills) {
    const own = pool.filter((s) => skillOf(s) === skill)
    let bag: Syllable[] = []
    for (let k = 0; k < counts[skill]; k++) {
      if (!bag.length) bag = shuffle(own, random)
      targets.push(bag.pop()!)
    }
  }
  const round = level >= 3 ? makeSoundRound : level === 2 ? makeVowelRound : makeRound
  return shuffle(targets, random).map((target) => round(target, pool, random))
}

/** A random function that always gives the same numbers for the same seed (for tests). */
export function seeded(seed: number): Random {
  let state = seed >>> 0
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0
    return state / 2 ** 32
  }
}
