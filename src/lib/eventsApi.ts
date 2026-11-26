import { supabase } from './supabase'
import { fail } from './api'
import type { CalendarEvent, EventKind, NewCalendarEvent } from '../types'

type EventRow = {
  id: string
  module_id: string | null
  series_id: string | null
  title: string
  kind: string
  event_date: string
  start_time: string | null
  end_time: string | null
  location: string | null
}

const COLUMNS =
  'id, module_id, series_id, title, kind, event_date, start_time, end_time, location'

// The database returns times as "09:00:00"; we only keep "09:00"
function trimTime(t: string | null): string | null {
  return t ? t.slice(0, 5) : null
}

function toEvent(row: EventRow): CalendarEvent {
  return {
    id: row.id,
    moduleId: row.module_id,
    seriesId: row.series_id,
    title: row.title,
    kind: row.kind as EventKind,
    date: row.event_date,
    startTime: trimTime(row.start_time),
    endTime: trimTime(row.end_time),
    location: row.location ?? '',
  }
}

export async function fetchEvents(): Promise<CalendarEvent[]> {
  const { data, error } = await supabase
    .from('events')
    .select(COLUMNS)
    .order('event_date')
    .order('start_time')
  if (error) fail(error, 'Could not load your calendar events.')
  return ((data ?? []) as unknown as EventRow[]).map(toEvent)
}

// One event, or several weekly copies of it that share a series id
export async function insertEvents(
  base: NewCalendarEvent,
  dates: string[],
  seriesId: string | null
): Promise<CalendarEvent[]> {
  const rows = dates.map((date) => ({
    module_id: base.moduleId,
    series_id: seriesId,
    title: base.title,
    kind: base.kind,
    event_date: date,
    start_time: base.startTime,
    end_time: base.endTime,
    location: base.location === '' ? null : base.location,
  }))

  const { data, error } = await supabase
    .from('events')
    .insert(rows)
    .select(COLUMNS)
  if (error) fail(error, 'Could not save the event. Please try again.')
  return ((data ?? []) as unknown as EventRow[]).map(toEvent)
}

export async function deleteEventById(id: string): Promise<void> {
  const { error } = await supabase.from('events').delete().eq('id', id)
  if (error) fail(error, 'Could not delete the event. Please try again.')
}

export async function deleteSeriesById(seriesId: string): Promise<void> {
  const { error } = await supabase
    .from('events')
    .delete()
    .eq('series_id', seriesId)
  if (error) fail(error, 'Could not delete the events. Please try again.')
}