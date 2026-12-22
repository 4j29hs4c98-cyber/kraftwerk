import type { Device } from './catalog'
import { DRAWINGS } from './drawings'
import { DEVICE_PICTURES } from './pictures'

/** Eigenes Foto vor freiem Beispielfoto vor Zeichnung. Schmuckbild: Der Gerätename steht immer daneben. */
export function DeviceImage({ device, thumb }: { readonly device: Pick<Device, 'key'>; readonly thumb?: string }) {
  const src = thumb ?? DEVICE_PICTURES[device.key]?.src
  if (src) return <img src={src} alt="" loading="lazy" className="aspect-square w-full bg-surface-2 object-cover" />
  const drawing = DRAWINGS[device.key]
  return (
    <svg viewBox="0 0 64 64" aria-hidden="true" fill="none" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" className="aspect-square w-full bg-surface-2 p-3">
      {drawing ? (
        <>
          <path d={drawing.machine} className="stroke-muted" />
          <path d={drawing.body} className="stroke-accent" />
          <circle cx={drawing.head[0]} cy={drawing.head[1]} r={4.5} className="stroke-accent" />
        </>
      ) : (
        <path d="M8 26V38M14 20V44M14 32H50M50 20V44M56 26V38" className="stroke-muted" />
      )}
    </svg>
  )
}
