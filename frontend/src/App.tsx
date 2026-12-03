import { useState } from 'react'
import { type Answer, Practice } from './components/Practice'
import { prepareSounds, say } from './engine/voice'
import { Owl } from './themes/Owl'
import './App.css'

type Screen = 'start' | 'practice' | 'done'

export default function App() {
  const [screen, setScreen] = useState<Screen>('start')
  const [answers, setAnswers] = useState<Answer[]>([])

  if (screen === 'practice') {
    return (
      <Practice
        onDone={(a) => {
          setAnswers(a)
          setScreen('done')
          say('done')
        }}
      />
    )
  }

  if (screen === 'done') {
    const firstTry = answers.filter((a) => a.tries === 1).length
    return (
      <main className="center">
        <Owl mood="cheering" size={170} />
        <h1>סִיַּמְתֶּם!</h1>
        <div className="sticker" aria-label="מדבקה חדשה">🦔</div>
        <p className="for-parent">
          להורה: {firstTry} מתוך {answers.length} הברות זוהו בניסיון הראשון.
        </p>
        <button
          type="button"
          className="big"
          onClick={() => {
            prepareSounds()
            setScreen('practice')
          }}
        >
          עוֹד פַּעַם
        </button>
      </main>
    )
  }

  return (
    <main className="center">
      <Owl size={180} />
      <h1>קוֹרְאִים בְּיַחַד</h1>
      <p className="subtitle">שׁוֹמְעִים וּבוֹחֲרִים</p>
      <button
        type="button"
        className="big"
        onClick={() => {
          prepareSounds()
          setScreen('practice')
        }}
      >
        בּוֹאוּ נַתְחִיל
      </button>
    </main>
  )
}
