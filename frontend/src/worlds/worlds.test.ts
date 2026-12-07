import { describe, expect, it } from 'vitest'
import { THEMES } from '../themes/themes'
import { GROUPS, WORLD_IDS } from './ids'
import { WORLDS } from './registry'
import { toggled } from './shown'

describe('the worlds', () => {
  it('every id has one world, in a group, with a title and a sample', () => {
    expect(WORLDS.map((w) => w.id).sort()).toEqual([...WORLD_IDS].sort())
    for (const w of WORLDS) {
      expect(GROUPS.some((g) => g.id === w.group), w.id).toBe(true)
      expect(w.title).toMatch(/[ְ-ׇ]/)
      expect(w.sample.length).toBeGreaterThan(0)
    }
  })

  it('every friend has its own sticker for every world, none shared', () => {
    const all = THEMES.flatMap((t) => WORLD_IDS.map((w) => t.stickers[w]))
    expect(all.every(Boolean)).toBe(true)
    expect(new Set(all).size).toBe(all.length)
  })

  it('a world can be hidden and shown again, but the last one shown stays', () => {
    const all = ['listen', 'twins'] as const
    expect(toggled([], 'listen', [...all])).toEqual(['listen'])
    expect(toggled(['listen'], 'twins', [...all])).toEqual(['listen'])
    expect(toggled(['listen'], 'listen', [...all])).toEqual([])
  })
})
