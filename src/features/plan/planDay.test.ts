import { describe, expect, it } from 'vitest'
import { supersededPlanEdits, type FailedEntry, type OutboxEntry, type OutboxOp } from '../../lib/offline/ops'
import type { PlanDetail } from './api'
import { applyPendingPlan, dayExerciseErrors, fromRow, insertExercise } from './planDay'
import type { NewPlanExercise } from './planModel'

const ex = (exerciseKey: string, patch: Partial<NewPlanExercise> = {}): NewPlanExercise => ({
  exerciseKey, displayName: null, notes: null, sets: 3, repMin: 8, repMax: 12, restSeconds: 90, startWeightKg: null, ...patch,
})
const detail = {
  plan: { id: 'p' },
  days: [
    { id: 'd1', title: 'Push', exercises: [] },
    { id: 'd2', title: 'Pull', exercises: [] },
  ],
} as unknown as PlanDetail
const queued = (op: OutboxOp): OutboxEntry => ({ key: 'k', userId: 'u', createdAt: '2026-12-22T10:00:00Z', op })

describe('applyPendingPlan', () => {
  it('replaces only the exercises of the given day and keeps its id', () => {
    const next = applyPendingPlan(detail, [queued({ kind: 'plan.day.set', planDayId: 'd1', exercises: [ex('beinpresse'), ex('latzug', { sets: 5 })] })])
    expect(next?.days.map((d) => [d.id, d.exercises.map((e) => e.exercise_key)])).toEqual([['d1', ['beinpresse', 'latzug']], ['d2', []]])
    expect(next?.days[0]?.exercises.map(fromRow)).toEqual([ex('beinpresse'), ex('latzug', { sets: 5 })])
  })

  it('gives the same result when applied twice and lets the last change win', () => {
    const first = queued({ kind: 'plan.day.set', planDayId: 'd1', exercises: [ex('beinpresse')] })
    const last = queued({ kind: 'plan.day.set', planDayId: 'd1', exercises: [] })
    expect(applyPendingPlan(detail, [first, first])).toEqual(applyPendingPlan(detail, [first]))
    expect(applyPendingPlan(detail, [first, last])?.days[0]?.exercises).toEqual([])
  })

  it('ignores changes to a day of another plan', () => {
    expect(applyPendingPlan(detail, [queued({ kind: 'plan.day.set', planDayId: 'weg', exercises: [] })])).toEqual(detail)
    expect(applyPendingPlan(null, [])).toBeNull()
  })
})

describe('gescheiterte Planänderungen', () => {
  const failed = (key: string, op: OutboxOp | null): FailedEntry => ({ key, userId: 'u', createdAt: '2026-12-22T10:00:00Z', op, error: 'x', failedAt: '' })
  const day = (planDayId: string, exercises: readonly NewPlanExercise[]): OutboxOp => ({ kind: 'plan.day.set', planDayId, exercises })

  it('counts a failed change in, so the next change still contains it', () => {
    const next = applyPendingPlan(detail, [failed('a', null), failed('b', day('d1', [ex('latzug')]))])
    expect(next?.days[0]?.exercises.map((e) => e.exercise_key)).toEqual(['latzug'])
  })

  it('drops only older changes to the same day once a newer one arrived', () => {
    const all = [failed('a', day('d1', [])), failed('b', day('d2', [])), failed('c', null)]
    expect(supersededPlanEdits(all, day('d1', [ex('latzug')])).map((f) => f.key)).toEqual(['a'])
    expect(supersededPlanEdits(all, { kind: 'workout.discard', workoutId: 'w' } as unknown as OutboxOp)).toEqual([])
  })
})

describe('Plantag prüfen', () => {
  it('allows an empty day but not 16 exercises, duplicates or bad values', () => {
    expect(dayExerciseErrors([])).toEqual([])
    expect(dayExerciseErrors(Array.from({ length: 16 }, (_, i) => ex(`custom:k${i}`, { displayName: `K${i}` })))).toHaveLength(1)
    expect(dayExerciseErrors([ex('latzug'), ex('latzug')])).toHaveLength(1)
    expect(dayExerciseErrors([ex('latzug', { sets: 21 })])).toHaveLength(1)
  })

  it('inserts at the old place and never twice', () => {
    const list = [ex('latzug'), ex('beinpresse')]
    expect(insertExercise(list, ex('hammercurls'), ['latzug', 'hammercurls', 'beinpresse']).map((e) => e.exerciseKey)).toEqual(['latzug', 'hammercurls', 'beinpresse'])
    expect(insertExercise(list, ex('latzug'))).toBe(list)
  })

  it('appends an exercise the training does not know yet', () => {
    const list = [ex('latzug'), ex('beinpresse')]
    expect(insertExercise(list, ex('plank'), ['latzug', 'beinpresse']).at(-1)?.exerciseKey).toBe('plank')
  })

  it('restores the order for every sequence of undos', () => {
    const order = ['latzug', 'beinpresse', 'hammercurls']
    const sequences = [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]]
    for (const sequence of sequences) {
      const restored = sequence.reduce<readonly NewPlanExercise[]>((all, i) => insertExercise(all, ex(order[i]!), order), [])
      expect(restored.map((e) => e.exerciseKey)).toEqual(order)
    }
  })
})
