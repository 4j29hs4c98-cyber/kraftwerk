import { useEffect, useRef, useState } from 'react'
import { Button } from '../../components/Button'
import { useAsync } from '../../lib/useAsync'
import { exerciseName, type MuscleGroup } from '../plan/exercises'
import type { ExercisePick } from '../workout/session'
import { fetchDevicePhotos } from './api'
import { exercisesFor, type Device } from './catalog'
import { DeviceGallery } from './DeviceGallery'
import type { Capture } from './recognizer'

export interface DeviceChoice {
  readonly device: Device
  /** Kann noch in Arbeit sein, wenn das Gerät vor dem Ergebnis angetippt wurde. */
  readonly capture: Promise<Capture> | null
}

interface Props {
  readonly photo: File | null
  /** Schlüssel, die heute schon vorkommen. */
  readonly taken: ReadonlySet<string>
  readonly onPick: (pick: ExercisePick, choice: DeviceChoice) => void
  readonly onSearch: () => void
  readonly onClose: () => void
}

/** Im Training: erst das Gerät, dann bei mehreren Möglichkeiten die Übung. */
export function DevicePicker({ photo, taken, onPick, onSearch, onClose }: Props) {
  const photos = useAsync(fetchDevicePhotos, [])
  const [chosen, setChosen] = useState<(DeviceChoice & { readonly muscle: MuscleGroup | null }) | null>(null)

  // Die Auswahl öffnet unter der letzten Übung; ohne Sprung lägen die Vorschläge außerhalb des Bildes.
  const section = useRef<HTMLElement>(null)
  // Klammern nötig: Neuere Chrome-Versionen geben hier ein Promise zurück, das React sonst als Aufräumfunktion aufruft.
  useEffect(() => {
    section.current?.scrollIntoView({ block: 'start' })
  }, [chosen])

  function choose(device: Device, capture: Promise<Capture> | null, muscle: MuscleGroup | null) {
    const [only, ...others] = device.exercises
    if (only && others.length === 0 && !taken.has(only.key)) onPick(only, { device, capture })
    else setChosen({ device, capture, muscle })
  }

  return (
    <section ref={section} aria-label="Gerät wählen" className="scroll-mt-24 rounded-2xl border border-accent/40 bg-bg/40 p-3">
      {/* Bleibt eingehängt, damit "Anderes Gerät" zum selben Foto und seinen Vorschlägen zurückführt. */}
      <div hidden={chosen !== null}>
        <DeviceGallery photos={photos.status === 'ready' ? photos.data : []} initialPhoto={photo} onChoose={choose} />
      </div>
      {chosen && (
        <>
          <h3 className="text-base font-semibold">{chosen.device.name}: Welche Übung?</h3>
          <ul className="mt-2 flex flex-col gap-2">
            {exercisesFor(chosen.device, chosen.muscle).map((pick) => (
              <li key={pick.key}>
                <Button variant="secondary" block disabled={taken.has(pick.key)} onClick={() => onPick(pick, chosen)}>
                  {exerciseName(pick.key, pick.displayName)}
                  {taken.has(pick.key) && ' (schon dabei)'}
                </Button>
              </li>
            ))}
          </ul>
          <Button variant="ghost" block className="mt-2" onClick={() => setChosen(null)}>Anderes Gerät</Button>
        </>
      )}
      <div className="mt-3 grid grid-cols-2 gap-2">
        <Button variant="secondary" onClick={onSearch} className="px-3">Übung suchen</Button>
        <Button variant="ghost" onClick={onClose} className="px-3">Schließen</Button>
      </div>
    </section>
  )
}
