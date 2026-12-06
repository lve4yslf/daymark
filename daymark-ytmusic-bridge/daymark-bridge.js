(() => {
  const STORAGE_KEY = 'daymark.ytm.nowPlaying.v1'
  const UPDATE_EVENT = 'daymark-ytm-update'
  const REQUEST_EVENT = 'daymark-ytm-request'
  const READY_EVENT = 'daymark-ytm-bridge-ready'

  function emitSnapshot(snapshot) {
    window.dispatchEvent(new CustomEvent(UPDATE_EVENT, { detail: snapshot || null }))
  }

  async function readSnapshot() {
    try {
      const result = await chrome.storage.local.get(STORAGE_KEY)
      emitSnapshot(result[STORAGE_KEY] || null)
    } catch {
      emitSnapshot(null)
    }
  }

  window.addEventListener(REQUEST_EVENT, readSnapshot)
  chrome.storage.onChanged.addListener((changes, areaName) => {
    if (areaName !== 'local' || !changes[STORAGE_KEY]) return
    emitSnapshot(changes[STORAGE_KEY].newValue || null)
  })

  window.dispatchEvent(new Event(READY_EVENT))
  readSnapshot()
})();
