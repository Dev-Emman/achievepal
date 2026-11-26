import { createContext, useContext, useEffect, useState } from 'react'
import { Outlet } from 'react-router-dom'
import { useAuth } from './AuthContext'
import * as api from '../lib/api'
import * as assessmentsApi from '../lib/assessmentsApi'
import * as sessionsApi from '../lib/studySessionsApi'
import * as profileApi from '../lib/profileApi'
import * as eventsApi from '../lib/eventsApi'
import { DEFAULT_PROFILE } from '../lib/profile'
import { weeklyRepeatDates } from '../lib/calendar'
import type {
  Assessment,
  Assignment,
  CalendarEvent,
  Module,
  NewAssessment,
  NewAssignment,
  NewCalendarEvent,
  NewModule,
  NewStudySession,
  Profile,
  Status,
  StudySession,
} from '../types'

type StudyData = {
  modules: Module[]
  assignments: Assignment[]
  assessments: Assessment[]
  sessions: StudySession[]
  events: CalendarEvent[]
  profile: Profile
  addModule: (data: NewModule) => Promise<void>
  deleteModule: (id: string) => Promise<void>
  addAssignment: (data: NewAssignment) => Promise<void>
  toggleAssignment: (id: string) => Promise<void>
  setAssignmentStatus: (id: string, status: Status) => Promise<void>
  deleteAssignment: (id: string) => Promise<void>
  addAssessment: (data: NewAssessment) => Promise<void>
  setAssessmentMark: (id: string, mark: number | null) => Promise<void>
  deleteAssessment: (id: string) => Promise<void>
  addSession: (data: NewStudySession) => Promise<void>
  deleteSession: (id: string) => Promise<void>
  addEvents: (data: NewCalendarEvent, weeks: number) => Promise<void>
  deleteEvent: (id: string) => Promise<void>
  deleteEventSeries: (seriesId: string) => Promise<void>
  saveProfile: (data: Profile) => Promise<void>
}

const StudyDataContext = createContext<StudyData | null>(null)

