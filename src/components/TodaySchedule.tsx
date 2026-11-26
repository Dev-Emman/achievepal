import { Link } from 'react-router-dom'
import { useStudyData } from '../context/StudyDataContext'
import { groupByDate } from '../lib/calendar'
import { kindLabels, timeLabel } from '../lib/calendarLabels'
import { todayIso } from '../lib/dates'

function TodaySchedule() {
  const { assignments, sessions, events, modules } = useStudyData()
  const items =
    groupByDate({ assignments, sessions, events, modules }).get(todayIso()) ?? []

  return (
    <section className="card">
      <div className="card-head">
        <h2 className="section-title">Today's schedule</h2>
        <Link to="/calendar" className="card-link">
          Open calendar
        </Link>
      </div>

      {items.length === 0 ? (
        <p className="empty">
          Nothing planned for today.{' '}
          <Link to="/calendar" className="card-link">Add an event</Link>
        </p>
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
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

export default TodaySchedule