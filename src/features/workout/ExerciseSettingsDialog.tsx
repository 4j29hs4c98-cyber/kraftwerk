import { useState } from 'react'
import { ConfirmDialog } from '../../components/ConfirmDialog'
import { Field } from '../../components/Field'
import { InlineError } from '../../components/States'
import { exerciseName, repsUnitLabel } from '../plan/exercises'
import { defaultSettings, parseSettings, type SettingsDraft } from './settingsDraft'
import type { ExercisePick, ExerciseSettings } from './session'
import type { ChangeScope } from './useWorkout'

interface Props {
  readonly pick: ExercisePick
  /** Bekannte Werte, wenn die Übung heute entfernt wurde oder schon im Plan steht. */
  readonly known?: ExerciseSettings
  readonly onSave: (settings: ExerciseSettings, scope: ChangeScope) => void
  readonly onCancel: () => void
}

/** Werte einer neuen Übung, sinnvoll vorbelegt: Meist genügt ein Tipp auf "Nur heute" oder "In den Trainingsplan". */
export function ExerciseSettingsDialog({ pick, known, onSave, onCancel }: Props) {
  const [draft, setDraft] = useState(() => defaultSettings(pick, known))
  const [error, setError] = useState<string | null>(null)
  const unit = repsUnitLabel(pick.key)

  function save(scope: ChangeScope) {
    const { settings, errors } = parseSettings(pick, draft)
    if (errors.length > 0) return setError(errors.join(' '))
    onSave(settings, scope)
  }

  const field = (key: keyof SettingsDraft, label: string, suffix?: string) => (
    <Field
      label={label}
      suffix={suffix}
      inputMode={key === 'startWeight' ? 'decimal' : 'numeric'}
      autoComplete="off"
      value={draft[key]}
      onChange={(e) => {
        setError(null)
        setDraft({ ...draft, [key]: e.target.value })
      }}
    />
  )

  return (
    <ConfirmDialog
      open
      title={exerciseName(pick.key, pick.displayName)}
      confirmLabel="Nur heute"
      onConfirm={() => save('today')}
      secondary={{ label: 'In den Trainingsplan speichern', onSelect: () => save('plan') }}
      onCancel={onCancel}
    >
      <div className="grid grid-cols-2 gap-3">
        {field('sets', 'Sätze')}
        {field('rest', 'Pause', 's')}
        {field('repMin', `${unit} von`)}
        {field('repMax', `${unit} bis`)}
        <div className="col-span-2">{field('startWeight', 'Startgewicht', 'kg')}</div>
      </div>
      <p className="mt-2 text-xs">Das Startgewicht zählt nur beim ersten Mal. Hast du die Übung schon trainiert, schlägt die App dein letztes Gewicht vor.</p>
      <div className="mt-2">
        <InlineError message={error} />
      </div>
    </ConfirmDialog>
  )
}
