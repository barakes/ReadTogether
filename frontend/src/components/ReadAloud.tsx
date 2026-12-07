import { useEffect, useMemo, useState } from 'react'
import { MAX_TRIES, makeReadItems } from '../engine/readAloud'
import { playSound, say } from '../engine/voice'
import { Helper } from '../themes/Helper'
import type { Answer } from '../engine/progress'
import type { Mood } from '../themes/Owl'

type Stage = 'reading' | 'slow' | 'heard' | 'solved'

/**
 * "Read aloud": the child reads the word, the parent beside them taps "read it right" or "again".
 * No microphone and nothing recorded: the parent is the judge.
 * Again once: the word splits into its syllables (a sentence into its words), each heard in turn, so the child
 * reads along; a word shown without niqqud gets its niqqud back.
 * Again twice: the whole word is heard, and the child says it after the voice.
 * A third time, or right: the picture shows, the word is heard, and on to the next.
 */
export function ReadAloud({ onDone, level = 1 }: { onDone: (answers: Answer[]) => void; level?: number }) {
  const words = useMemo(() => makeReadItems(Math.random, level), [level])
  const sentences = level === 3
  const [index, setIndex] = useState(0)
  const [tries, setTries] = useState(0)
  const [stage, setStage] = useState<Stage>('reading')
  const [answers, setAnswers] = useState<Answer[]>([])
  const [wasRight, setWasRight] = useState(false)
  const word = words[index]
  const mood: Mood = stage === 'solved' ? 'cheering' : 'listening'

  useEffect(() => {
    setTries(0)
    setStage('reading')
    if (index === 0) void say('readAloud')
  }, [index])

  async function syllableBySyllable() {
    if (!(await say('slowly'))) return
    for (const piece of word.pieces) {
      if (!(await playSound(piece.sound))) return
    }
  }

  function finish(triesNow: number, right: boolean) {
    setStage('solved')
    setWasRight(right)
    const all = [...answers, { itemId: word.id, skill: word.skill, tries: right ? triesNow : MAX_TRIES }]
    setAnswers(all)
    const next = () =>
      setTimeout(() => {
        if (index + 1 < words.length) setIndex(index + 1)
        else onDone(all)
      }, 400)
    playSound(word.whole).then((whole) => {
      if (whole && right) say('yes').then(next)
      else next()
    })
  }

  function mark(right: boolean) {
    if (stage === 'solved') return
    const triesNow = tries + 1
    setTries(triesNow)
    if (right || triesNow >= MAX_TRIES) {
      finish(triesNow, right)
      return
    }
    if (triesNow === 1) {
      setStage('slow')
      void syllableBySyllable()
    } else {
      setStage('heard')
      void playSound(word.whole)
    }
  }

  return (
    <main className="practice">
      <div className="progress" aria-label={`מילה ${index + 1} מתוך ${words.length}`}>
        {words.map((w, i) => <span key={w.id} className={i < index ? 'dot done' : i === index ? 'dot now' : 'dot'} />)}
      </div>
      <Helper mood={mood} size={110} />

      <div className="read-word" aria-live="polite">
        {stage === 'solved' && <div className="read-picture" aria-hidden="true">{word.picture}</div>}
        {stage === 'slow' ? (
          <div className={sentences ? 'parts many sentence-parts' : word.pieces.length > 3 ? 'parts many' : 'parts'}>
            {word.pieces.map((p, i) => (
              <button key={i} type="button" className="part" onClick={() => playSound(p.sound)} aria-label={p.text}>
                {p.text}
              </button>
            ))}
          </div>
        ) : (
          <p className={sentences ? 'word sentence' : 'word'}>{word.shown}</p>
        )}
      </div>

      <section className="for-parent-panel" aria-label="להורה">
        <p className="for-parent-title">
          {stage === 'reading' && 'להורה: הקשיבו לקריאה, וסמנו.'}
          {stage === 'slow' &&
            (sentences
              ? 'עכשיו מילה אחר מילה. בקשו מהילד לקרוא כל מילה, ואז את כל המשפט.'
              : level >= 4
                ? 'עכשיו עם ניקוד ובהברות. בקשו מהילד לקרוא כל הברה, ואז את כל המילה.'
                : 'עכשיו בהברות. בקשו מהילד לקרוא כל הברה, ואז את כל המילה.')}
          {stage === 'heard' && (sentences ? 'שמעתם את המשפט. בקשו מהילד לקרוא אותו שוב בעצמו.' : 'שמעתם את המילה. בקשו מהילד לקרוא אותה שוב בעצמו.')}
          {stage === 'solved' && (wasRight ? 'יופי! ממשיכים.' : sentences ? 'זה בסדר. נחזור למשפט הזה בפעם אחרת.' : 'זה בסדר. נחזור למילה הזאת בפעם אחרת.')}
        </p>
        <div className="row">
          <button type="button" className="big small mark-right" disabled={stage === 'solved'} onClick={() => mark(true)}>
            ✓ קרא נכון
          </button>
          <button type="button" className="big small secondary" disabled={stage === 'solved'} onClick={() => mark(false)}>
            ↻ עוד פעם
          </button>
        </div>
      </section>
    </main>
  )
}
