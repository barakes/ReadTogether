import { describe, expect, it } from 'vitest'
import { THEMES } from './themes'

describe('the worlds to choose', () => {
  it('three, each with its own stickers for every world, none shared', () => {
    expect(THEMES.map((t) => t.id)).toEqual(['animals', 'sport', 'space'])
    const all = THEMES.flatMap((t) => Object.values(t.stickers))
    expect(new Set(all).size).toBe(all.length)
    for (const t of THEMES) expect(Object.keys(t.stickers).sort()).toEqual(['blend', 'listen', 'match', 'order', 'read', 'spell', 'story', 'twins', 'write'])
  })
})
