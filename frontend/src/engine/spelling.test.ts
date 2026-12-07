import { describe, expect, it } from 'vitest'
import { GROUPS, blankAt } from '../content/spelling'
import { levelAfter } from './levels'
import { seeded } from './listenAndPick'
import { SPELL_ROUNDS, makeSpellSession, spellSkill } from './spelling'

describe('spelling detectives: a practice', () => {
  it('8 words, every group at least once, no word twice', () => {
    for (let seed = 1; seed < 30; seed++) {
      const rounds = makeSpellSession(seeded(seed), 2)
      expect(rounds).toHaveLength(SPELL_ROUNDS)
      for (const g of GROUPS) expect(rounds.some((r) => blankAt(r.word, r.blanks[0]).group === g.id), g.id).toBe(true)
      expect(new Set(rounds.map((r) => r.word.id)).size).toBe(SPELL_ROUNDS)
    }
  })

  it('level 1: two tiles, one of them right; level 2: the whole group', () => {
    for (const r of makeSpellSession(seeded(3), 1)) {
      expect(r.options[0]).toHaveLength(2)
      expect(r.options[0]).toContain(blankAt(r.word, r.blanks[0]).tile)
    }
    for (const r of makeSpellSession(seeded(3), 2)) {
      const group = GROUPS.find((g) => g.id === blankAt(r.word, r.blanks[0]).group)!
      expect([...r.options[0]].sort()).toEqual([...group.letters].sort())
    }
  })

  it('level 5: two different letters missing', () => {
    for (const r of makeSpellSession(seeded(4), 5)) {
      expect(r.blanks).toHaveLength(2)
      expect(r.blanks[0]).not.toBe(r.blanks[1])
      r.blanks.forEach((p, i) => expect(r.options[i]).toContain(blankAt(r.word, p).tile))
    }
  })

  it('a hard group gets more words', () => {
    const rounds = makeSpellSession(seeded(5), 2, { [spellSkill('alef-he-ayin')]: 1.1, [spellSkill('het-chaf')]: 0.2, [spellSkill('kaf-kuf')]: 0.2, [spellSkill('tet-tav')]: 0.2, [spellSkill('vet-vav')]: 0.2, [spellSkill('samech-sin')]: 0.2 })
    expect(rounds.filter((r) => blankAt(r.word, r.blanks[0]).group === 'alef-he-ayin').length).toBeGreaterThanOrEqual(2)
  })
})

describe('levels', () => {
  const answers = (...tries: number[]) => tries.map((t, i) => ({ itemId: `w${i}`, skill: 's', tries: t }))

  it('up after a practice that went well, down after a hard one, and only within 1..max', () => {
    expect(levelAfter(2, answers(1, 1, 1, 1, 2), 5)).toBe(3)
    expect(levelAfter(2, answers(1, 2, 2, 3), 5)).toBe(1)
    expect(levelAfter(2, answers(1, 1, 2, 1, 2, 1), 5)).toBe(2)
    expect(levelAfter(5, answers(1, 1, 1), 5)).toBe(5)
    expect(levelAfter(1, answers(3, 3), 5)).toBe(1)
  })
})
