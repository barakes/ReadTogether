import { useEffect, useMemo, useState } from 'react'
import { SYLLABLES, type Syllable } from '../content/syllables'
import { makeSession } from '../engine/listenAndPick'
import { playSyllable, say } from '../engine/voice'
import { Owl, type Mood } from '../themes/Owl'

/** One answer, kept for now in memory; later it goes to the server, to adapt the next practice. */
export interface Answer {
  syllableId: string
  tries: number
}

/**
 * "Listen and pick": hear a syllable, tap its card. A wrong card fades and the syllable plays again;
 * there's no "wrong!" and nothing is lost. The right card: the owl cheers, and on to the next.
 */
export function Practice({ onDone }: { onDone: (answers: Answer[]) => void }) {
  const rounds = useMemo(() => makeSession(SYLLABLES, Math.random), [])
  const [index, setIndex] = useState(0)
  const [faded, setFaded] = useState<string[]>([])
  const [tries, setTries] = useState(0)
  const [mood, setMood] = useState<Mood>('listening')
  const [answers, setAnswers] = useState<Answer[]>([])
  const round = rounds[index]

  // Each new round: say what to do (first round only), then play the syllable.
  useEffect(() => {
    setFaded([])
    setTries(0)
    setMood('listening')
    if (index === 0) {
      say('pick')
      const t = setTimeout(() => playSyllable(round.target), 1800)
      return () => clearTimeout(t)
    }
    playSyllable(round.target)
  }, [index, round])

  function pick(card: Syllable) {
    if (mood === 'cheering') return
    const triesNow = tries + 1
    setTries(triesNow)
    if (card.id !== round.target.id) {
      setFaded((f) => [...f, card.id])
      say('again')
      setTimeout(() => playSyllable(round.target), 1300)
      return
    }
    setMood('cheering')
    say('yes')
    const all = [...answers, { syllableId: card.id, tries: triesNow }]
    setAnswers(all)
    setTimeout(() => {
      if (index + 1 < rounds.length) setIndex(index + 1)
      else onDone(all)
    }, 1600)
  }

  return (
    <main className="practice">
      <div className="progress" aria-label={`שאלה ${index + 1} מתוך ${rounds.length}`}>
        {rounds.map((r, i) => <span key={r.target.id} className={i < index ? 'dot done' : i === index ? 'dot now' : 'dot'} />)}
      </div>
      <Owl mood={mood} />
      <button type="button" className="listen" onClick={() => playSyllable(round.target)} aria-label="לשמוע שוב">
        <span aria-hidden="true">🔊</span>
      </button>
      <div className="cards">
        {round.options.map((card) => (
          <button
            key={card.id}
            type="button"
            className={['card', faded.includes(card.id) ? 'faded' : '', mood === 'cheering' && card.id === round.target.id ? 'right' : ''].join(' ')}
            disabled={faded.includes(card.id)}
            onClick={() => pick(card)}
            aria-label={card.text}
          >
            {card.text}
          </button>
        ))}
      </div>
    </main>
  )
}
