import { useEffect, useMemo, useRef, useState } from 'react'
import { decodeEmbedding, rankDevices, type Match, type Reference } from './match'
import type { DevicePhoto } from './pending'
import type { Capture } from './recognizer'
import { REFERENCE_PHOTOS } from './referencePhotos'

export type Recognition =
  | { readonly status: 'idle' }
  | { readonly status: 'working'; readonly percent: number }
  | { readonly status: 'failed' }
  | { readonly status: 'done'; readonly capture: Capture; readonly matches: readonly Match[] }

type State = { readonly status: 'idle' | 'failed' } | { readonly status: 'working'; readonly percent: number } | { readonly status: 'done'; readonly capture: Capture }

function toReference(device: string, embedding: string, own: boolean): Reference[] {
  const vector = decodeEmbedding(embedding)
  return vector ? [{ device, vector, own }] : []
}

async function compare(file: File, onProgress: (percent: number) => void): Promise<Capture> {
  // Erst die Anzeige zeichnen: Das Modell rechnet im selben Faden und hält sie kurz an.
  await new Promise((resolve) => setTimeout(resolve, 50))
  const { capturePhoto } = await import('./recognizer')
  return capturePhoto(file, onProgress)
}

/** Vergleicht ein Foto mit den mitgelieferten Beispielen und den eigenen Fotos, alles auf dem Handy. */
export function useRecognition(photos: readonly DevicePhoto[], initial: File | null) {
  const [state, setState] = useState<State>({ status: 'idle' })
  /** Das laufende oder fertige Foto. So geht es nicht verloren, wenn das Gerät schon vor dem Ergebnis angetippt wird. */
  const [capture, setCapture] = useState<Promise<Capture> | null>(null)
  const run = useRef(0)

  const references = useMemo(
    () => [...REFERENCE_PHOTOS.flatMap((r) => toReference(r.device, r.embedding, false)), ...photos.flatMap((p) => toReference(p.device_key, p.embedding, true))],
    [photos],
  )

  async function recognize(file: File) {
    const current = ++run.current
    const isCurrent = () => run.current === current
    setState({ status: 'working', percent: 0 })
    // Nach einem Fehler kann der zweite Download noch weiterlaufen und darf ihn nicht überschreiben.
    const onProgress = (percent: number) => isCurrent() && setState((s) => (s.status === 'working' ? { status: 'working', percent } : s))
    const task = compare(file, onProgress)
    setCapture(task)
    try {
      const result = await task
      if (isCurrent()) setState({ status: 'done', capture: result })
    } catch (error) {
      console.warn('Geräteerkennung fehlgeschlagen', error)
      if (isCurrent()) {
        setCapture(null)
        setState({ status: 'failed' })
      }
    }
  }

  useEffect(() => {
    if (initial) void recognize(initial)
    return () => {
      run.current++
    }
  }, [initial])

  const recognition = useMemo<Recognition>(() => {
    if (state.status !== 'done') return state as Recognition
    const vector = decodeEmbedding(state.capture.embedding)
    return { ...state, matches: vector ? rankDevices(vector, references) : [] }
  }, [state, references])

  return { recognition, recognize, capture }
}
