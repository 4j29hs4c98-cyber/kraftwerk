import type { ReactNode } from 'react'

interface Props {
  readonly children: ReactNode
  readonly onPhoto: (file: File) => void
  /** true öffnet direkt die Rückkamera, false die Fotoauswahl des Handys. */
  readonly camera?: boolean
  readonly primary?: boolean
}

/** Foto über die Kamera-App des Handys: braucht keine eigene Kamera-Erlaubnis und läuft auf Android und iPhone. */
export function PhotoButton({ children, onPhoto, camera = true, primary = false }: Props) {
  return (
    <label
      className={`flex min-h-12 w-full cursor-pointer items-center justify-center rounded-xl px-3 text-center text-base font-semibold transition focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-accent active:scale-[0.98] ${
        primary ? 'bg-accent text-accent-ink' : 'border border-line bg-surface-2 text-ink'
      }`}
    >
      {children}
      <input
        type="file"
        accept="image/*"
        capture={camera ? 'environment' : undefined}
        className="sr-only"
        onChange={(e) => {
          const file = e.target.files?.[0]
          // Zurücksetzen, damit dasselbe Foto noch einmal gewählt werden kann.
          e.target.value = ''
          if (file) onPhoto(file)
        }}
      />
    </label>
  )
}
