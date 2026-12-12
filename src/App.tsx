import { useEffect, useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import TimekeeperPage from './TimekeeperPage'
import GraduationPage from './GraduationPage'
import NewsPage from './NewsPage'
import MusicPage from './MusicPage'
import { useYouTubeMusicBridge, type YouTubeMusicBridge } from './youtubeMusic'
import { useTimekeeper } from './timekeeper'
import { fetchNewsArticles, loadNewsPreferences, loadNewsSnapshot, NEWS_UPDATE_EVENT, PRESET_FEEDS, type NewsPreferences, type NewsSnapshot } from './newsStore'
import {
  ArrowRight,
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
    id: 'overview', label: 'Home', icon: Leaf,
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
  const now = useClock()
  const timekeeper = useTimekeeper()
  const youtubeMusic = useYouTubeMusicBridge()
  const active = useMemo(() => navItems.find((item) => item.id === activeSection) ?? navItems[0], [activeSection])

  const navigate = (section: Section) => {
    setActiveSection(section)
    setMobileMenuOpen(false)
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
                <Overview now={now} onNavigate={navigate} youtubeMusic={youtubeMusic} />
              ) : activeSection === 'timekeeper' ? (
                <TimekeeperPage api={timekeeper} now={now} youtubeMusic={youtubeMusic} onNavigate={navigate} />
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
            <span>LIQUID / STILL · PASS 02</span>
          </footer>
        </div>
      </main>

    </div>
  )
}

type HomeExam = { examDate: string; daysRemaining: number | null }

function readHomeExam(): HomeExam {
  try {
    const stored = JSON.parse(localStorage.getItem('daymark.graduation.v1') || '{}') as { examDate?: unknown }
    const examDate = typeof stored.examDate === 'string' ? stored.examDate : ''
    if (!examDate) return { examDate: '', daysRemaining: null }
    const target = new Date(`${examDate}T00:00:00`)
    if (Number.isNaN(target.getTime())) return { examDate: '', daysRemaining: null }
    const today = new Date()
    today.setHours(0, 0, 0, 0)
    return { examDate, daysRemaining: Math.ceil((target.getTime() - today.getTime()) / 86400000) }
  } catch {
    return { examDate: '', daysRemaining: null }
  }
}

function displayExamDate(value: string) {
  if (!value) return ''
  return new Intl.DateTimeFormat('vi-VN', { weekday: 'long', day: '2-digit', month: 'long', year: 'numeric' }).format(new Date(`${value}T00:00:00`))
}

function displayNewsDate(value: string) {
  const parsed = new Date(value)
  if (Number.isNaN(parsed.getTime())) return 'Mới cập nhật'
  return new Intl.DateTimeFormat('vi-VN', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }).format(parsed)
}

