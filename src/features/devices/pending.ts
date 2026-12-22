import type { OutboxEntry } from '../../lib/offline/ops'
import type { Tables } from '../../types/database'

export type DevicePhoto = Tables<'device_photos'>

/** Rechnet wartende Gerätefotos ein. Mehrfaches Anwenden ändert nichts. */
export function applyPendingDevicePhotos(rows: readonly DevicePhoto[], entries: readonly OutboxEntry[]): readonly DevicePhoto[] {
  return entries.reduce<readonly DevicePhoto[]>((current, { op, userId, createdAt }) => {
    if (op.kind === 'device.photo.delete') return current.filter((p) => p.id !== op.id)
    if (op.kind !== 'device.photo.add' || current.some((p) => p.id === op.id)) return current
    return [...current, { id: op.id, user_id: userId, device_key: op.deviceKey, device_name: op.deviceName, embedding: op.embedding, thumb: op.thumb, created_at: createdAt }]
  }, rows)
}
