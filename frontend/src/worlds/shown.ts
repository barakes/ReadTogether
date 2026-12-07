import type { WorldId } from './ids'

// Which worlds a child sees on the home screen: the parent can hide some (a child who struggles sees a few
// to start with; one who reads well, the harder ones). Kept on this device, for each child.

const KEY = 'readtogether.hidden'

const who = (child: number | null) => (child === null ? 'device' : `child-${child}`)

function load(): Record<string, WorldId[]> {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? '{}')
    return v && typeof v === 'object' ? v : {}
  } catch {
    return {}
  }
}

export const hiddenWorlds = (child: number | null): WorldId[] => load()[who(child)] ?? []

export function saveHidden(child: number | null, hidden: WorldId[]) {
  const all = load()
  all[who(child)] = hidden
  try {
    localStorage.setItem(KEY, JSON.stringify(all))
  } catch {
    // Not kept: every world shows next time.
  }
}

/** Hides or shows one world; the last world shown can't be hidden. */
export function toggled(hidden: WorldId[], world: WorldId, all: WorldId[]): WorldId[] {
  if (hidden.includes(world)) return hidden.filter((w) => w !== world)
  return hidden.length + 1 >= all.length ? hidden : [...hidden, world]
}
