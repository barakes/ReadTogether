import { useMemo } from 'react'
import { Account } from './Account'
import { skill } from '../content/skills'
import { loadSessions, practicesBy, skillStats, stillHard } from '../engine/progress'
import { TEXT_SIZES, type TextSize } from '../engine/settings'
import type { Child } from '../engine/api'
import type { ThemeId, WorldId } from '../themes/themes'

const WORLD_NAMES: Record<WorldId, string> = { listen: 'שומעים ובוחרים', twins: 'תאומים', blend: 'מחברים', read: 'קוראים בקול' }
const DAY = 24 * 60 * 60 * 1000

interface Props {
  theme: ThemeId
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
export function ParentArea({ theme, onPickChild, onChildren, textSize, onTextSize, onChangeFriend, onBack }: Props) {
  const sessions = useMemo(() => loadSessions(), [])
  const weekAgo = new Date(Date.now() - 7 * DAY)
  const stats = skillStats(sessions, weekAgo)
  const hard = stillHard(stats)
  const byWorld = practicesBy(sessions, weekAgo)
  const total = byWorld.listen + byWorld.twins + byWorld.blend + byWorld.read

  return (
    <main className="parent">
      <header className="parent-head">
        <h1>אזור ההורים</h1>
        <button type="button" className="big secondary small" onClick={onBack}>חזרה לילד</button>
      </header>

      <section className="panel">
        <h2>השבוע</h2>
        {total === 0 ? (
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
      </section>
    </main>
  )
}
