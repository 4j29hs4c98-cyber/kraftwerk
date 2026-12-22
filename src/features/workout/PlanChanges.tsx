import { useState } from 'react'
import { Button } from '../../components/Button'
import { ConfirmDialog } from '../../components/ConfirmDialog'
import type { NewPlanExercise } from '../plan/planModel'
import { todayAsPlan } from './todayAsPlan'
import type { ExerciseEntry } from './session'

interface Props {
  readonly entries: readonly ExerciseEntry[]
  readonly plan: readonly NewPlanExercise[]
  readonly onApply: () => Promise<boolean>
}

/** Bietet an, alle heutigen Änderungen dauerhaft zu übernehmen. Ohne Abweichung vom Plan bleibt die Fläche leer. */
export function PlanChanges({ entries, plan, onApply }: Props) {
  const [open, setOpen] = useState(false)
  const [busy, setBusy] = useState(false)
  const [saved, setSaved] = useState(false)
  const { lines } = todayAsPlan(entries, plan)

  async function handleApply() {
    setBusy(true)
    setSaved(await onApply())
    setBusy(false)
    setOpen(false)
  }

  if (lines.length === 0) return saved ? <p role="status" className="text-center text-sm font-medium text-ok">Dein Trainingsplan ist aktualisiert.</p> : null
  return (
    <>
      <Button variant="secondary" block onClick={() => setOpen(true)}>
        Änderungen von heute in den Plan übernehmen
      </Button>
      <ConfirmDialog open={open} busy={busy} title="In den Plan übernehmen?" confirmLabel="Übernehmen" onConfirm={() => void handleApply()} onCancel={() => setOpen(false)}>
        <p>Diese Änderungen werden sofort dauerhaft gespeichert. Dein laufendes Training bleibt, wie es ist.</p>
        <ul className="mt-2 flex flex-col gap-1 text-ink">
          {lines.map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ul>
      </ConfirmDialog>
    </>
  )
}
