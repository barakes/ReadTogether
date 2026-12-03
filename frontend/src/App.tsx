import { useState } from 'react'
import { type Answer, Practice } from './components/Practice'
import { Blend } from './components/Blend'
import { Twins } from './components/Twins'
import { prepareSounds, say } from './engine/voice'
import { Owl } from './themes/Owl'
import './App.css'

type World = 'listen' | 'twins' | 'blend'
type Screen = { name: 'home' } | { name: 'play'; world: World } | { name: 'done'; world: World; answers: Answer[] }

const WORLDS: { id: World; title: string; sample: string }[] = [
  { id: 'listen', title: 'שׁוֹמְעִים וּבוֹחֲרִים', sample: 'בָּ בִּ' },
  { id: 'twins', title: 'תְּאוֹמִים', sample: 'ד ר' },
  { id: 'blend', title: 'מְחַבְּרִים', sample: 'בָּ+נָה' },
]

const STICKERS: Record<World, string> = { listen: '🦔', twins: '🦊', blend: '🐢' }

export default function App() {
  const [screen, setScreen] = useState<Screen>({ name: 'home' })

  // Sounds turn on only after a tap, so they're prepared when a world is chosen.
  const start = (world: World) => {
    prepareSounds()
    setScreen({ name: 'play', world })
  }
  const finish = (world: World) => (answers: Answer[]) => {
    setScreen({ name: 'done', world, answers })
    say('done')
  }

  if (screen.name === 'play') {
    if (screen.world === 'listen') return <Practice onDone={finish('listen')} />
    if (screen.world === 'twins') return <Twins onDone={finish('twins')} />
    return <Blend onDone={finish('blend')} />
  }

  if (screen.name === 'done') {
    const firstTry = screen.answers.filter((a) => a.tries === 1).length
    return (
      <main className="center">
        <Owl mood="cheering" size={170} />
        <h1>סִיַּמְתֶּם!</h1>
        <div className="sticker" aria-label="מדבקה חדשה">{STICKERS[screen.world]}</div>
        <p className="for-parent">
          להורה: {firstTry} מתוך {screen.answers.length} נענו נכון בניסיון הראשון.
        </p>
        <div className="row">
          <button type="button" className="big" onClick={() => start(screen.world)}>עוֹד פַּעַם</button>
          <button type="button" className="big secondary" onClick={() => setScreen({ name: 'home' })}>לְכָל הָעוֹלָמוֹת</button>
        </div>
      </main>
    )
  }

  return (
    <main className="center">
      <Owl size={150} />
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
    </main>
  )
}
