export type Priority = 'low' | 'medium' | 'high'
export type Status = 'not_started' | 'in_progress' | 'completed'
export type Semester = 1 | 2

export type Module = {
  id: string
  code: string
  name: string
  semester: Semester
}

export type NewModule = Omit<Module, 'id'>

export type Assignment = {
  id: string
  moduleId: string
  moduleCode: string
  title: string
  deadline: string // format: YYYY-MM-DD
  priority: Priority
  status: Status
  completed: boolean // always equals (status === 'completed'), kept for convenience
}

export type NewAssignment = Omit<
  Assignment,
  'id' | 'moduleCode' | 'status' | 'completed'
>

export type Assessment = {
  id: string
  moduleId: string
  name: string
  weight: number // percentage of the module, 0 to 100
  mark: number | null // null until the mark is known
}

export type NewAssessment = Omit<Assessment, 'id'>
export type StudySession = {
  id: string
  moduleId: string | null
  startedAt: string // ISO timestamp
  durationSeconds: number
}

export type NewStudySession = Omit<StudySession, 'id'>
export type Profile = {
  weeklyGoalMinutes: number // 0 means no goal
  defaultTarget: number // percentage, 0 to 100
}
export type EventKind = 'lecture' | 'study' | 'meeting' | 'personal'

export type CalendarEvent = {
  id: string
  moduleId: string | null
  seriesId: string | null
  title: string
  kind: EventKind
  date: string // YYYY-MM-DD
  startTime: string | null // HH:MM, or null for all day
  endTime: string | null // HH:MM
  location: string // empty when not set
}

export type NewCalendarEvent = Omit<CalendarEvent, 'id' | 'seriesId'>