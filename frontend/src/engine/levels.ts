import type { Answer } from './progress'

// Levels: each world can grow harder with the child. After a practice that went well (most answers right the first
// time) the next one is a level up; after a hard one, a level down, quietly. The parent can also set it.

const KEY = 'readtogether.levels'

/** The worlds with levels, and what each level is, for the parent. Each takes one help away. */
export const LEVELS: Record<string, string[]> = {
  twins: ['שתי אותיות דומות, עם תמונה', 'שלוש־ארבע אותיות דומות', 'בלי תמונה', 'בלי ניקוד'],
  spell: [
    'שתי אפשרויות, עם תמונה',
    'כל האותיות שנשמעות דומה',
    'בלי תמונה',
    'בלי ניקוד, כמו בספרים של כיתה ג׳',
    'שתי אותיות חסרות במילה',
  ],
  match: ['שלושה זוגות, עם תמונות', 'חמישה זוגות, רק מילים', 'ועוד מילה אחת שלא שייכת לאף אחת'],
  order: ['הקלף הראשון כבר במקום', 'כל הקלפים מבולבלים', 'בלי תמונות'],
  write: ['עוקבים אחרי אות מלאה', 'רק קו המתאר של האות', 'האות מופיעה לרגע, וכותבים מהזיכרון'],
}

export const hasLevels = (world: string) => world in LEVELS
export const maxLevel = (world: string) => LEVELS[world]?.length ?? 1

/** Up after a practice with at least this much right the first time... */
export const UP_AT = 0.8
/** ...down below this. */
export const DOWN_BELOW = 0.5

type Levels = Record<string, Record<string, number>>

const who = (child: number | null) => (child === null ? 'device' : `child-${child}`)

function load(): Levels {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? '{}')
    return v && typeof v === 'object' ? v : {}
  } catch {
    return {}
  }
}

export function levelOf(world: string, child: number | null): number {
  return load()[who(child)]?.[world] ?? 1
}

export function saveLevel(world: string, child: number | null, level: number) {
  const all = load()
  all[who(child)] = { ...all[who(child)], [world]: level }
  try {
    localStorage.setItem(KEY, JSON.stringify(all))
  } catch {
    // Not kept: the next practice starts from the same level.
  }
}

/** The level after a practice. */
export function levelAfter(level: number, answers: Answer[], max: number): number {
  if (answers.length === 0) return level
  const firstTry = answers.filter((a) => a.tries === 1).length / answers.length
  if (firstTry >= UP_AT) return Math.min(max, level + 1)
  if (firstTry < DOWN_BELOW) return Math.max(1, level - 1)
  return level
}
