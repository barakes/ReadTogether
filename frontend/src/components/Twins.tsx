import { useEffect, useMemo, useState } from 'react'
import { blankIndex, letters } from '../content/twins'
import { makeTwinSession, twinShowsNiqqud, twinShowsPicture } from '../engine/twins'
import { withoutNiqqud } from '../content/spelling'
import { playWord, say } from '../engine/voice'
import { Helper } from '../themes/Helper'
import type { Mood } from '../themes/Owl'
import type { Weights } from '../engine/plan'
import type { Answer } from '../engine/progress'

/**
 * "Twins": a picture, its word with one letter missing, and two letters that look alike.
 * The word is heard; the child picks the missing letter. A wrong letter fades and the word plays again;
 * the right one fills the gap, and the whole word is heard once more.
 */
export function Twins({ onDone, weights, level = 1 }: { onDone: (answers: Answer[]) => void; weights?: Weights; level?: number }) {
  const rounds = useMemo(() => makeTwinSession(Math.random, weights, level), [weights, level])
  const [index, setIndex] = useState(0)
  const [faded, setFaded] = useState<string[]>([])
  const [tries, setTries] = useState(0)
  const [mood, setMood] = useState<Mood>('listening')
  const [answers, setAnswers] = useState<Answer[]>([])
  const round = rounds[index]
  const parts = letters(round.word.text)
  const blank = blankIndex(round.word)
  const solved = mood === 'cheering'

  useEffect(() => {
    setFaded([])
    setTries(0)
    setMood('listening')
    if (index === 0) {
      let gone = false
      say('missing').then((whole) => {
        if (whole && !gone) void playWord(round.word)
      })
      return () => {
        gone = true
      }
    }
    void playWord(round.word)
  }, [index, round])

  function pick(letter: string) {
    if (solved) return
    const triesNow = tries + 1
    setTries(triesNow)
    if (letter !== round.word.letter) {
      setFaded((f) => [...f, letter])
      say('again').then((whole) => whole && playWord(round.word))
      return
    }
    setMood('cheering')
    const all = [...answers, { itemId: round.word.id, skill: `pair:${round.word.pair}`, tries: triesNow }]
    setAnswers(all)
    // The whole word once more, heard to its end, then on to the next.
    playWord(round.word).then(() =>
      setTimeout(() => {
        if (index + 1 < rounds.length) setIndex(index + 1)
        else onDone(all)
      }, 500),
    )
  }

  return (
    <main className="practice">
      <div className="progress" aria-label={`שאלה ${index + 1} מתוך ${rounds.length}`}>
        {rounds.map((r, i) => <span key={r.word.id} className={i < index ? 'dot done' : i === index ? 'dot now' : 'dot'} />)}
      </div>
      <Helper mood={mood} size={110} />
      <button
        type="button"
        className={twinShowsPicture(level) || solved ? 'picture' : 'picture listen-only'}
        onClick={() => playWord(round.word)}
        aria-label="לשמוע את המילה"
      >
        <span aria-hidden="true">{twinShowsPicture(level) || solved ? round.word.picture : '🔊'}</span>
      </button>
      <p className="word" aria-label={solved ? round.word.text : 'מילה עם אות חסרה'}>
        {parts.map((part, i) =>
          i === blank ? (
            <span key={i} className={solved ? 'gap filled' : 'gap'}>{solved ? part : ''}</span>
          ) : (
            <span key={i}>{twinShowsNiqqud(level) || solved ? part : withoutNiqqud(part)}</span>
          ),
        )}
      </p>
      <div className="cards">
        {round.options.map((letter) => (
          <button
            key={letter}
            type="button"
            className={['card', faded.includes(letter) ? 'faded' : '', solved && letter === round.word.letter ? 'right' : ''].join(' ')}
            disabled={faded.includes(letter)}
            onClick={() => pick(letter)}
            aria-label={letter}
          >
            {letter}
          </button>
        ))}
      </div>
    </main>
  )
}
