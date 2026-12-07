import { useEffect, useMemo, useState } from 'react'
import { SYLLABLES, type Syllable } from '../content/syllables'
import { listenSkill, makeSession } from '../engine/listenAndPick'
import { playSyllable, say } from '../engine/voice'
import { Helper } from '../themes/Helper'
import type { Weights } from '../engine/plan'
import type { Answer } from '../engine/progress'
import type { Mood } from '../themes/Owl'

/**
 * "Listen and pick": hear a syllable, tap its card. A wrong card fades and the syllable plays again;
 * there's no "wrong!" and nothing is lost. The right card: the owl cheers, and on to the next.
 */
export function Practice({ onDone, weights, level = 1 }: { onDone: (answers: Answer[]) => void; weights?: Weights; level?: number }) {
  const rounds = useMemo(() => makeSession(SYLLABLES, Math.random, weights, level), [weights, level])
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
      // The instruction first, then the syllable: after it ends, unless something else was played meanwhile.
      let gone = false
      say('pick').then((whole) => {
        if (whole && !gone) void playSyllable(round.target)
      })
      return () => {
        gone = true
      }
    }
    void playSyllable(round.target)
  }, [index, round])

  function pick(card: Syllable) {
    if (mood === 'cheering') return
    const triesNow = tries + 1
    setTries(triesNow)
    if (card.id !== round.target.id) {
      setFaded((f) => [...f, card.id])
      say('again').then((whole) => whole && playSyllable(round.target))
      return
    }
    setMood('cheering')
    const all = [...answers, { itemId: card.id, skill: listenSkill(card, level), tries: triesNow }]
    setAnswers(all)
    // On to the next only after "well done!" is heard to its end.
    say('yes').then(() =>
      setTimeout(() => {
        if (index + 1 < rounds.length) setIndex(index + 1)
        else onDone(all)
      }, 300),
    )
  }

  return (
    <main className="practice">
      <div className="progress" aria-label={`שאלה ${index + 1} מתוך ${rounds.length}`}>
        {rounds.map((r, i) => <span key={r.target.id} className={i < index ? 'dot done' : i === index ? 'dot now' : 'dot'} />)}
      </div>
      <Helper mood={mood} />
      <button type="button" className="listen" onClick={() => playSyllable(round.target)} aria-label="לשמוע שוב">
        <span aria-hidden="true">🔊</span>
      </button>
      <div className={round.options.length > 3 ? 'cards four' : 'cards'}>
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
