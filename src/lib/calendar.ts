import { todayIso } from './dates'
import type {
  Assignment,
  CalendarEvent,
  EventKind,
  Module,
  StudySession,
} from '../types'

export const MAX_REPEATS = 20

export type AgendaKind = 'deadline' | 'session' | EventKind

export type AgendaItem = {
  key: string
  kind: AgendaKind
  title: string
  time: string | null // HH:MM, or null for all day
  endTime: string | null
  detail: string
  done: boolean
  eventId: string | null // set only for events, which can be deleted
  seriesId: string | null
}

export type GridDay = { iso: string; inMonth: boolean }

const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/

function pad(n: number): string {
  return String(n).padStart(2, '0')
}

export function timeFromDate(d: Date): string {
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`
}

// Six weeks, Monday first, that contain the whole month (month is 0 to 11)
export function monthGrid(year: number, month: number): GridDay[][] {
  const offset = (new Date(year, month, 1).getDay() + 6) % 7
  const weeks: GridDay[][] = []
  for (let w = 0; w < 6; w++) {
    const week: GridDay[] = []
    for (let d = 0; d < 7; d++) {
      const date = new Date(year, month, 1 - offset + w * 7 + d)
      week.push({ iso: todayIso(date), inMonth: date.getMonth() === month })
    }
    weeks.push(week)
  }
  return weeks
}

export function shiftMonth(year: number, month: number, delta: number) {
  const d = new Date(year, month + delta, 1)
  return { year: d.getFullYear(), month: d.getMonth() }
}

export function monthTitle(year: number, month: number): string {
  return new Date(year, month, 1).toLocaleDateString('en-GB', {
    month: 'long',
    year: 'numeric',
  })
}

// The same weekday for the next few weeks, built from date parts so clock changes can't shift it
export function weeklyRepeatDates(startIso: string, count: number): string[] {
  const [y, m, d] = startIso.split('-').map(Number)
  const n = Number.isFinite(count)
    ? Math.max(1, Math.min(MAX_REPEATS, Math.floor(count)))
    : 1
  return Array.from({ length: n }, (_, i) =>
    todayIso(new Date(y, m - 1, d + 7 * i))
  )
}

export function isValidIsoDate(iso: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) return false
  const [y, m, d] = iso.split('-').map(Number)
  const date = new Date(y, m - 1, d)
  return (
    date.getFullYear() === y && date.getMonth() === m - 1 && date.getDate() === d
  )
}

// Returns a message to show the user, or null when the times are fine
export function checkEventTimes(start: string, end: string): string | null {
  if (!start && end) return 'Add a start time, or clear the end time.'
  if (start && !TIME_RE.test(start)) return 'The start time is not valid.'
  if (end && !TIME_RE.test(end)) return 'The end time is not valid.'
  if (start && end && end <= start) {
    return 'The end time must be after the start time.'
  }
  return null
}

function rank(item: AgendaItem): number {
  return item.kind === 'deadline' ? 0 : 1
}

// All-day items first (deadlines before events), then by start time
function compareItems(a: AgendaItem, b: AgendaItem): number {
  if (a.time === null && b.time === null) {
    return rank(a) - rank(b) || a.title.localeCompare(b.title)
  }
  if (a.time === null) return -1
  if (b.time === null) return 1
  return a.time.localeCompare(b.time) || a.title.localeCompare(b.title)
}

type GroupInput = {
  assignments: Assignment[]
  sessions: StudySession[]
  events: CalendarEvent[]
  modules: Module[]
}

// Everything that happens on each date, ready to draw
export function groupByDate(input: GroupInput): Map<string, AgendaItem[]> {
  const codeById = new Map(input.modules.map((m) => [m.id, m.code]))
  const map = new Map<string, AgendaItem[]>()

  function push(iso: string, item: AgendaItem) {
    const list = map.get(iso)
    if (list) list.push(item)
    else map.set(iso, [item])
  }

  for (const a of input.assignments) {
    push(a.deadline, {
      key: `assignment-${a.id}`,
      kind: 'deadline',
      title: a.title,
      time: null,
      endTime: null,
      detail: `${a.moduleCode} · Due`,
      done: a.completed,
      eventId: null,
      seriesId: null,
    })
  }

  for (const s of input.sessions) {
    const start = new Date(s.startedAt)
    const end = new Date(start.getTime() + s.durationSeconds * 1000)
    push(todayIso(start), {
      key: `session-${s.id}`,
      kind: 'session',
      title: 'Focus session',
      time: timeFromDate(start),
      endTime: timeFromDate(end),
      detail: (s.moduleId && codeById.get(s.moduleId)) || 'No module',
      done: true,
      eventId: null,
      seriesId: null,
    })
  }

  for (const e of input.events) {
    const code = e.moduleId ? codeById.get(e.moduleId) : undefined
    push(e.date, {
      key: `event-${e.id}`,
      kind: e.kind,
      title: e.title,
      time: e.startTime,
      endTime: e.endTime,
      detail: [code, e.location].filter(Boolean).join(' · '),
      done: false,
      eventId: e.id,
      seriesId: e.seriesId,
    })
  }

  for (const list of map.values()) list.sort(compareItems)
  return map
}