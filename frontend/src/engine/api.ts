import type { WorldId } from '../worlds/ids'
import type { Weights } from './plan'
import type { Answer } from './progress'

// Talking to the server. Signing in is optional: without it everything stays on this device, as before.

/** Where the server is. Empty in development (Vite passes /api on to the server, see vite.config.ts). */
const BASE = (import.meta.env.VITE_API_URL as string | undefined) ?? ''
const TOKEN_KEY = 'readtogether.token'

/** A "no" from the server (or no answer at all: status 0). */
export class ApiError extends Error {
  readonly status: number
  constructor(status: number) {
    super(`API ${status}`)
    this.status = status
  }
}

export function savedToken(): string | null {
  try {
    return localStorage.getItem(TOKEN_KEY)
  } catch {
    return null
  }
}

export function saveToken(token: string | null) {
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token)
    else {
      localStorage.removeItem(TOKEN_KEY)
      localStorage.removeItem(CHILD_KEY)
      localStorage.removeItem(OUTBOX_KEY)
      localStorage.removeItem(ALBUM_KEY)
    }
  } catch {
    // Private mode or blocked storage: the sign-in lasts until the page is closed.
  }
}

async function call<T>(method: string, path: string, token: string | null, body?: unknown, waitMs?: number): Promise<T> {
  const headers: Record<string, string> = {}
  if (body !== undefined) headers['Content-Type'] = 'application/json'
  if (token) headers.Authorization = `Bearer ${token}`
  let response: Response
  try {
    response = await fetch(BASE + path, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: waitMs ? AbortSignal.timeout(waitMs) : undefined,
    })
  } catch {
    throw new ApiError(0)
  }
  if (!response.ok) throw new ApiError(response.status)
  return response.status === 204 ? (undefined as T) : ((await response.json()) as T)
}

export const signUp = (email: string, password: string) =>
  call<{ token: string }>('POST', '/api/parents', null, { email, password }).then((r) => r.token)

export const signIn = (email: string, password: string) =>
  call<{ token: string }>('POST', '/api/sessions', null, { email, password }).then((r) => r.token)

export const signOut = (token: string) => call<void>('DELETE', '/api/sessions', token)

export const me = (token: string) => call<{ email: string }>('GET', '/api/me', token)

export interface Child {
  id: number
  nickname: string
  theme: 'animals' | 'sport' | 'space'
}

export const MAX_CHILDREN = 6

export const children = (token: string) => call<Child[]>('GET', '/api/children', token)

export const addChild = (token: string, nickname: string, theme: Child['theme']) =>
  call<Child>('POST', '/api/children', token, { nickname, theme })

export const deleteChild = (token: string, id: number) => call<void>('DELETE', `/api/children/${id}`, token)

export type PracticeWorld = WorldId

/** theme: the friend the child played with, so the album shows that friend's sticker on every device. */
export const savePractice = (token: string, childId: number, world: PracticeWorld, answers: Answer[], theme?: Child['theme']) =>
  call<void>('POST', `/api/children/${childId}/practices`, token, { world, answers, theme })

/** A sticker in a child's album: the world it was earned in, and the friend (none for practices from before). */
export interface AlbumSticker {
  world: PracticeWorld
  theme: Child['theme'] | null
}

/** What follows a child from device to device: each world's level, the album (oldest first), the hidden worlds. */
export interface Progress {
  levels: Partial<Record<PracticeWorld, number>>
  album: AlbumSticker[]
  /** Null: never chosen on a device that sends it. */
  hidden: PracticeWorld[] | null
}

export const progress = (token: string, childId: number) => call<Progress>('GET', `/api/children/${childId}/progress`, token)

export const putLevel = (token: string, childId: number, world: PracticeWorld, level: number) =>
  call<void>('PUT', `/api/children/${childId}/levels/${world}`, token, { level })

export const putHidden = (token: string, childId: number, worlds: PracticeWorld[]) =>
  call<void>('PUT', `/api/children/${childId}/hidden`, token, { worlds })

/** How long a child waits for the plan before the practice starts without it. */
export const PLAN_WAIT_MS = 1500

/** The weight of each skill in a world, for the next practice. */
export const plan = (token: string, childId: number, world: PracticeWorld) =>
  call<{ skills: { skill: string; weight: number }[] }>(
    'GET',
    `/api/children/${childId}/plan?world=${world}`,
    token,
    undefined,
    PLAN_WAIT_MS,
  ).then((r): Weights => Object.fromEntries(r.skills.map((s) => [s.skill, s.weight])))

export interface Summary {
  practices: Record<PracticeWorld, number>
  skills: { skill: string; asked: number; firstTry: number }[]
  stillHard: string[]
}

/** What a child practised in the last `days` days, on every device. */
export const summary = (token: string, childId: number, days = 7) =>
  call<Summary>('GET', `/api/children/${childId}/summary?days=${days}`, token)

// Practices and levels not sent yet (no internet on the tablet, the server asleep): kept here and sent next time,
// in the order they happened.
const OUTBOX_KEY = 'readtogether.outbox'
const OUTBOX_MAX = 50

export interface UnsentPractice {
  kind?: 'practice' // entries kept before levels were sent have no kind: they're all practices
  childId: number
  world: PracticeWorld
  answers: Answer[]
  theme?: Child['theme']
}

export interface UnsentLevel {
  kind: 'level'
  childId: number
  world: PracticeWorld
  level: number
}

export interface UnsentHidden {
  kind: 'hidden'
  childId: number
  worlds: PracticeWorld[]
}

export type Unsent = UnsentPractice | UnsentLevel | UnsentHidden

