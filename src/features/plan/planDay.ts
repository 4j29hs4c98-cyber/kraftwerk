import type { FailedEntry } from '../../lib/offline/ops'
import type { PlanDetail, PlanExerciseRow } from './api'
import { defaultRestSeconds, exerciseName } from './exercises'
import { exerciseErrors, PLAN_LIMITS, type NewPlanExercise } from './planModel'

/*
 * Übungen eines einzelnen Plantags ändern. Reine Funktionen: Sie liefern immer den
 * vollständigen neuen Stand des Tages, der so in die Warteschlange geht. Doppeltes
 * Senden ergibt deshalb nie doppelte Übungen.
 */

export function fromRow(row: PlanExerciseRow): NewPlanExercise {
  const repMin = row.rep_min ?? 8
  return {
    exerciseKey: row.exercise_key,
    displayName: row.display_name,
    notes: row.notes,
    sets: row.sets ?? 3,
    repMin,
    repMax: row.rep_max ?? Math.max(repMin, 12),
    restSeconds: row.rest_seconds ?? defaultRestSeconds(row.exercise_key),
    startWeightKg: row.start_weight_kg,
  }
}

/**
 * Fügt eine Übung ein; steht sie schon im Tag, bleibt er unverändert. order nennt die
 * Reihenfolge im Training: Eingefügt wird vor der ersten Übung, die dort später kommt, sonst am Ende.
 */
export function insertExercise(list: readonly NewPlanExercise[], exercise: NewPlanExercise, order: readonly string[] = []): readonly NewPlanExercise[] {
  if (list.some((e) => e.exerciseKey === exercise.exerciseKey)) return list
  const own = order.indexOf(exercise.exerciseKey)
  const later = new Set(own < 0 ? [] : order.slice(own + 1))
  const next = list.findIndex((e) => later.has(e.exerciseKey))
  const index = next < 0 ? list.length : next
  return [...list.slice(0, index), exercise, ...list.slice(index)]
}

/** Prüft einen Tag vor dem Speichern, damit die Datenbank ihn später nicht ablehnt. Ein leerer Tag ist erlaubt. */
export function dayExerciseErrors(list: readonly NewPlanExercise[]): string[] {
  const errors: string[] = []
  if (list.length > PLAN_LIMITS.maxExercisesPerDay) errors.push(`Höchstens ${PLAN_LIMITS.maxExercisesPerDay} Übungen pro Tag passen in den Plan.`)
  if (new Set(list.map((e) => e.exerciseKey)).size !== list.length) errors.push('Eine Übung kommt doppelt vor.')
  return [...errors, ...list.flatMap((e) => exerciseErrors(e, exerciseName(e.exerciseKey, e.displayName)))]
}

/** Legt noch nicht übertragene Planänderungen über den geladenen Plan. */
export function applyPendingPlan(detail: PlanDetail | null, entries: ReadonlyArray<Pick<FailedEntry, 'op' | 'createdAt' | 'userId'>>): PlanDetail | null {
  if (!detail) return null
  return entries.reduce<PlanDetail>((current, { op, createdAt, userId }) => {
    if (op?.kind !== 'plan.day.set' || !current.days.some((d) => d.id === op.planDayId)) return current
    const exercises = op.exercises.map(
      (e, position): PlanExerciseRow => ({
        id: `lokal:${op.planDayId}:${e.exerciseKey}`,
        plan_day_id: op.planDayId,
        user_id: userId,
        exercise_key: e.exerciseKey,
        display_name: e.displayName ?? null,
        notes: e.notes ?? null,
        position,
        sets: e.sets,
        rep_min: e.repMin,
        rep_max: e.repMax,
        rest_seconds: e.restSeconds,
        start_weight_kg: e.startWeightKg ?? null,
        created_at: createdAt,
      }),
    )
    return { ...current, days: current.days.map((d) => (d.id === op.planDayId ? { ...d, exercises } : d)) }
  }, detail)
}
