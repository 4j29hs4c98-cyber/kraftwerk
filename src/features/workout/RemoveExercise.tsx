import { Button } from '../../components/Button'
import { ConfirmDialog } from '../../components/ConfirmDialog'
import { exerciseName } from '../plan/exercises'
import type { NewPlanExercise } from '../plan/planModel'
import { loggedKeysToDelete, type ExerciseEntry } from './session'
import type { ChangeScope } from './useWorkout'

const setsText = (n: number) => (n === 1 ? '1 eingetragener Satz' : `${n} eingetragene Sätze`)

interface DialogProps {
  readonly entry: ExerciseEntry
  readonly plan: readonly NewPlanExercise[]
  readonly onRemove: (scope: ChangeScope) => void
  readonly onCancel: () => void
}

/** Fragt, ob eine Übung nur heute oder auch im Plan wegfällt, und sagt, was mit eingetragenen Sätzen passiert. */
export function RemoveExerciseDialog({ entry, plan, onRemove, onCancel }: DialogProps) {
  const logged = loggedKeysToDelete(entry).length
  const planned = plan.find((e) => e.exerciseKey === entry.planKey)
  const isSwapped = planned && planned.exerciseKey !== entry.key
  return (
    <ConfirmDialog
      open
      title={`${exerciseName(entry.key, entry.displayName)} entfernen?`}
      confirmLabel="Nur heute"
      onConfirm={() => onRemove('today')}
      secondary={planned ? { label: 'Aus dem Trainingsplan löschen', danger: true, onSelect: () => onRemove('plan') } : undefined}
      onCancel={onCancel}
    >
      <p>
        {logged > 0
          ? `${setsText(logged)} von heute ${logged === 1 ? 'bleibt' : 'bleiben'} gespeichert und ${logged === 1 ? 'zählt' : 'zählen'} weiter zu diesem Training. Offene Sätze fallen weg.`
          : 'Für diese Übung ist heute noch kein Satz eingetragen.'}{' '}
        Dein bisheriger Verlauf bleibt erhalten.
      </p>
      {isSwapped && <p className="mt-2">Im Plan steht hier {exerciseName(planned.exerciseKey, planned.displayName)}. Beim Löschen aus dem Plan fällt diese Übung weg.</p>}
      {!planned && <p className="mt-2">Die Übung steht nicht in deinem Trainingsplan, sie war nur heute dabei.</p>}
    </ConfirmDialog>
  )
}

interface RowProps {
  readonly entry: ExerciseEntry
  readonly busy: boolean
  readonly onRestore: () => void
}

/** Platzhalter an der alten Stelle: So lässt sich ein Fehlgriff das ganze Training über zurücknehmen. */
export function RemovedRow({ entry, busy, onRestore }: RowProps) {
  const logged = loggedKeysToDelete(entry).length
  return (
    <section className="flex items-center justify-between gap-3 rounded-2xl border border-dashed border-line px-4 py-2">
      <div role="status" className="min-w-0">
        <p className="truncate text-sm font-semibold text-muted">{exerciseName(entry.key, entry.displayName)}</p>
        <p className="text-xs text-muted">
          {entry.removed?.plan ? 'Aus dem Plan gelöscht' : 'Heute entfernt'}
          {logged > 0 && `, ${setsText(logged)} ${logged === 1 ? 'bleibt' : 'bleiben'}`}
        </p>
      </div>
      <Button variant="secondary" className="min-h-11 shrink-0 px-4" loading={busy} onClick={onRestore}>
        Rückgängig
      </Button>
    </section>
  )
}
