import { describe, expect, it } from 'vitest'
import { SPOKEN, STORIES, bare, sentenceFile, spokenSentence, spokenWord, storyWordFile, wordsOf } from '../content/stories'
import type { Session } from './progress'
import { nextStory, sentenceItem } from './stories'

describe('the stories', () => {
  it('each has a title and 3 to 5 sentences, every sentence with niqqud and a picture', () => {
    expect(new Set(STORIES.map((s) => s.id)).size).toBe(STORIES.length)
    for (const story of STORIES) {
      expect(story.sentences.length).toBeGreaterThanOrEqual(3)
      expect(story.sentences.length).toBeLessThanOrEqual(5)
      for (const s of story.sentences) {
        expect(s.text).toMatch(/[ְ-ׇ]/)
        expect(s.picture.length).toBeGreaterThan(0)
      }
    }
  })

  it('every word of every sentence is pointed: no Hebrew word without a single vowel mark', () => {
    for (const story of STORIES)
      for (const s of story.sentences)
        for (const w of wordsOf(s)) expect(bare(w), `${story.id}: ${w}`).toMatch(/[ְ-ׇ]|וּ|ו/)
  })

  it('answers and audio files have names the server and the files accept', () => {
    for (const story of STORIES)
      story.sentences.forEach((s, i) => {
        expect(sentenceItem(story, i)).toMatch(/^[a-z0-9-]{1,40}$/)
        expect(sentenceFile(story, i)).toMatch(/^[a-z0-9-]+$/)
        for (const w of wordsOf(s)) expect(storyWordFile(w)).toMatch(/^x-[a-z0-9]+$/)
      })
  })

  it('the same word gets the same file, with or without punctuation', () => {
    expect(storyWordFile('סוּס.')).toBe(storyWordFile('סוּס'))
    expect(storyWordFile('סוּס')).not.toBe(storyWordFile('בָּא'))
  })
})

describe('which story comes next', () => {
  const read = (id: string): Session => ({ world: 'story', at: '2026-12-03T10:00:00Z', answers: [{ itemId: `${id}-1`, skill: 'read:sentence', tries: 1 }] })

  it("the friend's story first, then one not read yet", () => {
    expect(nextStory([], 'ball-').id).toMatch(/^ball-/)
    const first = nextStory([], 'ball-')
    const second = nextStory([read(first.id)], 'ball-')
    expect(second.id).not.toBe(first.id)
    expect(second.id).toMatch(/^ball-/)
    expect(nextStory([read('ball-pitch'), read('ball-dog')], 'ball-').id).not.toMatch(/^ball-/)
  })
})

describe('words the voice says wrong', () => {
  it('a word with a patah under its last ח or ע is given to the voice without niqqud, alone and in its sentence', () => {
    expect(spokenWord('תַּפּוּחַ.')).toBe('תפוח')
    const sentence = { text: 'הַסּוּס אוֹכֵל תַּפּוּחַ.', picture: '🍎' }
    expect(spokenSentence(sentence)).toBe('הַסּוּס אוֹכֵל תפוח.')
  })

  it('every such word in the stories is on the list', () => {
    for (const story of STORIES)
      for (const s of story.sentences)
        for (const w of wordsOf(s)) if (/[חע]ַ$/.test(bare(w))) expect(SPOKEN[bare(w)], w).toBeDefined()
  })
})
