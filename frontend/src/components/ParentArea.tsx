import { useEffect, useMemo, useState } from 'react'
import { Account } from './Account'
import { skill } from '../content/skills'
import { type SkillStats, loadSessions, practicesBy, sessionsOf, skillStats, stillHard } from '../engine/progress'
import { TEXT_SIZES, type TextSize } from '../engine/settings'
import { levelOf } from '../engine/levels'
import { changeHidden, changeLevel } from '../engine/sync'
import { GROUPS, WORLD_IDS } from '../worlds/ids'
import { WORLDS } from '../worlds/registry'
import { hiddenWorlds, toggled } from '../worlds/shown'
import { type Child, type Summary, savedToken, summary } from '../engine/api'
import type { ThemeId, WorldId } from '../themes/themes'

const WORLD_NAMES = Object.fromEntries(WORLDS.map((w) => [w.id, w.parentName])) as Record<WorldId, string>
const DAY = 24 * 60 * 60 * 1000

interface Props {
  theme: ThemeId
  /** The child practising now, when signed in: their week comes from the server, from every device. */
  child: Child | null
  onPickChild: (child: Child) => void
  onChildren: (kids: Child[] | null) => void
  textSize: TextSize
  onTextSize: (size: TextSize) => void
  onChangeFriend: () => void
  onBack: () => void
}

/**
 * For the parent: what was practised this week, what is still hard and a tip for it, and settings.
 * Plain words, no scores to compare, and a reminder that this isn't a diagnosis.
 */
