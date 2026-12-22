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

/** Vergleicht ein Foto mit den mitgelieferten Beispielen und den eigenen Fotos, alles auf dem Handy. */
export function useRecognition(photos: readonly DevicePhoto[], initial: File | null) {
  const [state, setState] = useState<State>({ status: 'idle' })
  const run = useRef(0)

  const references = useMemo(
    () => [...REFERENCE_PHOTOS.flatMap((r) => toReference(r.device, r.embedding, false)), ...photos.flatMap((p) => toReference(p.device_key, p.embedding, true))],
    [photos],
  )

  async function recognize(file: File) {
    const current = ++run.current
    const isCurrent = () => run.current === current
    setState({ status: 'working', percent: 0 })
    // Erst die Anzeige zeichnen: Das Modell rechnet im selben Faden und hält sie kurz an.
    await new Promise((resolve) => setTimeout(resolve, 50))
    try {
      const { capturePhoto } = await import('./recognizer')
      const capture = await capturePhoto(file, (percent) => isCurrent() && setState({ status: 'working', percent }))
      if (isCurrent()) setState({ status: 'done', capture })
    } catch (error) {
      console.warn('Geräteerkennung fehlgeschlagen', error)
      if (isCurrent()) setState({ status: 'failed' })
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

  return { recognition, recognize }
}
