import { useEffect, useMemo, useState } from 'react'
import { blendHearsWord, makeBlendSession } from '../engine/blend'
import { playPart, playWord, say } from '../engine/voice'
import { Helper } from '../themes/Helper'
import type { Mood } from '../themes/Owl'
import type { Answer } from '../engine/progress'

type Stage = 'tap' | 'joined' | 'solved'

/**
 * "Blend": tap the syllable cards in order (right to left) and hear each one; then they slide together
 * into the word and the whole word is heard; then pick its picture. A card tapped out of turn isn't a mistake:
 * the card whose turn it is pulses and says itself.
 * Level 2: the word isn't said whole until the right picture is picked, so the child joins the syllables alone.
 * Level 3: longer words, up to four syllables, most with a shva.
 */
export function Blend({ onDone, level = 1 }: { onDone: (answers: Answer[]) => void; level?: number }) {
  const rounds = useMemo(() => makeBlendSession(Math.random, level), [level])
  const hearsWord = blendHearsWord(level)
  const [index, setIndex] = useState(0)
  const [next, setNext] = useState(0) // the card whose turn it is
  const [nudge, setNudge] = useState(false)
  const [stage, setStage] = useState<Stage>('tap')
  const [faded, setFaded] = useState<string[]>([])
  const [tries, setTries] = useState(0)
  const [answers, setAnswers] = useState<Answer[]>([])
  const round = rounds[index]
  const mood: Mood = stage === 'solved' ? 'cheering' : 'listening'

  useEffect(() => {
    setNext(0)
    setStage('tap')
    setFaded([])
    setTries(0)
    if (index === 0) void say('inOrder')
  }, [index])

  /** Level 2's "hear it again": the syllables one after another, never the word whole. */
  async function partsInTurn() {
    for (let k = 0; k < round.word.parts.length; k++) {
      if (!(await playPart(round.word, k))) return false
    }
    return true
  }

  /** What's heard again: the word, or at level 2 its syllables. */
  const again = () => (hearsWord ? playWord(round.word) : partsInTurn())

  function tapPart(i: number) {
    if (stage !== 'tap') return
    if (i !== next) {
      setNudge(true)
      setTimeout(() => setNudge(false), 700)
      void playPart(round.word, next)
      return
    }
    if (i + 1 < round.word.parts.length) {
      void playPart(round.word, i)
      setNext(i + 1)
      return
    }
    setNext(i + 1)
    // The last card: hear it to its end, then the cards join, the word is said whole, and then the question.
    playPart(round.word, i).then(() => {
      setStage('joined')
      if (hearsWord) playWord(round.word).then((whole) => whole && say('whichPicture'))
      else void say('whichPicture')
    })
  }

  function pickPicture(id: string) {
    if (stage !== 'joined') return
    const triesNow = tries + 1
    setTries(triesNow)
    if (id !== round.word.id) {
      setFaded((f) => [...f, id])
      say('again').then((whole) => whole && again())
      return
    }
    setStage('solved')
    const all = [...answers, { itemId: round.word.id, skill: `blend:${round.word.parts.length}`, tries: triesNow }]
    setAnswers(all)
    const onward = () =>
      setTimeout(() => {
        if (index + 1 < rounds.length) setIndex(index + 1)
        else onDone(all)
      }, 300)
    // At level 2 the word is heard now, for the first time: what the child put together.
    if (hearsWord) say('yes').then(onward)
    else playWord(round.word).then((whole) => (whole ? say('yes').then(onward) : onward()))
  }

  return (
    <main className="practice">
      <div className="progress" aria-label={`שאלה ${index + 1} מתוך ${rounds.length}`}>
        {rounds.map((r, i) => <span key={r.word.id} className={i < index ? 'dot done' : i === index ? 'dot now' : 'dot'} />)}
      </div>
      <Helper mood={mood} size={110} />
      <div className={['parts', round.word.parts.length > 3 ? 'many' : '', stage === 'tap' ? '' : 'joined'].join(' ')} aria-label={stage === 'tap' ? 'חלקי המילה' : round.word.text}>
        {round.word.parts.map((part, i) => (
          <button
            key={i}
            type="button"
            className={['part', i < next ? 'heard' : '', i === next && nudge ? 'nudge' : ''].join(' ')}
            onClick={() => (stage === 'tap' ? tapPart(i) : stage === 'solved' ? playWord(round.word) : again())}
            aria-label={part.text}
          >
            {part.text}
          </button>
        ))}
      </div>
      {stage !== 'tap' && (
        <div className="cards">
          {round.pictures.map((w) => (
            <button
              key={w.id}
              type="button"
              className={['card', 'picture-card', faded.includes(w.id) ? 'faded' : '', stage === 'solved' && w.id === round.word.id ? 'right' : ''].join(' ')}
              disabled={faded.includes(w.id)}
              onClick={() => pickPicture(w.id)}
              aria-label={`תמונה ${round.pictures.indexOf(w) + 1}`}
            >
              {w.picture}
            </button>
          ))}
        </div>
      )}
    </main>
  )
}
