import { type FormEvent, useCallback, useEffect, useState } from 'react'
import {
  type Child,
  MAX_CHILDREN,
  addChild,
  checkCredentials,
  checkNickname,
  children as listChildren,
  deleteChild,
  me,
  problemText,
  saveChildId,
  saveToken,
  savedChildId,
  savedToken,
  signIn,
  signOut,
  signUp,
} from '../engine/api'
import { THEMES, type ThemeId } from '../themes/themes'

interface Props {
  /** The friend chosen now: a new child starts with it. */
  theme: ThemeId
  /** A child was chosen: the app switches to that child's friend. */
  onPickChild: (child: Child) => void
  /** The children changed (null: signed out), so the "who's playing?" screen shows the same ones. */
  onChildren: (kids: Child[] | null) => void
}

/**
 * The parent's account, in the parent area. It's optional: with it the practice is kept on the server too,
 * so it's there on another device; without it everything stays on this one.
 * Signed in, the parent adds children (a nickname only) and picks who is practising now.
 */
/** The free server sleeps when no one has used it for a while, and takes up to a minute to wake. */
const WAKING = 'השרת מתעורר אחרי מנוחה. זה יכול לקחת עד דקה, אין צורך ללחוץ שוב.'

/** True once `waiting` has lasted `ms`: a quick answer shows nothing, a slow one explains itself. */
function useSlow(waiting: boolean, ms = 4000) {
  const [slow, setSlow] = useState(false)
  useEffect(() => {
    if (!waiting) {
      setSlow(false)
      return
    }
    const timer = setTimeout(() => setSlow(true), ms)
    return () => clearTimeout(timer)
  }, [waiting, ms])
  return slow
}

