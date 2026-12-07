import { useCallback, useEffect, useRef, useState } from 'react'
import { Blend } from './components/Blend'
import { ParentArea } from './components/ParentArea'
import { ParentGate } from './components/ParentGate'
import { Practice } from './components/Practice'
import { ReadAloud } from './components/ReadAloud'
import { StoryTime } from './components/StoryTime'
import { Write } from './components/Write'
import { Spell } from './components/Spell'
import { OrderStory } from './components/OrderStory'
import { Match } from './components/Match'
import { nextSet } from './engine/matching'
import type { MatchSet } from './content/matching'
import { nextSequence } from './engine/order'
import type { SequenceStory } from './content/sequences'
import { hasLevels, levelAfter, levelOf, maxLevel, saveLevel } from './engine/levels'
import { FRIEND_PREFIX, nextStory } from './engine/stories'
import type { Story } from './content/stories'
import { Twins } from './components/Twins'
import { type Child, children as listChildren, plan, saveChildId, savedChildId, savedToken, sendPractices } from './engine/api'
import type { Weights } from './engine/plan'
import { type Answer, albumSlots, loadSessions, saveSession, sessionsOf, stickersOf } from './engine/progress'
import { TEXT_SIZES, type TextSize, saveTextSize, savedTextSize } from './engine/settings'
import { prepareSounds, say, stopSounds } from './engine/voice'
import { Helper, ThemeContext } from './themes/Helper'
import { THEMES, type ThemeId, type WorldId, saveTheme, savedTheme } from './themes/themes'
import './App.css'

type Screen =
  | { name: 'choose' }
  | { name: 'who' }
  | { name: 'home' }
  | { name: 'parent' }
  | { name: 'play'; world: WorldId; weights?: Weights; story?: Story; sequence?: SequenceStory; matchSet?: MatchSet }
  | { name: 'loading'; world: WorldId }
  | { name: 'done'; world: WorldId; answers: Answer[]; levelUp?: number }
  | { name: 'album' }

const WORLDS: { id: WorldId; title: string; sample: string }[] = [
  { id: 'listen', title: 'שׁוֹמְעִים וּבוֹחֲרִים', sample: 'בָּ בִּ' },
  { id: 'twins', title: 'תְּאוֹמִים', sample: 'ד ר' },
  { id: 'blend', title: 'מְחַבְּרִים', sample: 'בָּ+נָה' },
  { id: 'read', title: 'קוֹרְאִים בְּקוֹל', sample: 'מָטוֹס' },
  { id: 'story', title: 'סִפּוּרִים', sample: 'בָּא.' },
  { id: 'write', title: 'כּוֹתְבִים', sample: '✍️' },
  { id: 'spell', title: 'בַּלָּשֵׁי כְּתִיב', sample: 'א ע' },
  { id: 'order', title: 'סַדְּרוּ אֶת הַסִּפּוּר', sample: '1 2 3' },
  { id: 'match', title: 'מְתַחְבְּרִים', sample: '🕯️—🕎' },
]

