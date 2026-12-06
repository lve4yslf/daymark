import { useEffect, useMemo, useRef, useState } from 'react'

const SESSIONS_STORAGE_KEY = 'daymark.timekeeper.sessions.v1'
const DRAFT_STORAGE_KEY = 'daymark.timekeeper.draft.v1'
const DEFAULT_COUNTDOWN_MS = 25 * 60 * 1000

type TimerMode = 'stopwatch' | 'countdown'
type TimerStatus = 'idle' | 'running' | 'paused'

export type LapRecord = {
  index: number
  durationMs: number
  totalMs: number
  createdAt: number
}

export type SessionRecord = {
  id: string
  title: string
  mode: TimerMode
  startedAt: number
  endedAt: number
  durationMs: number
  completed: boolean
  laps: LapRecord[]
}

type TimerDraft = {
  mode: TimerMode
  status: TimerStatus
  title: string
  startedAt: number | null
  sessionStartedAt: number | null
  accumulatedMs: number
  countdownDurationMs: number
  remainingMs: number
  laps: LapRecord[]
}

const initialDraft: TimerDraft = {
  mode: 'stopwatch',
  status: 'idle',
  title: '',
  startedAt: null,
  sessionStartedAt: null,
  accumulatedMs: 0,
  countdownDurationMs: DEFAULT_COUNTDOWN_MS,
  remainingMs: DEFAULT_COUNTDOWN_MS,
  laps: [],
}

function safeRead<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key)
    return raw ? (JSON.parse(raw) as T) : fallback
  } catch {
    return fallback
  }
}

function makeId() {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) return crypto.randomUUID()
  return `session-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`
}

function sanitizeSessions(value: unknown): SessionRecord[] {
  if (!Array.isArray(value)) return []
  return value.filter((item): item is SessionRecord => {
    if (!item || typeof item !== 'object') return false
    const session = item as Partial<SessionRecord>
    return typeof session.id === 'string'
      && typeof session.title === 'string'
      && (session.mode === 'stopwatch' || session.mode === 'countdown')
      && typeof session.startedAt === 'number'
      && typeof session.endedAt === 'number'
      && typeof session.durationMs === 'number'
      && Number.isFinite(session.durationMs)
      && session.durationMs >= 0
      && Array.isArray(session.laps)
  }).sort((a, b) => b.endedAt - a.endedAt)
}

function sanitizeDraft(value: unknown): TimerDraft {
  if (!value || typeof value !== 'object') return initialDraft
  const draft = value as Partial<TimerDraft>
  const mode: TimerMode = draft.mode === 'countdown' ? 'countdown' : 'stopwatch'
  const status: TimerStatus = draft.status === 'running' || draft.status === 'paused' ? draft.status : 'idle'
  const countdownDurationMs = Number.isFinite(draft.countdownDurationMs) && (draft.countdownDurationMs ?? 0) > 0
    ? Math.min(draft.countdownDurationMs as number, 12 * 60 * 60 * 1000)
    : DEFAULT_COUNTDOWN_MS
  return {
    mode,
    status,
    title: typeof draft.title === 'string' ? draft.title.slice(0, 70) : '',
    startedAt: typeof draft.startedAt === 'number' ? draft.startedAt : null,
    sessionStartedAt: typeof draft.sessionStartedAt === 'number' ? draft.sessionStartedAt : null,
    accumulatedMs: Number.isFinite(draft.accumulatedMs) ? Math.max(0, draft.accumulatedMs as number) : 0,
    countdownDurationMs,
    remainingMs: Number.isFinite(draft.remainingMs) ? Math.max(0, draft.remainingMs as number) : countdownDurationMs,
    laps: Array.isArray(draft.laps) ? draft.laps : [],
  }
}

export function formatDuration(durationMs: number, includeHours = true) {
  const totalSeconds = Math.max(0, Math.floor(durationMs / 1000))
  const hours = Math.floor(totalSeconds / 3600)
  const minutes = Math.floor((totalSeconds % 3600) / 60)
  const seconds = totalSeconds % 60
  if (includeHours || hours > 0) {
    return [hours, minutes, seconds].map((part) => String(part).padStart(2, '0')).join(':')
  }
  return [minutes, seconds].map((part) => String(part).padStart(2, '0')).join(':')
}

