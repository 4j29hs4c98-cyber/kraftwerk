import { cachedRead, cachedValues, pendingEntries, submit } from '../../lib/offline'
import { supabase, unwrap } from '../../lib/supabase'
import { isCustomKey } from '../plan/exercises'
import type { Device } from './catalog'
import { applyPendingDevicePhotos, type DevicePhoto } from './pending'
import type { Capture } from './recognizer'

const CACHE_KEY = 'devices:photos'
/** Genug Blickwinkel je Gerät; begrenzt den Platz in der Datenbank. */
export const MAX_PHOTOS_PER_DEVICE = 6
/** Kleine Pakete, damit auch schwaches Netz sie innerhalb der Wartezeit schafft. */
const CHUNK = 20

/** Eigene Gerätefotos. Übertragen werden nur Fotos, die auf diesem Handy noch fehlen. */
export async function fetchDevicePhotos(): Promise<readonly DevicePhoto[]> {
  const pending = await pendingEntries()
  const rows = await cachedRead<readonly DevicePhoto[]>(CACHE_KEY, loadMissingPhotos, { empty: [] })
  return applyPendingDevicePhotos(rows, pending)
}

async function knownPhotos(): Promise<readonly DevicePhoto[]> {
  return ((await cachedValues(CACHE_KEY)).at(-1)?.[1] ?? []) as readonly DevicePhoto[]
}

async function loadMissingPhotos(): Promise<readonly DevicePhoto[]> {
  const known = await knownPhotos()
  const ids = unwrap(await supabase.from('device_photos').select('id').order('created_at')).map((r) => r.id)
  const byId = new Map(known.map((p) => [p.id, p]))
  const missing = ids.filter((id) => !byId.has(id))
  for (let i = 0; i < missing.length; i += CHUNK) {
    const { data, error } = await supabase.from('device_photos').select('*').in('id', missing.slice(i, i + CHUNK))
    if (error) {
      // Schon Geladenes behalten: Der nächste Aufruf holt nur noch den Rest.
      if (i > 0) break
      throw error
    }
    data.forEach((row) => byId.set(row.id, row))
  }
  return ids.flatMap((id) => byId.get(id) ?? [])
}

/** Merkt sich ein bestätigtes Foto für ein Gerät, auch offline. false, wenn es für das Gerät schon genug Fotos gibt. */
export async function learnDevice(device: Pick<Device, 'key' | 'name'>, { embedding, thumb }: Capture): Promise<boolean> {
  // Ohne Netzabfrage, damit das Foto sofort in der Warteschlange liegt.
  const photos = applyPendingDevicePhotos(await knownPhotos(), await pendingEntries())
  if (photos.filter((p) => p.device_key === device.key).length >= MAX_PHOTOS_PER_DEVICE) return false
  await submit({ kind: 'device.photo.add', id: crypto.randomUUID(), deviceKey: device.key, deviceName: isCustomKey(device.key) ? device.name : null, embedding, thumb })
  return true
}

export function deleteDevicePhoto(id: string): Promise<void> {
  return submit({ kind: 'device.photo.delete', id })
}
