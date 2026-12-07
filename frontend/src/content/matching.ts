// "Connect": two columns of things that go together (candles and a hanukkiah, a bee and honey).
// The child joins each pair with a line. Grouped in sets by what joins them.

export interface Item {
  text: string
  /** Shown at level 1 only; some things (a verb, נ ג ה פ) have none. */
  picture?: string
}

export interface MatchSet {
  id: string
  /** For the child, at the top: what joins the pairs. */
  title: string
  pairs: [Item, Item][]
  /** At level 3: one more on the second side, that goes with none of them. */
  decoy: Item
}

const i = (text: string, picture?: string): Item => ({ text, picture })

export const MATCH_SETS: MatchSet[] = [
  {
    id: 'hanukkah',
    title: 'מָה שַׁיָּךְ לַחֲנֻכָּה?',
    pairs: [
      [i('נֵרוֹת', '🕯️'), i('חֲנֻכִּיָּה', '🕎')],
      [i('נ ג ה פ'), i('סְבִיבוֹן', '🌀')],
      [i('זֵיתִים', '🫒'), i('שֶׁמֶן זַיִת', '🫗')],
      [i('סֻפְגָּנִיָּה', '🍩'), i('רִבָּה', '🍓')],
      [i('מַכַּבִּים', '🛡️'), i('נֵס', '✨')],
    ],
    decoy: i('מַצָּה', '🫓'),
  },
  {
    id: 'comes-from',
    title: 'מֵאֵיפֹה זֶה בָּא?',
    pairs: [
      [i('פָּרָה', '🐄'), i('חָלָב', '🥛')],
      [i('דְּבוֹרָה', '🐝'), i('דְּבַשׁ', '🍯')],
      [i('תַּרְנְגֹלֶת', '🐔'), i('בֵּיצָה', '🥚')],
      [i('עֵץ', '🌳'), i('תַּפּוּחַ', '🍎')],
      [i('כִּבְשָׂה', '🐑'), i('צֶמֶר', '🧶')],
    ],
    decoy: i('אֶבֶן', '🪨'),
  },
  {
    id: 'what-for',
    title: 'מָה עוֹשִׂים עִם זֶה?',
    pairs: [
      [i('מִסְפָּרַיִם', '✂️'), i('לִגְזֹר')],
      [i('עִפָּרוֹן', '✏️'), i('לִכְתֹּב')],
      [i('מִבְרֶשֶׁת', '🪥'), i('לְצַחְצֵחַ שִׁנַּיִם')],
      [i('מַפְתֵּחַ', '🔑'), i('לִפְתֹּחַ דֶּלֶת')],
      [i('מַגֶּבֶת', '🧺'), i('לְהִתְנַגֵּב')],
    ],
    decoy: i('לָעוּף'),
  },
  {
    id: 'homes',
    title: 'מִי גָּר אֵיפֹה?',
    pairs: [
      [i('דְּבוֹרָה', '🐝'), i('כַּוֶּרֶת')],
      [i('צִפּוֹר', '🐦'), i('קֵן', '🪺')],
      [i('כֶּלֶב', '🐕'), i('מְלוּנָה')],
      [i('דָּג', '🐟'), i('אַקְוַרְיוּם')],
      [i('סוּס', '🐴'), i('אֻרְוָה')],
    ],
    decoy: i('עָנָן', '☁️'),
  },
  {
    id: 'opposites',
    title: 'מָה הַהֵפֶךְ?',
    pairs: [
      [i('גָּדוֹל', '🐘'), i('קָטָן', '🐭')],
      [i('חַם', '🔥'), i('קַר', '🧊')],
      [i('יוֹם', '☀️'), i('לַיְלָה', '🌙')],
      [i('לְמַעְלָה', '⬆️'), i('לְמַטָּה', '⬇️')],
      [i('שָׂמֵחַ', '😊'), i('עָצוּב', '😢')],
    ],
    decoy: i('מָהִיר', '🐆'),
  },
]
