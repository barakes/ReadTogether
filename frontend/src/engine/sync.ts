import { THEMES, type ThemeId } from '../themes/themes'
import { WORLD_IDS, type WorldId } from '../worlds/ids'
import { type Child, isLevel, progress, saveAlbum, savedAlbum, savedToken, sendPractices, unsentFor } from './api'
import { levelOf, saveLevel } from './levels'

// A signed-in child's levels and album follow them from device to device: the server keeps them,
// this device keeps a copy (so it works offline), and what was done offline is sent later, in order.

/** A new level for a world: kept here at once, and for a signed-in child also sent to the server. */
export function changeLevel(world: WorldId, childId: number | null, level: number) {
  saveLevel(world, childId, level)
  const token = savedToken()
  if (token && childId !== null) void sendPractices(token, { kind: 'level', childId, world, level })
}

/**
 * Brings this device up to date with the server: its levels (except ones changed here and not sent yet,
 * which are newer) and its album. False when the server can't be reached: the copy here stays as it was.
 */
export async function syncProgress(token: string, childId: number): Promise<boolean> {
  await sendPractices(token) // first send what's waiting, so the server's answer includes it
  try {
    const p = await progress(token, childId)
    // Levels set on this device before the server kept them: sent now, once, so other devices get them too.
    const waiting = new Set(unsentFor(childId).flatMap((u) => (isLevel(u) ? [u.world] : [])))
    for (const world of WORLD_IDS) {
      if (p.levels[world] === undefined && !waiting.has(world) && levelOf(world, childId) > 1) {
        changeLevel(world, childId, levelOf(world, childId))
      }
    }
    for (const [world, level] of Object.entries(p.levels)) saveLevel(world, childId, level)
    for (const u of unsentFor(childId)) if (isLevel(u)) saveLevel(u.world, childId, u.level)
    saveAlbum(childId, p.album)
    return true
  } catch {
    return false
  }
}

const stickerOf = (world: WorldId, theme: ThemeId) => THEMES.find((t) => t.id === theme)!.stickers[world]

/**
 * A signed-in child's album: what the server has, then what's waiting to be sent. Each sticker is its friend's
 * (or the child's friend, for practices from before friends were kept). Null if never fetched on this device.
 */
export function albumOf(child: Child): string[] | null {
  const kept = savedAlbum(child.id)
  if (!kept) return null
  const waiting = unsentFor(child.id).flatMap((u) => (isLevel(u) ? [] : [{ world: u.world, theme: u.theme ?? null }]))
  return [...kept, ...waiting].map((s) => stickerOf(s.world, s.theme ?? child.theme))
}
