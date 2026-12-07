import { describe, expect, it } from 'vitest'
import { BLEND_WORDS } from './blend'
import { SKILLS } from './skills'
import { ALL_VOWELS, SOUND_PAIRS } from './syllables'
import { WORDS } from './twins'
import { TRACE_LETTERS } from './writing'
import { GROUPS } from './spelling'

describe('skills', () => {
  it('every skill an exercise reports has a name and a tip for the parent', () => {
    const reported = [
      ...ALL_VOWELS.map((s) => `vowel:${s.vowel}`),
      ...SOUND_PAIRS.map((p) => `sound:${p.id}`),
      ...WORDS.map((w) => `pair:${w.pair}`),
      ...BLEND_WORDS.map((w) => `blend:${w.parts.length}`),
      ...BLEND_WORDS.map((w) => `read:${w.parts.length}`),
      'read:sentence',
      ...TRACE_LETTERS.map((l) => `write:${l.pair}`),
      ...GROUPS.map((g) => `spell:${g.id}`),
      'story:order',
      'story:retell',
      'story:title',
      'match:link',
    ]
    const known = new Set(SKILLS.map((s) => s.id))
    for (const id of reported) expect(known.has(id), id).toBe(true)
    for (const s of SKILLS) expect(s.tip.length).toBeGreaterThan(20)
  })
})
