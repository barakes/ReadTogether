// The worlds, by id. The server keeps the same list (PracticeService.WORLDS): a practice of a world it doesn't
// know is refused, so a new world goes in both.
export const WORLD_IDS = ['listen', 'twins', 'blend', 'read', 'story', 'write', 'spell', 'order', 'match'] as const

export type WorldId = (typeof WORLD_IDS)[number]

/** The home screen's groups: reading, writing, understanding. */
export type GroupId = 'read' | 'write' | 'understand'

export const GROUPS: { id: GroupId; title: string; parentName: string }[] = [
  { id: 'read', title: 'קוֹרְאִים', parentName: 'קריאה' },
  { id: 'write', title: 'כּוֹתְבִים', parentName: 'כתיבה' },
  { id: 'understand', title: 'מְבִינִים', parentName: 'הבנה' },
]
