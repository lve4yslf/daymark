# Daymark — Phase 05: YouTube Music Now Playing (Vercel-ready)

Daymark is a local-first personal dashboard built with React, TypeScript and Vite.

## Included phases
- Phase 01: Foundation, navigation, visual system and dashboard overview.
- Phase 02: Stopwatch, countdown timer, laps, session history and time statistics.
- Phase 03: Graduation dashboard, configurable exam countdown, study checklist and important milestones.
- Phase 04: Reading Room with RSS feeds, categories, search, bookmarks and custom feed management.
- Phase 05: Listening Room with Spotify, SoundCloud, YouTube and YouTube Music link parsing, supported embeds and a local favourites library.
- Phase 05 refinement: YouTube Music Now Playing on Home through a local Chromium browser extension. The extension supports the production Vercel origin and local development origins.

## Run locally

```powershell
npm install
npm run dev
```

Open `http://127.0.0.1:5173/`.

## Automatic YouTube Music Now Playing

YouTube Music does not provide a public official API for a third-party website to read the live player state. Daymark uses a small browser extension as a local bridge: one content script reads the visible player metadata in the YouTube Music tab, and another content script relays the latest snapshot to the Daymark tab through the extension's local storage and DOM events. No Google OAuth, YouTube password, cookie access, cloud database or Vercel API route is used by this feature.

### Supported Daymark origins

The included extension version `1.1.0` is configured for:

- Production: `https://daymark-love-7ad9.vercel.app/*`
- Local development: `http://127.0.0.1:5173/*`
- Local development alias: `http://localhost:5173/*`
- Player source: `https://music.youtube.com/*`

The production domain is explicitly listed in both `host_permissions` and the Daymark bridge's `content_scripts.matches`. Chrome uses content-script match patterns to decide which pages receive a content script; adding only the Vercel URL in application code would not be enough. See the [Chrome content scripts manifest reference](https://developer.chrome.com/docs/extensions/reference/manifest/content-scripts) and [permissions reference](https://developer.chrome.com/docs/extensions/develop/concepts/declare-permissions).

### One-time setup in Chrome / Chromium

1. Extract the complete Daymark project to a folder that will stay on your computer.
2. Open `chrome://extensions/` in the same browser profile used for both Daymark and YouTube Music.
3. Enable **Developer mode**.
4. Select **Load unpacked** and choose the `daymark-ytmusic-bridge` folder (the folder containing `manifest.json`).
5. Open the extension's **Details** page and verify that site access is allowed for `daymark-love-7ad9.vercel.app` and `music.youtube.com`. For local development, also allow `127.0.0.1` / `localhost`.
6. Open `https://daymark-love-7ad9.vercel.app/` in Chrome and refresh the page after installing or reloading the extension.
7. Open `https://music.youtube.com/` in another tab in the same Chrome profile and start a track.
8. Return to Daymark Home. The title, artist, album when available, cover image, playback status and progress should appear in **Now playing**.

### Updating from an earlier Daymark bridge

The previous extension version only matched localhost. To update it:

1. Replace the project files with this version, keeping the `daymark-ytmusic-bridge` folder together.
2. Go to `chrome://extensions/`.
3. Find **Daymark · YouTube Music Bridge** and press its **Reload** button. If it was loaded from another folder, use **Load unpacked** to select this version's `daymark-ytmusic-bridge` folder, then disable/remove the old duplicate after confirming the new one works.
4. Accept/enable the newly requested Vercel site access if Chrome asks, and verify the extension's **Site access** settings.
5. Refresh both the Vercel Daymark tab and the YouTube Music tab.

### How data moves

- `ytm-content.js` runs only on `music.youtube.com` and extracts the visible current player information.
- The extractor saves the latest snapshot in the extension's `chrome.storage.local` area on this browser profile.
- `daymark-bridge.js` runs only on the exact Daymark origins listed above. It reads the extension-local snapshot and sends it to the page's React hook.
- Home and the Music page listen for the bridge and show the latest track.
- The data remains local to the browser profile. It does not sync to Vercel or to another device/browser profile.

### Requirements and limitations

- Use a desktop Chromium browser (such as Chrome or Edge) that supports unpacked Manifest V3 extensions.
- Install/enable the extension in the same browser profile as the Daymark and YouTube Music tabs.
- Keep the YouTube Music tab open for live updates. If it closes, Daymark keeps the previous snapshot and labels it as the last detected track once it becomes stale.
- The extension reads player metadata, not audio. Playback and audio controls remain on YouTube Music.
- This feature does not depend on Daymark running on localhost. The production Vercel origin is explicitly supported.
- If the Vercel project is moved to a different custom domain or a different production hostname, add that exact origin to both `host_permissions` and the Daymark bridge's `content_scripts.matches` in `daymark-ytmusic-bridge/manifest.json`, then reload the extension in Chrome.
- Preview deployment URLs are not automatically allowed. Only the production domain above and the listed local origins are included, intentionally limiting the extension's site access.

## Music Hub

- YouTube Music is the primary automatic Now Playing source.
- Spotify, SoundCloud, YouTube and YouTube Music remain available as platform links and optional embedded players.
- You can still load a specific HTTPS track or playlist link manually and save it to the local Listening Library.
- Playback controls remain hosted by the original platform; Daymark does not download or stream the audio.

## News data and privacy

- Feed preferences and saved article links are stored locally under `daymark.news.v1`.
- Default feeds include VnExpress, Tuoi Tre and Thanh Nien RSS endpoints.
- Custom public RSS/Atom feeds can be added in the Reading Room.
- RSS retrieval uses the third-party rss2json service as a browser CORS bridge. Feed URLs and requests are therefore sent to that service; its availability and rate limits are outside Daymark's control.
- Article content remains the property of its publisher. Daymark displays feed summaries and opens the original article on the publisher's website.
- If a feed is unavailable, the Reading Room reports the source error rather than inventing articles.

## Data compatibility

Graduation data remains under `daymark.graduation.v1`; Timekeeper data remains under its existing storage key. News uses its own storage key; manual Music favourites use `daymark.music.v1`; YouTube Music's latest player snapshot uses the extension's separate `daymark.ytm.nowPlaying.v1` key. The modules do not overwrite one another.

## Checks

```powershell
npm run typecheck
npm run build
```

The ZIP contains the cumulative project for Phases 01–05.
