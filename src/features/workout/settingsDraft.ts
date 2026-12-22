import type { Equipment } from '../profile/types'
import { parseNumber } from '../profile/body'
import { deviceStartWeight } from '../devices/catalog'
import { exerciseName, getExercise } from '../plan/exercises'
import { exerciseErrors } from '../plan/planModel'
import { adHocSpec, type ExercisePick, type ExerciseSettings } from './session'

/** Eingaben bleiben Text, bis gespeichert wird. */
export interface SettingsDraft {
  readonly sets: string
  readonly repMin: string
  readonly repMax: string
  readonly rest: string
  readonly startWeight: string
}

/** Leichter Einstieg je Gerät für Übungen ohne Verlauf; bewusst niedrig. Die Langhantel wiegt leer 20 kg. */
const EASY_START_KG: ReadonlyArray<readonly [Equipment, number]> = [
  ['langhantel', 20],
  ['maschinen', 10],
  ['kabelzug', 10],
  ['kurzhanteln', 5],
]

export function easyStartWeight(key: string): number | null {
  const fromDevice = deviceStartWeight(key)
  if (fromDevice !== null) return fromDevice
  const equipment = getExercise(key)?.equipment ?? []
  return EASY_START_KG.find(([item]) => equipment.includes(item))?.[1] ?? null
}

/** known: Werte aus dem Plan oder von heute, falls die Übung dort schon vorkommt. */
export function defaultSettings(pick: ExercisePick, known?: ExerciseSettings): SettingsDraft {
  const spec = known ?? adHocSpec(pick)
  const startWeight = known ? known.startWeightKg : easyStartWeight(pick.key)
  return {
    sets: String(spec.sets),
    repMin: String(spec.repMin),
    repMax: String(spec.repMax),
    rest: String(spec.restSeconds ?? 0),
    startWeight: String(startWeight ?? '').replace('.', ','),
  }
}

const toNumber = (text: string): number => parseNumber(text) ?? Number.NaN

/** Prüft gegen dieselben Grenzen wie der Plan, auch wenn die Übung nur heute dabei ist. */
export function parseSettings(pick: ExercisePick, draft: SettingsDraft): { readonly settings: ExerciseSettings; readonly errors: readonly string[] } {
  const settings: ExerciseSettings = {
    sets: toNumber(draft.sets),
    repMin: toNumber(draft.repMin),
    repMax: toNumber(draft.repMax),
    restSeconds: toNumber(draft.rest),
    startWeightKg: draft.startWeight.trim() === '' ? null : toNumber(draft.startWeight),
  }
  const errors = exerciseErrors({ ...settings, restSeconds: settings.restSeconds ?? 0, exerciseKey: pick.key, displayName: pick.displayName }, exerciseName(pick.key, pick.displayName))
  return { settings, errors }
}
