import { useCallback, useEffect, useMemo, useState } from 'react'

const UPDATE_EVENT = 'daymark-ytm-update'
const REQUEST_EVENT = 'daymark-ytm-request'
const READY_EVENT = 'daymark-ytm-bridge-ready'

export type YouTubeMusicTrack = {
  title: string
  artist: string
  album: string
  imageUrl: string
  songUrl: string
  progressMs: number
  durationMs: number
  state: 'playing' | 'paused' | 'idle'
  updatedAt: number
}

export type YouTubeMusicBridge = {
  available: boolean
  loading: boolean
  track: YouTubeMusicTrack | null
  fresh: boolean
  refresh: () => void
}

function isTrack(value: unknown): value is YouTubeMusicTrack {
  if (!value || typeof value !== 'object') return false
  const track = value as Partial<YouTubeMusicTrack>
  return typeof track.title === 'string' &&
    typeof track.artist === 'string' &&
    typeof track.state === 'string' &&
    ['playing', 'paused', 'idle'].includes(track.state) &&
    typeof track.updatedAt === 'number'
}

export function useYouTubeMusicBridge(): YouTubeMusicBridge {
  const [available, setAvailable] = useState(false)
  const [loading, setLoading] = useState(false)
  const [track, setTrack] = useState<YouTubeMusicTrack | null>(null)
  const [clock, setClock] = useState(() => Date.now())

  const refresh = useCallback(() => {
    setLoading(true)
    window.dispatchEvent(new Event(REQUEST_EVENT))
    window.setTimeout(() => setLoading(false), 450)
  }, [])

  useEffect(() => {
    const handleReady = () => setAvailable(true)
    const handleUpdate = (event: Event) => {
      setAvailable(true)
      const detail = (event as CustomEvent<unknown>).detail
      setTrack(isTrack(detail) ? detail : null)
      setLoading(false)
      setClock(Date.now())
    }

    window.addEventListener(READY_EVENT, handleReady)
    window.addEventListener(UPDATE_EVENT, handleUpdate)

    const askForSnapshot = () => window.dispatchEvent(new Event(REQUEST_EVENT))
    askForSnapshot()
    const startupTimer = window.setTimeout(askForSnapshot, 250)
    const requestTimer = window.setInterval(askForSnapshot, 5000)
    const clockTimer = window.setInterval(() => setClock(Date.now()), 5000)
    const onVisibility = () => { if (document.visibilityState === 'visible') askForSnapshot() }
    document.addEventListener('visibilitychange', onVisibility)

    return () => {
      window.removeEventListener(READY_EVENT, handleReady)
      window.removeEventListener(UPDATE_EVENT, handleUpdate)
      window.clearTimeout(startupTimer)
      window.clearInterval(requestTimer)
      window.clearInterval(clockTimer)
      document.removeEventListener('visibilitychange', onVisibility)
    }
  }, [])

  const fresh = useMemo(() => Boolean(track && clock - track.updatedAt < 15_000), [track, clock])

  return { available, loading, track, fresh, refresh }
}
