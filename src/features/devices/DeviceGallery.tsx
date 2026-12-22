import { useId, useMemo, useState } from 'react'
import { Button } from '../../components/Button'
import { currentUserId } from '../../lib/offline'
import { MUSCLE_LABELS, type MuscleGroup } from '../plan/exercises'
import { PLAN_LIMITS } from '../plan/planModel'
import { DEVICES, ownDevice, type Device } from './catalog'
import { DeviceImage } from './DeviceImage'
import { isSure, SUGGESTIONS } from './match'
import type { DevicePhoto } from './pending'
import { PhotoButton } from './PhotoButton'
import type { Capture } from './recognizer'
import { loadUsage, usageScore } from './usage'
import { useRecognition, type Recognition } from './useRecognition'

interface Props {
  readonly photos: readonly DevicePhoto[]
  /** Schon aufgenommenes Foto, das beim Öffnen verglichen wird. */
  readonly initialPhoto?: File | null
  /** capture ist das Foto, das zur Wahl geführt hat; der Aufrufer merkt es sich nach der Bestätigung. */
  readonly onChoose: (device: Device, capture: Capture | null, muscle: MuscleGroup | null) => void
  /** Erlaubt zusätzlich Fotos aus dem Speicher des Handys, zum Einlernen zu Hause. */
  readonly allowStoredPhotos?: boolean
}

const MUSCLES = Object.keys(MUSCLE_LABELS) as MuscleGroup[]

export function DeviceGallery({ photos, initialPhoto = null, onChoose, allowStoredPhotos = false }: Props) {
  const [muscle, setMuscle] = useState<MuscleGroup | null>(null)
  const { recognition, recognize } = useRecognition(photos, initialPhoto)
  const capture = recognition.status === 'done' ? recognition.capture : null

  const thumbs = useMemo(() => new Map(photos.map((p) => [p.device_key, p.thumb])), [photos])
  const devices = useMemo(() => {
    const own = new Map(photos.flatMap((p) => (p.device_name ? [[p.device_key, ownDevice(p.device_name)] as const] : [])))
    const usage = loadUsage(currentUserId())
    return [...DEVICES, ...own.values()]
      .map((device, index) => ({ device, index, score: usageScore(usage, device.key), known: thumbs.has(device.key) }))
      .sort((a, b) => b.score - a.score || Number(b.known) - Number(a.known) || a.index - b.index)
      .map((d) => d.device)
  }, [photos, thumbs])

  const suggested = useMemo(() => {
    if (recognition.status !== 'done') return []
    const byKey = new Map(devices.map((d) => [d.key, d]))
    return recognition.matches.flatMap((m) => byKey.get(m.device) ?? []).slice(0, SUGGESTIONS)
  }, [recognition, devices])

  // Eigene Geräte haben keine Muskelgruppe und bleiben deshalb in jedem Filter sichtbar.
  const shown = devices.filter((d) => !muscle || d.muscles.length === 0 || d.muscles.includes(muscle))
  const grid = (list: readonly Device[]) => (
    <ul className="grid grid-cols-3 gap-2">
      {list.map((device) => (
        <li key={device.key}>
          <button
            type="button"
            onClick={() => onChoose(device, capture, muscle)}
            className="flex h-full w-full flex-col overflow-hidden rounded-xl border border-line bg-surface text-left hover:border-accent"
          >
            <DeviceImage device={device} thumb={thumbs.get(device.key)} />
            <span lang="de" className="hyphens-auto break-words px-2 py-1.5 text-xs font-medium leading-tight">{device.name}</span>
          </button>
        </li>
      ))}
    </ul>
  )

  return (
    <div className="flex flex-col gap-4">
      <div className="grid gap-2">
        <PhotoButton primary={recognition.status === 'idle'} onPhoto={(file) => void recognize(file)}>
          {recognition.status === 'idle' ? 'Gerät fotografieren' : 'Neues Foto'}
        </PhotoButton>
        {allowStoredPhotos && <PhotoButton camera={false} onPhoto={(file) => void recognize(file)}>Foto vom Handy wählen</PhotoButton>}
      </div>

      <RecognitionStatus recognition={recognition} />
      {suggested.length > 0 && grid(suggested)}

      <section>
        <h3 className="mb-2 text-sm font-semibold">{suggested.length > 0 ? 'Nicht dabei? Alle Geräte' : 'Alle Geräte'}</h3>
        <div role="group" aria-label="Nach Muskelgruppe filtern" className="-mx-1 mb-3 flex gap-2 overflow-x-auto px-1 pb-1">
          {[null, ...MUSCLES].map((m) => (
            <button
              key={m ?? 'alle'}
              type="button"
              aria-pressed={muscle === m}
              onClick={() => setMuscle(m)}
              className={`min-h-11 shrink-0 rounded-full border px-4 text-sm ${muscle === m ? 'border-accent bg-accent/15 text-accent' : 'border-line text-muted'}`}
            >
              {m ? MUSCLE_LABELS[m] : 'Alle'}
            </button>
          ))}
        </div>
        {grid(shown)}
      </section>

      <OwnDeviceForm key={capture?.embedding} suggestion={capture ? suggested[0]?.name : undefined} onCreate={(name) => onChoose(ownDevice(name), capture, null)} />
    </div>
  )
}