export function ParentArea({ theme, child, onPickChild, onChildren, textSize, onTextSize, onChangeFriend, onBack }: Props) {
  const childId = child?.id ?? null
  // The level of each world with levels, for this child.
  const [levels, setLevels] = useState(() => Object.fromEntries(WORLDS.map((w) => [w.id, levelOf(w.id, childId)])))
  const [hidden, setHidden] = useState(() => hiddenWorlds(childId))
  const sessions = useMemo(() => sessionsOf(loadSessions(), childId), [childId])
  const weekAgo = useMemo(() => new Date(Date.now() - 7 * DAY), [])

  // Signed in with a child chosen: the week from the server (every device). Otherwise, or if the server
  // can't be reached, what was kept on this device.
  const [fromServer, setFromServer] = useState<{ child: number; summary: Summary } | 'failed' | null>(null)
  useEffect(() => {
    const token = savedToken()
    if (!token || childId === null) return
    let gone = false
    summary(token, childId)
      .then((s) => !gone && setFromServer({ child: childId, summary: s }))
      .catch(() => !gone && setFromServer('failed'))
    return () => {
      gone = true
    }
  }, [childId])

  const server = fromServer && fromServer !== 'failed' && fromServer.child === childId ? fromServer.summary : null
  const loading = childId !== null && savedToken() !== null && fromServer === null
  const stats: SkillStats[] = server ? server.skills : skillStats(sessions, weekAgo)
  const hard: SkillStats[] = server
    ? server.stillHard.slice(0, 2).map((id) => server.skills.find((s) => s.skill === id)!).filter(Boolean)
    : stillHard(stats)
  const byWorld = server ? server.practices : practicesBy(sessions, weekAgo)
  const total = Object.values(byWorld).reduce((a, b) => a + b, 0)

  return (
    <main className="parent">
      <header className="parent-head">
        <h1>אזור ההורים</h1>
        <button type="button" className="big secondary small" onClick={onBack}>חזרה לילד</button>
      </header>

      <section className="panel">
        <h2>{child ? <>השבוע של <bdi>{child.nickname}</bdi></> : 'השבוע'}</h2>
        {fromServer === 'failed' && <p className="hint">אין חיבור לשרת, אז מוצג רק מה שתורגל במכשיר הזה.</p>}
        {loading ? (
          <p>טוען...</p>
        ) : total === 0 ? (
          <p>עוד לא תרגלתם השבוע. כמה דקות ביום, יחד, עושות את ההבדל.</p>
        ) : (
          <>
            <p>
              {total === 1 ? 'תרגול אחד' : `${total} תרגולים`}:{' '}
              {(Object.keys(WORLD_NAMES) as WorldId[])
                .filter((w) => byWorld[w] > 0)
                .map((w) => `${WORLD_NAMES[w]} ${byWorld[w]}`)
                .join(' · ')}
            </p>
            <ul className="skills">
              {stats.map((s) => (
                <li key={s.skill}>
                  <span className="skill-name">{skill(s.skill)?.label ?? s.skill}</span>
                  <span className="skill-bar" aria-hidden="true">
                    <span style={{ width: `${(s.firstTry / s.asked) * 100}%` }} />
                  </span>
                  <span className="skill-count">{s.firstTry} מתוך {s.asked} בניסיון הראשון</span>
                </li>
              ))}
            </ul>
          </>
        )}
      </section>

      {hard.length > 0 && (
        <section className="panel">
          <h2>מה עוד קשה, ומה אפשר לעשות יחד</h2>
          {hard.map((s) => (
            <div key={s.skill} className="tip">
              <h3>{skill(s.skill)?.label}</h3>
              <p>{skill(s.skill)?.tip}</p>
            </div>
          ))}
        </section>
      )}

      <Account theme={theme} onPickChild={onPickChild} onChildren={onChildren} />

      <section className="panel">
        <h2>מה מוצג לילד</h2>
        <p className="hint">ילד שמתקשה יכול להתחיל מעולמות מעטים; ילד שקורא טוב, מהקשים יותר. העולמות המוסתרים לא נמחקים.</p>
        {GROUPS.map((g) => (
          <div className="setting" key={g.id}>
            <span id={`shown-${g.id}`}>{g.parentName}</span>
            <div className="choices" role="group" aria-labelledby={`shown-${g.id}`}>
              {WORLDS.filter((w) => w.group === g.id).map((w) => (
                <button
                  key={w.id}
                  type="button"
                  aria-pressed={!hidden.includes(w.id)}
                  className={hidden.includes(w.id) ? 'choice' : 'choice on'}
                  onClick={() => {
                    const next = toggled(hidden, w.id, [...WORLD_IDS])
                    changeHidden(childId, next)
                    setHidden(next)
                  }}
                >
                  {hidden.includes(w.id) ? '○' : '✓'} {w.parentName}
                </button>
              ))}
            </div>
          </div>
        ))}
      </section>

      <section className="panel">
        <h2>שלבים</h2>
        <p className="hint">השלב עולה לבד אחרי תרגול שהלך טוב, ויורד בשקט אחרי תרגול קשה. אפשר גם לבחור כאן.</p>
        {WORLDS.filter((w) => w.levels).map(({ id: world, levels: labels = [] }) => (
          <div className="setting" key={world}>
            <span id={`level-${world}`}>{WORLD_NAMES[world as WorldId]}</span>
            <div className="choices" role="radiogroup" aria-labelledby={`level-${world}`}>
              {labels.map((label, i) => (
                <button
                  key={i}
                  type="button"
                  role="radio"
                  aria-checked={levels[world] === i + 1}
                  className={levels[world] === i + 1 ? 'choice on' : 'choice'}
                  onClick={() => {
                    changeLevel(world, childId, i + 1)
                    setLevels({ ...levels, [world]: i + 1 })
                  }}
                >
                  {i + 1}. {label}
                </button>
              ))}
            </div>
          </div>
        ))}
      </section>

      <section className="panel">
        <h2>הגדרות</h2>
        <div className="setting">
          <span id="size-label">גודל האותיות</span>
          <div className="choices" role="radiogroup" aria-labelledby="size-label">
            {TEXT_SIZES.map((s) => (
              <button
                key={s.id}
                type="button"
                role="radio"
                aria-checked={textSize === s.id}
                className={textSize === s.id ? 'choice on' : 'choice'}
                onClick={() => onTextSize(s.id)}
              >
                {s.label}
              </button>
            ))}
          </div>
        </div>
        <button type="button" className="choice" onClick={onChangeFriend}>להחליף חבר</button>
      </section>

      <section className="panel quiet">
        <h2>על "קוראים ביחד"</h2>
        <p>
          תרגול קצר ורגוע לילדים עד כיתה ג' שהקריאה קשה להם, עם הורה שיושב לידם. התרגילים בנויים לפי מסמכי משרד החינוך
          על הוראת הקריאה ועל ניתוח טעויות בקריאה.
        </p>
        <p>
          <strong>זה תרגול, לא אבחון.</strong> אם הקושי נמשך, כדאי להתייעץ עם המורה, עם יועצת בית הספר או עם קלינאית
          תקשורת.
        </p>
        <p>בלי חשבון, כל מה שמוצג כאן שמור רק במכשיר הזה. עם חשבון נשמרים גם בשרת רק המייל שלכם, כינוי לילד והתשובות בתרגול. לא נאסף שם מלא, לא קול ולא שום פרט מזהה על הילד.</p>
        <p>
          <a href="/privacy.html">כל הפרטים: מה נשמר, איפה ואיך מוחקים</a>
        </p>
      </section>
    </main>
  )
}
