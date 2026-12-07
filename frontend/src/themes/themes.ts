// The worlds a child can choose: each with its helper, its colours (in App.css, by data-theme) and its stickers.
// The exercises are the same in every world; only the wrapping changes.

export type ThemeId = 'animals' | 'sport' | 'space'
export type WorldId = 'listen' | 'twins' | 'blend' | 'read' | 'story' | 'write' | 'spell' | 'order' | 'match'

export interface Theme {
  id: ThemeId
  /** The helper's name, with niqqud (the child hears and sees it). */
  helper: string
  title: string
  stickers: Record<WorldId, string>
}

export const THEMES: Theme[] = [
  { id: 'animals', helper: 'יַנְשׁוּפִי', title: 'חַיּוֹת', stickers: { listen: '🦔', twins: '🦊', blend: '🐢', read: '🦉', story: '🐿️', write: '🦋', spell: '🐞', order: '🐧', match: '🦜' } },
  { id: 'sport', helper: 'כַּדּוּרִי', title: 'סְפּוֹרְט', stickers: { listen: '🏆', twins: '🥇', blend: '👟', read: '🎯', story: '🏅', write: '🧤', spell: '🛹', order: '🏓', match: '🏉' } },
  { id: 'space', helper: 'רוֹבּוֹטִי', title: 'חָלָל', stickers: { listen: '🚀', twins: '🪐', blend: '⭐', read: '🛸', story: '☄️', write: '👽', spell: '🌠', order: '🌌', match: '🔭' } },
]

const KEY = 'readtogether.theme'

/** The world chosen on this device, if any. Storage can be missing or blocked; then there's none. */
export function savedTheme(): ThemeId | null {
  try {
    const id = localStorage.getItem(KEY)
    return THEMES.some((t) => t.id === id) ? (id as ThemeId) : null
  } catch {
    return null
  }
}

export function saveTheme(id: ThemeId): void {
  try {
    localStorage.setItem(KEY, id)
  } catch {
    // Not kept: the child will be asked again next time.
  }
}