function Overview({ now, onNavigate, youtubeMusic }: { now: Date; onNavigate: (section: Section) => void; youtubeMusic: YouTubeMusicBridge }) {
  const [newsSnapshot, setNewsSnapshot] = useState<NewsSnapshot>(loadNewsSnapshot)
  const [newsPreferences] = useState<NewsPreferences>(loadNewsPreferences)
  const [exam] = useState<HomeExam>(readHomeExam)
  const selectedTopics = newsPreferences.homeTopics
  const featuredNews = useMemo(
    () => newsSnapshot.articles.filter(article => selectedTopics.includes(article.category)).slice(0, 3),
    [newsSnapshot.articles, selectedTopics],
  )
  const fullDate = new Intl.DateTimeFormat('vi-VN', { weekday: 'long', day: '2-digit', month: 'long', year: 'numeric' }).format(now)

  useEffect(() => {
    const onNewsUpdate = (event: Event) => {
      const detail = (event as CustomEvent<NewsSnapshot>).detail
      if (detail && Array.isArray(detail.articles)) setNewsSnapshot(detail)
    }
    const onStorage = (event: StorageEvent) => {
      if (event.key === 'daymark.news.cache.v1') setNewsSnapshot(loadNewsSnapshot())
    }
    window.addEventListener(NEWS_UPDATE_EVENT, onNewsUpdate)
    window.addEventListener('storage', onStorage)
    return () => {
      window.removeEventListener(NEWS_UPDATE_EVENT, onNewsUpdate)
      window.removeEventListener('storage', onStorage)
    }
  }, [])

  useEffect(() => {
    if (newsSnapshot.updatedAt && Date.now() - newsSnapshot.updatedAt < 15 * 60 * 1000) return
    let cancelled = false
    void fetchNewsArticles([...PRESET_FEEDS, ...newsPreferences.customFeeds]).then(result => {
      if (cancelled) return
      const snapshot = { ...result, updatedAt: Date.now() }
      localStorage.setItem('daymark.news.cache.v1', JSON.stringify(snapshot))
      window.dispatchEvent(new CustomEvent(NEWS_UPDATE_EVENT, { detail: snapshot }))
      setNewsSnapshot(snapshot)
    })
    return () => { cancelled = true }
  }, [newsPreferences.customFeeds, newsSnapshot.updatedAt])

  return (
    <div className="minimal-home">
      <section className="home-time-exam">
        <div className="home-time-display">
          <div className="eyebrow"><span className="eyebrow-line" /> TODAY · LOCAL TIME</div>
          <div className="home-date-line">{fullDate}</div>
          <div className="home-clock-large" aria-label={`Giờ hiện tại ${formatTime(now)}`}>{formatTime(now)}</div>
          <div className="home-time-zone"><span className="home-live-mark"><i /> LIVE</span><span>VIETNAM · GMT+7</span></div>
        </div>

        <button className="home-exam-panel" onClick={() => onNavigate('graduation')} aria-label="Mở trang Graduation để xem ngày thi">
          <span className="home-exam-kicker"><GraduationCap size={15} /> EXAM COUNTDOWN</span>
          {exam.daysRemaining === null ? <strong className="home-exam-number home-exam-unset">—</strong> : <strong className="home-exam-number">{exam.daysRemaining < 0 ? 'DONE' : exam.daysRemaining}</strong>}
          <span className="home-exam-unit">{exam.daysRemaining === null ? 'Chưa thiết lập ngày thi' : exam.daysRemaining < 0 ? 'Kỳ thi đã qua' : exam.daysRemaining === 0 ? 'HÔM NAY' : 'NGÀY CÒN LẠI'}</span>
          <span className="home-exam-date">{exam.examDate ? displayExamDate(exam.examDate) : 'Thiết lập ngày thi của bạn'} <ArrowRight size={14} /></span>
        </button>
      </section>

      <section className="home-briefing">
        <div className="home-briefing-heading">
          <div><span className="eyebrow"><span className="eyebrow-line" /> THE LATEST</span><h2>Bản tin của bạn.</h2></div>
          <button className="home-text-link" onClick={() => onNavigate('news')}>Tất cả tin tức <ArrowRight size={14} /></button>
        </div>
        <div className="home-topic-line">
          <span>ĐANG THEO DÕI</span>
          {selectedTopics.length ? selectedTopics.map(topic => <span className="home-topic-chip" key={topic}>{topic}</span>) : <span className="home-no-topics">Chưa chọn chủ đề</span>}
          <button onClick={() => onNavigate('news')}>Chỉnh sửa</button>
        </div>
        {featuredNews.length ? <div className="home-news-list">
          {featuredNews.map((article, index) => <a className="home-news-row" href={article.link} target="_blank" rel="noreferrer" key={article.id}>
            <span className="home-news-index">0{index + 1}</span>
            <span className="home-news-copy"><strong>{article.title}</strong><small>{article.source} <i /> {displayNewsDate(article.date)}</small></span>
            <ExternalLink size={15} />
          </a>)}
        </div> : <div className="home-news-empty">
          <Newspaper size={18} />
          <div><strong>{newsSnapshot.updatedAt ? 'Chưa có bài phù hợp với chủ đề đang chọn.' : 'Đang lấy những tin mới nhất.'}</strong><span>{newsSnapshot.updatedAt ? 'Thử chọn thêm chủ đề hoặc đổi nguồn RSS trong News.' : 'Tin mới sẽ xuất hiện tại đây khi nguồn RSS tải xong.'}</span></div>
          <button onClick={() => onNavigate('news')}>Mở News <ArrowRight size={14} /></button>
        </div>}
      </section>

      <NowPlayingHomeCard youtubeMusic={youtubeMusic} onNavigate={onNavigate} />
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
    <section className={`home-listening-surface ${track?.imageUrl ? 'has-track-art' : ''}`} aria-label="YouTube Music Now Playing">
      {track?.imageUrl && <div className="home-listening-backdrop" aria-hidden="true"><img src={track.imageUrl} alt="" /></div>}
      <div className="home-listening-aside">
        <span className="home-listening-kicker">DAYMARK / AUDIO</span>
        <Headphones size={23} strokeWidth={1.5} />
        <span className="home-listening-caption">YOUR LISTENING<br />SPACE</span>
      </div>
      <div className="home-listening-main">
        <div className="home-listening-head">
          <span>NOW PLAYING · YOUTUBE MUSIC</span>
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
            {youtubeMusic.available ? <button className="home-refresh-button" onClick={youtubeMusic.refresh} disabled={youtubeMusic.loading} aria-label="Refresh listening status"><RefreshCw size={15} className={youtubeMusic.loading ? 'is-spinning' : ''} /></button> : <button className="home-setup-link" onClick={() => onNavigate('music')}>SET UP <ArrowRight size={13} /></button>}
          </div>
        )}
        <div className="home-listening-foot"><span><i /> LOCAL BROWSER SYNC</span><button onClick={() => onNavigate('music')}>OPEN MUSIC SPACE <ArrowRight size={13} /></button></div>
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
