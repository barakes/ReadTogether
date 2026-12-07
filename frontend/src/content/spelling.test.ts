import { describe, expect, it } from 'vitest'
import { BLEND_WORDS } from './blend'
import { GROUPS, SPELL_WORDS, blankAt, groupOf, withoutNiqqud } from './spelling'
import { WORDS, letters, plainParts } from './twins'

describe('spelling detectives: the words', () => {
  it('every blank is a letter that sounds like another, and its tile is one of its group', () => {
    for (const w of SPELL_WORDS) {
      expect(w.blanks.length, w.id).toBeGreaterThan(0)
      for (const place of w.blanks) {
        const b = blankAt(w, place)
        expect(b.group, `${w.id} at ${place}: ${b.letter}`).not.toBeNull()
        expect(GROUPS.find((g) => g.id === b.group)!.letters).toContain(b.tile)
      }
    }
  })

  it('every group has at least 5 words to practise it', () => {
    for (const g of GROUPS) {
      const n = SPELL_WORDS.filter((w) => w.blanks.some((p) => blankAt(w, p).group === g.id)).length
      expect(n, g.id).toBeGreaterThanOrEqual(5)
    }
  })

  it('ids and pictures are unique, and a word shared with another world is the same word', () => {
    expect(new Set(SPELL_WORDS.map((w) => w.id)).size).toBe(SPELL_WORDS.length)
    expect(new Set(SPELL_WORDS.map((w) => w.picture)).size).toBe(SPELL_WORDS.length)
    for (const w of SPELL_WORDS) {
      const other = [...WORDS, ...BLEND_WORDS].find((o) => o.id === w.id)
      if (other) expect(other.text, w.id).toBe(w.text)
      // One audio file: it has to be made from the same spoken text in every world.
      const twin = WORDS.find((o) => o.id === w.id)
      if (twin) expect(twin.say, w.id).toBe(w.say)
    }
  })

  it('without niqqud: each word is its plain spelling, split letter by letter like the pointed one', () => {
    for (const word of [...SPELL_WORDS, ...WORDS]) {
      const pieces = plainParts(word)
      expect(pieces, word.id).toHaveLength(letters(word.text).length)
      expect(pieces.join(''), word.id).toBe(word.plain ?? withoutNiqqud(word.text))
      pieces.forEach((piece, i) => expect(piece[0], `${word.id} ${i}`).toBe(letters(word.text)[i][0]))
    }
    expect(plainParts({ text: 'טָוָס', plain: 'טווס' })).toEqual(['ט', 'וו', 'ס'])
    expect(plainParts({ text: 'עִתּוֹן', plain: 'עיתון' })).toEqual(['עי', 'ת', 'ו', 'ן'])
  })

  it('each letter of each word has its niqqud (except silent and vowel letters)', () => {
    for (const w of SPELL_WORDS) {
      const ls = letters(w.text)
      ls.forEach((l, i) => {
        const last = i === ls.length - 1
        // A letter whose vowel is the ו after it (עוּ, כוֹ), a silent one, or the last one, needs no mark of its own.
        const vowelAfter = /^ו[ֹּ]$/.test(ls[i + 1] ?? '')
        const silent = 'אהיו'.includes(l[0]) || last || vowelAfter
        if (!silent) expect(l.length, `${w.id}: ${l}`).toBeGreaterThan(1)
      })
    }
  })

  it('the groups depend on the marks', () => {
    expect(groupOf('כּ')).toBe('kaf-kuf')
    expect(groupOf('כ')).toBe('het-chaf')
    expect(groupOf('בּ')).toBeNull()
    expect(groupOf('וּ')).toBeNull()
    expect(groupOf('שׁ')).toBeNull()
    expect(groupOf('שׂ')).toBe('samech-sin')
  })

  it('without niqqud is only the letters', () => {
    expect(withoutNiqqud('עוּגָה')).toBe('עוגה')
  })
})
