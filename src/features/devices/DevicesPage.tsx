import { useState } from 'react'
import { Link } from 'react-router'
import { Button } from '../../components/Button'
import { Card, PageHeader, SectionTitle } from '../../components/Card'
import { ConfirmDialog } from '../../components/ConfirmDialog'
import { ErrorState, InlineError, LoadingState } from '../../components/States'
import { toMessage } from '../../lib/supabase'
import { useAsync } from '../../lib/useAsync'
import { deleteDevicePhoto, fetchDevicePhotos, learnDevice, MAX_PHOTOS_PER_DEVICE } from './api'
import { findDevice, type Device } from './catalog'
import { DeviceGallery } from './DeviceGallery'
import type { DevicePhoto } from './pending'
import { DEVICE_PICTURES } from './pictures'
import type { Capture } from './recognizer'

/** Geräte des eigenen Gyms vorab einlernen und eigene Fotos verwalten. */
export function DevicesPage() {
  const photos = useAsync(fetchDevicePhotos, [])
  const [notice, setNotice] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [deleting, setDeleting] = useState<DevicePhoto | null>(null)
  /** Neu eingehängt beginnt die Galerie nach jedem gelernten Foto wieder von vorn. */
  const [round, setRound] = useState(0)
  const [saving, setSaving] = useState(false)

  if (photos.status === 'loading') return <LoadingState label="Geräte werden geladen" />
  if (photos.status === 'error') return <ErrorState message={photos.message} onRetry={photos.reload} />

  async function run(action: () => Promise<string>) {
    setError(null)
    setNotice(null)
    try {
      setNotice(await action())
      photos.reload()
    } catch (err) {
      setError(toMessage(err))
    }
  }

  function learn(device: Device, capture: Promise<Capture> | null) {
    if (!capture) return setNotice(`Fotografiere zuerst das Gerät. Danach tippst du ${device.name} an, und ich merke mir das Foto.`)
    setSaving(true)
    void run(async () => {
      const learned = await learnDevice(device, await capture)
      setRound((r) => r + 1)
      window.scrollTo({ top: 0 })
      return learned ? `Gemerkt: ${device.name}. Du kannst gleich das nächste Gerät fotografieren.` : `Für ${device.name} gibt es schon ${MAX_PHOTOS_PER_DEVICE} Fotos. Lösche unten eines, wenn du ein neues willst.`
    }).finally(() => setSaving(false))
  }

  return (
    <>
      <PageHeader eyebrow="Erkennung im Training" title="Meine Geräte" action={<Link to="/profil" className="inline-flex min-h-11 items-center text-sm font-semibold text-accent">Zurück</Link>} />
      <div className="flex flex-col gap-4">
        <p className="text-sm text-muted">
          Fotografiere ein Gerät und tippe an, welches es ist. Je mehr Geräte du einlernst, desto sicherer werden die Vorschläge im Training. Verglichen wird auf deinem Handy, gespeichert wird nur ein kleines Vorschaubild.
        </p>
        <InlineError message={error} />
        {notice && <p role="status" className="rounded-xl bg-ok/10 px-4 py-3 text-sm text-ok">{notice}</p>}
        <Card>
          {saving && <p role="status" className="mb-3 text-sm text-muted">Foto wird gemerkt, einen Moment.</p>}
          <div inert={saving} className={saving ? 'opacity-50' : undefined}>
            <DeviceGallery key={round} photos={photos.data} onChoose={learn} allowStoredPhotos />
          </div>
        </Card>
        <Card>
          <SectionTitle>{`Deine Fotos (${photos.data.length})`}</SectionTitle>
          {photos.data.length === 0 && <p className="text-sm text-muted">Noch keine. Das erste entsteht, sobald du oben ein Foto zuordnest.</p>}
          <ul className="grid grid-cols-3 gap-2">
            {photos.data.map((photo) => (
              <li key={photo.id} className="overflow-hidden rounded-xl border border-line">
                <img src={photo.thumb} alt="" className="aspect-square w-full object-cover" />
                <p lang="de" className="hyphens-auto break-words px-2 pt-1.5 text-xs leading-tight">{nameOf(photo)}</p>
                <Button variant="ghost" block className="min-h-11 px-2 text-sm" aria-label={`Foto von ${nameOf(photo)} löschen`} onClick={() => setDeleting(photo)}>Löschen</Button>
              </li>
            ))}
          </ul>
        </Card>
        <details className="rounded-2xl border border-line p-4 text-sm text-muted">
          <summary className="min-h-6 cursor-pointer font-semibold">Bildnachweise</summary>
          <p className="mt-2">Beispielfotos, auf einen quadratischen Ausschnitt verkleinert:</p>
          <ul className="mt-2 flex flex-col gap-1">
            {Object.entries(DEVICE_PICTURES).map(([key, p]) => (
              <li key={key}>
                <a href={p.source} target="_blank" rel="noreferrer" className="underline">{findDevice(key, null)?.name ?? key}</a>: {p.author},{' '}
                <a href={p.licenceUrl} target="_blank" rel="noreferrer" className="underline">{p.licence}</a>
              </li>
            ))}
          </ul>
          <p className="mt-2">Bildmodell: DINOv2 small von Meta, Apache 2.0.</p>
        </details>
      </div>
      <ConfirmDialog
        open={deleting !== null}
        danger
        title="Foto löschen?"
        confirmLabel="Löschen"
        onCancel={() => setDeleting(null)}
        onConfirm={() => {
          const photo = deleting
          setDeleting(null)
          if (photo) void run(async () => { await deleteDevicePhoto(photo.id); return 'Foto gelöscht.' })
        }}
      >
        Die App nutzt dieses Foto dann nicht mehr zum Erkennen. Dein Training und dein Plan bleiben unverändert.
      </ConfirmDialog>
    </>
  )
}

const nameOf = (photo: DevicePhoto) => findDevice(photo.device_key, photo.device_name)?.name ?? photo.device_key
