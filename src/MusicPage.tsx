import { useEffect, useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import {
  ArrowUpRight,
  AudioLines,
  Bookmark,
  BookmarkCheck,
  Check,
  ExternalLink,
  Headphones,
  Music2,
  Plus,
  Radio,
  RefreshCw,
  Sparkles,
  Trash2,
  Youtube,
} from 'lucide-react'
import type { YouTubeMusicBridge } from './youtubeMusic'

type Provider = 'Spotify' | 'SoundCloud' | 'YouTube' | 'YouTube Music'
type ListeningLink = {
  id: string
  title: string
  provider: Provider
  url: string
  addedAt: number
}
type PlayerSource = Omit<ListeningLink, 'id' | 'addedAt'> & { embedUrl: string; compact: boolean }
type MusicStorage = { favourites: ListeningLink[] }

const STORAGE_KEY = 'daymark.music.v1'

const platforms: { name: Provider; description: string; url: string; className: string; icon: typeof Music2 }[] = [
  { name: 'Spotify', description: 'Albums, playlists and podcasts', url: 'https://open.spotify.com/', className: 'spotify', icon: AudioLines },
  { name: 'SoundCloud', description: 'Independent artists and mixes', url: 'https://soundcloud.com/', className: 'soundcloud', icon: Radio },
  { name: 'YouTube Music', description: 'Songs, albums and music videos', url: 'https://music.youtube.com/', className: 'youtube-music', icon: Headphones },
  { name: 'YouTube', description: 'Live sets, mixes and performances', url: 'https://www.youtube.com/', className: 'youtube', icon: Youtube },
]

function loadStorage(): MusicStorage {
  try {
    const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{"favourites":[]}') as Partial<MusicStorage>
    return { favourites: Array.isArray(parsed.favourites) ? parsed.favourites.filter(isListeningLink) : [] }
  } catch {
    return { favourites: [] }
  }
}

function isListeningLink(value: unknown): value is ListeningLink {
  if (!value || typeof value !== 'object') return false
  const item = value as Partial<ListeningLink>
  return typeof item.id === 'string' && typeof item.title === 'string' &&
    ['Spotify', 'SoundCloud', 'YouTube', 'YouTube Music'].includes(item.provider || '') &&
    typeof item.url === 'string' && typeof item.addedAt === 'number'
}

function parseListeningUrl(raw: string): Omit<PlayerSource, 'title'> | null {
  let url: URL
  try {
    url = new URL(raw.trim())
  } catch {
    return null
  }
  if (url.protocol !== 'https:') return null

  const host = url.hostname.toLowerCase().replace(/^www\./, '')

  if (host === 'open.spotify.com' || host === 'spotify.com') {
    const parts = url.pathname.split('/').filter(Boolean).filter(part => !part.startsWith('intl-'))
    const typeIndex = parts.findIndex(part => ['track', 'album', 'playlist', 'episode', 'show'].includes(part))
    const type = typeIndex >= 0 ? parts[typeIndex] : ''
    const id = typeIndex >= 0 ? parts[typeIndex + 1] : ''
    if (!type || !id || !/^[a-zA-Z0-9]+$/.test(id)) return null
    return {
      provider: 'Spotify', url: url.toString(),
      embedUrl: `https://open.spotify.com/embed/${type}/${id}?utm_source=generator&theme=0`,
      compact: type === 'track' || type === 'episode',
    }
  }

  if (host === 'soundcloud.com') {
    if (url.pathname === '/' || url.pathname.length < 2) return null
    const player = new URL('https://w.soundcloud.com/player/')
    player.searchParams.set('url', url.toString())
    player.searchParams.set('color', '#B97855')
    player.searchParams.set('auto_play', 'false')
    player.searchParams.set('hide_related', 'true')
    player.searchParams.set('show_comments', 'false')
    player.searchParams.set('show_user', 'true')
    player.searchParams.set('show_reposts', 'false')
    player.searchParams.set('visual', 'true')
    return { provider: 'SoundCloud', url: url.toString(), embedUrl: player.toString(), compact: false }
  }

  if (host === 'youtube.com' || host === 'm.youtube.com' || host === 'music.youtube.com' || host === 'youtu.be' || host === 'youtube-nocookie.com') {
    const provider: Provider = host === 'music.youtube.com' ? 'YouTube Music' : 'YouTube'
    let videoId = url.searchParams.get('v') || ''
    if (host === 'youtu.be') videoId = url.pathname.split('/').filter(Boolean)[0] || ''
    if (!videoId) {
      const parts = url.pathname.split('/').filter(Boolean)
      const markerIndex = parts.findIndex(part => ['embed', 'shorts', 'live'].includes(part))
      if (markerIndex >= 0) videoId = parts[markerIndex + 1] || ''
    }
    const playlistId = url.searchParams.get('list') || ''
    if (videoId && !/^[a-zA-Z0-9_-]{6,}$/.test(videoId)) return null
    if (playlistId && !/^[a-zA-Z0-9_-]{5,}$/.test(playlistId)) return null
    if (!videoId && !playlistId) return null
    const embedPath = videoId ? `embed/${videoId}` : 'embed/videoseries'
    const embed = new URL(`https://www.youtube-nocookie.com/${embedPath}`)
    if (playlistId) embed.searchParams.set('list', playlistId)
    embed.searchParams.set('rel', '0')
    return { provider, url: url.toString(), embedUrl: embed.toString(), compact: false }
  }

  return null
}

function displayProvider(provider: Provider) {
  return provider === 'YouTube Music' ? 'YOUTUBE MUSIC' : provider.toUpperCase()
}

function MusicPage({ youtubeMusic }: { youtubeMusic: YouTubeMusicBridge }) {
  const [storage, setStorage] = useState<MusicStorage>(loadStorage)
  const [urlInput, setUrlInput] = useState('')
  const [titleInput, setTitleInput] = useState('')
  const [current, setCurrent] = useState<PlayerSource | null>(null)
  const [formError, setFormError] = useState('')
  const [savedMessage, setSavedMessage] = useState('')

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(storage))
  }, [storage])

  const currentSaved = useMemo(() => current ? storage.favourites.some(item => item.url === current.url) : false, [current, storage.favourites])

  const loadPlayer = () => {
    const parsed = parseListeningUrl(urlInput)
    if (!parsed) {
      setFormError('Liên kết chưa được hỗ trợ. Hãy dùng URL HTTPS của Spotify, SoundCloud, YouTube hoặc YouTube Music.')
      setSavedMessage('')
      return
    }
    const hostTitle = parsed.provider === 'YouTube Music' ? 'YouTube Music selection' : `${parsed.provider} selection`
    setCurrent({ ...parsed, title: titleInput.trim() || hostTitle })
    setFormError('')
    setSavedMessage('')
  }

  const saveCurrent = () => {
    if (!current || currentSaved) return
    const item: ListeningLink = {
      id: typeof crypto !== 'undefined' && 'randomUUID' in crypto ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(16).slice(2)}`,
      title: current.title,
      provider: current.provider,
      url: current.url,
      addedAt: Date.now(),
    }
    setStorage(prev => ({ ...prev, favourites: [item, ...prev.favourites] }))
    setSavedMessage('Đã lưu vào listening library trên thiết bị này.')
  }

  const playSaved = (item: ListeningLink) => {
    const parsed = parseListeningUrl(item.url)
    if (!parsed) return
    setCurrent({ ...parsed, title: item.title })
    setUrlInput(item.url)
    setTitleInput(item.title)
    setFormError('')
    setSavedMessage('')
  }

  const removeSaved = (id: string) => {
    setStorage(prev => ({ ...prev, favourites: prev.favourites.filter(item => item.id !== id) }))
    setSavedMessage('Đã xóa liên kết khỏi thư viện.')
  }

  return <div className="music-page">
    <header className="music-heading">
      <div>
        <div className="eyebrow"><span className="eyebrow-line" /> THE LISTENING ROOM</div>
        <h1>Let the day find<br /><em>its rhythm.</em></h1>
        <p>YouTube Music được ưu tiên cho Now Playing tự động trên Home. Bạn vẫn có thể mở những nền tảng khác, lưu liên kết và nghe ngay trong Daymark khi nền tảng hỗ trợ nhúng.</p>
      </div>
      <div className="music-heading-art" aria-hidden="true"><div className="music-heading-disc"><span /></div><div className="music-heading-orbit orbit-a"/><div className="music-heading-orbit orbit-b"/><AudioLines size={20}/></div>
    </header>


    <section className="ytm-connect-panel glass-surface">
      <div className="ytm-connect-copy">
        <span className="eyebrow">AUTOMATIC NOW PLAYING · YOUTUBE MUSIC</span>
        <h2>Your music, already in motion.</h2>
        <p>Daymark tự nhận tên bài, nghệ sĩ, ảnh bìa và tiến độ từ tab YouTube Music đang mở. Tiện ích hoạt động trên cả tên miền Vercel và localhost; không cần dán link hay đăng nhập thêm. Dữ liệu chỉ đi qua tiện ích trong cùng hồ sơ trình duyệt và được lưu cục bộ.</p>
        <div className="ytm-privacy-note"><span className="tiny-dot" /> {youtubeMusic.available ? 'DAYMARK BRIDGE DETECTED · LOCAL CONNECTION' : 'CHƯA PHÁT HIỆN DAYMARK BRIDGE'}</div>
        {youtubeMusic.track && <span className="ytm-connect-message">{youtubeMusic.track.title} · {youtubeMusic.track.artist}</span>}
      </div>
      <div className="ytm-connect-action">
        {youtubeMusic.available ? <>
          <span className="ytm-connected-label"><Check size={15}/> BRIDGE CONNECTED</span>
          <span className="ytm-connect-state">{youtubeMusic.track ? (youtubeMusic.fresh ? (youtubeMusic.track.state === 'playing' ? 'PLAYING NOW' : 'PLAYER DETECTED') : 'LAST DETECTED TRACK') : 'OPEN YOUTUBE MUSIC TO START'}</span>
          <div className="ytm-connect-buttons">
            <button className="quiet-button" onClick={youtubeMusic.refresh} disabled={youtubeMusic.loading}><RefreshCw size={14} className={youtubeMusic.loading ? 'is-spinning' : ''}/> Refresh</button>
            <a className="primary-button" href="https://music.youtube.com/" target="_blank" rel="noreferrer">Open YouTube Music <ArrowUpRight size={15}/></a>
          </div>
        </> : <>
          <span className="ytm-connect-state">ONE-TIME BROWSER SETUP</span>
          <ol className="ytm-setup-steps">
            <li>Giải nén project Daymark và mở <code>chrome://extensions</code>.</li>
            <li>Bật Developer mode → chọn Load unpacked → chọn thư mục <code>daymark-ytmusic-bridge</code>.</li>
            <li>Trong Details → Site access, cho phép <code>daymark-love-7ad9.vercel.app</code> và <code>music.youtube.com</code>.</li>
            <li>Nếu đã cài bản cũ, nhấn Reload trên thẻ extension; sau đó tải lại Daymark.</li>
            <li>Mở <code>music.youtube.com</code>, phát nhạc trong cùng Chrome profile rồi quay lại Home.</li>
          </ol>
          <a className="quiet-button ytm-open-music" href="https://music.youtube.com/" target="_blank" rel="noreferrer">Open YouTube Music <ArrowUpRight size={14}/></a>
        </>}
      </div>
    </section>

    <section className="music-platform-section">
      <div className="music-section-heading"><div><span className="eyebrow">YOUR LISTENING DESTINATIONS</span><h2>Choose where to listen.</h2></div><span className="music-count">04 PLATFORMS</span></div>
      <div className="music-platform-grid">
        {platforms.map(platform => {
          const Icon = platform.icon
          return <a className={`music-platform-card glass-surface ${platform.className}`} href={platform.url} target="_blank" rel="noreferrer" key={platform.name}>
            <span className="music-platform-icon"><Icon size={20}/></span>
            <span className="music-platform-copy"><strong>{platform.name}</strong><small>{platform.description}</small></span>
            <ArrowUpRight size={16} className="music-platform-arrow"/>
          </a>
        })}
      </div>
    </section>

    <div className="music-workspace-grid">
      <section className="music-player-panel glass-surface">
        <div className="music-panel-top"><div><span className="eyebrow">NOW IN YOUR SPACE</span><h2>Listening desk.</h2></div><span className="music-live-tag"><i/> EMBED PLAYER</span></div>
        {current ? <>
          <div className="music-current-meta"><div className="music-current-art"><AudioLines size={23}/></div><div className="music-current-copy"><span>{displayProvider(current.provider)}</span><strong>{current.title}</strong><small>{current.url}</small></div><button className={`music-save-current ${currentSaved ? 'is-saved' : ''}`} onClick={saveCurrent} disabled={currentSaved} title={currentSaved ? 'Đã lưu' : 'Lưu liên kết'} aria-label={currentSaved ? 'Đã lưu liên kết' : 'Lưu liên kết'}>{currentSaved ? <BookmarkCheck size={17}/> : <Bookmark size={17}/>}</button></div>
          <div className={`music-embed-wrap ${current.provider === 'Spotify' && current.compact ? 'spotify-compact' : ''} ${current.provider === 'SoundCloud' ? 'soundcloud-embed' : ''}`}>
            <iframe key={current.embedUrl} src={current.embedUrl} title={`${current.provider} player: ${current.title}`} loading="lazy" allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture" referrerPolicy="strict-origin-when-cross-origin" allowFullScreen />
          </div>
          <div className="music-player-foot"><span><span className="tiny-dot"/> Playback controls are provided by the original platform</span><a href={current.url} target="_blank" rel="noreferrer">Open source <ExternalLink size={13}/></a></div>
          {savedMessage && <p className="music-feedback"><Check size={14}/>{savedMessage}</p>}
        </> : <div className="music-empty-player"><div className="music-empty-disc"><AudioLines size={28}/></div><strong>Your next favourite, right here.</strong><span>Dán liên kết Spotify, SoundCloud, YouTube hoặc YouTube Music để tải trình phát.</span></div>}
      </section>

      <section className="music-add-panel glass-surface">
        <div className="music-panel-top"><div><span className="eyebrow">OPTIONAL · MANUAL PLAYER</span><h2>Open a specific link.</h2></div><span className="music-add-mark"><Plus size={17}/></span></div>
        <form className="music-link-form" onSubmit={event => { event.preventDefault(); loadPlayer() }}>
          <label htmlFor="music-title">Tên hiển thị <span>Không bắt buộc</span></label>
          <input id="music-title" value={titleInput} onChange={event => setTitleInput(event.target.value)} placeholder="Ví dụ: Sunday morning playlist" maxLength={80}/>
          <label htmlFor="music-url">Đường dẫn <span>URL HTTPS</span></label>
          <input id="music-url" type="url" value={urlInput} onChange={event => { setUrlInput(event.target.value); setFormError('') }} placeholder="https://music.youtube.com/watch?v=..." required />
          {formError && <p className="music-form-error">{formError}</p>}
          <button className="primary-button music-load-button" type="submit" disabled={!urlInput.trim()}>Load optional link <ArrowUpRight size={15}/></button>
        </form>
        <div className="music-supported"><Sparkles size={14}/><p>Chỉ dùng khi bạn muốn mở một bài hoặc playlist cụ thể. Khi tiện ích Daymark được cài, nội dung đang phát trên YouTube Music sẽ tự xuất hiện ở Home.</p></div>
      </section>
    </div>

    <section className="music-library-section">
      <div className="music-section-heading"><div><span className="eyebrow">KEPT CLOSE</span><h2>Your listening library.</h2></div><span className="music-count">{String(storage.favourites.length).padStart(2, '0')} SAVED</span></div>
      <AnimatePresence mode="popLayout">
        {storage.favourites.length ? <div className="music-library-grid">{storage.favourites.map(item => {
          const platform = platforms.find(entry => entry.name === item.provider)
          const Icon = platform?.icon ?? Music2
          return <motion.article className="music-library-card glass-surface" key={item.id} layout initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, scale: .97 }}>
            <div className={`music-library-icon ${platform?.className ?? ''}`}><Icon size={18}/></div>
            <div className="music-library-copy"><span>{displayProvider(item.provider)}</span><strong>{item.title}</strong><small>{new Intl.DateTimeFormat('vi-VN', { day: '2-digit', month: 'short', year: 'numeric' }).format(item.addedAt)}</small></div>
            <button className="music-library-play" onClick={() => playSaved(item)} aria-label={`Tải ${item.title}`} title="Tải vào trình phát"><Plus size={16}/></button>
            <a className="music-library-open" href={item.url} target="_blank" rel="noreferrer" aria-label={`Mở ${item.title} trên nền tảng gốc`}><ExternalLink size={14}/></a>
            <button className="music-library-delete" onClick={() => removeSaved(item.id)} aria-label={`Xóa ${item.title}`} title="Xóa khỏi thư viện"><Trash2 size={14}/></button>
          </motion.article>
        })}</div> : <div className="music-library-empty glass-surface"><div><Bookmark size={19}/></div><strong>A small collection, made yours.</strong><span>Tải một liên kết ở trên và nhấn biểu tượng đánh dấu để lưu lại tại đây.</span></div>}
      </AnimatePresence>
    </section>

    <footer className="music-footnote"><span><Headphones size={13}/> YOUR LINKS STAY ON THIS DEVICE</span><span><Bookmark size={13}/> {storage.favourites.length} SAVED LINKS</span><span>PLAYBACK IS HOSTED BY THE ORIGINAL PROVIDER</span></footer>
  </div>
}

export default MusicPage
