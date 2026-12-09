# Pavel & Sid’s Briscola Club

[Play the club edition](https://briscola-6o8i.onrender.com)

A private Italian card club for two old rivals. American suits, authentic 40-card Briscola rules, familiar voices and a deliberately unhurried table.

## The club edition

- React, Vite and Motion; responsive felt table, custom card faces, warm self-hosted typography and Evening / Golden Hour ambience.
- Solo as Pavel or Sid against a public-information-only computer opponent. Saved hands resume in the same browser; match records remain under the existing storage key.
- Live two-player rooms with invite links, chat, optional WebRTC voice, reconnectable seats and server-authoritative play. Opponent cards and draw order never leave the server.
- All original photos and voice lines preserved. The Legends collection adds five discoveries: espresso, founding members, a three-trick streak, a low-trump heist and a 60–60 draw. Celebrations no longer block your next move.
- Optional point labels and Buddy’s coaching, keyboard 1/2/3, focus-managed dialogs and reduced-motion support. The sound toggle covers both effects and recorded celebration voices; call mute is separate.

## Run

Node 22.12+ (tested on Node 24).

```sh
npm ci
npm run build
npm start
```

Open `http://localhost:4174`. For development use `npm run dev:full` and the Vite URL. To play together, choose different names and the same room code. A seat can be reclaimed in the same browser tab/session, even when a stale connection has not closed yet; a different session cannot take it over. Use a fresh room if changing devices.

Render builds from main using `npm ci && npm run build`.

### Persistence and voice

Solo games, settings, discoveries and solo records use browser storage. Multiplayer rooms survive client reconnects while the server process remains alive; a server restart creates fresh rooms. Multiplayer records are written atomically to `data/head-to-head-records.json`, or `BRISCOLA_RECORDS_FILE`. **A persistent disk is required for server-side records to survive Render redeploys; the existing free Render service has ephemeral disk.** The rebuild keeps the previous record file format.

Microphones require HTTPS or localhost. Voice uses WebRTC and public STUN servers, as before; no TURN relay is configured. It works on compatible networks but can fail on restrictive NAT/firewalls. Hang up stops microphone tracks, and leaving the room ends the call. Voice was checked with two real Chrome peer connections and synthetic microphone input; remote-network audio is not guaranteed by that test.

## Verification

```sh
npm test
```

The suite builds the app and starts an isolated test server with temporary records. Tests cover 1,000 completed engine games, card/point conservation, fair AI inputs, complete browser games, small and landscape phone layouts, saved-game recovery, muted Easter eggs, multiplayer card privacy, duplicate packets, restart timers, reconnects, chat, voice handshake/mute/cleanup and record accounting.

Playwright uses installed Chrome on macOS when present. Otherwise first run `npx playwright install chromium`. Screenshots are saved under `test-results/`.

Individual checks (browser/socket tests expect a running server at port 4196, or `BRISCOLA_URL`):

```sh
npm run test:logic
npm run test:ui
npm run test:multiplayer
```

## House rules

Ranks: A, 2, 3, 4, 5, 6, 7, J, Q, K. Strength: A > 3 > K > Q > J > 7 > 6 > 5 > 4 > 2. Points: A=11, 3=10, K=4, Q=3, J=2; all others zero. Any trump beats a non-trump; otherwise the higher card in the led suit wins. There is no requirement to follow suit. The trick winner draws first and leads next. The exposed trump is the last card drawn. The 20 tricks contain exactly 120 points; 60–60 is a draw.

Personal assets remain in `public/`. Self-hosted DM Sans and DM Serif Display are under the SIL Open Font License; license texts are in `public/fonts/`.
