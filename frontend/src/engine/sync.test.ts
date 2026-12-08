import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { saveAlbum } from './api'
import { levelOf } from './levels'
import { albumOf, changeHidden, changeLevel, syncProgress } from './sync'
import { hiddenWorlds } from '../worlds/shown'

const store = new Map<string, string>()
const fakeStorage = {
  getItem: (k: string) => store.get(k) ?? null,
  setItem: (k: string, v: string) => void store.set(k, v),
  removeItem: (k: string) => void store.delete(k),
}
const child = { id: 1, nickname: 'נועה', theme: 'animals' as const }

beforeEach(() => {
  store.clear()
  vi.stubGlobal('localStorage', fakeStorage)
  store.set('readtogether.token', 't')
})
afterEach(() => vi.unstubAllGlobals())

const json = (body: unknown) => new Response(JSON.stringify(body), { status: 200 })

describe("a signed-in child's progress", () => {
  it('takes the levels and the album from the server', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(json({ levels: { twins: 3 }, album: [{ world: 'twins', theme: 'space' }] })))
    expect(await syncProgress('t', 1)).toBe(true)
    expect(levelOf('twins', 1)).toBe(3)
    expect(albumOf(child)).toEqual(['🪐']) // space's sticker for twins
  })

  it('a level changed here and not sent yet is newer than the server\'s', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('offline')))
    changeLevel('twins', 1, 4)
    await Promise.resolve()
    // Back online: the level is sent first, but say the server's answer was read before it arrived.
    const fetch = vi.fn((url: string) =>
      Promise.resolve(url.endsWith('/progress') ? json({ levels: { twins: 2 }, album: [] }) : new Response(null, { status: 503 })),
    )
    vi.stubGlobal('fetch', fetch)
    await syncProgress('t', 1)
    expect(levelOf('twins', 1)).toBe(4)
  })

  it('a level set here before the server kept levels is sent, so other devices get it', async () => {
    store.set('readtogether.levels', JSON.stringify({ 'child-1': { spell: 3 } }))
    const fetch = vi.fn((url: string) =>
      Promise.resolve(url.endsWith('/progress') ? json({ levels: {}, album: [] }) : new Response(null, { status: 204 })),
    )
    vi.stubGlobal('fetch', fetch)
    await syncProgress('t', 1)
    await vi.waitFor(() => expect(fetch.mock.calls.map((c) => c[0])).toContain('/api/children/1/levels/spell'))
    expect(levelOf('spell', 1)).toBe(3)
  })

  it("the hidden worlds: the server's, unless a newer choice here waits to be sent", async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(json({ levels: {}, album: [], hidden: ['spell'] })))
    await syncProgress('t', 1)
    expect(hiddenWorlds(1)).toEqual(['spell'])

    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('offline')))
    changeHidden(1, ['order'])
    vi.stubGlobal('fetch', vi.fn((url: string) =>
      Promise.resolve(url.endsWith('/progress') ? json({ levels: {}, album: [], hidden: ['spell'] }) : new Response(null, { status: 503 })),
    ))
    await syncProgress('t', 1)
    expect(hiddenWorlds(1)).toEqual(['order'])
  })

  it('hidden worlds chosen here before the server kept them are sent', async () => {
    store.set('readtogether.hidden', JSON.stringify({ 'child-1': ['match'] }))
    const fetch = vi.fn((url: string, _init?: RequestInit) =>
      Promise.resolve(url.endsWith('/progress') ? json({ levels: {}, album: [], hidden: null }) : new Response(null, { status: 204 })),
    )
    vi.stubGlobal('fetch', fetch)
    await syncProgress('t', 1)
    await vi.waitFor(() => expect(fetch.mock.calls.map((c) => c[0])).toContain('/api/children/1/hidden'))
    const put = fetch.mock.calls.find((c) => c[0] === '/api/children/1/hidden')!
    expect(JSON.parse(put[1]!.body as string)).toEqual({ worlds: ['match'] })
  })

  it('the album: what the server has, then what is waiting to be sent; old practices take the child\'s friend', () => {
    saveAlbum(1, [{ world: 'listen', theme: null }])
    store.set('readtogether.outbox', JSON.stringify([
      { childId: 1, world: 'read', answers: [], theme: 'sport' },
      { kind: 'level', childId: 1, world: 'read', level: 2 },
      { childId: 2, world: 'read', answers: [] },
    ]))
    expect(albumOf(child)).toEqual(['🦔', '🎯'])
  })

  it('never fetched on this device: no album from the server yet', () => {
    expect(albumOf(child)).toBeNull()
  })

  it('without the server it says so, and keeps what is here', async () => {
    saveAlbum(1, [{ world: 'listen', theme: null }])
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('offline')))
    expect(await syncProgress('t', 1)).toBe(false)
    expect(albumOf(child)).toEqual(['🦔'])
  })
})
