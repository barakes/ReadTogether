import { useEffect, useState } from 'react'
import { Blend } from './components/Blend'
import { ParentArea } from './components/ParentArea'
import { ParentGate } from './components/ParentGate'
import { Practice } from './components/Practice'
import { Twins } from './components/Twins'
import { type Answer, saveSession } from './engine/progress'
import { TEXT_SIZES, type TextSize, saveTextSize, savedTextSize } from './engine/settings'
import { prepareSounds, say } from './engine/voice'
import { Helper, ThemeContext } from './themes/Helper'
import { THEMES, type ThemeId, type WorldId, saveTheme, savedTheme } from './themes/themes'
import './App.css'

type Screen =
  | { name: 'choose' }
  | { name: 'home' }
  | { name: 'parent' }
  | { name: 'play'; world: WorldId }
  | { name: 'done'; world: WorldId; answers: Answer[] }

const WORLDS: { id: WorldId; title: string; sample: string }[] = [
  { id: 'listen', title: 'שׁוֹמְעִים וּבוֹחֲרִים', sample: 'בָּ בִּ' },
  { id: 'twins', title: 'תְּאוֹמִים', sample: 'ד ר' },
  { id: 'blend', title: 'מְחַבְּרִים', sample: 'בָּ+נָה' },
]

export default function App() {
  const [theme, setTheme] = useState<ThemeId | null>(() => savedTheme())
  const [screen, setScreen] = useState<Screen>(() => (savedTheme() ? { name: 'home' } : { name: 'choose' }))
  const [textSize, setTextSize] = useState<TextSize>(() => savedTextSize())
  const current = THEMES.find((t) => t.id === (theme ?? 'animals'))!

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
  const start = (world: WorldId) => {
    prepareSounds()
    setScreen({ name: 'play', world })
  }
  const finish = (world: WorldId) => (answers: Answer[]) => {
    saveSession({ world, at: new Date().toISOString(), answers })
    setScreen({ name: 'done', world, answers })
    void say('done')
  }
  const choose = (id: ThemeId) => {
    saveTheme(id)
    setTheme(id)
    setScreen({ name: 'home' })
  }

  let page
  if (screen.name === 'choose') {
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
        textSize={textSize}
        onTextSize={(size) => {
          saveTextSize(size)
          setTextSize(size)
        }}
        onChangeFriend={() => setScreen({ name: 'choose' })}
        onBack={() => setScreen({ name: 'home' })}
      />
    )
  } else if (screen.name === 'play') {
    if (screen.world === 'listen') page = <Practice onDone={finish('listen')} />
    else if (screen.world === 'twins') page = <Twins onDone={finish('twins')} />
    else page = <Blend onDone={finish('blend')} />
  } else if (screen.name === 'done') {
    const firstTry = screen.answers.filter((a) => a.tries === 1).length
    page = (
      <main className="center">
        <Helper mood="cheering" size={170} />
        <h1>סִיַּמְתֶּם!</h1>
        <div className="sticker" aria-label="מדבקה חדשה">{current.stickers[screen.world]}</div>
        <p className="for-parent">
          להורה: {firstTry} מתוך {screen.answers.length} נענו נכון בניסיון הראשון.
        </p>
        <div className="row">
          <button type="button" className="big" onClick={() => start(screen.world)}>עוֹד פַּעַם</button>
          <button type="button" className="big secondary" onClick={() => setScreen({ name: 'home' })}>לְכָל הָעוֹלָמוֹת</button>
        </div>
      </main>
    )
  } else {
    page = (
      <main className="center">
        <Helper size={150} />
        <h1>קוֹרְאִים בְּיַחַד</h1>
        <p className="subtitle">בְּאֵיזֶה עוֹלָם מְשַׂחֲקִים?</p>
        <div className="worlds">
          {WORLDS.map((w) => (
            <button key={w.id} type="button" className="world" onClick={() => start(w.id)}>
              <span className="world-sample" aria-hidden="true">{w.sample}</span>
              <span className="world-title">{w.title}</span>
            </button>
          ))}
        </div>
        <button type="button" className="link" onClick={() => setScreen({ name: 'choose' })}>לְהַחְלִיף חָבֵר</button>
        <ParentGate onOpen={() => setScreen({ name: 'parent' })} />
      </main>
    )
  }

  return <ThemeContext.Provider value={current.id}>{page}</ThemeContext.Provider>
}
