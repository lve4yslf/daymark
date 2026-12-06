import { useEffect, useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import TimekeeperPage from './TimekeeperPage'
import GraduationPage from './GraduationPage'
import NewsPage from './NewsPage'
import MusicPage from './MusicPage'
import { useYouTubeMusicBridge, type YouTubeMusicBridge } from './youtubeMusic'
import { formatDuration, useTimekeeper, type TimekeeperApi } from './timekeeper'
import {
  ArrowDownRight,
  ExternalLink,
  ArrowRight,
  ArrowUpRight,
  CalendarDays,
  Check,
  ChevronDown,
  Clock3,
  Headphones,
  GraduationCap,
  Leaf,
  Menu,
  Newspaper,
  Play,
  Plus,
  RefreshCw,
  Search,
  Settings2,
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
  initial: { opacity: 0, y: 10, filter: 'blur(4px)' },
  animate: { opacity: 1, y: 0, filter: 'blur(0px)' },
  exit: { opacity: 0, y: -6, filter: 'blur(3px)' },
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

function formatDate(date: Date) {
  return new Intl.DateTimeFormat('vi-VN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(date)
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
        <div className="sidebar-note glass-surface">
          <div className="note-icon"><Sparkles size={15} /></div>
          <p className="note-quote">“Little by little, a little becomes a lot.”</p>
          <span className="note-credit">— TANZANIAN PROVERB</span>
        </div>
        <div className="sidebar-footer">
          <div className="avatar">D</div>
          <div className="profile-copy"><strong>My space</strong><span>Local-first · this device</span></div>
          <button className="icon-button settings-button" aria-label="Cài đặt (sắp có)" title="Cài đặt sẽ được bổ sung ở phase sau" disabled><Settings2 size={17} /></button>
        </div>
      </aside>

      <main className="main-area">
        <header className="topbar">
          <button className="icon-button mobile-menu-button" aria-label="Mở menu" onClick={() => setMobileMenuOpen(true)}><Menu size={20} /></button>
          <div className="breadcrumb"><span>Workspace</span><span className="breadcrumb-slash">/</span><strong>{active.label}</strong></div>
          <div className="topbar-actions">
            <div className="today-chip"><span className="status-dot" /> Your space, at your pace</div>
            <button className="icon-button search-button" aria-label="Tìm kiếm (sắp có)" title="Tìm kiếm sẽ được bổ sung ở phase sau" disabled><Search size={17} /></button>
            <button className="top-date" onClick={() => navigate('graduation')}>
              <CalendarDays size={15} />
              <span>{new Intl.DateTimeFormat('en-US', { day: '2-digit', month: 'short' }).format(now)}</span>
              <ChevronDown size={13} />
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
  return (
    <div className="overview-page">
      <section className="welcome-section">
        <div className="welcome-copy">
          <div className="eyebrow"><span className="eyebrow-line" /> {formatDate(now).toUpperCase()}</div>
          <h1>Make room for<br /><em>what matters.</em></h1>
          <p>A quieter corner for your time, your studies<br className="desktop-break" /> and the things that make a day yours.</p>
          <button className="text-button" onClick={() => onNavigate('timekeeper')}>Explore your time <ArrowRight size={16} /></button>
        </div>
        <div className="clock-card glass-surface">
          <div className="clock-card-top"><span>LOCAL TIME</span><span className="live-indicator"><i /> LIVE</span></div>
          <div className="digital-time">{formatTime(now)}</div>
          <div className="clock-card-bottom"><span>{new Intl.DateTimeFormat('en-US', { timeZoneName: 'short' }).formatToParts(now).find((part) => part.type === 'timeZoneName')?.value ?? 'LOCAL'}</span><span>TAKE IT ONE MOMENT AT A TIME</span></div>
          <div className="clock-orbit orbit-one" /><div className="clock-orbit orbit-two" />
        </div>
      </section>

      <section className="section-heading-row">
        <div><span className="eyebrow">YOUR DAY, IN VIEW</span><h2>A few things to keep close.</h2></div>
        <button className="quiet-button" onClick={onAddNote}><Plus size={15} /> Quick note</button>
      </section>

      <section className="dashboard-grid">
        <button className="feature-card timer-card glass-surface" onClick={() => onNavigate('timekeeper')}>
          <div className="card-topline"><span className="card-kicker">01 / TIMEKEEPER</span><span className="card-round-icon"><Timer size={17} /></span></div>
          <div className="timer-card-main"><div><span className="muted-label">YOUR TRACKED TIME</span><div className="metric-value">{formatDuration(timekeeper.todayTrackedMs)}</div><span className="metric-caption">{timekeeper.todaySessionCount > 0 ? `${timekeeper.todaySessionCount} saved session${timekeeper.todaySessionCount === 1 ? '' : 's'} today` : 'No sessions recorded yet'}</span></div><div className="play-orb"><Play size={16} fill="currentColor" /></div></div>
          <div className="card-bottomline"><span>Start a session</span><ArrowUpRight size={16} /></div>
        </button>

        <button className="feature-card exam-card glass-surface" onClick={() => onNavigate('graduation')}>
          <div className="card-topline"><span className="card-kicker">02 / GRADUATION</span><span className="card-round-icon"><CalendarDays size={17} /></span></div>
          <div className="exam-content"><span className="muted-label">YOUR NEXT MILESTONE</span><h3>The next chapter<br /><em>starts here.</em></h3><span className="metric-caption">Add your exam date to begin the countdown.</span></div>
          <div className="card-bottomline"><span>Set important dates</span><ArrowUpRight size={16} /></div>
          <div className="exam-decoration">2027</div>
        </button>

        <button className="feature-card news-card glass-surface" onClick={() => onNavigate('news')}>
          <div className="card-topline"><span className="card-kicker">03 / THE READING ROOM</span><span className="card-round-icon"><Newspaper size={17} /></span></div>
          <div className="news-preview-art"><div className="news-art-circle" /><div className="news-art-line line-a" /><div className="news-art-line line-b" /><div className="news-art-line line-c" /><span className="news-art-label">CURIOSITY<br />NEVER RESTS</span></div>
          <div className="news-card-copy"><h3>Stories worth<br />your attention.</h3><span className="metric-caption">Bring your favourite publications together.</span></div>
          <div className="card-bottomline"><span>Open reading room</span><ArrowUpRight size={16} /></div>
        </button>

        <button className="feature-card music-card glass-surface" onClick={() => onNavigate('music')}>
          <div className="card-topline"><span className="card-kicker">04 / MUSIC</span><span className="card-round-icon"><Headphones size={17} /></span></div>
          <div className="music-art"><div className="music-sun" /><div className="music-hill hill-back" /><div className="music-hill hill-front" /><div className="music-vinyl"><div /></div><span className="music-art-word">SLOW<br />MORNINGS</span></div>
          <div className="music-card-copy"><h3>A soundtrack<br />for the in-between.</h3><span className="metric-caption">Your listening space, all in one place.</span></div>
          <div className="card-bottomline"><span>Find your rhythm</span><ArrowUpRight size={16} /></div>
        </button>
      </section>

      <NowPlayingHomeCard youtubeMusic={youtubeMusic} onNavigate={onNavigate} />

      <section className="bottom-grid">
        <div className="small-panel glass-surface note-panel">
          <div className="small-panel-heading"><div><span className="eyebrow">PINBOARD</span><h3>A thought to keep.</h3></div><button className="mini-icon-button" onClick={onAddNote} aria-label="Thêm ghi chú"><Plus size={16} /></button></div>
          {savedNote ? <p className="saved-note">“{savedNote}”</p> : <p className="empty-note">Keep a little reminder, an idea, or something worth coming back to.</p>}
          <span className="panel-footnote"><span className="tiny-dot" /> SESSION PREVIEW · NOT YET PERSISTED</span>
        </div>
        <div className="small-panel glass-surface rhythm-panel">
          <div className="small-panel-heading"><div><span className="eyebrow">A GENTLE REMINDER</span><h3>Progress has its own pace.</h3></div><div className="leaf-illustration"><Leaf size={26} strokeWidth={1.2} /></div></div>
          <p>Show up for a little while. Let the small things add up.</p>
          <button className="inline-link" onClick={() => onNavigate('graduation')}>Keep your milestones close <ArrowDownRight size={15} /></button>
        </div>
      </section>
    </div>
  )
}

function NowPlayingHomeCard({ youtubeMusic, onNavigate }: { youtubeMusic: YouTubeMusicBridge; onNavigate: (section: Section) => void }) {
  const track = youtubeMusic.track
  const isFresh = youtubeMusic.fresh
  const isPlaying = Boolean(track && isFresh && track.state === 'playing')
  const progressPercent = track && track.durationMs > 0 ? Math.min(100, (track.progressMs / track.durationMs) * 100) : 0
  const stateLabel = isPlaying ? 'NOW PLAYING' : track && isFresh && track.state === 'paused' ? 'PAUSED ON YT MUSIC' : 'LAST LISTENED'

  return (
    <section className="home-now-playing glass-surface" aria-label="YouTube Music Now Playing">
      <div className="home-now-playing-heading">
        <div><span className="eyebrow"><span className="eyebrow-line" /> YOUR SOUNDTRACK</span><h2>Now playing.</h2></div>
        <span className={`home-ytm-state ${isPlaying ? 'is-playing' : ''}`}><i />{track ? stateLabel : youtubeMusic.available ? 'YTM BRIDGE READY' : 'YTM BRIDGE NEEDED'}</span>
      </div>

      {track ? (
        <div className="home-now-playing-track">
          <div className="home-track-art">
            {track.imageUrl ? <img src={track.imageUrl} alt={`${track.title} cover art`} /> : <Headphones size={25} />}
          </div>
          <div className="home-track-copy">
            <span>{track.artist}{track.album ? ` · ${track.album}` : ''}</span>
            <strong>{track.title}</strong>
            {track.durationMs > 0 && <div className="home-track-progress" aria-label={`Track progress ${Math.round(progressPercent)} percent`}><span style={{ width: `${progressPercent}%` }} /></div>}
            <small>{isFresh ? (track.state === 'playing' ? 'Playing in your YouTube Music tab' : track.state === 'paused' ? 'Paused in your YouTube Music tab' : 'YouTube Music is idle') : 'Last detected track · open YouTube Music to sync live status'}</small>
          </div>
          <div className="home-track-actions">
            <button className="quiet-button" onClick={youtubeMusic.refresh} disabled={youtubeMusic.loading} aria-label="Làm mới trạng thái nhạc" title="Làm mới trạng thái nhạc"><RefreshCw size={14} className={youtubeMusic.loading ? 'is-spinning' : ''} /></button>
            <a className="home-open-ytmusic" href={track.songUrl || 'https://music.youtube.com/'} target="_blank" rel="noreferrer"><span>Open in YouTube Music</span><ExternalLink size={14} /></a>
          </div>
        </div>
      ) : (
        <div className="home-now-playing-empty">
          <div className="home-now-playing-note"><Headphones size={20} /></div>
          <div className="home-now-playing-copy">
            <strong>{youtubeMusic.available ? 'Your listening space is ready.' : 'Let your music find its way here.'}</strong>
            <span>{youtubeMusic.available ? 'Open music.youtube.com in another tab and play something. The track will appear here automatically.' : 'Install the small Daymark browser bridge once. It reads only the visible YouTube Music player metadata and sends it locally to this dashboard.'}</span>
          </div>
          {youtubeMusic.available ? (
            <button className="quiet-button" onClick={youtubeMusic.refresh} disabled={youtubeMusic.loading}><RefreshCw size={14} className={youtubeMusic.loading ? 'is-spinning' : ''} /> Refresh</button>
          ) : (
            <button className="primary-button" onClick={() => onNavigate('music')}>Set up YouTube Music <ArrowUpRight size={14} /></button>
          )}
        </div>
      )}
      <div className="home-now-playing-footer">
        <span><span className="tiny-dot" /> Local sync from your open YouTube Music tab</span>
        <button className="inline-link" onClick={() => onNavigate('music')}>Listening room <ArrowUpRight size={13} /></button>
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
