(() => {
  const STORAGE_KEY = 'daymark.ytm.nowPlaying.v1'
  let lastFingerprint = ''
  let lastWriteAt = 0
  let observedPlayerBar = null
  let playerObserver = null

  const clean = (value) => (value || '').replace(/\s+/g, ' ').trim()

  function firstText(selectors, root = document) {
    for (const selector of selectors) {
      const node = root.querySelector(selector)
      const value = clean(node?.textContent)
      if (value) return value
    }
    return ''
  }

  function parseTime(value) {
    const parts = String(value || '').trim().split(':').map(Number)
    if (!parts.length || parts.some((part) => !Number.isFinite(part))) return 0
    return parts.reduce((total, part) => total * 60 + part, 0) * 1000
  }

  function parseProgress(playerBar) {
    const timeNode = playerBar?.querySelector('.time-info, #time-info')
    const text = clean(timeNode?.textContent)
    const match = text.match(/(\d{1,2}:\d{2}(?::\d{2})?)\s*\/\s*(\d{1,2}:\d{2}(?::\d{2})?)/)
    if (!match) return { progressMs: 0, durationMs: 0 }
    return { progressMs: parseTime(match[1]), durationMs: parseTime(match[2]) }
  }

  function extractSnapshot() {
    const playerBar = document.querySelector('ytmusic-player-bar')
    const mediaMetadata = navigator.mediaSession?.metadata
    const title = clean(mediaMetadata?.title) || firstText([
      'ytmusic-player-bar .title',
      'ytmusic-player-bar [aria-label="Song title"]',
      'ytmusic-player-bar .content-info-wrapper .title'
    ], playerBar || document)

    if (!title) return null

    const artistFromLinks = Array.from(playerBar?.querySelectorAll('.byline a, .subtitle a, .complex-string a') || [])
      .map((link) => clean(link.textContent))
      .filter(Boolean)
    const artist = clean(mediaMetadata?.artist) || artistFromLinks.join(', ') || firstText([
      'ytmusic-player-bar .byline',
      'ytmusic-player-bar .subtitle'
    ], playerBar || document) || 'YouTube Music'
    const album = clean(mediaMetadata?.album) || ''

    const mediaArtwork = Array.from(mediaMetadata?.artwork || [])
      .sort((a, b) => (parseInt(b.sizes?.split('x')[0] || '0', 10) || 0) - (parseInt(a.sizes?.split('x')[0] || '0', 10) || 0))[0]?.src
    const imageNode = playerBar?.querySelector('img.image, .thumbnail-image img, img')
    const imageUrl = mediaArtwork || imageNode?.currentSrc || imageNode?.src || ''

    const toggle = playerBar?.querySelector('#play-pause-button, .play-pause-button')
    const toggleLabel = `${toggle?.getAttribute('aria-label') || ''} ${toggle?.getAttribute('title') || ''}`.toLowerCase()
    const sessionState = navigator.mediaSession?.playbackState
    let state = 'idle'
    if (sessionState === 'playing' || /pause/.test(toggleLabel)) state = 'playing'
    else if (sessionState === 'paused' || /play/.test(toggleLabel)) state = 'paused'

    const { progressMs, durationMs } = parseProgress(playerBar)
    let songUrl = ''
    try {
      const pageUrl = new URL(window.location.href)
      if (pageUrl.searchParams.get('v')) songUrl = `https://music.youtube.com/watch?v=${encodeURIComponent(pageUrl.searchParams.get('v'))}`
    } catch { /* use fallback below */ }
    if (!songUrl) {
      const titleLink = playerBar?.querySelector('.title a[href], a.yt-simple-endpoint[href*="watch?v="]')
      if (titleLink?.href) songUrl = titleLink.href
    }
    if (!songUrl) songUrl = 'https://music.youtube.com/'

    return {
      title,
      artist,
      album,
      imageUrl,
      songUrl,
      progressMs,
      durationMs,
      state,
      updatedAt: Date.now()
    }
  }

  async function publish() {
    const snapshot = extractSnapshot()
    if (!snapshot) return

    const fingerprint = [snapshot.title, snapshot.artist, snapshot.imageUrl, snapshot.state].join('|')
    const now = Date.now()
    if (fingerprint === lastFingerprint && now - lastWriteAt < 1800) return
    lastFingerprint = fingerprint
    lastWriteAt = now

    try {
      await chrome.storage.local.set({ [STORAGE_KEY]: snapshot })
    } catch (error) {
      console.warn('[Daymark YT Music Bridge] Could not save local playback metadata.', error)
    }
  }

  function observePlayerBar() {
    const playerBar = document.querySelector('ytmusic-player-bar')
    if (!playerBar || playerBar === observedPlayerBar) return

    playerObserver?.disconnect()
    observedPlayerBar = playerBar
    playerObserver = new MutationObserver(() => publish())
    playerObserver.observe(playerBar, { subtree: true, childList: true, attributes: true, characterData: true })
    publish()
  }

  // YouTube Music is a single-page app. The player may mount after document_idle
  // or be replaced during client-side navigation, so keep its observer attached.
  window.addEventListener('yt-navigate-finish', () => {
    observePlayerBar()
    publish()
  })

  observePlayerBar()
  publish()
  window.setInterval(() => {
    observePlayerBar()
    publish()
  }, 2000)
})();
