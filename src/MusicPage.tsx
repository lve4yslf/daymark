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
    player.searchParams.set('color', '#B7C58A')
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

function formatTrackTime(milliseconds: number) {
  const seconds = Math.max(0, Math.floor(milliseconds / 1000))
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`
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

  const detectedTrack = youtubeMusic.track
  const detectedPlaying = Boolean(detectedTrack && youtubeMusic.fresh && detectedTrack.state === 'playing')
  const detectedProgress = detectedTrack && detectedTrack.durationMs > 0
    ? Math.min(100, (detectedTrack.progressMs / detectedTrack.durationMs) * 100)
    : 0

  return <div className="music-page music-editorial-page">
    <header className="music-editorial-heading">
      <div>
        <div className="eyebrow"><span className="eyebrow-line" /> LISTENING ROOM / NO. 04</div>
        <h1>Stay with<br /><em>the sound.</em></h1>
        <p>A quiet place for whatever is playing. YouTube Music comes first; your other listening places stay close by.</p>
      </div>
      <div className="music-editorial-meta">
        <span>PERSONAL AUDIO SPACE</span>
        <strong>01 — 04</strong>
      </div>
    </header>

    <section className={`music-now-stage ${detectedTrack?.imageUrl ? 'has-stage-art' : ''}`} aria-label="YouTube Music currently playing">
      {detectedTrack?.imageUrl && <div className="music-stage-backdrop" aria-hidden="true"><img src={detectedTrack.imageUrl} alt="" /></div>}
      <div className="music-stage-art-wrap">
        {detectedTrack?.imageUrl ? (
          <img className="music-stage-art" src={detectedTrack.imageUrl} alt={`${detectedTrack.title} cover art`} />
        ) : (
          <div className="music-stage-art music-stage-art-empty"><Headphones size={30} strokeWidth={1.25} /><span>NO COVER<br />AVAILABLE</span></div>
        )}
        <span className="music-stage-art-index">AUDIO / 01</span>
      </div>
      <div className="music-stage-copy">
        <div className="music-stage-topline">
          <span>NOW PLAYING · YOUTUBE MUSIC</span>
          <span className={`music-stage-state ${detectedPlaying ? 'is-playing' : ''}`}><i />{detectedTrack ? (detectedPlaying ? 'LIVE' : detectedTrack.state === 'paused' ? 'PAUSED' : 'DETECTED') : youtubeMusic.available ? 'BRIDGE READY' : 'WAITING FOR BRIDGE'}</span>
        </div>
        {detectedTrack ? <>
          <div className="music-stage-track-copy">
            <span>{detectedTrack.album || 'CURRENT LISTEN'}</span>
            <h2>{detectedTrack.title}</h2>
            <p>{detectedTrack.artist}</p>
          </div>
          <div className="music-stage-timeline">
            <div className="music-stage-progress"><span style={{ width: `${detectedProgress}%` }} /></div>
            <div><span>{formatTrackTime(detectedTrack.progressMs)}</span><span>{formatTrackTime(detectedTrack.durationMs)}</span></div>
          </div>
          <div className="music-stage-actions">
            <button className="music-stage-refresh" onClick={youtubeMusic.refresh} disabled={youtubeMusic.loading}><RefreshCw size={14} className={youtubeMusic.loading ? 'is-spinning' : ''} /> Refresh status</button>
            <a href={detectedTrack.songUrl || 'https://music.youtube.com/'} target="_blank" rel="noreferrer">OPEN IN YOUTUBE MUSIC <ArrowUpRight size={14}/></a>
          </div>
        </> : <>
          <div className="music-stage-empty-copy">
            <h2>{youtubeMusic.available ? 'Ready when you are.' : 'Let something play.'}</h2>
            <p>{youtubeMusic.available ? 'Open YouTube Music in another tab. The current song and artwork will arrive here automatically.' : 'Install the Daymark browser bridge once. Your active song will appear here without adding a link.'}</p>
          </div>
          <div className="music-stage-actions">
            {youtubeMusic.available ? <button className="music-stage-refresh" onClick={youtubeMusic.refresh} disabled={youtubeMusic.loading}><RefreshCw size={14} className={youtubeMusic.loading ? 'is-spinning' : ''} /> Check again</button> : <a href="https://music.youtube.com/" target="_blank" rel="noreferrer">OPEN YOUTUBE MUSIC <ArrowUpRight size={14}/></a>}
          </div>
        </>}
        <div className="music-stage-foot"><span><i /> LOCAL BROWSER SYNC</span><span>METADATA ONLY · NO AUDIO CONTROL</span></div>
      </div>
    </section>

    <section className="music-bridge-line">
      <div className="music-bridge-status">
        <span className={`music-bridge-dot ${youtubeMusic.available ? 'is-connected' : ''}`} />
        <div><strong>{youtubeMusic.available ? 'Daymark bridge connected' : 'Connect your listening tab'}</strong><small>{youtubeMusic.available ? 'This browser can receive YouTube Music metadata.' : 'One-time setup · Chrome extension · local only'}</small></div>
      </div>
      <div className="music-bridge-actions">
        <button onClick={youtubeMusic.refresh} disabled={youtubeMusic.loading}><RefreshCw size={13} className={youtubeMusic.loading ? 'is-spinning' : ''}/> Refresh</button>
        <a href="https://music.youtube.com/" target="_blank" rel="noreferrer">YouTube Music <ExternalLink size={13}/></a>
      </div>
      <details className="music-setup-details">
        <summary>{youtubeMusic.available ? 'Setup details' : 'How to connect'}</summary>
        <ol>
          <li>Extract Daymark and open <code>chrome://extensions</code>.</li>
          <li>Enable Developer mode, then choose <strong>Load unpacked</strong>.</li>
          <li>Select the <code>daymark-ytmusic-bridge</code> folder inside this project.</li>
          <li>Allow the extension on your Daymark domain and on <code>music.youtube.com</code>.</li>
          <li>Refresh both tabs and start a song in YouTube Music.</li>
        </ol>
      </details>
    </section>

    {current && <section className="music-manual-preview">
      <div className="music-manual-preview-heading"><div><span>OPTIONAL EMBED PLAYER</span><h2>{current.title}</h2></div><button className={`music-save-current ${currentSaved ? 'is-saved' : ''}`} onClick={saveCurrent} disabled={currentSaved} title={currentSaved ? 'Saved' : 'Save link'} aria-label={currentSaved ? 'Saved link' : 'Save link'}>{currentSaved ? <BookmarkCheck size={16}/> : <Bookmark size={16}/>}</button></div>
      <div className={`music-embed-wrap ${current.provider === 'Spotify' && current.compact ? 'spotify-compact' : ''} ${current.provider === 'SoundCloud' ? 'soundcloud-embed' : ''}`}>
        <iframe key={current.embedUrl} src={current.embedUrl} title={`${current.provider} player: ${current.title}`} loading="lazy" allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture" referrerPolicy="strict-origin-when-cross-origin" allowFullScreen />
      </div>
      <div className="music-player-foot"><span><span className="tiny-dot"/> Playback controls come from the original platform</span><a href={current.url} target="_blank" rel="noreferrer">Open source <ExternalLink size={13}/></a></div>
      {savedMessage && <p className="music-feedback"><Check size={14}/>{savedMessage}</p>}
    </section>}

    <section className="music-places-section">
      <div className="music-editorial-section-heading"><div><span className="eyebrow">THE OTHER ROOMS</span><h2>Where else to listen.</h2></div><span>02 / PLACES</span></div>
      <div className="music-place-list">
        {platforms.map((platform, index) => {
          const Icon = platform.icon
          return <a className={`music-place-row ${platform.className}`} href={platform.url} target="_blank" rel="noreferrer" key={platform.name}>
            <span className="music-place-index">0{index + 1}</span>
            <span className="music-place-icon"><Icon size={17}/></span>
            <span className="music-place-copy"><strong>{platform.name}</strong><small>{platform.description}</small></span>
            {platform.name === 'YouTube Music' && <span className="music-place-primary">PRIMARY</span>}
            <ArrowUpRight size={15}/>
          </a>
        })}
      </div>
    </section>

    <section className="music-secondary-tools">
      <details className="music-manual-details">
        <summary><span><Plus size={15}/><span><strong>Open a specific link</strong><small>Optional · Spotify, SoundCloud, YouTube or YouTube Music embed</small></span></span><ArrowUpRight size={15}/></summary>
        <form className="music-link-form" onSubmit={event => { event.preventDefault(); loadPlayer() }}>
          <label htmlFor="music-title">Display name <span>OPTIONAL</span></label>
          <input id="music-title" value={titleInput} onChange={event => setTitleInput(event.target.value)} placeholder="Sunday morning playlist" maxLength={80}/>
          <label htmlFor="music-url">HTTPS link</label>
          <input id="music-url" type="url" value={urlInput} onChange={event => { setUrlInput(event.target.value); setFormError('') }} placeholder="https://music.youtube.com/watch?v=..." required />
          {formError && <p className="music-form-error">{formError}</p>}
          <button className="primary-button music-load-button" type="submit" disabled={!urlInput.trim()}>Load link <ArrowUpRight size={14}/></button>
        </form>
        <p className="music-supported-note">Manual links are optional. Automatic YouTube Music detection remains the primary listening experience.</p>
      </details>
    </section>

    <section className="music-library-section music-editorial-library">
      <div className="music-editorial-section-heading"><div><span className="eyebrow">KEPT CLOSE</span><h2>Your listening library.</h2></div><span>{String(storage.favourites.length).padStart(2, '0')} SAVED</span></div>
      <AnimatePresence mode="popLayout">
        {storage.favourites.length ? <div className="music-library-list">{storage.favourites.map(item => {
          const platform = platforms.find(entry => entry.name === item.provider)
          const Icon = platform?.icon ?? Music2
          return <motion.article className="music-library-row" key={item.id} layout initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, x: -8 }}>
            <span className="music-library-index">{String(storage.favourites.indexOf(item) + 1).padStart(2, '0')}</span>
            <span className={`music-library-icon ${platform?.className ?? ''}`}><Icon size={16}/></span>
            <span className="music-library-copy"><strong>{item.title}</strong><small>{displayProvider(item.provider)} · {new Intl.DateTimeFormat('vi-VN', { day: '2-digit', month: 'short', year: 'numeric' }).format(item.addedAt)}</small></span>
            <button className="music-library-play" onClick={() => playSaved(item)} aria-label={`Load ${item.title}`} title="Load into embed player"><Plus size={15}/></button>
            <a className="music-library-open" href={item.url} target="_blank" rel="noreferrer" aria-label={`Open ${item.title} on original platform`}><ExternalLink size={14}/></a>
            <button className="music-library-delete" onClick={() => removeSaved(item.id)} aria-label={`Remove ${item.title}`} title="Remove"><Trash2 size={14}/></button>
          </motion.article>
        })}</div> : <div className="music-library-empty-editorial"><Bookmark size={17}/><span>Your saved links will live here.</span></div>}
      </AnimatePresence>
    </section>

    <footer className="music-footnote music-editorial-footnote"><span><Headphones size={13}/> LOCAL-FIRST LISTENING</span><span><Bookmark size={13}/> {storage.favourites.length} SAVED LINKS</span><span>THIRD-PARTY PLAYBACK STAYS ON ITS PLATFORM</span></footer>
  </div>
}

export default MusicPage
