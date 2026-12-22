/** Merkt sich im Browser, welche Geräte zuletzt und oft gewählt wurden; sie stehen in der Galerie oben. */
export type DeviceUsage = Readonly<Record<string, { readonly count: number; readonly at: number }>>

const storageKey = (userId: string) => `kraftwerk:geraete:${userId}`
const HALF_WEIGHT_MS = 14 * 86_400_000

export function loadUsage(userId: string | null): DeviceUsage {
  if (!userId) return {}
  try {
    const value: unknown = JSON.parse(localStorage.getItem(storageKey(userId)) ?? '{}')
    if (!value || typeof value !== 'object') return {}
    return Object.fromEntries(Object.entries(value).filter(([, u]) => Number.isFinite(u?.count) && Number.isFinite(u?.at)))
  } catch {
    return {}
  }
}

export function recordUsage(userId: string | null, device: string, now = Date.now()): void {
  if (!userId) return
  const usage = loadUsage(userId)
  try {
    localStorage.setItem(storageKey(userId), JSON.stringify({ ...usage, [device]: { count: (usage[device]?.count ?? 0) + 1, at: now } }))
  } catch {
    // Ohne Speicherplatz bleibt die Galerie in der üblichen Reihenfolge.
  }
}

/** Häufigkeit, die mit der Zeit an Gewicht verliert. */
export function usageScore(usage: DeviceUsage, device: string, now = Date.now()): number {
  const entry = usage[device]
  return entry ? entry.count / (1 + Math.max(0, now - entry.at) / HALF_WEIGHT_MS) : 0
}
