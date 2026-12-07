import { useEffect, useMemo, useState } from 'react'
import { blankAt } from '../content/spelling'
import { letters, plainParts } from '../content/twins'
import type { Weights } from '../engine/plan'
import type { Answer } from '../engine/progress'
import { makeSpellSession, showsNiqqud, showsPicture, spellSkill } from '../engine/spelling'
import { playWord, say } from '../engine/voice'
import { Helper } from '../themes/Helper'
import type { Mood } from '../themes/Owl'

/**
 * "Spelling detectives": a word is heard, and shown with a letter missing that sounds like others (עוּגָה or אוּגָה?).
 * Hearing it doesn't help: the child has to know how it's written. A wrong tile fades; the right one fills the gap.
 * At higher levels the picture, then the niqqud, are taken away, and then two letters are missing.
 */
export function Spell({ onDone, weights, level }: { onDone: (answers: Answer[]) => void; weights?: Weights; level: number }) {
  const rounds = useMemo(() => makeSpellSession(Math.random, level, weights), [level, weights])
  const [index, setIndex] = useState(0)
  const [step, setStep] = useState(0)
  const [faded, setFaded] = useState<string[]>([])
  const [tries, setTries] = useState(0)
  const [mood, setMood] = useState<Mood>('listening')
  const [answers, setAnswers] = useState<Answer[]>([])
  const round = rounds[index]
  const parts = letters(round.word.text)
  const solved = mood === 'cheering'

  useEffect(() => {
    setStep(0)
    setFaded([])
    setTries(0)
    setMood('listening')
    if (index === 0) {
      let gone = false
      say('spell').then((whole) => whole && !gone && playWord(round.word))
      return () => {
        gone = true
      }
    }
    void playWord(round.word)
  }, [index, round])

  function pick(tile: string) {
    if (solved) return
    const place = round.blanks[step]
    const right = blankAt(round.word, place)
    const triesNow = tries + 1
    if (tile !== right.tile) {
      setTries(triesNow)
      setFaded((f) => [...f, tile])
      void say('tryAgain')
      return
    }
    const all = [...answers, { itemId: round.word.id, skill: spellSkill(right.group), tries: triesNow }]
    setAnswers(all)
    if (step + 1 < round.blanks.length) {
      // The next missing letter in the same word.
      setStep(step + 1)
      setFaded([])
      setTries(0)
      return
    }
    setMood('cheering')
    playWord(round.word).then(() =>
      setTimeout(() => {
        if (index + 1 < rounds.length) setIndex(index + 1)
        else onDone(all)
      }, 600),
    )
  }

  const filled = (i: number) => solved || round.blanks.indexOf(i) < step
  const plain = plainParts(round.word)
  const shown = (i: number) => (showsNiqqud(level) || solved ? parts[i] : plain[i])

  return (
    <main className="practice">
      <div className="progress" aria-label={`מילה ${index + 1} מתוך ${rounds.length}`}>
        {rounds.map((r, i) => <span key={`${r.word.id}-${i}`} className={i < index ? 'dot done' : i === index ? 'dot now' : 'dot'} />)}
      </div>
      <Helper mood={mood} size={100} />
      <button type="button" className={showsPicture(level) || solved ? 'picture' : 'picture listen-only'} onClick={() => playWord(round.word)} aria-label="לשמוע את המילה">
        <span aria-hidden="true">{showsPicture(level) || solved ? round.word.picture : '🔊'}</span>
      </button>
      <p className="word" aria-label={solved ? round.word.text : 'מילה עם אות חסרה'}>
        {parts.map((_, i) =>
          round.blanks.includes(i) ? (
            <span key={i} className={filled(i) ? 'gap filled' : i === round.blanks[step] ? 'gap now' : 'gap'}>
              {filled(i) ? shown(i) : ''}
            </span>
          ) : (
            <span key={i}>{shown(i)}</span>
          ),
        )}
      </p>
      <div className="cards">
        {round.options[step].map((tile) => (
          <button
            key={tile}
            type="button"
            className={['card', faded.includes(tile) ? 'faded' : '', solved && tile === blankAt(round.word, round.blanks[step]).tile ? 'right' : ''].join(' ')}
            disabled={faded.includes(tile)}
            onClick={() => pick(tile)}
            aria-label={tile}
          >
            {tile}
          </button>
        ))}
      </div>
    </main>
  )
}
