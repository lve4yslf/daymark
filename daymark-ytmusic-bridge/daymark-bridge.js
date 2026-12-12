(() => {
  const STORAGE_KEY = 'daymark.ytm.nowPlaying.v1'
  const UPDATE_EVENT = 'daymark-ytm-update'
  const REQUEST_EVENT = 'daymark-ytm-request'
  const READY_EVENT = 'daymark-ytm-bridge-ready'
  let readySent = false

  function emitSnapshot(snapshot) {
    window.dispatchEvent(new CustomEvent(UPDATE_EVENT, { detail: snapshot || null }))
  }

  function emitReady() {
    if (readySent) return
    readySent = true
    window.dispatchEvent(new Event(READY_EVENT))
  }

  async function readSnapshot() {
    try {
      const result = await chrome.storage.local.get(STORAGE_KEY)
      emitSnapshot(result[STORAGE_KEY] || null)
    } catch (error) {
      // The bridge is still injected; an empty snapshot is more useful to the UI
      // than leaving it indefinitely in the "extension not detected" state.
      console.warn('[Daymark YT Music Bridge] Could not read the local playback snapshot.', error)
      emitSnapshot(null)
    } finally {
      emitReady()
    }
  }

  window.addEventListener(REQUEST_EVENT, readSnapshot)
  chrome.storage.onChanged.addListener((changes, areaName) => {
    if (areaName !== 'local' || !changes[STORAGE_KEY]) return
    emitSnapshot(changes[STORAGE_KEY].newValue || null)
  })

  // Read once on injection; the web app also requests snapshots periodically.
  void readSnapshot()
})()
