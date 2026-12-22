import { describe, expect, it } from 'vitest'
import type { PlanExerciseRow } from '../plan/api'
import { fromRow } from '../plan/planDay'
import { buildEntriesFromLayout, parseLayout, serializeLayout } from './layout'
import { mergeCachedLastSets } from './pending'
import { adHocSpec, addSet, appendExercise, buildEntries, buildEntry, countSets, loggedSets, markRemoved, pickLibrary, restoreRemoved, swapExercise, toExistingSets, visibleEntries } from './session'
import { defaultSettings, parseSettings } from './settingsDraft'
import { todayAsPlan } from './todayAsPlan'

const row = (key: string, sets = 3): PlanExerciseRow => ({
  id: `row-${key}`, plan_day_id: 'd', user_id: 'u', exercise_key: key, position: 0, sets, rep_min: 8, rep_max: 12,
  rest_seconds: 90, created_at: '', display_name: null, notes: null, start_weight_kg: null,
})
const logged = (key: string, index: number) => ({ id: `${key}-${index}`, exercise_key: key, set_index: index, weight_kg: 50, reps: 10 })
const rows = [row('latzug'), row('beinpresse'), row('hammercurls')]
const plan = rows.map(fromRow)
const session = () => buildEntries(rows, new Map(), [logged('beinpresse', 0), logged('beinpresse', 1)])
const fresh = (key: string) => buildEntry(adHocSpec(pickLibrary(key)), [], [])

describe('Übung entfernen', () => {
  it('hides the exercise but keeps its logged sets in progress and summary', () => {
    const entries = markRemoved(session(), 'row-beinpresse', { plan: null })
    expect(visibleEntries(entries).map((e) => e.key)).toEqual(['latzug', 'hammercurls'])
    expect(countSets(entries)).toEqual({ logged: 2, total: 8 })
    expect(loggedSets(entries)).toHaveLength(2)
  })

  it('restores place and sets on undo', () => {
    const before = session()
    expect(restoreRemoved(markRemoved(before, 'row-beinpresse', { plan: null }), 'row-beinpresse')).toEqual(before)
  })

  it('stays removed after a reload and can still be undone, including the plan row', () => {
    const removed = { plan: plan[1]! }
    const specs = parseLayout(serializeLayout(markRemoved(session(), 'row-beinpresse', removed)))!
    const reloaded = buildEntriesFromLayout(specs, new Map(), [logged('beinpresse', 0), logged('beinpresse', 1)])
    expect(visibleEntries(reloaded).map((e) => e.key)).toEqual(['latzug', 'hammercurls'])
    expect(reloaded[1]?.removed).toEqual(removed)
    expect(countSets(reloaded).logged).toBe(2)
  })

  it('reads layouts saved before the update', () => {
    const old = JSON.stringify({ v: 1, exercises: [{ key: 'latzug', repMin: 8, repMax: 12, sets: 3 }] })
    expect(parseLayout(old)?.[0]).toMatchObject({ planKey: 'latzug' })
    expect(parseLayout(old)?.[0]?.removed).toBeUndefined()
  })

  it('names custom exercises that are only known from logged sets', () => {
    const entries = buildEntries(rows, new Map(), [logged('custom:mein_zug', 0)])
    expect(todayAsPlan(entries, plan).next.at(-1)?.displayName).toBe('mein zug')
  })

  it('works for every exercise of the day', () => {
    const entries = session().reduce((all, e) => markRemoved(all, e.uid, { plan: null }), session())
    expect(visibleEntries(entries)).toEqual([])
    expect(countSets(entries)).toEqual({ logged: 2, total: 2 })
    expect(todayAsPlan(entries, plan).next).toEqual([])
  })

  it('hands back logged sets so a re-added exercise does not overwrite them', () => {
    expect(toExistingSets(session()[1]!)).toEqual([logged('beinpresse', 0), logged('beinpresse', 1)].map(({ id: _id, ...s }) => ({ ...s, id: expect.any(String) })))
  })
})

describe('Heutige Änderungen in den Plan', () => {
  it('reports nothing when training and plan match', () => {
    expect(todayAsPlan(session(), plan)).toEqual({ next: plan, lines: [] })
  })

  it('collects swap, new exercise, set count and removal', () => {
    const swapped = swapExercise(session(), 'row-latzug', fresh('rudermaschine'))
    const more = addSet(swapped, 1)
    const added = appendExercise(markRemoved(more, 'row-hammercurls', { plan: null }), fresh('plank'))
    const { next, lines } = todayAsPlan(added, plan)
    expect(next.map((e) => [e.exerciseKey, e.sets])).toEqual([['rudermaschine', 3], ['beinpresse', 4], ['plank', 3]])
    expect(lines).toEqual(['Getauscht: Latziehen → Rudern (Maschine)', 'Beinpresse: 3 → 4 Sätze', 'Neu: Unterarmstütz (Sekunden), 3 Sätze', 'Gelöscht: Hammercurls'])
  })

  it('keeps plan exercises this session never saw', () => {
    const other = fromRow(row('crunches'))
    expect(todayAsPlan(session(), [...plan, other]).next).toEqual([...plan, other])
  })
})

describe('Werte einer neuen Übung', () => {
  it('starts with valid defaults and rejects nonsense', () => {
    const pick = pickLibrary('beinpresse')
    expect(parseSettings(pick, defaultSettings(pick))).toMatchObject({ errors: [], settings: { sets: 3, repMin: 8, repMax: 12, restSeconds: 120, startWeightKg: 10 } })
    expect(defaultSettings(pick, { sets: 4, repMin: 6, repMax: 10, restSeconds: 90, startWeightKg: 62.5 })).toMatchObject({ sets: '4', startWeight: '62,5' })
    expect(parseSettings(pick, { ...defaultSettings(pick), sets: 'x' }).errors).toHaveLength(1)
    expect(parseSettings(pick, { ...defaultSettings(pick), startWeight: '' }).settings.startWeightKg).toBeNull()
  })
})

describe('mergeCachedLastSets', () => {
  it('finds the newest known sets per exercise across cached combinations', () => {
    const cached = [
      ['a', new Map([['latzug', [{ weightKg: 40, reps: 8 }]], ['plank', []]])],
      ['b', new Map([['latzug', [{ weightKg: 45, reps: 8 }]]])],
      ['c', new Map([['latzug', []]])],
    ] as const
    expect(mergeCachedLastSets(cached, ['latzug', 'plank'])).toEqual(new Map([['latzug', [{ weightKg: 45, reps: 8 }]]]))
  })
})
