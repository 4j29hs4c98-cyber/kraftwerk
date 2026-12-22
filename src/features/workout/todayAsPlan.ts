import { exerciseName } from '../plan/exercises'
import { PLAN_LIMITS, type NewPlanExercise } from '../plan/planModel'
import { visibleEntries, type ExerciseEntry } from './session'

export interface PlanChange {
  /** Vollständiger neuer Stand des Plantags. */
  readonly next: readonly NewPlanExercise[]
  /** Was sich ändert, in lesbaren Zeilen. Leer = Plan und Training stimmen überein. */
  readonly lines: readonly string[]
}

const planName = (e: NewPlanExercise) => exerciseName(e.exerciseKey, e.displayName)

export function entryToPlan(entry: ExerciseEntry): NewPlanExercise {
  return {
    exerciseKey: entry.key,
    displayName: entry.displayName,
    notes: entry.notes,
    sets: Math.min(entry.sets.length, PLAN_LIMITS.sets.max),
    repMin: entry.repMin,
    repMax: entry.repMax,
    restSeconds: entry.restSeconds ?? 0,
    startWeightKg: entry.startWeightKg,
  }
}

/**
 * Überträgt den heutigen Aufbau (Tausch, neue und entfernte Übungen, Satzzahlen) auf den Plantag.
 * Planübungen, die in dieser Sitzung nie vorkamen (etwa von einem anderen Gerät ergänzt), bleiben erhalten.
 */
export function todayAsPlan(entries: readonly ExerciseEntry[], plan: readonly NewPlanExercise[]): PlanChange {
  const inPlan = new Map(plan.map((e) => [e.exerciseKey, e]))
  const visible = visibleEntries(entries)
  const today = visible.map((entry): NewPlanExercise => {
    const own = entryToPlan(entry)
    const row = inPlan.get(entry.key)
    return row ? { ...row, sets: own.sets } : own
  })
  const known = new Set(entries.flatMap((e) => (e.planKey ? [e.key, e.planKey] : [e.key])))
  const next = [...today, ...plan.filter((e) => !known.has(e.exerciseKey))]

  const nextKeys = new Set(next.map((e) => e.exerciseKey))
  const swappedAway = new Set<string>()
  const changed = visible.flatMap((entry, i): string[] => {
    const target = today[i]
    if (!target) return []
    const row = inPlan.get(entry.key)
    if (row) return row.sets === target.sets ? [] : [`${planName(row)}: ${row.sets} → ${target.sets} Sätze`]
    const before = entry.planKey ? inPlan.get(entry.planKey) : undefined
    if (before && !nextKeys.has(before.exerciseKey)) {
      swappedAway.add(before.exerciseKey)
      return [`Getauscht: ${planName(before)} → ${planName(target)}`]
    }
    return [`Neu: ${planName(target)}, ${target.sets} Sätze`]
  })
  const gone = plan.filter((e) => !nextKeys.has(e.exerciseKey) && !swappedAway.has(e.exerciseKey)).map((e) => `Gelöscht: ${planName(e)}`)
  const lines = [...changed, ...gone]
  const isReordered = lines.length === 0 && next.some((e, i) => e.exerciseKey !== plan[i]?.exerciseKey)
  return { next, lines: isReordered ? ['Reihenfolge wie heute'] : lines }
}