export function Account({ theme, onPickChild, onChildren }: Props) {
  const [token, setToken] = useState<string | null>(() => savedToken())
  const [email, setEmail] = useState<string | null>(null)
  const [mode, setMode] = useState<'in' | 'up'>('in')
  const [form, setForm] = useState({ email: '', password: '' })
  const [problem, setProblem] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const slowBusy = useSlow(busy)

  const [kids, setKids] = useState<Child[] | null>(null)
  const [chosen, setChosen] = useState<number | null>(() => savedChildId())
  const [nickname, setNickname] = useState('')
  const [deleting, setDeleting] = useState<number | null>(null)

  const forget = useCallback(() => {
    saveToken(null)
    setToken(null)
    setEmail(null)
    setKids(null)
    setChosen(null)
    onChildren(null)
  }, [onChildren])

  // Who is signed in, and their children. A token the server no longer knows (expired, deleted) is dropped.
  useEffect(() => {
    if (!token) return
    const failed = (e: { status?: number }) => {
      if (e?.status === 401) forget()
      else setProblem(problemText(e, false))
    }
    me(token).then((r) => setEmail(r.email)).catch(failed)
    listChildren(token)
      .then((k) => {
        setKids(k)
        onChildren(k)
        // Just signed in, and only one child: it's them who practise here, so their levels and album follow them.
        if (k.length === 1 && !k.some((c) => c.id === savedChildId())) {
          saveChildId(k[0].id)
          setChosen(k[0].id)
          onPickChild(k[0])
        }
      })
      .catch(failed)
  }, [token, forget, onChildren, onPickChild])

  const pick = (child: Child) => {
    saveChildId(child.id)
    setChosen(child.id)
    onPickChild(child)
  }

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    const wrong = checkCredentials(form.email, form.password)
    if (wrong) {
      setProblem(wrong)
      return
    }
    setBusy(true)
    setProblem(null)
    try {
      const t = await (mode === 'up' ? signUp : signIn)(form.email.trim(), form.password)
      saveToken(t)
      setToken(t)
      setForm({ email: '', password: '' })
    } catch (err) {
      setProblem(problemText(err, mode === 'up'))
    } finally {
      setBusy(false)
    }
  }

  const add = async (e: FormEvent) => {
    e.preventDefault()
    const wrong = checkNickname(nickname)
    if (wrong || !token) {
      setProblem(wrong)
      return
    }
    setBusy(true)
    setProblem(null)
    try {
      const child = await addChild(token, nickname.trim(), theme)
      const all = [...(kids ?? []), child]
      setKids(all)
      onChildren(all)
      setNickname('')
      pick(child)
    } catch (err) {
      setProblem(problemText(err, false))
    } finally {
      setBusy(false)
    }
  }

  const remove = async (id: number) => {
    if (!token) return
    setBusy(true)
    setProblem(null)
    try {
      await deleteChild(token, id)
      const left = (kids ?? []).filter((c) => c.id !== id)
      setKids(left)
      onChildren(left)
      if (chosen === id) {
        saveChildId(null)
        setChosen(null)
      }
    } catch (err) {
      setProblem(problemText(err, false))
    } finally {
      setBusy(false)
      setDeleting(null)
    }
  }

  const leave = () => {
    if (token) void signOut(token).catch(() => {})
    forget()
  }

  if (token) {
    return (
      <section className="panel">
        <h2>החשבון שלכם</h2>
        <p>{email ? <>מחוברים בתור <bdi>{email}</bdi>.</> : 'מחוברים.'}</p>

        <h3 className="sub">מי מתרגל עכשיו?</h3>
        {kids === null ? (
          <>
            <p>טוען...</p>
            <Waking token={token} />
          </>
        ) : kids.length === 0 ? (
          <p>עוד אין ילדים בחשבון. הוסיפו כינוי (לא צריך שם מלא).</p>
        ) : (
          <>
          {!kids.some((c) => c.id === chosen) && (
            <p className="hint">בחרו מי מתרגל במכשיר הזה. עד שבוחרים, השלבים והמדבקות נשמרים רק במכשיר.</p>
          )}
          <ul className="kids">
            {kids.map((c) => (
              <li key={c.id}>
                <button
                  type="button"
                  className={chosen === c.id ? 'choice on' : 'choice'}
                  aria-pressed={chosen === c.id}
                  onClick={() => pick(c)}
                >
                  {c.nickname} · {THEMES.find((t) => t.id === c.theme)?.helper}
                </button>
                {deleting === c.id ? (
                  <span className="confirm">
                    כל התרגולים של {c.nickname} יימחקו.{' '}
                    <button type="button" className="link" disabled={busy} onClick={() => remove(c.id)}>למחוק</button>{' '}
                    <button type="button" className="link" onClick={() => setDeleting(null)}>ביטול</button>
                  </span>
                ) : (
                  <button type="button" className="link" onClick={() => setDeleting(c.id)}>מחיקה</button>
                )}
              </li>
            ))}
          </ul>
          </>
        )}

        {kids !== null && kids.length < MAX_CHILDREN && (
          <form className="account-form inline" onSubmit={add} noValidate>
            <label>
              כינוי לילד
              <input value={nickname} maxLength={20} onChange={(e) => setNickname(e.target.value)} />
            </label>
            <button type="submit" className="big small" disabled={busy}>הוספה</button>
          </form>
        )}

        {problem && <p className="problem" role="alert">{problem}</p>}
        {slowBusy && <p className="hint" role="status">{WAKING}</p>}
        <button type="button" className="choice" onClick={leave}>התנתקות</button>
      </section>
    )
  }

  return (
    <section className="panel">
      <h2>{mode === 'in' ? 'כניסה לחשבון' : 'פתיחת חשבון'}</h2>
      <p>
        לא חובה. עם חשבון, התרגולים נשמרים גם בשרת, ואפשר לראות אותם ממכשיר אחר.{' '}
        <a href="/privacy.html">מה נשמר?</a>
      </p>
      <form className="account-form" onSubmit={submit} noValidate>
        <label>
          מייל
          <input
            type="email"
            dir="ltr"
            autoComplete="email"
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
          />
        </label>
        <label>
          סיסמה
          <input
            type="password"
            dir="ltr"
            autoComplete={mode === 'up' ? 'new-password' : 'current-password'}
            value={form.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })}
          />
        </label>
        {mode === 'up' && <p className="hint">לפחות 8 תווים.</p>}
        {problem && <p className="problem" role="alert">{problem}</p>}
        {slowBusy && <p className="hint" role="status">{WAKING}</p>}
        <div className="row">
          <button type="submit" className="big small" disabled={busy}>
            {mode === 'in' ? 'כניסה' : 'פתיחת חשבון'}
          </button>
          <button
            type="button"
            className="link"
            onClick={() => {
              setMode(mode === 'in' ? 'up' : 'in')
              setProblem(null)
            }}
          >
            {mode === 'in' ? 'אין לכם חשבון? פתיחת חשבון' : 'כבר יש לכם חשבון? כניסה'}
          </button>
        </div>
      </form>
    </section>
  )
}

/** While the children load: after a few seconds, why it's taking long. */
function Waking({ token }: { token: string }) {
  const slow = useSlow(Boolean(token))
  return slow ? <p className="hint" role="status">{WAKING}</p> : null
}
