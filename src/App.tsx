import { useEffect, useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import TimekeeperPage from './TimekeeperPage'
import GraduationPage from './GraduationPage'
import NewsPage from './NewsPage'
import MusicPage from './MusicPage'
import { useYouTubeMusicBridge, type YouTubeMusicBridge } from './youtubeMusic'
import { formatDuration, useTimekeeper, type TimekeeperApi } from './timekeeper'
import {
  ArrowRight,
  ArrowUpRight,
  CalendarDays,
  Check,
  ChevronDown,
  Clock3,
  ExternalLink,
  GraduationCap,
  Headphones,
  Leaf,
  Menu,
  Newspaper,
  Plus,
  RefreshCw,
  Sparkles,
  Timer,
  X,
} from 'lucide-react'

type Section = 'overview' | 'timekeeper' | 'graduation' | 'news' | 'music'

type NavItem = {
  id: Section
  label: string
  icon: typeof Clock3
  eyebrow: string
  title: string
  description: string
}

const navItems: NavItem[] = [
  {
    id: 'overview', label: 'Overview', icon: Leaf,
    eyebrow: 'YOUR PERSONAL SPACE', title: 'Make room for what matters.',
    description: 'A calm place to keep track of your time, your studies and the little things in between.',
  },
  {
    id: 'timekeeper', label: 'Timekeeper', icon: Timer,
    eyebrow: 'TIME & ATTENTION', title: 'Give your time a shape.',
    description: 'Keep meaningful sessions, small milestones and the work you want to remember.',
  },
  {
    id: 'graduation', label: 'Graduation', icon: GraduationCap,
    eyebrow: 'THE NEXT MILESTONE', title: 'One step closer.',
    description: 'Keep important exam dates and study milestones in one thoughtful space.',
  },
  {
    id: 'news', label: 'News', icon: Newspaper,
    eyebrow: 'A WINDOW TO THE WORLD', title: 'Stay curious, stay informed.',
    description: 'A personal reading corner for the publications and topics you follow.',
  },
  {
    id: 'music', label: 'Music', icon: Headphones,
    eyebrow: 'A SOUNDTRACK FOR YOUR DAY', title: 'Find your listening flow.',
    description: 'Bring your favourite listening destinations into one quiet corner.',
  },
]


const pageVariants = {
  initial: { opacity: 0, y: 8 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: -4 },
}

function useClock() {
  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 1000)
    return () => window.clearInterval(timer)
  }, [])
  return now
}

function formatTime(date: Date) {
  return new Intl.DateTimeFormat('vi-VN', { hour: '2-digit', minute: '2-digit', hour12: false }).format(date)
}