function RecognitionStatus({ recognition }: { readonly recognition: Recognition }) {
  if (recognition.status === 'idle') return null
  const sure = recognition.status === 'done' && isSure(recognition.matches)
  return (
    <div role="status" className="rounded-xl border border-line bg-surface p-3 text-sm">
      {recognition.status === 'working' && (
        <>
          <p className="font-semibold">Foto wird verglichen</p>
          <p className="text-muted">
            {recognition.percent > 0 && recognition.percent < 100
              ? `Die Erkennung wird einmalig geladen (rund 40 MB): ${recognition.percent} %. Du kannst das Gerät auch gleich unten antippen.`
              : 'Einen Moment. Du kannst das Gerät auch gleich unten antippen.'}
          </p>
        </>
      )}
      {recognition.status === 'failed' && (
        <>
          <p className="font-semibold">Das Foto ließ sich nicht vergleichen</p>
          <p className="text-muted">Beim ersten Mal braucht die Erkennung Netz, um geladen zu werden. Tippe das Gerät unten an oder nutze die Suche.</p>
        </>
      )}
      {recognition.status === 'done' && (
        <div className="flex items-center gap-3">
          <img src={recognition.capture.thumb} alt="Dein Foto" className="size-14 shrink-0 rounded-lg object-cover" />
          <div>
            <p className="font-semibold">{sure ? 'Erkannt. Stimmt das erste Gerät?' : 'Ich bin mir nicht sicher'}</p>
            <p className="text-muted">
              {sure ? 'Es sieht einem deiner eigenen Fotos sehr ähnlich. Tippe es zum Bestätigen an.' : 'Am ehesten ähnelt es diesen Geräten. Tippe das richtige an, dann merke ich mir dein Foto.'}
            </p>
          </div>
        </div>
      )}
    </div>
  )
}

function OwnDeviceForm({ suggestion = '', onCreate }: { readonly suggestion?: string; readonly onCreate: (name: string) => void }) {
  const [name, setName] = useState(suggestion ? `${suggestion} (eigenes Gerät)` : '')
  const id = useId()
  const valid = name.trim().length > 0
  return (
    <form
      className="rounded-xl border border-dashed border-line p-3"
      onSubmit={(e) => {
        e.preventDefault()
        if (valid) onCreate(name.trim())
      }}
    >
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium text-muted">Gerät fehlt? Als eigenes anlegen</label>
      <input
        id={id}
        value={name}
        maxLength={PLAN_LIMITS.displayNameMax}
        onChange={(e) => setName(e.target.value)}
        placeholder="z. B. Belt Squat"
        className="min-h-12 w-full rounded-xl border border-line bg-surface-2 px-4 text-base focus:border-accent focus:outline-none"
      />
      <Button type="submit" variant="secondary" block disabled={!valid} className="mt-2">Eigenes Gerät anlegen</Button>
    </form>
  )
}