export function formatCompactDuration(durationMs: number) {
  const totalMinutes = Math.floor(Math.max(0, durationMs) / 60000)
  const hours = Math.floor(totalMinutes / 60)
  const minutes = totalMinutes % 60
  if (hours === 0) return `${minutes} phút`
  return minutes === 0 ? `${hours} giờ` : `${hours} giờ ${minutes} phút`
}

export function useTimekeeper() {
  const [sessions, setSessions] = useState<SessionRecord[]>(() => sanitizeSessions(safeRead<unknown>(SESSIONS_STORAGE_KEY, [])))
  const [draft, setDraft] = useState<TimerDraft>(() => sanitizeDraft(safeRead<unknown>(DRAFT_STORAGE_KEY, initialDraft)))
  const [now, setNow] = useState(() => Date.now())
  const completedSessionRef = useRef<number | null>(null)

  useEffect(() => {
    try { window.localStorage.setItem(SESSIONS_STORAGE_KEY, JSON.stringify(sessions)) } catch { /* Storage may be unavailable or full. */ }
  }, [sessions])

  useEffect(() => {
    try { window.localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(draft)) } catch { /* Keep the timer usable if storage is unavailable. */ }
  }, [draft])

  useEffect(() => {
    if (draft.status !== 'running') return
    setNow(Date.now())
    const interval = window.setInterval(() => setNow(Date.now()), 200)
    return () => window.clearInterval(interval)
  }, [draft.status, draft.startedAt])

  const elapsedMs = useMemo(() => {
    if (draft.mode !== 'stopwatch') return 0
    return draft.accumulatedMs + (draft.status === 'running' && draft.startedAt !== null ? Math.max(0, now - draft.startedAt) : 0)
  }, [draft, now])

  const remainingMs = useMemo(() => {
    if (draft.mode !== 'countdown') return draft.countdownDurationMs
    if (draft.status !== 'running' || draft.startedAt === null) return draft.remainingMs
    return Math.max(0, draft.remainingMs - Math.max(0, now - draft.startedAt))
  }, [draft, now])

  const currentDurationMs = draft.mode === 'stopwatch' ? elapsedMs : draft.countdownDurationMs - remainingMs

  const appendSession = (record: SessionRecord) => {
    setSessions((current) => [record, ...current].sort((a, b) => b.endedAt - a.endedAt))
  }

  useEffect(() => {
    if (draft.mode !== 'countdown' || draft.status !== 'running' || remainingMs > 0 || draft.sessionStartedAt === null) return
    const startedAt = draft.sessionStartedAt
    if (completedSessionRef.current === startedAt) return
    completedSessionRef.current = startedAt
    appendSession({
      id: makeId(),
      title: draft.title.trim() || 'Countdown hoàn thành',
      mode: 'countdown',
      startedAt,
      endedAt: Date.now(),
      durationMs: draft.countdownDurationMs,
      completed: true,
      laps: [],
    })
    setDraft((current) => ({
      ...current,
      status: 'idle',
      startedAt: null,
      sessionStartedAt: null,
      accumulatedMs: 0,
      remainingMs: current.countdownDurationMs,
      laps: [],
    }))
  }, [draft, remainingMs])

  const start = () => {
    const timestamp = Date.now()
    completedSessionRef.current = null
    setDraft((current) => {
      if (current.status === 'running') return current
      if (current.status === 'paused') return { ...current, status: 'running', startedAt: timestamp }
      return {
        ...current,
        status: 'running',
        startedAt: timestamp,
        sessionStartedAt: timestamp,
        accumulatedMs: 0,
        remainingMs: current.countdownDurationMs,
        laps: [],
      }
    })
  }

  const pause = () => {
    const timestamp = Date.now()
    setDraft((current) => {
      if (current.status !== 'running' || current.startedAt === null) return current
      if (current.mode === 'stopwatch') {
        return { ...current, status: 'paused', startedAt: null, accumulatedMs: current.accumulatedMs + Math.max(0, timestamp - current.startedAt) }
      }
      return { ...current, status: 'paused', startedAt: null, remainingMs: Math.max(0, current.remainingMs - Math.max(0, timestamp - current.startedAt)) }
    })
  }

  const stop = () => {
    const timestamp = Date.now()
    const current = draft
    if (current.status === 'idle') return
    const startedAt = current.sessionStartedAt ?? timestamp
    const elapsed = current.mode === 'stopwatch'
      ? current.accumulatedMs + (current.status === 'running' && current.startedAt !== null ? Math.max(0, timestamp - current.startedAt) : 0)
      : current.countdownDurationMs - (current.status === 'running' && current.startedAt !== null
        ? Math.max(0, current.remainingMs - Math.max(0, timestamp - current.startedAt))
        : current.remainingMs)
    if (elapsed >= 1000 && current.sessionStartedAt !== null) {
      appendSession({
        id: makeId(),
        title: current.title.trim() || (current.mode === 'stopwatch' ? 'Phiên bấm giờ' : 'Phiên đếm ngược'),
        mode: current.mode,
        startedAt,
        endedAt: timestamp,
        durationMs: elapsed,
        completed: false,
        laps: current.laps,
      })
    }
    setDraft({ ...current, status: 'idle', startedAt: null, sessionStartedAt: null, accumulatedMs: 0, remainingMs: current.countdownDurationMs, laps: [] })
  }

  const reset = () => {
    completedSessionRef.current = null
    setDraft((current) => ({ ...current, status: 'idle', startedAt: null, sessionStartedAt: null, accumulatedMs: 0, remainingMs: current.countdownDurationMs, laps: [] }))
  }

  const setMode = (mode: TimerMode) => {
    setDraft((current) => {
      if (current.status !== 'idle') return current
      return { ...current, mode, startedAt: null, sessionStartedAt: null, accumulatedMs: 0, remainingMs: current.countdownDurationMs, laps: [] }
    })
  }

  const setTitle = (title: string) => setDraft((current) => ({ ...current, title: title.slice(0, 70) }))

  const setCountdownMinutes = (minutes: number) => {
    const safeMinutes = Math.min(720, Math.max(1, Math.round(minutes)))
    const duration = safeMinutes * 60 * 1000
    setDraft((current) => current.status === 'idle'
      ? { ...current, countdownDurationMs: duration, remainingMs: duration }
      : current)
  }

  const addLap = () => {
    if (draft.mode !== 'stopwatch' || draft.status !== 'running') return
    setDraft((current) => {
      const totalMs = current.accumulatedMs + (current.startedAt === null ? 0 : Math.max(0, Date.now() - current.startedAt))
      const previousTotal = current.laps.at(-1)?.totalMs ?? 0
      const lap: LapRecord = { index: current.laps.length + 1, durationMs: totalMs - previousTotal, totalMs, createdAt: Date.now() }
      return { ...current, laps: [...current.laps, lap] }
    })
  }

  const deleteSession = (id: string) => setSessions((current) => current.filter((session) => session.id !== id))

  const todayStart = new Date()
  todayStart.setHours(0, 0, 0, 0)
  const weekStart = new Date(todayStart)
  const day = weekStart.getDay()
  weekStart.setDate(weekStart.getDate() - (day === 0 ? 6 : day - 1))
  const todaySessions = sessions.filter((session) => session.endedAt >= todayStart.getTime())
  const weekSessions = sessions.filter((session) => session.endedAt >= weekStart.getTime())

  return {
    sessions,
    draft,
    now,
    elapsedMs,
    remainingMs,
    currentDurationMs,
    todayTrackedMs: todaySessions.reduce((total, session) => total + session.durationMs, 0),
    todaySessionCount: todaySessions.length,
    weekTrackedMs: weekSessions.reduce((total, session) => total + session.durationMs, 0),
    start,
    pause,
    stop,
    reset,
    setMode,
    setTitle,
    setCountdownMinutes,
    addLap,
    deleteSession,
  }
}

export type TimekeeperApi = ReturnType<typeof useTimekeeper>
