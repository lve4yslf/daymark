# Daymark — LIQUID / STILL redesign

Daymark is a local-first personal dashboard built with React, TypeScript and Vite.

## Included phases
- Phase 01: Foundation, navigation, visual system and dashboard overview.
- Phase 02: Stopwatch, countdown timer, laps, session history and time statistics.
- Phase 03: Graduation dashboard, configurable exam countdown, study checklist and important milestones.
- Phase 04: Reading Room with RSS feeds, categories, search, bookmarks and custom feed management.
- Phase 05: Listening Room with Spotify, SoundCloud, YouTube and YouTube Music link parsing, supported embeds and a local favourites library.
- Phase 05 refinement: YouTube Music Now Playing on Home through a small, local-only Chromium browser extension.
- LIQUID / STILL: Hybrid editorial redesign with a three-colour palette, a quieter navigation rail, and a real-metadata-first listening surface.
- Editorial pass 02: Minimal Home with live date/time, exam countdown, RSS briefing based on selected topics, and a glass-liquid Now Playing surface. News, Graduation and Timekeeper layouts are also refined without changing their local data keys or core workflows.
- Timekeeper Focus Mode: Native fullscreen timer view with compact live clock, YouTube Music Now Playing and Graduation countdown tabs; supports stopwatch, countdown presets/custom duration, laps, pause/resume and session saving.

## Run Daymark

```powershell
npm install
npm run dev
```

Open `http://127.0.0.1:5173/`. The Vite server is pinned to this address for the local development origin supported by the companion extension.

## Enable automatic YouTube Music Now Playing

YouTube Music does not provide a public official API for a third-party website to read its live playback state. Daymark therefore includes a companion browser extension that reads the visible player metadata from the YouTube Music tab and relays it locally to the Daymark tab. The extension does not sign in to Google, read account credentials/cookies, or use a cloud database.

### One-time setup in Chrome / Chromium browsers

1. Extract the complete Daymark ZIP.
2. Open `chrome://extensions/` in the same browser profile that you use for Daymark and YouTube Music.
3. Turn on **Developer mode**.
4. Select **Load unpacked**.
5. Choose the `daymark-ytmusic-bridge` folder inside the extracted `daymark` project folder (the folder containing `manifest.json`).
6. For local development, open `http://127.0.0.1:5173/`. For the deployed site, open `https://daymark-love-7ad9.vercel.app/`.
7. Open `https://music.youtube.com/` in another tab in the same Chrome profile and start playing a track.
8. Return to Daymark Home or Music. The track title, artist, album when available, cover image, playback status and progress should appear automatically. Refresh both tabs once if the bridge was installed while they were already open.

### What the extension reads and stores

- Runs on `https://music.youtube.com/*`, the local Daymark development origins, and `https://daymark-love-7ad9.vercel.app/*`. Other Vercel preview domains are not automatically permitted.
- Reads the current player title, artist/byline, album when available, cover image, current position, duration and play/pause state.
- Stores the latest snapshot in the browser extension's `chrome.storage.local` area on this device.
- Passes the snapshot between the two tabs through the extension content scripts. There is no Daymark cloud service, Supabase account, Google OAuth or external request in this bridge.
- Does not read YouTube login credentials, cookies, account history, general browsing history or other sites.

The YouTube Music web interface can change its internal page structure. If Google changes the player markup or media metadata behavior, the extractor may need an update. The YouTube Music tab must remain open for live updates; if it is closed, Home keeps the last detected track and labels it as a previous/last track once the snapshot becomes stale.

## LIQUID / STILL interface

- Home is reduced to four essentials: local date/time, a latest-news briefing based on selected topics, the configured exam countdown, and the Now Playing surface. No task metrics, pinboard or decorative destination cards are shown on Home.
- Home and Music use the same dark glass-liquid player treatment, with restrained blur, translucent edges, and the detected YouTube Music cover as a soft ambient layer. The track artwork remains real; the interface does not fabricate album art or imitate audio controls that the bridge does not expose.
- The visual system uses Deep Ink, Porcelain and Mineral Lime with dark glass navigation and selected light glass surfaces.

## Music Hub

- YouTube Music is the primary automatic Now Playing source.
- Spotify, SoundCloud, YouTube and YouTube Music remain available as platform links and optional embedded players.
- You can still load a specific HTTPS track or playlist link manually and save it to the local Listening Library.
- Playback controls remain hosted by the original platform; Daymark does not download or stream the audio.

## News data and privacy

- Feed preferences, selected Home topics and saved article links are stored locally under `daymark.news.v1`.
- The latest feed snapshot is cached locally under `daymark.news.cache.v1` so Home can show fresh headlines without remounting the News page.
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

## Timekeeper Focus Mode

- Use the **Focus Mode** button in Timekeeper to open a distraction-reduced fullscreen timer. Press **Esc** or use the exit control to return.
- The compact context strip shows the current local time, detected YouTube Music track/status and the configured Graduation exam countdown. The Music and Exam items open their respective Daymark modules.
- Stopwatch and countdown controls remain available in Focus Mode, including pause/resume, finish/save, reset, lap recording, preset durations and custom countdown duration.
- Focus Mode reads the existing Graduation and YouTube Music state; it does not introduce new storage keys or duplicate user data.
