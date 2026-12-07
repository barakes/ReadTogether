import { useEffect, useMemo, useState } from 'react'
import type { SequenceStory } from '../content/sequences'
import { ORDER_SKILL, RETELL_SKILL, TITLE_SKILL, check, firstCardGiven, mixCards, orderShowsPictures } from '../engine/order'
import type { Answer } from '../engine/progress'
import { say } from '../engine/voice'
import { Helper } from '../themes/Helper'
import type { Mood } from '../themes/Owl'

type Stage = 'order' | 'tell' | 'title' | 'end'
const MAX_TELL = 3

/**
 * "Put the story in order": the story's cards are mixed up; the child taps them in order (1, 2, 3...).
 * A tapped card can be tapped again to take it back. When all are placed, the right ones stay, the rest go back.
 * Then the child tells the story to the parent in their own words, picks the title, and gets words to copy at home.
 */
export function OrderStory({ story, level, onDone }: { story: SequenceStory; level: number; onDone: (answers: Answer[]) => void }) {
  const count = story.cards.length
  const keepFirst = firstCardGiven(level)
  const shown = useMemo(() => mixCards(count, Math.random, keepFirst), [count, keepFirst])
  // places[n] is the card put n-th, or null.
  const [places, setPlaces] = useState<(number | null)[]>(() => Array.from({ length: count }, (_, i) => (keepFirst && i === 0 ? 0 : null)))
  const [locked, setLocked] = useState<number[]>(() => (keepFirst ? [0] : []))
  const [stage, setStage] = useState<Stage>('order')
  const [orderTries, setOrderTries] = useState(0)
  const [tellTries, setTellTries] = useState(0)
  const [titleTries, setTitleTries] = useState(0)
  const [faded, setFaded] = useState<string[]>([])
  const [answers, setAnswers] = useState<Answer[]>([])
  const [checking, setChecking] = useState(false)
  const mood: Mood = stage === 'end' ? 'cheering' : 'listening'
  const pictures = orderShowsPictures(level)

  useEffect(() => {
    void say('order')
  }, [])

  function tap(card: number) {
    if (stage !== 'order' || checking || locked.includes(card)) return
    const at = places.indexOf(card)
    if (at >= 0) {
      // Taken back.
      setPlaces(places.map((c, i) => (i === at ? null : c)))
      return
    }
    const free = places.indexOf(null)
    if (free < 0) return
    const next = places.map((c, i) => (i === free ? card : c))
    setPlaces(next)
    if (next.every((c) => c !== null)) {
      setChecking(true)
      setTimeout(() => judge(next as number[]), 600)
    }
  }

  function judge(order: number[]) {
    const tries = orderTries + 1
    setOrderTries(tries)
    setChecking(false)
    const { right, done } = check(order)
    setLocked(right)
    if (done) {
      setAnswers([{ itemId: story.id, skill: ORDER_SKILL, tries }])
      setStage('tell')
      void say('tell')
      return
    }
    // The ones in their place stay; the others go back to be placed again.
    setPlaces(order.map((c, i) => (c === i ? c : null)))
    void say('tryAgain')
  }

  function told(right: boolean) {
    const tries = tellTries + 1
    setTellTries(tries)
    if (!right && tries < MAX_TELL) return
    setAnswers((a) => [...a, { itemId: story.id, skill: RETELL_SKILL, tries: right ? tries : MAX_TELL }])
    setStage('title')
    void say('title')
  }

  function pickTitle(text: string, right: boolean) {
    if (stage !== 'title') return
    const tries = titleTries + 1
    setTitleTries(tries)
    if (!right) {
      setFaded((f) => [...f, text])
      return
    }
    setAnswers((a) => [...a, { itemId: story.id, skill: TITLE_SKILL, tries }])
    setStage('end')
    void say('yes')
  }

  const placeOf = (card: number) => places.indexOf(card)
  const inOrder = stage !== 'order'

  return (
    <main className="practice order">
      <Helper mood={mood} size={84} />

      {stage === 'order' && (
        <ul className="seq-cards" aria-label="קלפי הסיפור">
          {shown.map((card) => {
            const at = placeOf(card)
            const fixed = locked.includes(card)
            return (
              <li key={card}>
                <button
                  type="button"
                  className={['seq-card', at >= 0 ? 'placed' : '', fixed ? 'fixed' : ''].join(' ')}
                  onClick={() => tap(card)}
                  aria-label={at >= 0 ? `קלף ${at + 1}: ${story.cards[card].text}` : story.cards[card].text}
                >
                  <span className="seq-number" aria-hidden="true">{at >= 0 ? at + 1 : ''}</span>
                  {pictures && <span className="seq-picture" aria-hidden="true">{story.cards[card].picture}</span>}
                  <span className="seq-text">{story.cards[card].text}</span>
                </button>
              </li>
            )
          })}
        </ul>
      )}

      {inOrder && (
        <ol className="seq-story">
          {story.cards.map((card, i) => (
            <li key={i}>
              <span className="seq-picture" aria-hidden="true">{card.picture}</span> {card.text}
            </li>
          ))}
        </ol>
      )}

      {stage === 'title' || stage === 'end' ? (
        <section className="seq-titles" aria-label="כותרת">
          <h2>אֵיזוֹ כּוֹתֶרֶת מַתְאִימָה?</h2>
          <div className="row">
            {story.titles.map((t) => (
              <button
                key={t.text}
                type="button"
                className={['big', 'small', 'secondary', faded.includes(t.text) ? 'faded' : '', stage === 'end' && t.right ? 'chosen' : ''].join(' ')}
                disabled={faded.includes(t.text) || stage === 'end'}
                onClick={() => pickTitle(t.text, t.right)}
              >
                {t.text}
              </button>
            ))}
          </div>
          {stage === 'end' && <p className="seq-why">{story.why}</p>}
        </section>
      ) : null}

      {stage === 'tell' && (
        <section className="for-parent-panel" aria-label="להורה">
          <p className="for-parent-title">
            להורה: בקשו מהילד לספר את הסיפור במילים שלו. מי? איפה? מה קרה? איך זה נגמר?
            {tellTries > 0 && ' אפשר להיעזר בקלפים, קלף אחרי קלף.'}
          </p>
          <div className="row">
            <button type="button" className="big small mark-right" onClick={() => told(true)}>✓ סיפר יפה</button>
            <button type="button" className="big small secondary" onClick={() => told(false)}>↻ עוד פעם</button>
          </div>
        </section>
      )}

      {stage === 'end' && (
        <section className="for-parent-panel" aria-label="משימה לבית">
          <p className="for-parent-title">משימה לבית: להעתיק למחברת את המילים</p>
          <p className="seq-homework">{story.homework.join('   ')}</p>
          <button type="button" className="big small" onClick={() => onDone(answers)}>סִיַּמְנוּ</button>
        </section>
      )}
    </main>
  )
}
