import { useState } from 'react'
import type { FormEvent } from 'react'
import { MAX_REPEATS, checkEventTimes, isValidIsoDate } from '../lib/calendar'
import { eventKindOrder, kindLabels } from '../lib/calendarLabels'
import type { EventKind, Module, NewCalendarEvent } from '../types'

type EventFormProps = {
  modules: Module[]
  defaultDate: string
  onAdd: (data: NewCalendarEvent, weeks: number) => Promise<void>
  onCancel: () => void
}

function EventForm({ modules, defaultDate, onAdd, onCancel }: EventFormProps) {
  const [title, setTitle] = useState('')
  const [kind, setKind] = useState<EventKind>('lecture')
  const [date, setDate] = useState(defaultDate)
  const [start, setStart] = useState('')
  const [end, setEnd] = useState('')
  const [moduleId, setModuleId] = useState('')
  const [location, setLocation] = useState('')
  const [weeks, setWeeks] = useState('1')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()

    const cleanTitle = title.trim()
    const weeksNumber = Number(weeks)

    if (!cleanTitle) {
      setError('Please enter a title.')
      return
    }
    if (!isValidIsoDate(date)) {
      setError('Please choose a valid date.')
      return
    }
    const timeProblem = checkEventTimes(start, end)
    if (timeProblem) {
      setError(timeProblem)
      return
    }
    if (
      !Number.isInteger(weeksNumber) ||
      weeksNumber < 1 ||
      weeksNumber > MAX_REPEATS
    ) {
      setError(`Repeat must be a whole number of weeks from 1 to ${MAX_REPEATS}.`)
      return
    }

    setBusy(true)
    try {
      await onAdd(
        {
          title: cleanTitle,
          kind,
          date,
          startTime: start || null,
          endTime: end || null,
          moduleId: moduleId || null,
          location: location.trim(),
        },
        weeksNumber
      )
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <form className="card assignment-form" onSubmit={handleSubmit}>
      <h2 className="section-title">New event</h2>

      <div className="event-fields">
        <label className="field field-wide">
          Title
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            maxLength={100}
            placeholder="e.g. System Security lecture"
            autoFocus
          />
        </label>

        <label className="field">
          Type
          <select value={kind} onChange={(e) => setKind(e.target.value as EventKind)}>
            {eventKindOrder.map((k) => (
              <option key={k} value={k}>
                {kindLabels[k]}
              </option>
            ))}
          </select>
        </label>

        <label className="field">
          Date
          <input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
        </label>

        <label className="field">
          Starts
          <input type="time" value={start} onChange={(e) => setStart(e.target.value)} />
        </label>

        <label className="field">
          Ends
          <input type="time" value={end} onChange={(e) => setEnd(e.target.value)} />
        </label>

        <label className="field">
          Module (optional)
          <select value={moduleId} onChange={(e) => setModuleId(e.target.value)}>
            <option value="">No module</option>
            {modules.map((m) => (
              <option key={m.id} value={m.id}>
                {m.code}
              </option>
            ))}
          </select>
        </label>

        <label className="field">
          Repeat weekly for (weeks)
          <input
            type="number"
            inputMode="numeric"
            min={1}
            max={MAX_REPEATS}
            step={1}
            value={weeks}
            onChange={(e) => setWeeks(e.target.value)}
          />
        </label>

        <label className="field field-wide">
          Location (optional)
          <input
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            maxLength={100}
            placeholder="e.g. Room 3.12"
          />
        </label>
      </div>

      <p className="deadline-meta">
        Leave the start time empty for an all-day event. Repeating creates one
        event each week on the same weekday, up to {MAX_REPEATS} weeks.
      </p>

      {error && <p className="form-error" role="alert">{error}</p>}

      <div className="form-actions">
        <button type="submit" className="btn-primary" disabled={busy}>
          {busy ? 'Saving...' : 'Add event'}
        </button>
        <button type="button" className="btn-secondary" onClick={onCancel}>
          Cancel
        </button>
      </div>
    </form>
  )
}

export default EventForm