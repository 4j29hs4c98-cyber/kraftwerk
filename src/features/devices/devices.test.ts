import { describe, expect, it } from 'vitest'
import { isValidOp, type OutboxEntry, type OutboxOp } from '../../lib/offline/ops'
import { getExercise, isCustomKey } from '../plan/exercises'
import { easyStartWeight } from '../workout/settingsDraft'
import { DEVICES, deviceStartWeight, exercisesFor, findDevice, ownDevice } from './catalog'
import { DRAWINGS } from './drawings'
import { decodeEmbedding, EMBEDDING_SIZE, encodeEmbedding, isSure, rankDevices, type Match } from './match'
import { applyPendingDevicePhotos, type DevicePhoto } from './pending'
import { DEVICE_PICTURES } from './pictures'
import { REFERENCE_PHOTOS } from './referencePhotos'
import { usageScore } from './usage'

const vector = (seed: number) => Float32Array.from({ length: EMBEDDING_SIZE }, (_, i) => Math.sin(seed * (i + 1)))

describe('Gerätekatalog', () => {
  it('uses unique keys and only known or named exercises', () => {
    expect(new Set(DEVICES.map((d) => d.key)).size).toBe(DEVICES.length)
    for (const device of DEVICES) {
      expect(device.exercises.length, device.key).toBeGreaterThan(0)
      expect(new Set(device.exercises.map((e) => e.key)).size, device.key).toBe(device.exercises.length)
      for (const e of device.exercises) expect(isCustomKey(e.key) ? !!e.displayName : !!getExercise(e.key), `${device.key} ${e.key}`).toBe(true)
    }
  })

  it('has a picture or a drawing for every device', () => {
    expect(DEVICES.filter((d) => !DEVICE_PICTURES[d.key] && !DRAWINGS[d.key]).map((d) => d.key)).toEqual([])
  })

  it('knows every device of the reference photos', () => {
    expect(REFERENCE_PHOTOS.filter((r) => !findDevice(r.device, null) || !decodeEmbedding(r.embedding))).toEqual([])
  })

  it('puts exercises of the chosen muscle first', () => {
    const cable = findDevice('cable_crossover', null)!
    expect(exercisesFor(cable, 'bizeps')[0]?.key).toBe('curls_kabel')
    expect(exercisesFor(cable, 'bizeps')).toHaveLength(cable.exercises.length)
  })

  it('suggests a light start weight for machine exercises outside the library', () => {
    expect(easyStartWeight(findDevice('pec_deck', null)!.exercises[0]!.key)).toBe(10)
    expect(deviceStartWeight('beinpresse')).toBeNull()
    expect(easyStartWeight('beinpresse')).toBe(10)
  })

  it('restores own devices from their stored name', () => {
    const own = ownDevice('Belt Squat')
    expect(findDevice(own.key, 'Belt Squat')).toEqual(own)
    expect(findDevice('gibt_es_nicht', null)).toBeUndefined()
  })
})

describe('Vergleich', () => {
  it('keeps the direction of an embedding when packed into 512 characters', () => {
    const text = encodeEmbedding(vector(1))
    expect(text).toHaveLength(512)
    const [match] = rankDevices(decodeEmbedding(text)!, [{ device: 'a', vector: decodeEmbedding(encodeEmbedding(vector(1)))!, own: false }])
    expect(match?.score).toBeCloseTo(1, 3)
    const length = Math.hypot(...vector(1))
    const cosine = decodeEmbedding(text)!.reduce((sum, v, i) => sum + v * ((vector(1)[i] ?? 0) / length), 0)
    expect(cosine).toBeGreaterThan(0.999)
  })

  it('ignores damaged embeddings', () => {
    expect(decodeEmbedding('kein base64 !')).toBeNull()
    expect(decodeEmbedding(btoa('kurz'))).toBeNull()
  })

  it('ranks by the best photo of each device', () => {
    const [a, b] = [decodeEmbedding(encodeEmbedding(vector(1)))!, decodeEmbedding(encodeEmbedding(vector(2)))!]
    const ranked = rankDevices(a, [{ device: 'x', vector: b, own: false }, { device: 'y', vector: b, own: false }, { device: 'y', vector: a, own: true }])
    expect(ranked.map((m) => [m.device, m.own])).toEqual([['y', true], ['x', false]])
  })

  it('is only sure with a similar own photo and a clear lead', () => {
    const match = (device: string, score: number, own: boolean): Match => ({ device, score, own })
    expect(isSure([match('a', 0.9, true), match('b', 0.6, false)])).toBe(true)
    expect(isSure([match('a', 0.9, false), match('b', 0.6, false)])).toBe(false)
    expect(isSure([match('a', 0.9, true), match('b', 0.85, true)])).toBe(false)
    expect(isSure([match('a', 0.6, true)])).toBe(false)
    expect(isSure([])).toBe(false)
  })
})

describe('Gerätefotos in der Warteschlange', () => {
  const add: OutboxOp = { kind: 'device.photo.add', id: 'p1', deviceKey: 'leg_press', deviceName: null, embedding: encodeEmbedding(vector(1)), thumb: 'data:image/jpeg;base64,AAAA' }
  const entry = (op: OutboxOp): OutboxEntry => ({ key: 'k', userId: 'u', createdAt: '2026-12-22T10:00:00Z', op })

  it('shows a waiting photo once and hides a deleted one', () => {
    const rows = applyPendingDevicePhotos([], [entry(add), entry(add)])
    expect(rows.map((p: DevicePhoto) => p.device_key)).toEqual(['leg_press'])
    expect(applyPendingDevicePhotos(rows, [entry({ kind: 'device.photo.delete', id: 'p1' })])).toEqual([])
  })

  it('accepts valid photos only', () => {
    expect(isValidOp(add)).toBe(true)
    expect(isValidOp({ ...add, embedding: '' })).toBe(false)
    expect(isValidOp({ ...add, thumb: 'x'.repeat(60_001) })).toBe(false)
  })
})

describe('usageScore', () => {
  it('prefers often used devices but lets old use fade', () => {
    const day = 86_400_000
    const usage = { oft: { count: 4, at: 100 * day }, alt: { count: 4, at: 0 } }
    expect(usageScore(usage, 'oft', 100 * day)).toBeGreaterThan(usageScore(usage, 'alt', 100 * day))
    expect(usageScore(usage, 'nie', 100 * day)).toBe(0)
  })
})
