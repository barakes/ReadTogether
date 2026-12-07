import { GROUPS, SPELL_WORDS, type SpellWord, blankAt } from '../content/spelling'
import type { Random } from './listenAndPick'
import { share, type Weights } from './plan'

/** How many words a practice has. */
export const SPELL_ROUNDS = 8

/** The levels of "Spelling detectives", for the parent. Each takes away one help. */
export const SPELL_LEVELS = [
  'שתי אפשרויות, עם תמונה',
  'כל האותיות שנשמעות דומה',
  'בלי תמונה',
  'בלי ניקוד, כמו בספרים של כיתה ג׳',
  'שתי אותיות חסרות במילה',
]

export const SPELL_MAX_LEVEL = SPELL_LEVELS.length

export interface SpellRound {
  word: SpellWord
  /** The missing letters' places, in the order they're asked: one, or two from level 5. */
  blanks: number[]
  /** The tiles for each missing letter. */
  options: string[][]
}

export const spellSkill = (group: string) => `spell:${group}`

/** What each level shows. */
export const showsPicture = (level: number) => level < 3
export const showsNiqqud = (level: number) => level < 4

function shuffle<T>(items: T[], random: Random): T[] {
  const out = [...items]
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    ;[out[i], out[j]] = [out[j], out[i]]
  }
  return out
}

const pickOne = <T>(items: T[], random: Random): T => items[Math.floor(random() * items.length)]

/**
 * A practice of 8 words. Every group of sound-alike letters comes up at least once; with a plan, the harder
 * groups more. A word isn't asked twice unless its group has run out of words.
 */
export function makeSpellSession(random: Random, level: number, weights?: Weights): SpellRound[] {
  const counts = share(SPELL_ROUNDS, GROUPS.map((g) => spellSkill(g.id)), weights ?? {}, 1)
  const used = new Set<string>()
  const rounds: SpellRound[] = []
  for (const g of GROUPS) {
    for (let k = 0; k < counts[spellSkill(g.id)]; k++) {
      const fits = SPELL_WORDS.filter(
        (w) => w.blanks.some((p) => blankAt(w, p).group === g.id) && (level < 5 || w.blanks.length >= 2),
      )
      const fresh = fits.filter((w) => !used.has(w.id))
      const word = pickOne(fresh.length ? fresh : fits, random)
      used.add(word.id)
      const first = pickOne(word.blanks.filter((p) => blankAt(word, p).group === g.id), random)
      const blanks = level >= 5 ? [first, pickOne(word.blanks.filter((p) => p !== first), random)] : [first]
      const options = blanks.map((p) => {
        const { tile, group } = blankAt(word, p)
        const all = GROUPS.find((x) => x.id === group)!.letters
        if (level > 1) return shuffle(all, random)
        return shuffle([tile, pickOne(all.filter((l) => l !== tile), random)], random)
      })
      rounds.push({ word, blanks, options })
    }
  }
  return shuffle(rounds, random)
}
