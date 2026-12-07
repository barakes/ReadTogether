import { afterEach, describe, expect, it, vi } from 'vitest'
import { ApiError, addChild, checkCredentials, checkNickname, me, plan, problemText, saveAlbum, savedAlbum, sendPractices, signIn, signOut } from './api'

afterEach(() => vi.unstubAllGlobals())

const answer = (status: number, body?: unknown) =>
  vi.fn().mockResolvedValue(new Response(body === undefined ? null : JSON.stringify(body), { status }))

describe('the server calls', () => {
  it('signing in sends the details and gives back the token', async () => {
    const fetch = answer(200, { token: 'abc' })
    vi.stubGlobal('fetch', fetch)
    expect(await signIn('dana@example.com', 'password1')).toBe('abc')
    const [url, init] = fetch.mock.calls[0]
    expect(url).toBe('/api/sessions')
    expect(init.method).toBe('POST')
    expect(JSON.parse(init.body)).toEqual({ email: 'dana@example.com', password: 'password1' })
  })

  it('a signed-in call carries the token', async () => {
    const fetch = answer(200, { email: 'dana@example.com' })
    vi.stubGlobal('fetch', fetch)
    expect(await me('abc')).toEqual({ email: 'dana@example.com' })
    expect(fetch.mock.calls[0][1].headers.Authorization).toBe('Bearer abc')
  })

  it('204 has no body', async () => {
    vi.stubGlobal('fetch', answer(204))
    await expect(signOut('abc')).resolves.toBeUndefined()
  })

  it('a "no" becomes an ApiError with its status, and no answer is status 0', async () => {
    vi.stubGlobal('fetch', answer(401))
    await expect(signIn('a@b.co', 'password1')).rejects.toMatchObject({ status: 401 })
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')))
    await expect(signIn('a@b.co', 'password1')).rejects.toMatchObject({ status: 0 })
  })
})

describe('children', () => {
  it('adding a child sends its nickname and world', async () => {
    const fetch = answer(201, { id: 7, nickname: 'נועה', theme: 'space' })
    vi.stubGlobal('fetch', fetch)
    expect(await addChild('abc', 'נועה', 'space')).toEqual({ id: 7, nickname: 'נועה', theme: 'space' })
    expect(fetch.mock.calls[0][0]).toBe('/api/children')
    expect(JSON.parse(fetch.mock.calls[0][1].body)).toEqual({ nickname: 'נועה', theme: 'space' })
  })

  it('a nickname is 1 to 20 characters', () => {
    expect(checkNickname('  ')).not.toBeNull()
    expect(checkNickname('א'.repeat(21))).not.toBeNull()
    expect(checkNickname('נועה')).toBeNull()
  })
})

describe('what the parent is told', () => {
  it('checks the details before sending', () => {
    expect(checkCredentials('dana', 'password1')).toContain('מייל')
    expect(checkCredentials('dana@example.com', 'short')).toContain('8')
    expect(checkCredentials('dana@example.com', 'password1')).toBeNull()
  })

  it('explains each "no" in plain words', () => {
    expect(problemText(new ApiError(401), false)).toContain('לא נכונים')
    expect(problemText(new ApiError(409), true)).toContain('כבר יש חשבון')
    expect(problemText(new ApiError(0), false)).toContain('במכשיר')
  })
})

describe('sending practices', () => {
  const store = new Map<string, string>()
  const fakeStorage = {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => void store.set(k, v),
    removeItem: (k: string) => void store.delete(k),
  }
  const practice = (childId: number) => ({ childId, world: 'twins' as const, answers: [{ itemId: 'dag', skill: 'pair:dalet-resh', tries: 1 }] })
  const outbox = () => JSON.parse(store.get('readtogether.outbox') ?? '[]')

  it('keeps a practice the server could not take, and sends it with the next one', async () => {
    store.clear()
    vi.stubGlobal('localStorage', fakeStorage)
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('offline')))
    await sendPractices('t', practice(1))
    expect(outbox()).toHaveLength(1)

    const fetch = answer(204)
    vi.stubGlobal('fetch', fetch)
    await sendPractices('t', practice(2))
    expect(fetch.mock.calls.map((c) => c[0])).toEqual(['/api/children/1/practices', '/api/children/2/practices'])
    expect(outbox()).toHaveLength(0)
  })

  it('drops a practice of a child that is gone, and goes on to the next', async () => {
    store.clear()
    vi.stubGlobal('localStorage', fakeStorage)
    const fetch = vi.fn()
      .mockResolvedValueOnce(new Response(null, { status: 404 }))
      .mockResolvedValueOnce(new Response(null, { status: 204 }))
    vi.stubGlobal('fetch', fetch)
    store.set('readtogether.outbox', JSON.stringify([practice(9)]))
    await sendPractices('t', practice(1))
    expect(fetch).toHaveBeenCalledTimes(2)
    expect(outbox()).toHaveLength(0)
  })

  it('sends levels with the practices, in the order they happened', async () => {
    store.clear()
    vi.stubGlobal('localStorage', fakeStorage)
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('offline')))
    await sendPractices('t', practice(1))
    await sendPractices('t', { kind: 'level', childId: 1, world: 'twins', level: 2 })
    expect(outbox()).toHaveLength(2)

    const fetch = answer(204)
    vi.stubGlobal('fetch', fetch)
    await sendPractices('t')
    expect(fetch.mock.calls.map((c) => [c[1].method, c[0]])).toEqual([
      ['POST', '/api/children/1/practices'],
      ['PUT', '/api/children/1/levels/twins'],
    ])
    expect(JSON.parse(fetch.mock.calls[1][1].body)).toEqual({ level: 2 })
    expect(outbox()).toHaveLength(0)
  })

  it('a practice that reaches the server joins the album kept on this device, with its friend', async () => {
    store.clear()
    vi.stubGlobal('localStorage', fakeStorage)
    saveAlbum(1, [{ world: 'listen', theme: null }])
    const fetch = answer(204)
    vi.stubGlobal('fetch', fetch)
    await sendPractices('t', { ...practice(1), theme: 'space' })
    expect(JSON.parse(fetch.mock.calls[0][1].body).theme).toBe('space')
    expect(savedAlbum(1)).toEqual([
      { world: 'listen', theme: null },
      { world: 'twins', theme: 'space' },
    ])
  })

  it('the plan becomes a weight per skill', async () => {
    vi.stubGlobal('fetch', answer(200, { world: 'twins', skills: [{ skill: 'pair:dalet-resh', mastery: 0.3, practiced: 4, weight: 0.9 }] }))
    expect(await plan('t', 1, 'twins')).toEqual({ 'pair:dalet-resh': 0.9 })
  })
})
