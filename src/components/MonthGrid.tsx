import type { KeyboardEvent } from 'react'
import { monthGrid } from '../lib/calendar'
import type { AgendaItem } from '../lib/calendar'
import { todayIso } from '../lib/dates'

type MonthGridProps = {
  year: number
  month: number
  selected: string
  byDate: Map<string, AgendaItem[]>
  onSelect: (iso: string) => void
}

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
const ARROWS: Record<string, number> = {
  ArrowLeft: -1,
  ArrowRight: 1,
  ArrowUp: -7,
  ArrowDown: 7,
}

function addDays(iso: string, delta: number): string {
  const [y, m, d] = iso.split('-').map(Number)
  return todayIso(new Date(y, m - 1, d + delta))
}

function dayLabel(iso: string, count: number): string {
  const [y, m, d] = iso.split('-').map(Number)
  const text = new Date(y, m - 1, d).toLocaleDateString('en-GB', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  })
  return count === 0 ? text : `${text}, ${count} item${count === 1 ? '' : 's'}`
}

function MonthGrid({ year, month, selected, byDate, onSelect }: MonthGridProps) {
  const today = todayIso()
  const days = monthGrid(year, month).flat()

  function handleKey(e: KeyboardEvent<HTMLButtonElement>, iso: string) {
    const delta = ARROWS[e.key]
    if (delta === undefined) return
    e.preventDefault()
    const next = addDays(iso, delta)
    onSelect(next)
    window.requestAnimationFrame(() => {
      document
        .querySelector<HTMLButtonElement>(`[data-date="${next}"]`)
        ?.focus()
    })
  }

  return (
    <div>
      <div className="cal-weekdays" aria-hidden="true">
        {WEEKDAYS.map((d) => (
          <span key={d}>{d}</span>
        ))}
      </div>

      <div className="cal-grid">
        {days.map(({ iso, inMonth }) => {
          const items = byDate.get(iso) ?? []
          const kinds = Array.from(new Set(items.map((i) => i.kind))).slice(0, 3)
          const classes = ['cal-day']
          if (!inMonth) classes.push('is-outside')
          if (iso === today) classes.push('is-today')
          if (iso === selected) classes.push('is-selected')

          return (
            <button
              key={iso}
              type="button"
              data-date={iso}
              className={classes.join(' ')}
              onClick={() => onSelect(iso)}
              onKeyDown={(e) => handleKey(e, iso)}
              tabIndex={iso === selected ? 0 : -1}
              aria-pressed={iso === selected}
              aria-current={iso === today ? 'date' : undefined}
              aria-label={dayLabel(iso, items.length)}
            >
              <span className="cal-num">{Number(iso.slice(8))}</span>
              <span className="cal-dots" aria-hidden="true">
                {kinds.map((k) => (
                  <span key={k} className={`dot kind-${k}`} />
                ))}
              </span>
            </button>
          )
        })}
      </div>
    </div>
  )
}

export default MonthGrid