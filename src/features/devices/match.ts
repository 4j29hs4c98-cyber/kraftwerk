/** Rechenlogik der Erkennung: Vergleichswerte packen, vergleichen und ehrlich einordnen. */

export const EMBEDDING_SIZE = 384
/** Bringt die auf Länge 1 gebrachten Werte (meist unter 0,25) in den Bereich eines Bytes. */
const SCALE = 400
/** Nur eigene Fotos taugen als sicherer Beleg: Bei fremden Fotos sagte die Höhe der Ähnlichkeit im Versuch nichts über die Richtigkeit aus. */
const SURE_SCORE = 0.75
const SURE_MARGIN = 0.08
export const SUGGESTIONS = 3

export interface Reference {
  readonly device: string
  readonly vector: Float32Array
  /** Eigenes Foto aus dem Gym statt eines mitgelieferten Beispielfotos. */
  readonly own: boolean
}
export interface Match {
  readonly device: string
  readonly score: number
  readonly own: boolean
}

function normalized(values: ArrayLike<number>): Float32Array {
  let sum = 0
  for (let i = 0; i < values.length; i++) sum += (values[i] ?? 0) ** 2
  const length = Math.sqrt(sum) || 1
  return Float32Array.from(values, (v) => v / length)
}

export function encodeEmbedding(values: ArrayLike<number>): string {
  const bytes = Array.from(normalized(values), (v) => Math.max(-127, Math.min(127, Math.round(v * SCALE))) & 0xff)
  return btoa(String.fromCharCode(...bytes))
}

/** null bei beschädigten Werten, damit ein einzelner Eintrag die Erkennung nicht verhindert. */
export function decodeEmbedding(text: string): Float32Array | null {
  try {
    const raw = atob(text)
    if (raw.length !== EMBEDDING_SIZE) return null
    return normalized(Int8Array.from(raw, (c) => c.charCodeAt(0)))
  } catch {
    return null
  }
}

/** Bestes Foto je Gerät zählt; sortiert nach Ähnlichkeit. */
export function rankDevices(vector: Float32Array, references: readonly Reference[]): readonly Match[] {
  const best = new Map<string, Match>()
  for (const ref of references) {
    const score = ref.vector.reduce((sum, v, i) => sum + v * (vector[i] ?? 0), 0)
    const current = best.get(ref.device)
    if (!current || score > current.score) best.set(ref.device, { device: ref.device, score, own: ref.own })
  }
  return [...best.values()].sort((a, b) => b.score - a.score)
}

/** Sicher ist eine Erkennung nur mit einem eigenen, sehr ähnlichen Foto und klarem Abstand zum nächsten Gerät. */
export function isSure(matches: readonly Match[]): boolean {
  const [first, second] = matches
  return !!first && first.own && first.score >= SURE_SCORE && first.score - (second?.score ?? 0) >= SURE_MARGIN
}
