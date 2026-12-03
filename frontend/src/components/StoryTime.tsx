import { useEffect, useState } from 'react'
import { type Story, wordsOf } from '../content/stories'
import { MAX_TRIES, STORY_SKILL, sentenceItem } from '../engine/stories'
import { playSentence, playStoryWord, say } from '../engine/voice'
import { Helper } from '../themes/Helper'
import type { Answer } from '../engine/progress'
import type { Mood } from '../themes/Owl'

type Stage = 'reading' | 'words' | 'heard' | 'solved'

/**
 * "Stories": the child reads a short story aloud, a sentence at a time, and the parent beside them marks it.
 * The sentences already read stay on the page above, so the story grows as it's read.
 * Again once: the words can be tapped, and each says itself, so the child reads it word by word.
 * Again twice: the whole sentence is heard, and the child reads it after the voice.
 * Right, or a third time: its picture shows, the sentence is heard, and the story goes on.
 */
export function StoryTime({ story, onDone }: { story: Story; onDone: (answers: Answer[]) => void }) {
  const [index, setIndex] = useState(0)
  const [tries, setTries] = useState(0)
  const [stage, setStage] = useState<Stage>('reading')
  const [wasRight, setWasRight] = useState(false)
  const [answers, setAnswers] = useState<Answer[]>([])
  const sentence = story.sentences[index]
  const mood: Mood = stage === 'solved' ? 'cheering' : 'listening'
  const tappable = stage === 'words' || stage === 'heard'

  useEffect(() => {
    setTries(0)
    setStage('reading')
    if (index === 0) void say('story')
  }, [index])

  function finish(triesNow: number, right: boolean) {
    setStage('solved')
    setWasRight(right)
    const all = [...answers, { itemId: sentenceItem(story, index), skill: STORY_SKILL, tries: right ? triesNow : MAX_TRIES }]
    setAnswers(all)
    const next = () =>
      setTimeout(() => {
        if (index + 1 < story.sentences.length) setIndex(index + 1)
        else onDone(all)
      }, 500)
    playSentence(story, index).then((whole) => {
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
      setStage('words')
      void say('slowly')
    } else {
      setStage('heard')
      void playSentence(story, index)
    }
  }

  return (
    <main className="practice story">
      <div className="progress" aria-label={`משפט ${index + 1} מתוך ${story.sentences.length}`}>
        {story.sentences.map((_, i) => <span key={i} className={i < index ? 'dot done' : i === index ? 'dot now' : 'dot'} />)}
      </div>
      <Helper mood={mood} size={90} />
      <h2 className="story-title">{story.title}</h2>

      <div className="story-page" aria-live="polite">
        {story.sentences.slice(0, index).map((s, i) => (
          <p key={i} className="story-line read">
            <span className="story-picture" aria-hidden="true">{s.picture}</span> {s.text}
          </p>
        ))}
        <p className={tappable ? 'story-line now words' : 'story-line now'}>
          {stage === 'solved' && <span className="story-picture pop" aria-hidden="true">{sentence.picture} </span>}
          {wordsOf(sentence).map((w, i) =>
            tappable ? (
              <button key={i} type="button" className="story-word" onClick={() => playStoryWord(w)}>
                {w}
              </button>
            ) : (
              <span key={i} className="story-word">{w}</span>
            ),
          )}
        </p>
      </div>

      <section className="for-parent-panel" aria-label="להורה">
        <p className="for-parent-title">
          {stage === 'reading' && 'להורה: הקשיבו לקריאה, וסמנו.'}
          {stage === 'words' && 'עכשיו מילה אחר מילה: הצביעו יחד על כל מילה. נגיעה במילה משמיעה אותה.'}
          {stage === 'heard' && 'שמעתם את המשפט. בקשו מהילד לקרוא אותו שוב בעצמו.'}
          {stage === 'solved' && (wasRight ? 'יופי! ממשיכים בסיפור.' : 'זה בסדר. ממשיכים בסיפור.')}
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
