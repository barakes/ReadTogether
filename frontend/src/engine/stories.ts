import { STORIES, type Story } from '../content/stories'
import type { Session } from './progress'

/** After this many tries the sentence is read to the child, and the story goes on. */
export const MAX_TRIES = 3

/** The skill every sentence practises. */
export const STORY_SKILL = 'read:sentence'

/** The answer's item: which sentence of which story. */
export const sentenceItem = (story: Story, index: number) => `${story.id}-${index + 1}`

/**
 * The next story for a child: the one they've read the fewest times, and among those, their friend's first,
 * so they get to know them all and still read about their own friend.
 */
export function nextStory(sessions: Session[], friendPrefix: string): Story {
  const times = (story: Story) =>
    sessions.filter((s) => s.world === 'story' && s.answers.some((a) => a.itemId.startsWith(`${story.id}-`))).length
  return [...STORIES].sort((a, b) => {
    const byTimes = times(a) - times(b)
    if (byTimes !== 0) return byTimes
    return Number(b.id.startsWith(friendPrefix)) - Number(a.id.startsWith(friendPrefix))
  })[0]
}

/** The friend's stories start with this: owl-, ball-, robot-. */
export const FRIEND_PREFIX = { animals: 'owl-', sport: 'ball-', space: 'robot-' } as const
