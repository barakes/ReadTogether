import type { ReactElement } from 'react'
import { Blend } from '../components/Blend'
import { Match } from '../components/Match'
import { OrderStory } from '../components/OrderStory'
import { Practice } from '../components/Practice'
import { ReadAloud } from '../components/ReadAloud'
import { Spell } from '../components/Spell'
import { StoryTime } from '../components/StoryTime'
import { Twins } from '../components/Twins'
import { Write } from '../components/Write'
import type { MatchSet } from '../content/matching'
import type { SequenceStory } from '../content/sequences'
import type { Story } from '../content/stories'
import { nextSet } from '../engine/matching'
import { nextSequence } from '../engine/order'
import type { Weights } from '../engine/plan'
import type { Answer, Session } from '../engine/progress'
import { FRIEND_PREFIX, nextStory } from '../engine/stories'
import type { ThemeId } from '../themes/themes'
import type { GroupId, WorldId } from './ids'

// Every world, in one place: its names, where it sits on the home screen, its levels, and how it's played.
// A new world is one more entry here (and its id in ids.ts, and on the server).

export interface Play {
  level: number
  weights?: Weights
  /** What was chosen when the world was opened (a story, a set), so it stays the same to the end. */
  chosen: unknown
  onDone: (answers: Answer[]) => void
}

export interface World {
  id: WorldId
  /** For the child, with niqqud. */
  title: string
  /** For the parent. */
  parentName: string
  /** On its tile: a taste of what's inside. */
  sample: string
  group: GroupId
  /** What each level is, for the parent; none: the world has no levels. */
  levels?: string[]
  /** The server's plan (what's hard for this child) is asked for before it starts. */
  usesPlan?: boolean
  /** Chosen once, when the world is opened. */
  choose?: (from: { sessions: Session[]; theme: ThemeId }) => unknown
  play: (p: Play) => ReactElement
}

export const WORLDS: World[] = [
  {
    id: 'listen',
    title: 'שׁוֹמְעִים וּבוֹחֲרִים',
    parentName: 'שומעים ובוחרים',
    sample: 'בָּ בִּ',
    group: 'read',
    usesPlan: true,
    levels: ['קמץ או חיריק', 'כל התנועות, ארבעה קלפים', 'אותיות שנשמעות דומה (ב/פ, ד/ת, ג/ק, ז/ס)'],
    play: (p) => <Practice onDone={p.onDone} weights={p.weights} level={p.level} />,
  },
  {
    id: 'twins',
    title: 'תְּאוֹמִים',
    parentName: 'תאומים',
    sample: 'ד ר',
    group: 'read',
    usesPlan: true,
    levels: ['שתי אותיות דומות, עם תמונה', 'שלוש־ארבע אותיות דומות', 'בלי תמונה', 'בלי ניקוד'],
    play: (p) => <Twins onDone={p.onDone} weights={p.weights} level={p.level} />,
  },
  {
    id: 'blend',
    title: 'מְחַבְּרִים',
    parentName: 'מחברים',
    sample: 'בָּ+נָה',
    group: 'read',
    levels: ['שומעים את ההברות ואת המילה', 'שומעים רק את ההברות, ומחברים לבד', 'מילים ארוכות, עם שווא'],
    play: (p) => <Blend onDone={p.onDone} level={p.level} />,
  },
  {
    id: 'read',
    title: 'קוֹרְאִים בְּקוֹל',
    parentName: 'קוראים בקול',
    sample: 'מָטוֹס',
    group: 'read',
    levels: ['מילים של שתיים־שלוש הברות', 'מילים ארוכות, עם שווא', 'משפטים קצרים', 'בלי ניקוד, כמו בספרים של כיתה ג׳'],
    play: (p) => <ReadAloud onDone={p.onDone} level={p.level} />,
  },
  {
    id: 'story',
    title: 'סִפּוּרִים',
    parentName: 'סיפורים',
    sample: 'בָּא.',
    group: 'read',
    choose: ({ sessions, theme }) => nextStory(sessions, FRIEND_PREFIX[theme]),
    play: (p) => <StoryTime story={p.chosen as Story} onDone={p.onDone} />,
  },
  {
    id: 'write',
    title: 'כּוֹתְבִים',
    parentName: 'כותבים',
    sample: '✍️',
    group: 'write',
    levels: ['עוקבים אחרי אות מלאה', 'רק קו המתאר של האות', 'האות מופיעה לרגע, וכותבים מהזיכרון'],
    play: (p) => <Write onDone={p.onDone} level={p.level} />,
  },
  {
    id: 'spell',
    title: 'בַּלָּשֵׁי כְּתִיב',
    parentName: 'בלשי כתיב',
    sample: 'א ע',
    group: 'write',
    usesPlan: true,
    levels: [
      'שתי אפשרויות, עם תמונה',
      'כל האותיות שנשמעות דומה',
      'בלי תמונה',
      'בלי ניקוד, כמו בספרים של כיתה ג׳',
      'שתי אותיות חסרות במילה',
    ],
    play: (p) => <Spell onDone={p.onDone} weights={p.weights} level={p.level} />,
  },
  {
    id: 'order',
    title: 'סַדְּרוּ אֶת הַסִּפּוּר',
    parentName: 'סדרו את הסיפור',
    sample: '1 2 3',
    group: 'understand',
    levels: ['הקלף הראשון כבר במקום', 'כל הקלפים מבולבלים', 'בלי תמונות'],
    choose: ({ sessions }) => nextSequence(sessions, Math.random),
    play: (p) => <OrderStory story={p.chosen as SequenceStory} level={p.level} onDone={p.onDone} />,
  },
  {
    id: 'match',
    title: 'מְתַחְבְּרִים',
    parentName: 'מתחברים',
    sample: '🕯️—🕎',
    group: 'understand',
    levels: ['שלושה זוגות, עם תמונות', 'חמישה זוגות, רק מילים', 'ועוד מילה אחת שלא שייכת לאף אחת'],
    choose: ({ sessions }) => nextSet(sessions),
    play: (p) => <Match set={p.chosen as MatchSet} level={p.level} onDone={p.onDone} />,
  },
]

export const worldOf = (id: WorldId) => WORLDS.find((w) => w.id === id)!
export const hasLevels = (id: WorldId) => !!worldOf(id).levels
export const maxLevel = (id: WorldId) => worldOf(id).levels?.length ?? 1