export default function App() {
  const [theme, setTheme] = useState<ThemeId | null>(() => savedTheme())
  const [screen, setScreen] = useState<Screen>(() => (savedTheme() ? { name: 'home' } : { name: 'choose' }))
  const [textSize, setTextSize] = useState<TextSize>(() => savedTextSize())
  const current = THEMES.find((t) => t.id === (theme ?? 'animals'))!

  // Signed in (in the parent area): the account's children, and which of them is playing on this device.
  const [kids, setKids] = useState<Child[] | null>(null)
  const [childId, setChildId] = useState<number | null>(() => savedChildId())
  const child = kids?.find((c) => c.id === childId) ?? null

  const pickChild = useCallback((c: Child) => {
    saveChildId(c.id)
    setChildId(c.id)
    saveTheme(c.theme)
    setTheme(c.theme)
  }, [])

  const gotChildren = useCallback((k: Child[] | null) => {
    setKids(k)
    if (!k) setChildId(null)
  }, [])

  // On opening: with an account and more than one child, ask who's playing; with one child, it's them.
  useEffect(() => {
    const token = savedToken()
    if (!token) return
    void sendPractices(token) // any practice left unsent last time
    listChildren(token)
      .then((k) => {
        setKids(k)
        const saved = k.find((c) => c.id === savedChildId())
        if (k.length === 1) pickChild(k[0])
        else if (k.length > 1) {
          if (saved) pickChild(saved)
          setScreen((s) => (s.name === 'home' ? { name: 'who' } : s))
        }
      })
      .catch(() => {
        // No server or no longer signed in: practise on this device as before.
      })
  }, [pickChild])

  // Each practice gets a number. Leaving it in the middle changes the number, so a practice that
  // finishes after it was left (a sound that was still ending) isn't saved and doesn't open "done".
  const run = useRef(0)

  // The world's colours: App.css has a palette for each data-theme.
  useEffect(() => {
    document.documentElement.dataset.theme = current.id
  }, [current.id])

  // The size of the letters the child reads (set by the parent): App.css scales them by --scale.
  useEffect(() => {
    const scale = TEXT_SIZES.find((s) => s.id === textSize)!.scale
    document.documentElement.style.setProperty('--scale', String(scale))
  }, [textSize])

  // Sounds turn on only after a tap, so they're prepared when a world is chosen.
  // A signed-in child's practice leans on what's hard for them: the server's plan for that world.
  // If it doesn't come quickly (no internet, the server waking up), the practice starts without it.
  const start = (world: WorldId) => {
    prepareSounds()
    const mine = ++run.current
    const token = savedToken()
    if (world === 'match') {
      setScreen({ name: 'play', world, matchSet: nextSet(sessionsOf(loadSessions(), child?.id ?? null)) })
      return
    }
    if (world === 'order') {
      // Like a story: chosen once, when the world is opened.
      setScreen({ name: 'play', world, sequence: nextSequence(sessionsOf(loadSessions(), child?.id ?? null), Math.random) })
      return
    }
    if (world === 'story') {
      // The story is chosen once, when the world is opened, so it stays the same until it's read to the end.
      setScreen({ name: 'play', world, story: nextStory(sessionsOf(loadSessions(), child?.id ?? null), FRIEND_PREFIX[current.id]) })
      return
    }
    if (!token || !child || world === 'blend' || world === 'read' || world === 'write') {
      setScreen({ name: 'play', world })
      return
    }
    setScreen({ name: 'loading', world })
    plan(token, child.id, world)
      .catch((): Weights | undefined => undefined)
      .then((weights) => {
        if (mine === run.current) setScreen({ name: 'play', world, weights })
      })
  }
  const leave = () => {
    run.current++
    stopSounds()
    setScreen({ name: 'home' })
  }
  const finish = (world: WorldId) => {
    const mine = run.current
    return (answers: Answer[]) => {
      if (mine !== run.current) return
      finishPractice(world, answers)
    }
  }
  const finishPractice = (world: WorldId, answers: Answer[]) => {
    saveSession({ world, at: new Date().toISOString(), answers, sticker: current.stickers[world], child: child?.id })
    const token = savedToken()
    if (token && child) void sendPractices(token, { childId: child.id, world, answers })
    // A world with levels moves up after a practice that went well, and down, quietly, after a hard one.
    let levelUp: number | undefined
    if (hasLevels(world)) {
      const before = levelOf(world, child?.id ?? null)
      const after = levelAfter(before, answers, maxLevel(world))
      saveLevel(world, child?.id ?? null, after)
      if (after > before) levelUp = after
    }
    setScreen({ name: 'done', world, answers, levelUp })
    void say('done')
  }
  const choose = (id: ThemeId) => {
    saveTheme(id)
    setTheme(id)
    setScreen({ name: 'home' })
  }

  const stickers = stickersOf(loadSessions(), child?.id ?? null)

  let page
  if (screen.name === 'album') {
    const slots = albumSlots(stickers.length)
    page = (
      <main className="center">
        <h1>הַמַּדְבֵּקוֹת שֶׁלִּי</h1>
        <p className="subtitle">{stickers.length === 0 ? 'עוֹד אֵין. כָּל תִּרְגּוּל שֶׁמְּסַיְּמִים — מַדְבֵּקָה!' : `${stickers.length} מַדְבֵּקוֹת`}</p>
        <ol className="album" aria-label="אלבום המדבקות">
          {Array.from({ length: slots }, (_, i) => (
            <li key={i} className={i < stickers.length ? (i === stickers.length - 1 ? 'slot full newest' : 'slot full') : 'slot'}>
              {stickers[i] ?? ''}
            </li>
          ))}
        </ol>
        <button type="button" className="big secondary" onClick={() => setScreen({ name: 'home' })}>לְכָל הָעוֹלָמוֹת</button>
      </main>
    )
  } else if (screen.name === 'who' && kids && kids.length > 0) {
    page = (
      <main className="center">
        <h1>מִי מְשַׂחֵק?</h1>
        <div className="worlds">
          {kids.map((c) => (
            <button
              key={c.id}
              type="button"
              className="world friend"
              onClick={() => {
                pickChild(c)
                setScreen({ name: 'home' })
              }}
            >
              <Helper theme={c.theme} size={110} />
              <span className="world-title">{c.nickname}</span>
            </button>
          ))}
        </div>
      </main>
    )
  } else if (screen.name === 'choose') {
    page = (
      <main className="center">
        <h1>מִי יְשַׂחֵק אִתְּכֶם?</h1>
        <div className="worlds">
          {THEMES.map((t) => (
            <button key={t.id} type="button" className="world friend" onClick={() => choose(t.id)}>
              <Helper theme={t.id} size={110} />
              <span className="world-title">{t.helper}</span>
              <span className="friend-world">{t.title}</span>
            </button>
          ))}
        </div>
      </main>
    )
  } else if (screen.name === 'parent') {
    page = (
      <ParentArea
        theme={current.id}
        child={child}
        onPickChild={pickChild}
        onChildren={gotChildren}
        textSize={textSize}
        onTextSize={(size) => {
          saveTextSize(size)
          setTextSize(size)
        }}
        onChangeFriend={() => setScreen({ name: 'choose' })}
        onBack={() => setScreen({ name: 'home' })}
      />
    )
  } else if (screen.name === 'loading') {
    page = (
      <main className="center">
        <Helper mood="listening" size={150} />
        <p className="subtitle">רֶגַע...</p>
      </main>
    )
  } else if (screen.name === 'play') {
    const world =
      screen.world === 'listen' ? (
        <Practice key={run.current} onDone={finish('listen')} weights={screen.weights} />
      ) : screen.world === 'twins' ? (
        <Twins key={run.current} onDone={finish('twins')} weights={screen.weights} level={levelOf('twins', child?.id ?? null)} />
      ) : screen.world === 'blend' ? (
        <Blend key={run.current} onDone={finish('blend')} />
      ) : screen.world === 'read' ? (
        <ReadAloud key={run.current} onDone={finish('read')} />
      ) : screen.world === 'story' ? (
        <StoryTime key={run.current} story={screen.story!} onDone={finish('story')} />
      ) : screen.world === 'write' ? (
        <Write key={run.current} onDone={finish('write')} level={levelOf('write', child?.id ?? null)} />
      ) : screen.world === 'spell' ? (
        <Spell key={run.current} onDone={finish('spell')} weights={screen.weights} level={levelOf('spell', child?.id ?? null)} />
      ) : screen.world === 'order' ? (
        <OrderStory key={run.current} story={screen.sequence!} level={levelOf('order', child?.id ?? null)} onDone={finish('order')} />
      ) : (
        <Match key={run.current} set={screen.matchSet!} level={levelOf('match', child?.id ?? null)} onDone={finish('match')} />
      )
    page = (
      <>
        <button type="button" className="back" onClick={leave} aria-label="יציאה מהתרגול, לכל העולמות">
          <span aria-hidden="true">🏠</span> הַבַּיְתָה
        </button>
        {world}
      </>
    )
  } else if (screen.name === 'done') {
    const firstTry = screen.answers.filter((a) => a.tries === 1).length
    page = (
      <main className="center">
        <Helper mood="cheering" size={170} />
        <h1>סִיַּמְתֶּם!</h1>
        <div className="sticker" aria-label="מדבקה חדשה">{current.stickers[screen.world]}</div>
        {screen.levelUp && <p className="level-up">עֲלִיתֶם לְשָׁלָב {screen.levelUp}!</p>}
        <p className="for-parent">
          להורה: {firstTry} מתוך {screen.answers.length} נענו נכון בניסיון הראשון.
        </p>
        <div className="row">
          <button type="button" className="big" onClick={() => start(screen.world)}>עוֹד פַּעַם</button>
          <button type="button" className="big secondary" onClick={() => setScreen({ name: 'home' })}>לְכָל הָעוֹלָמוֹת</button>
        </div>
        <button type="button" className="link" onClick={() => setScreen({ name: 'album' })}>לָאַלְבּוֹם ({stickers.length})</button>
      </main>
    )
  } else {
    page = (
      <main className="center">
        <Helper size={150} />
        <h1>קוֹרְאִים בְּיַחַד</h1>
        {child && <p className="hello">שָׁלוֹם, {child.nickname}!</p>}
        <p className="subtitle">בְּאֵיזֶה עוֹלָם מְשַׂחֲקִים?</p>
        <div className="worlds">
          {WORLDS.map((w) => (
            <button key={w.id} type="button" className="world" onClick={() => start(w.id)}>
              <span className="world-sample" aria-hidden="true">{w.sample}</span>
              <span className="world-title">{w.title}</span>
              {hasLevels(w.id) && <span className="world-level">שָׁלָב {levelOf(w.id, child?.id ?? null)}</span>}
            </button>
          ))}
        </div>
        <button type="button" className="album-button" onClick={() => setScreen({ name: 'album' })}>
          <span className="album-stack" aria-hidden="true">{stickers.slice(-3).join('') || '📒'}</span>
          הַמַּדְבֵּקוֹת שֶׁלִּי ({stickers.length})
        </button>
        {kids && kids.length > 1 ? (
          <button type="button" className="link" onClick={() => setScreen({ name: 'who' })}>מִי מְשַׂחֵק?</button>
        ) : kids && kids.length === 1 ? null : (
          <button type="button" className="link" onClick={() => setScreen({ name: 'choose' })}>לְהַחְלִיף חָבֵר</button>
        )}
        <ParentGate onOpen={() => setScreen({ name: 'parent' })} />
      </main>
    )
  }

  return <ThemeContext.Provider value={current.id}>{page}</ThemeContext.Provider>
}
