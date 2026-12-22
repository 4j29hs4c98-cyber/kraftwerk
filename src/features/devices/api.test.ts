import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { DevicePhoto } from './pending'

const state = vi.hoisted(() => ({ cached: [] as unknown[], pending: [] as unknown[], submitted: [] as unknown[], server: [] as string[], failAt: -1, requests: 0 }))

vi.mock('../../lib/offline', () => ({
  // Wie der echte Vorrat: Netzfehler führen zu den abgelegten Zeilen.
  cachedRead: async (_key: string, load: () => Promise<unknown[]>) => load().then((rows) => (state.cached = rows), () => state.cached),
  cachedValues: async () => [['devices:photos', state.cached]],
  pendingEntries: async () => state.pending,
  submit: async (op: unknown) => void state.submitted.push(op),
}))
vi.mock('../../lib/supabase', () => ({
  unwrap: (r: { data: unknown; error: unknown }) => {
    if (r.error) throw r.error
    return r.data
  },
  supabase: {
    from: () => ({
      select: () => ({
        order: async () => ({ data: state.server.map((id) => ({ id })), error: null }),
        in: async (_column: string, ids: string[]) =>
          state.requests++ === state.failAt ? { data: null, error: new TypeError('Failed to fetch') } : { data: ids.map((id) => photo(id)), error: null },
      }),
    }),
  },
}))

const { fetchDevicePhotos, learnDevice, MAX_PHOTOS_PER_DEVICE } = await import('./api')

const photo = (id: string, device_key = 'leg_press'): DevicePhoto => ({ id, device_key, device_name: null, embedding: 'e', thumb: 't', created_at: '', user_id: 'u' })
const capture = { embedding: 'e', thumb: 't' }
const names = (count: number) => Array.from({ length: count }, (_, i) => `p${i}`)

beforeEach(() => Object.assign(state, { cached: [], pending: [], submitted: [], server: [], failAt: -1, requests: 0 }))

describe('fetchDevicePhotos', () => {
  it('loads only photos missing on this phone', async () => {
    Object.assign(state, { cached: names(20).map((id) => photo(id)), server: names(21) })
    expect(await fetchDevicePhotos()).toHaveLength(21)
    expect(state.requests).toBe(1)
  })

  it('keeps stored photos when the first package fails', async () => {
    Object.assign(state, { cached: [photo('p0')], server: names(5), failAt: 0 })
    expect((await fetchDevicePhotos()).map((p) => p.id)).toEqual(['p0'])
  })

  it('keeps finished packages when a later one fails and loads the rest next time', async () => {
    Object.assign(state, { server: names(45), failAt: 1 })
    expect(await fetchDevicePhotos()).toHaveLength(20)
    expect(await fetchDevicePhotos()).toHaveLength(45)
  })
})

describe('learnDevice', () => {
  it('queues a photo without asking the server', async () => {
    expect(await learnDevice({ key: 'leg_press', name: 'Beinpresse' }, capture)).toBe(true)
    expect(state.submitted).toMatchObject([{ kind: 'device.photo.add', deviceKey: 'leg_press', deviceName: null }])
    expect(state.requests).toBe(0)
  })

  it('counts waiting photos towards the limit', async () => {
    state.cached = names(MAX_PHOTOS_PER_DEVICE - 1).map((id) => photo(id))
    state.pending = [{ key: 'k', userId: 'u', createdAt: '', op: { kind: 'device.photo.add', id: 'neu', deviceKey: 'leg_press', deviceName: null, ...capture } }]
    expect(await learnDevice({ key: 'leg_press', name: 'Beinpresse' }, capture)).toBe(false)
    expect(await learnDevice({ key: 'latzug', name: 'Latzug' }, capture)).toBe(true)
  })
})