export const isLevel = (u: Unsent): u is UnsentLevel => u.kind === 'level'
export const isHidden = (u: Unsent): u is UnsentHidden => u.kind === 'hidden'
export const isPractice = (u: Unsent): u is UnsentPractice => !isLevel(u) && !isHidden(u)

/** What's waiting to be sent, for one child. */
export const unsentFor = (childId: number) => loadOutbox().filter((u) => u.childId === childId)

function loadOutbox(): Unsent[] {
  try {
    const list = JSON.parse(localStorage.getItem(OUTBOX_KEY) ?? '[]')
    return Array.isArray(list) ? list : []
  } catch {
    return []
  }
}

function saveOutbox(list: Unsent[]) {
  try {
    if (list.length) localStorage.setItem(OUTBOX_KEY, JSON.stringify(list.slice(-OUTBOX_MAX)))
    else localStorage.removeItem(OUTBOX_KEY)
  } catch {
    // Not kept: it stays on this device only.
  }
}

/**
 * Keeps a finished practice or a new level (if given) for sending, then sends it and any left from before, in order.
 * It stops at the first one the server can't take now, and keeps it and those after it for next time.
 * One the server refuses for good (the child was deleted, or it isn't valid) is dropped.
 * Sends never overlap, so a practice is never sent twice.
 */
export function sendPractices(token: string, practice?: Unsent): Promise<void> {
  if (practice) saveOutbox([...loadOutbox(), practice])
  sending = sending.then(() => flush(token))
  return sending
}

let sending: Promise<void> = Promise.resolve()

async function flush(token: string): Promise<void> {
  for (let next = loadOutbox()[0]; next; next = loadOutbox()[0]) {
    try {
      if (isLevel(next)) await putLevel(token, next.childId, next.world, next.level)
      else if (isHidden(next)) await putHidden(token, next.childId, next.worlds)
      else {
        await savePractice(token, next.childId, next.world, next.answers, next.theme)
        // Now it's on the server: its sticker moves from "waiting" to the album kept from the server.
        addToAlbum(next.childId, { world: next.world, theme: next.theme ?? null })
      }
    } catch (e) {
      const status = e instanceof ApiError ? e.status : 0
      if (status === 0 || status === 429 || status >= 500) return // try again later
      if (status === 401) {
        saveOutbox([]) // signed out: these won't be sent with this sign-in
        return
      }
      // 400, 404: never going to be taken, so it's dropped.
    }
    saveOutbox(loadOutbox().slice(1))
  }
}

// Each child's album as the server last gave it (plus what was sent since), so it shows without internet too.
const ALBUM_KEY = 'readtogether.album'
const ALBUM_MAX = 500

function loadAlbums(): Record<string, AlbumSticker[]> {
  try {
    const all = JSON.parse(localStorage.getItem(ALBUM_KEY) ?? '{}')
    return all && typeof all === 'object' && !Array.isArray(all) ? all : {}
  } catch {
    return {}
  }
}

/** The album kept from the server for a child; null when it was never fetched on this device. */
export function savedAlbum(childId: number): AlbumSticker[] | null {
  const album = loadAlbums()[childId]
  return Array.isArray(album) ? album : null
}

export function saveAlbum(childId: number, album: AlbumSticker[]) {
  try {
    localStorage.setItem(ALBUM_KEY, JSON.stringify({ ...loadAlbums(), [childId]: album.slice(-ALBUM_MAX) }))
  } catch {
    // Not kept: it's fetched again next time.
  }
}

function addToAlbum(childId: number, sticker: AlbumSticker) {
  const album = savedAlbum(childId)
  if (album) saveAlbum(childId, [...album, sticker])
}

const CHILD_KEY = 'readtogether.child'

/** Which child is practising on this device (only when signed in). */
export function savedChildId(): number | null {
  try {
    const id = Number(localStorage.getItem(CHILD_KEY))
    return Number.isInteger(id) && id > 0 ? id : null
  } catch {
    return null
  }
}

export function saveChildId(id: number | null) {
  try {
    if (id) localStorage.setItem(CHILD_KEY, String(id))
    else localStorage.removeItem(CHILD_KEY)
  } catch {
    // Blocked storage: the choice lasts until the page is closed.
  }
}

/** The same checks the server makes, so most mistakes are explained before anything is sent. */
export function checkCredentials(email: string, password: string): string | null {
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) return 'כתובת המייל לא נראית תקינה.'
  if (password.length < 8) return 'הסיסמה צריכה להיות באורך 8 תווים לפחות.'
  if (new TextEncoder().encode(password).length > 72) return 'הסיסמה ארוכה מדי.'
  return null
}

export function checkNickname(nickname: string): string | null {
  const name = nickname.trim()
  if (!name) return 'צריך לכתוב כינוי.'
  if (name.length > 20) return 'הכינוי ארוך מדי (עד 20 תווים).'
  return null
}

/** What to tell the parent when the server says no. */
export function problemText(error: unknown, signingUp: boolean): string {
  const status = error instanceof ApiError ? error.status : 0
  if (status === 0) return 'אין חיבור לשרת כרגע. אפשר להמשיך לתרגל בלי חשבון, והכול נשמר במכשיר.'
  if (status === 401) return signingUp ? 'צריך להתחבר מחדש.' : 'המייל או הסיסמה לא נכונים.'
  if (status === 409) return 'כבר יש חשבון עם המייל הזה. אפשר להתחבר אליו.'
  if (status === 429) return 'היו יותר מדי ניסיונות. כדאי לנסות שוב מאוחר יותר.'
  if (status === 400) return 'משהו בפרטים לא תקין. כדאי לבדוק את המייל ואת הסיסמה.'
  return 'משהו השתבש בשרת. כדאי לנסות שוב בעוד כמה דקות.'
}
