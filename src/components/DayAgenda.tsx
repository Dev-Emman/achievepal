import { Plus, Trash2 } from 'lucide-react'
import { kindLabels, longDate, timeLabel } from '../lib/calendarLabels'
import type { AgendaItem } from '../lib/calendar'

type DayAgendaProps = {
  iso: string
  items: AgendaItem[]
  onAdd?: () => void
  onDelete?: (item: AgendaItem) => void
}

function DayAgenda({ iso, items, onAdd, onDelete }: DayAgendaProps) {
  return (
    <section className="card">
      <div className="card-head">
        <h2 className="section-title">{longDate(iso)}</h2>
        {onAdd && (
          <button className="btn-secondary btn-with-icon" onClick={onAdd}>
            <Plus size={18} aria-hidden="true" />
            Add event
          </button>
        )}
      </div>

      {items.length === 0 ? (
        <p className="empty">Nothing planned for this day.</p>
      ) : (
        <ul className="ag-list">
          {items.map((item) => (
            <li
              key={item.key}
              className={`ag-item kind-${item.kind}${item.done ? ' is-done' : ''}`}
            >
              <span className="ag-bar" aria-hidden="true" />
              <span className="ag-time">{timeLabel(item.time, item.endTime)}</span>
              <div className="ag-body">
                <p className="ag-title">{item.title}</p>
                <p className="deadline-meta">
                  {[kindLabels[item.kind], item.detail].filter(Boolean).join(' · ')}
                </p>
              </div>
              {onDelete && item.eventId && (
                <button
                  className="icon-btn"
                  onClick={() => onDelete(item)}
                  aria-label={`Delete ${item.title}`}
                >
                  <Trash2 size={18} aria-hidden="true" />
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

export default DayAgenda