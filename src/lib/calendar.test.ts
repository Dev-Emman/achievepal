import { describe, it, expect } from 'vitest'
import {
  MAX_REPEATS,
  checkEventTimes,
  groupByDate,
  isValidIsoDate,
  monthGrid,
  shiftMonth,
  weeklyRepeatDates,
} from './calendar'
import type { Assignment, CalendarEvent, Module, StudySession } from '../types'

describe('monthGrid', () => {
  it('gives six Monday-first weeks around the month', () => {
    // October 2026 starts on a Thursday
    const weeks = monthGrid(2026, 9)
    expect(weeks).toHaveLength(6)
    expect(weeks.every((w) => w.length === 7)).toBe(true)
    expect(weeks[0][0].iso).toBe('2026-09-28')
    expect(weeks[5][6].iso).toBe('2026-11-08')
  })

  it('marks days outside the month', () => {
    const days = monthGrid(2026, 9).flat()
    const inMonth = (iso: string) => days.find((d) => d.iso === iso)?.inMonth
    expect(inMonth('2026-09-30')).toBe(false)
    expect(inMonth('2026-10-01')).toBe(true)
    expect(inMonth('2026-10-31')).toBe(true)
    expect(inMonth('2026-11-01')).toBe(false)
  })

  it('starts on the 1st when the month begins on a Monday', () => {
    // June 2026 starts on a Monday
    expect(monthGrid(2026, 5)[0][0]).toEqual({ iso: '2026-06-01', inMonth: true })
  })
})

describe('shiftMonth', () => {
  it('moves across year boundaries', () => {
    expect(shiftMonth(2026, 11, 1)).toEqual({ year: 2027, month: 0 })
    expect(shiftMonth(2026, 0, -1)).toEqual({ year: 2025, month: 11 })
    expect(shiftMonth(2026, 9, 1)).toEqual({ year: 2026, month: 10 })
  })
})

describe('weeklyRepeatDates', () => {
  it('repeats on the same weekday', () => {
    expect(weeklyRepeatDates('2026-10-26', 3)).toEqual([
      '2026-10-26',
      '2026-11-02',
      '2026-11-09',
    ])
  })

  it('stays on the same day across the October clock change', () => {
    expect(weeklyRepeatDates('2026-10-19', 3)).toEqual([
      '2026-10-19',
      '2026-10-26',
      '2026-11-02',
    ])
  })

  it('keeps the count sensible', () => {
    expect(weeklyRepeatDates('2026-10-26', 0)).toHaveLength(1)
    expect(weeklyRepeatDates('2026-10-26', -4)).toHaveLength(1)
    expect(weeklyRepeatDates('2026-10-26', 999)).toHaveLength(MAX_REPEATS)
    expect(weeklyRepeatDates('2026-10-26', Number.NaN)).toHaveLength(1)
  })
})

describe('isValidIsoDate', () => {
  it('accepts real dates only', () => {
    expect(isValidIsoDate('2026-10-31')).toBe(true)
    expect(isValidIsoDate('2028-02-29')).toBe(true)
    expect(isValidIsoDate('2026-02-30')).toBe(false)
    expect(isValidIsoDate('2026-13-01')).toBe(false)
    expect(isValidIsoDate('31/10/2026')).toBe(false)
    expect(isValidIsoDate('')).toBe(false)
  })
})

describe('checkEventTimes', () => {
  it('accepts all-day and valid ranges', () => {
    expect(checkEventTimes('', '')).toBeNull()
    expect(checkEventTimes('09:00', '')).toBeNull()
    expect(checkEventTimes('09:00', '11:30')).toBeNull()
  })

  it('rejects bad combinations', () => {
    expect(checkEventTimes('', '11:00')).not.toBeNull()
    expect(checkEventTimes('11:00', '09:00')).not.toBeNull()
    expect(checkEventTimes('11:00', '11:00')).not.toBeNull()
    expect(checkEventTimes('25:00', '')).not.toBeNull()
    expect(checkEventTimes('9am', '')).not.toBeNull()
  })
})

describe('groupByDate', () => {
  const modules: Module[] = [
    { id: 'm1', code: 'COM398', name: 'System Security', semester: 1 },
  ]
  const assignments: Assignment[] = [
    {
      id: 'a1',
      moduleId: 'm1',
      moduleCode: 'COM398',
      title: 'Report',
      deadline: '2026-10-28',
      priority: 'high',
      status: 'not_started',
      completed: false,
    },
  ]
  const sessions: StudySession[] = [
    {
      id: 's1',
      moduleId: 'm1',
      startedAt: new Date(2026, 9, 28, 10, 0).toISOString(),
      durationSeconds: 1500,
    },
  ]
  const events: CalendarEvent[] = [
    {
      id: 'e1',
      moduleId: 'm1',
      seriesId: null,
      title: 'Lecture',
      kind: 'lecture',
      date: '2026-10-28',
      startTime: '09:00',
      endTime: '11:00',
      location: 'Room 1',
    },
    {
      id: 'e2',
      moduleId: null,
      seriesId: null,
      title: 'Birthday',
      kind: 'personal',
      date: '2026-10-28',
      startTime: null,
      endTime: null,
      location: '',
    },
  ]

  const grouped = groupByDate({ assignments, sessions, events, modules })

  it('puts everything on the right day, all-day items first', () => {
    const day = grouped.get('2026-10-28') ?? []
    expect(day.map((i) => i.kind)).toEqual([
      'deadline',
      'personal',
      'lecture',
      'session',
    ])
  })

  it('works out session end times and module labels', () => {
    const session = (grouped.get('2026-10-28') ?? []).find(
      (i) => i.kind === 'session'
    )
    expect(session?.time).toBe('10:00')
    expect(session?.endTime).toBe('10:25')
    expect(session?.detail).toBe('COM398')
  })

  it('describes events and deadlines', () => {
    const day = grouped.get('2026-10-28') ?? []
    expect(day.find((i) => i.kind === 'lecture')?.detail).toBe('COM398 · Room 1')
    expect(day.find((i) => i.kind === 'deadline')?.detail).toBe('COM398 · Due')
    expect(day.find((i) => i.kind === 'lecture')?.eventId).toBe('e1')
    expect(day.find((i) => i.kind === 'deadline')?.eventId).toBeNull()
  })

  it('has nothing on empty days', () => {
    expect(grouped.get('2026-10-29')).toBeUndefined()
  })
})