export function StudyDataProvider() {
  const { user } = useAuth()
  const userId = user?.id

  const [modules, setModules] = useState<Module[]>([])
  const [assignments, setAssignments] = useState<Assignment[]>([])
  const [assessments, setAssessments] = useState<Assessment[]>([])
  const [sessions, setSessions] = useState<StudySession[]>([])
  const [events, setEvents] = useState<CalendarEvent[]>([])
  const [profile, setProfile] = useState<Profile>(DEFAULT_PROFILE)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!userId) return
    let cancelled = false

    Promise.all([
      api.fetchModules(),
      api.fetchAssignments(),
      assessmentsApi.fetchAssessments(),
      sessionsApi.fetchSessions(),
      profileApi.fetchProfile(),
      eventsApi.fetchEvents(),
    ])
      .then(
        ([
          loadedModules,
          loadedAssignments,
          loadedAssessments,
          loadedSessions,
          loadedProfile,
          loadedEvents,
        ]) => {
          if (cancelled) return
          setModules(loadedModules)
          setAssignments(loadedAssignments)
          setAssessments(loadedAssessments)
          setSessions(loadedSessions)
          setProfile(loadedProfile)
          setEvents(loadedEvents)
          // TEMPORARY: delete this line after the check
          console.log('Events loaded:', loadedEvents.length)
        }
      )
      .catch((e: Error) => {
        if (!cancelled) setError(e.message)
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [userId])

  // "Add", "save" and "set mark" throw on failure so the form can show the message next to the field
  async function addModule(data: NewModule) {
    const created = await api.insertModule(data)
    setModules((prev) => [...prev, created])
  }

  async function addAssignment(data: NewAssignment) {
    const created = await api.insertAssignment(data)
    setAssignments((prev) => [...prev, created])
  }

  async function addAssessment(data: NewAssessment) {
    const created = await assessmentsApi.insertAssessment(data)
    setAssessments((prev) => [...prev, created])
  }

  async function setAssessmentMark(id: string, mark: number | null) {
    await assessmentsApi.updateAssessmentMark(id, mark)
    setAssessments((prev) =>
      prev.map((a) => (a.id === id ? { ...a, mark } : a))
    )
  }

  // Newest first, matching the order the sessions are loaded in
  async function addSession(data: NewStudySession) {
    const created = await sessionsApi.insertSession(data)
    setSessions((prev) => [created, ...prev])
  }

  // One event, or one per week when weeks is more than 1
  async function addEvents(data: NewCalendarEvent, weeks: number) {
    const dates = weeklyRepeatDates(data.date, weeks)
    const seriesId = dates.length > 1 ? crypto.randomUUID() : null
    const created = await eventsApi.insertEvents(data, dates, seriesId)
    setEvents((prev) => [...prev, ...created])
  }

  async function saveProfile(data: Profile) {
    const saved = await profileApi.saveProfileRow(data)
    setProfile(saved)
  }

  // Delete and status actions show failures in the banner instead
  async function deleteModule(id: string) {
    try {
      await api.deleteModuleById(id)
      setModules((prev) => prev.filter((m) => m.id !== id))
      setAssignments((prev) => prev.filter((a) => a.moduleId !== id))
      setAssessments((prev) => prev.filter((a) => a.moduleId !== id))
      // Study sessions and events are kept; they just lose their module label
      setSessions((prev) =>
        prev.map((s) => (s.moduleId === id ? { ...s, moduleId: null } : s))
      )
      setEvents((prev) =>
        prev.map((e) => (e.moduleId === id ? { ...e, moduleId: null } : e))
      )
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Something went wrong.')
    }
  }

  async function setAssignmentStatus(id: string, status: Status) {
    try {
      await api.setAssignmentStatus(id, status)
      setAssignments((prev) =>
        prev.map((a) =>
          a.id === id ? { ...a, status, completed: status === 'completed' } : a
        )
      )
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Something went wrong.')
    }
  }

  // The checkbox: done becomes not started, anything else becomes done
  async function toggleAssignment(id: string) {
    const target = assignments.find((a) => a.id === id)
    if (!target) return
    await setAssignmentStatus(id, target.completed ? 'not_started' : 'completed')
  }

  async function deleteAssignment(id: string) {
    try {
      await api.deleteAssignmentById(id)
      setAssignments((prev) => prev.filter((a) => a.id !== id))
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Something went wrong.')
    }
  }

  async function deleteAssessment(id: string) {
    try {
      await assessmentsApi.deleteAssessmentById(id)
      setAssessments((prev) => prev.filter((a) => a.id !== id))
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Something went wrong.')
    }
  }

  async function deleteSession(id: string) {
    try {
      await sessionsApi.deleteSessionById(id)
      setSessions((prev) => prev.filter((s) => s.id !== id))
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Something went wrong.')
    }
  }

  async function deleteEvent(id: string) {
    try {
      await eventsApi.deleteEventById(id)
      setEvents((prev) => prev.filter((e) => e.id !== id))
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Something went wrong.')
    }
  }

  async function deleteEventSeries(seriesId: string) {
    try {
      await eventsApi.deleteSeriesById(seriesId)
      setEvents((prev) => prev.filter((e) => e.seriesId !== seriesId))
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Something went wrong.')
    }
  }

  if (loading) {
    return <p className="empty">Loading your data...</p>
  }

  return (
    <StudyDataContext.Provider
      value={{
        modules,
        assignments,
        assessments,
        sessions,
        events,
        profile,
        addModule,
        deleteModule,
        addAssignment,
        toggleAssignment,
        setAssignmentStatus,
        deleteAssignment,
        addAssessment,
        setAssessmentMark,
        deleteAssessment,
        addSession,
        deleteSession,
        addEvents,
        deleteEvent,
        deleteEventSeries,
        saveProfile,
      }}
    >
      {error && (
        <div className="error-banner" role="alert">
          <span>{error}</span>
          <button
            className="icon-btn"
            onClick={() => setError('')}
            aria-label="Dismiss message"
          >
            ✕
          </button>
        </div>
      )}
      <Outlet />
    </StudyDataContext.Provider>
  )
}

// eslint-disable-next-line react-refresh/only-export-components
export function useStudyData() {
  const context = useContext(StudyDataContext)
  if (!context) {
    throw new Error('useStudyData must be used inside <StudyDataProvider>')
  }
  return context
}