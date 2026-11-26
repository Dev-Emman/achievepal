import type { AgendaKind } from './calendar'
import type { EventKind } from '../types'

export const kindLabels: Record<AgendaKind, string> = {
  deadline: 'Deadline',
  session: 'Focus session',
  lecture: 'Lecture',
  study: 'Study',
  meeting: 'Meeting',
  personal: 'Personal',
}

export const eventKindOrder: EventKind[] = ['lecture', 'study', 'meeting', 'personal']

// "2026-11-26" becomes "Thursday 26 November"
export function longDate(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number)
  return new Date(y, m - 1, d).toLocaleDateString('en-GB', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  })
}

export function timeLabel(time: string | null, endTime: string | null): string {
  if (!time) return 'All day'
  return endTime ? `${time}–${endTime}` : time
}