function App() {
  const [activeSection, setActiveSection] = useState<Section>('overview')
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [showQuickNote, setShowQuickNote] = useState(false)
  const [note, setNote] = useState('')
  const [savedNote, setSavedNote] = useState('')
  const now = useClock()
  const timekeeper = useTimekeeper()
  const youtubeMusic = useYouTubeMusicBridge()
  const active = useMemo(() => navItems.find((item) => item.id === activeSection) ?? navItems[0], [activeSection])

  const navigate = (section: Section) => {
    setActiveSection(section)
    setMobileMenuOpen(false)
  }

  const saveNote = () => {
    const trimmed = note.trim()
    if (!trimmed) return
    setSavedNote(trimmed)
    setNote('')
    setShowQuickNote(false)
  }

  return (
    <div className="app-shell">
      <div className="ambient ambient-one" />
      <div className="ambient ambient-two" />
      <div className="grain" />

      {mobileMenuOpen && <button className="mobile-scrim" aria-label="Đóng menu" onClick={() => setMobileMenuOpen(false)} />}
      <aside className={`sidebar ${mobileMenuOpen ? 'sidebar-open' : ''}`}>
        <div className="brand-row">
          <div className="brand-mark"><Leaf size={18} strokeWidth={1.7} /></div>
          <div className="brand-copy">
            <span className="brand-name">daymark<span>.</span></span>
            <span className="brand-caption">PERSONAL SPACE</span>
          </div>
          <button className="icon-button sidebar-close" aria-label="Đóng menu" onClick={() => setMobileMenuOpen(false)}><X size={18} /></button>
        </div>

        <div className="sidebar-label">WORKSPACE</div>
        <nav className="main-nav" aria-label="Điều hướng chính">
          {navItems.map((item) => {
            const Icon = item.icon
            const selected = activeSection === item.id
            return (
              <button key={item.id} className={`nav-item ${selected ? 'active' : ''}`} onClick={() => navigate(item.id)} aria-current={selected ? 'page' : undefined}>
                <Icon size={17} strokeWidth={1.8} />
                <span>{item.label}</span>
                {selected && <motion.span layoutId="nav-indicator" className="nav-indicator" />}
              </button>
            )
          })}
        </nav>

        <div className="sidebar-spacer" />
        <div className="sidebar-local-status"><span className="status-dot" /> LOCAL-FIRST / THIS DEVICE</div>
        <div className="sidebar-footer">
          <div className="avatar">D</div>
          <div className="profile-copy"><strong>My space</strong><span>Personal workspace</span></div>
        </div>
      </aside>

      <main className="main-area">
        <header className="topbar">
          <button className="icon-button mobile-menu-button" aria-label="Mở menu" onClick={() => setMobileMenuOpen(true)}><Menu size={20} /></button>
          <div className="breadcrumb"><span>Workspace</span><span className="breadcrumb-slash">/</span><strong>{active.label}</strong></div>
          <div className="topbar-actions">
            <div className="today-chip"><span className="status-dot" /> LOCAL / GMT+7</div>
            <button className="top-date" onClick={() => navigate('graduation')} title="Open graduation milestones">
              <CalendarDays size={14} />
              <span>{new Intl.DateTimeFormat('en-US', { day: '2-digit', month: 'short' }).format(now)}</span>
              <ChevronDown size={12} />
            </button>
          </div>
        </header>

        <div className="content-wrap">
          <AnimatePresence mode="wait">
            <motion.div key={activeSection} variants={pageVariants} initial="initial" animate="animate" exit="exit" transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}>
              {activeSection === 'overview' ? (
                <Overview now={now} onNavigate={navigate} onAddNote={() => setShowQuickNote(true)} savedNote={savedNote} timekeeper={timekeeper} youtubeMusic={youtubeMusic} />
              ) : activeSection === 'timekeeper' ? (
                <TimekeeperPage api={timekeeper} />
              ) : activeSection === 'graduation' ? (
                <GraduationPage />
              ) : activeSection === 'news' ? (
                <NewsPage />
              ) : activeSection === 'music' ? (
                <MusicPage youtubeMusic={youtubeMusic} />
              ) : (
                <ModulePage active={active} now={now} onNavigate={navigate} />
              )}
            </motion.div>
          </AnimatePresence>
          <footer className="page-footer">
            <span>DAYMARK <span className="footer-separator">✳</span> A LITTLE MORE PRESENT</span>
            <span>PHASE 05 · MUSIC</span>
          </footer>
        </div>
      </main>

      <AnimatePresence>
        {showQuickNote && (
          <motion.div className="modal-backdrop" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onMouseDown={(event) => { if (event.target === event.currentTarget) setShowQuickNote(false) }}>
            <motion.div className="quick-note-modal glass-surface" initial={{ opacity: 0, y: 16, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 8, scale: 0.98 }} transition={{ duration: 0.22 }}>
              <div className="modal-heading"><div><span className="eyebrow">A SMALL THOUGHT</span><h2>Leave a note.</h2></div><button className="icon-button" onClick={() => setShowQuickNote(false)} aria-label="Đóng"><X size={18} /></button></div>
              <textarea autoFocus value={note} onChange={(event) => setNote(event.target.value)} placeholder="Something you want to remember..." maxLength={240} />
              <div className="modal-actions"><span>{note.length}/240</span><button className="primary-button" onClick={saveNote} disabled={!note.trim()}>Save note <ArrowRight size={15} /></button></div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

function Overview({ now, onNavigate, onAddNote, savedNote, timekeeper, youtubeMusic }: { now: Date; onNavigate: (section: Section) => void; onAddNote: () => void; savedNote: string; timekeeper: TimekeeperApi; youtubeMusic: YouTubeMusicBridge }) {
  const dateParts = new Intl.DateTimeFormat('en-US', { weekday: 'long', day: '2-digit', month: 'long', year: 'numeric' }).format(now)

  return (
    <div className="overview-page editorial-home">
      <section className="home-editorial-hero">
        <div className="home-editorial-intro">
          <div className="eyebrow"><span className="eyebrow-line" /> {dateParts.toUpperCase()}</div>
          <h1>Make today<br /><em>count.</em></h1>
          <p>A considered space for the time you spend, the things you learn, and everything worth keeping.</p>
          <button className="text-button" onClick={() => onNavigate('timekeeper')}>Begin with your time <ArrowRight size={15} /></button>
        </div>
        <aside className="home-clock-panel" aria-label="Local time">
          <div className="home-clock-top"><span>YOUR LOCAL TIME</span><span className="home-live-mark"><i /> LIVE</span></div>
          <div className="home-clock-value">{formatTime(now)}</div>
          <div className="home-clock-foot"><span>{new Intl.DateTimeFormat('vi-VN', { weekday: 'long' }).format(now)}</span><span>GMT+7</span></div>
          <div className="home-clock-reflection">A little more present.</div>
        </aside>
      </section>

      <section className="home-day-section">
        <div className="home-section-index"><span>01</span><span>THE DAY, IN VIEW</span><span className="home-index-line" /></div>
        <div className="home-stat-strip">
          <div className="home-stat-item">
            <span>TIME TRACKED</span>
            <strong>{formatDuration(timekeeper.todayTrackedMs)}</strong>
            <small>{timekeeper.todaySessionCount > 0 ? `${timekeeper.todaySessionCount} focused session${timekeeper.todaySessionCount === 1 ? '' : 's'} today` : 'No sessions yet today'}</small>
          </div>
          <div className="home-stat-item">
            <span>SESSIONS KEPT</span>
            <strong>{String(timekeeper.todaySessionCount).padStart(2, '0')}</strong>
            <small>Saved on this device</small>
          </div>
          <div className="home-stat-item home-stat-action">
            <span>ONE SMALL STEP</span>
            <button onClick={() => onNavigate('graduation')}>Review your milestones <ArrowUpRight size={14} /></button>
            <small>Keep the next chapter in sight</small>
          </div>
        </div>
      </section>

      <section className="home-places-section">
        <div className="home-section-index"><span>02</span><span>YOUR PLACES</span><span className="home-index-line" /></div>
        <div className="home-place-list">
          <button className="home-place-row" onClick={() => onNavigate('timekeeper')}>
            <span className="home-place-number">01</span><span className="home-place-icon"><Timer size={17} /></span>
            <span className="home-place-copy"><strong>Timekeeper</strong><small>Focus, measure, and remember your time.</small></span>
            <span className="home-place-meta">{formatDuration(timekeeper.todayTrackedMs)} TODAY</span><ArrowUpRight size={16} />
          </button>
          <button className="home-place-row" onClick={() => onNavigate('graduation')}>
            <span className="home-place-number">02</span><span className="home-place-icon"><GraduationCap size={17} /></span>
            <span className="home-place-copy"><strong>Graduation</strong><small>Study tasks and important milestones.</small></span>
            <span className="home-place-meta">YOUR NEXT CHAPTER</span><ArrowUpRight size={16} />
          </button>
          <button className="home-place-row" onClick={() => onNavigate('news')}>
            <span className="home-place-number">03</span><span className="home-place-icon"><Newspaper size={17} /></span>
            <span className="home-place-copy"><strong>Reading room</strong><small>Stories, ideas, and a wider perspective.</small></span>
            <span className="home-place-meta">STAY CURIOUS</span><ArrowUpRight size={16} />
          </button>
        </div>
      </section>

      <NowPlayingHomeCard youtubeMusic={youtubeMusic} onNavigate={onNavigate} />

      <section className="home-note-row">
        <div className="home-note-copy">
          <div className="home-section-index"><span>03</span><span>PINBOARD</span></div>
          <h2>{savedNote ? 'A thought to return to.' : 'Leave a thought here.'}</h2>
          {savedNote ? <p className="home-saved-note">“{savedNote}”</p> : <p>A reminder, an idea, or a line you do not want to lose.</p>}
        </div>
        <button className="home-note-action" onClick={onAddNote}><Plus size={15} /> {savedNote ? 'Add another note' : 'Write a quick note'}</button>
      </section>
    </div>
  )
}

function NowPlayingHomeCard({ youtubeMusic, onNavigate }: { youtubeMusic: YouTubeMusicBridge; onNavigate: (section: Section) => void }) {
  const track = youtubeMusic.track
  const isFresh = youtubeMusic.fresh
  const isPlaying = Boolean(track && isFresh && track.state === 'playing')
  const progressPercent = track && track.durationMs > 0 ? Math.min(100, (track.progressMs / track.durationMs) * 100) : 0
  const stateLabel = isPlaying ? 'PLAYING NOW' : track && isFresh && track.state === 'paused' ? 'PAUSED' : 'LAST DETECTED'

  return (
    <section className="home-listening-surface" aria-label="YouTube Music Now Playing">
      <div className="home-listening-aside">
        <span className="home-section-index"><span>04</span><span>LISTENING</span></span>
        <Headphones size={18} />
        <span className="home-listening-caption">YOUR SOUNDTRACK<br />IN REAL TIME</span>
      </div>
      <div className="home-listening-main">
        <div className="home-listening-head">
          <span>YOUTUBE MUSIC</span>
          <span className={`home-listening-state ${isPlaying ? 'is-playing' : ''}`}><i />{track ? stateLabel : youtubeMusic.available ? 'BRIDGE READY' : 'NOT CONNECTED'}</span>
        </div>
        {track ? (
          <div className="home-listening-track">
            <div className="home-listening-art">
              {track.imageUrl ? <img src={track.imageUrl} alt={`${track.title} cover art`} /> : <Headphones size={24} />}
            </div>
            <div className="home-listening-copy">
              <strong>{track.title}</strong>
              <span>{track.artist}{track.album ? ` · ${track.album}` : ''}</span>
              <div className="home-listening-progress" aria-label={`Track progress ${Math.round(progressPercent)} percent`}><span style={{ width: `${progressPercent}%` }} /></div>
              <small>{isFresh ? (track.state === 'playing' ? 'Playing in another tab' : track.state === 'paused' ? 'Paused in YouTube Music' : 'Player is idle') : 'Last detected · open YouTube Music to sync live status'}</small>
            </div>
            <div className="home-listening-actions">
              <button className="home-refresh-button" onClick={youtubeMusic.refresh} disabled={youtubeMusic.loading} aria-label="Refresh listening status" title="Refresh"><RefreshCw size={15} className={youtubeMusic.loading ? 'is-spinning' : ''} /></button>
              <a href={track.songUrl || 'https://music.youtube.com/'} target="_blank" rel="noreferrer">OPEN TRACK <ExternalLink size={13} /></a>
            </div>
          </div>
        ) : (
          <div className="home-listening-empty">
            <div><strong>{youtubeMusic.available ? 'Ready when you are.' : 'Let the music find its way here.'}</strong><span>{youtubeMusic.available ? 'Open YouTube Music in another tab and play something.' : 'Connect the Daymark browser bridge once. Your current track will appear here automatically.'}</span></div>
            {youtubeMusic.available ? <button className="home-refresh-button" onClick={youtubeMusic.refresh} disabled={youtubeMusic.loading} aria-label="Refresh listening status"><RefreshCw size={15} className={youtubeMusic.loading ? 'is-spinning' : ''} /></button> : <button className="home-setup-link" onClick={() => onNavigate('music')}>SET UP <ArrowUpRight size={13} /></button>}
          </div>
        )}
      </div>
    </section>
  )
}

function ModulePage({ active, now, onNavigate }: { active: NavItem; now: Date; onNavigate: (section: Section) => void }) {
  const Icon = active.icon
  const detail: Record<Exclude<Section, 'overview'>, { label: string; headline: string; body: string; items: string[] }> = {
    timekeeper: { label: 'TIME LIBRARY', headline: 'Your time, thoughtfully kept.', body: 'A home for focused sessions, elapsed time and the small milestones that deserve to be remembered.', items: ['Stopwatch & lap records', 'Countdown timer', 'Session history & notes'] },
    graduation: { label: 'EXAM COMPANION', headline: 'Keep the important dates in sight.', body: 'Add the official exam schedule when it is announced, then keep your study milestones close by.', items: ['THPT graduation countdown', 'Important dates & reminders', 'Study milestones'] },
    news: { label: 'READING ROOM', headline: 'A little more perspective.', body: 'Bring the publications you trust into one calm reading space. Sources and feeds will be connected in a later phase.', items: ['Favourite publications', 'Topics & categories', 'Reading list'] },
    music: { label: 'LISTENING SPACE', headline: 'Let the day find its rhythm.', body: 'Keep links to your favourite listening platforms and open supported embedded players in one place.', items: ['YouTube & YouTube Music', 'Spotify & SoundCloud', 'Saved listening links'] },
  }
  const info = detail[active.id as Exclude<Section, 'overview'>]
  return (
    <div className="module-page">
      <div className="module-hero glass-surface">
        <div className="module-hero-copy">
          <div className="eyebrow"><span className="eyebrow-line" /> {info.label}</div>
          <h1>{info.headline}</h1>
          <p>{info.body}</p>
          <span className="module-preview-tag"><span className="status-dot" /> PHASE 01 · DESIGN PREVIEW</span>
        </div>
        <div className="module-symbol"><Icon size={74} strokeWidth={0.85} /></div>
      </div>
      <div className="module-lower-grid">
        <div className="module-info-panel glass-surface">
          <span className="eyebrow">PLANNED FOR THIS SPACE</span>
          <h2>Made to feel simple.</h2>
          <div className="planned-list">{info.items.map((item, index) => <div className="planned-item" key={item}><span className="planned-index">0{index + 1}</span><span>{item}</span><Check size={15} /></div>)}</div>
        </div>
        <div className="module-note-panel glass-surface">
          <div className="module-note-mark"><Sparkles size={18} /></div>
          <span className="eyebrow">COMING INTO FOCUS</span>
          <h2>This space is taking shape.</h2>
          <p>Phase 1 establishes the visual language and navigation. The working tools and real data connections will be added in the next phases.</p>
          <button className="text-button" onClick={() => onNavigate('overview')}>Back to overview <ArrowRight size={16} /></button>
        </div>
      </div>
      <div className="module-time-stamp"><Clock3 size={14} /> YOUR LOCAL TIME · {formatTime(now)}</div>
    </div>
  )
}

export default App
