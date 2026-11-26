import { useState } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import DayAgenda from '../components/DayAgenda'
import EventForm from '../components/EventForm'
import MonthGrid from '../components/MonthGrid'
import { useStudyData } from '../context/StudyDataContext'
import { groupByDate, monthTitle, shiftMonth } from '../lib/calendar'
import type { AgendaItem, AgendaKind } from '../lib/calendar'
import { kindLabels, longDate } from '../lib/calendarLabels'
import { todayIso } from '../lib/dates'
import type { NewCalendarEvent } from '../types'

const LEGEND: AgendaKind[] = [
  'deadline',
  'session',
  'lecture',
  'study',
  'meeting',
  'personal',
]

function Calendar() {
  const {
    assignments,
    sessions,
    events,
    modules,
    addEvents,
    deleteEvent,
    deleteEventSeries,
  } = useStudyData()
  const today = todayIso()

  const [view, setView] = useState(() => {
    const now = new Date()
    return { year: now.getFullYear(), month: now.getMonth() }
  })
  const [selected, setSelected] = useState(today)
  const [showForm, setShowForm] = useState(false)
  const [formDate, setFormDate] = useState(today)

  const byDate = groupByDate({ assignments, sessions, events, modules })
  const items = byDate.get(selected) ?? []

  // Choosing a day also shows the month it belongs to
  function select(iso: string) {
    setSelected(iso)
    const [y, m] = iso.split('-').map(Number)
    setView({ year: y, month: m - 1 })
  }

  // Month arrows always land on a day inside the new month
  function goToMonth(delta: number) {
    const next = shiftMonth(view.year, view.month, delta)
    const prefix = `${next.year}-${String(next.month + 1).padStart(2, '0')}`
    setView(next)
    setSelected(
      today.startsWith(prefix) ? today : todayIso(new Date(next.year, next.month, 1))
    )
  }

  function openForm() {
    setFormDate(selected)
    setShowForm(true)
  }

  async function handleAdd(data: NewCalendarEvent, weeks: number) {
    await addEvents(data, weeks)
    select(data.date)
    setShowForm(false)
  }

  function handleDelete(item: AgendaItem) {
    if (!item.eventId) return

    if (!window.confirm(`Delete "${item.title}" on ${longDate(selected)}?`)) return

    if (item.seriesId) {
      const others = events.filter(
        (e) => e.seriesId === item.seriesId && e.id !== item.eventId
      ).length
      if (
        others > 0 &&
        window.confirm(
          `This event repeats weekly. Press OK to delete all ${others + 1} events in the series, or Cancel to delete only this one.`
        )
      ) {
        deleteEventSeries(item.seriesId)
        return
      }
    }

    deleteEvent(item.eventId)
  }

  return (
    <div className="cal-layout">
      <section className="card">
        <div className="cal-head">
          <h2 className="cal-title" aria-live="polite">
            {monthTitle(view.year, view.month)}
          </h2>
          <div className="cal-nav">
            <button className="btn-secondary" onClick={() => select(today)}>
              Today
            </button>
            <button
              className="cal-nav-btn"
              onClick={() => goToMonth(-1)}
              aria-label="Previous month"
            >
              <ChevronLeft size={20} aria-hidden="true" />
            </button>
            <button
              className="cal-nav-btn"
              onClick={() => goToMonth(1)}
              aria-label="Next month"
            >
              <ChevronRight size={20} aria-hidden="true" />
            </button>
          </div>
        </div>

        <MonthGrid
          year={view.year}
          month={view.month}
          selected={selected}
          byDate={byDate}
          onSelect={select}
        />

        <ul className="cal-legend">
          {LEGEND.map((k) => (
            <li key={k} className={`legend-item kind-${k}`}>
              <span className="dot" aria-hidden="true" />
              {kindLabels[k]}
            </li>
          ))}
        </ul>
      </section>

      <div className="cal-side">
        {showForm && (
          <EventForm
            key={formDate}
            modules={modules}
            defaultDate={formDate}
            onAdd={handleAdd}
            onCancel={() => setShowForm(false)}
          />
        )}
        <DayAgenda
          iso={selected}
          items={items}
          onAdd={openForm}
          onDelete={handleDelete}
        />
      </div>
    </div>
  )
}

export default Calendar