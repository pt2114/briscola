# Pavel & Sid’s Briscola Club

[Play the club edition](https://briscola-6o8i.onrender.com)

A storybook card adventure for two old rivals. American suits, authentic 40-card Briscola rules, familiar voices and a deliberately unhurried table.

## Briscola Adventures — December 22

An original cartoon-adventure world, inspired by the warmth of console adventures without borrowing their characters or assets. Pavel’s sunny El Diablo island and Sid’s snowy Mr. Freeze island meet at one shared table. Custom SVG portraits echo Pavel’s Ace-of-Spades hat and Sid’s red winter hat and glasses. New illustrated lobby, painted Three.js table with toon-shaded props, outlined classic black/red cards, shield backs, coin-score HUD and brief trick-point pickups.

All 18 existing discoveries, original full-screen photos and voice recordings, storage keys, game rules and the one-tap shared-table flow are preserved. The artwork is local, code-native SVG/canvas; no external asset requests or extra dependencies. Decorative motion respects reduced motion. The actual WebGL scene still sleeps when settled. Both light settings and the playable HTML fallback receive the new style.

## The club edition

- HTML/React controls with a real **Three.js** table: bevelled card meshes, bespoke canvas-textured faces and backs, shadows, textured felt, brass rail, an espresso cup and club chips. Card identity persists through hand → table → collection; hovering lifts and tilts the physical card. Vite loads the renderer separately after entering a game.
- Solo as Pavel or Sid against a public-information-only computer opponent. Saved hands resume in the same browser; match records remain under the existing storage key.
- One shared Pavel & Sid table with optional game links, chat, optional WebRTC voice, reconnectable seats and server-authoritative play. Opponent cards and draw order never leave the server.
- All original photos and voice lines preserved. The Legends collection adds six discoveries: lucky club chips (seven taps), espresso, founding members, a three-trick streak, a low-trump heist and a 60–60 draw. Photo legends return as full-screen visual moments with the original voice clips. Tap anywhere or press Escape to return immediately; otherwise they fade after 4.5 seconds. Non-photo discoveries remain compact.
- Larger high-contrast rank/suit indices and optional point labels and Buddy’s coaching, keyboard 1/2/3, focus-managed dialogs and reduced-motion support. The sound toggle covers both effects and recorded celebration voices; call mute is separate.

## Why Three.js

Pavel requested the specific advice from Lenny’s Podcast. In [Simon Willison’s November 29, 2026 episode](https://www.lennysnewsletter.com/p/coding-is-solvednow-what-do-we-do), [at 22:38](https://youtu.be/izuAcwXLDso?t=1358), Simon recommends: “Use HTML and Three.js to build a mobile-friendly game that X.” His reasons: agents know the established library well, browser delivery needs no installation, and explicitly asking for mobile support matters.

This follows that architecture without replacing the tested Briscola engine or live-room protocol. Native HTML buttons retain touch, keyboard and screen-reader access; they anchor the 3D meshes, avoiding a separate drifting set of canvas hit targets. If WebGL or the renderer import fails, the same controls remain a complete 2D game. Context loss temporarily reveals the HTML cards and restoration rebuilds the graphics. Reduced motion skips interpolation; render loops sleep when settled or backgrounded, pixel ratio is capped, and GPU resources are disposed on leaving the table. Both lighting settings apply to the actual scene. Existing storage keys, photos, voices and rules are unchanged.

## Run

Node 22.12+ (tested on Node 24).

```sh
npm ci
npm run build
npm start
```

Open `http://localhost:4174`. For development use `npm run dev:full` and the Vite URL. To play together, choose Pavel or Sid and tap **Play together**. No room names or codes; both buttons lead to the same table. Your browser remembers your name. The same browser keeps its seat across tabs and restarts. On another device, an offline seat can be reclaimed by name; a live seat requires explicitly choosing **Use this device instead**, which disconnects the previous device and preserves the hand. This personal table uses name selection, not authenticated accounts.

Render builds from main using `npm ci && npm run build`.

### Persistence and voice

Solo games, settings, discoveries and solo records use browser storage. Multiplayer rooms survive client reconnects while the server process remains alive; a server restart creates fresh rooms. Multiplayer records are written atomically to `data/head-to-head-records.json`, or `BRISCOLA_RECORDS_FILE`. **A persistent disk is required for server-side records to survive Render redeploys; the existing free Render service has ephemeral disk.** The rebuild keeps the previous record file format.

Microphones require HTTPS or localhost. Voice uses WebRTC and public STUN servers, as before; no TURN relay is configured. It works on compatible networks but can fail on restrictive NAT/firewalls. Hang up stops microphone tracks, and leaving the room ends the call. Voice was checked with two real Chrome peer connections and synthetic microphone input; remote-network audio is not guaranteed by that test.

## Verification

```sh
npm test
```

The Three.js checks exercise actual WebGL draw calls, idle render-loop sleep, card hover, touch/keyboard input, lighting/point settings, both tabletop rituals, context loss/restoration, leaving/reentry, reduced motion and no-WebGL fallback.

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

## Phone-first edition (December 22)

Pavel and Sid play only on phones. Portrait play prioritizes large non-overlapping cards, a compact score strip and a single 44px-minimum touch toolbar. Chat and voice remain direct actions; More opens legends, last-trick information, rules and the guarded redeal. The espresso and lucky-chip rituals remain beside your hand. The shared-table entry is above the fold, with the illustrated world below it.

Dynamic viewport sizing and safe-area padding accommodate browser chrome/home indicators. Modal sheets follow VisualViewport while typing, without disabling pinch zoom. The no-WebGL HTML game uses the same geometry. Full-screen photo/audio celebrations, classic black/red suits, saved state and the multiplayer protocol are unchanged.

`tests/phone-first.mjs` exercises six touch layouts (320–430px portrait, landscape and fallback), minimum target dimensions/unobstructed taps, rotation, simulated safe areas, menu/redeal preservation and actual card play. Multiplayer UI checks now use two phone-sized touch contexts, including 320px with an active voice call and a reduced chat viewport. These are browser-emulation checks, not a claim of physical iPhone/Safari testing.

## Best-of-three and personal reactions (December 22)

Solo and online games are first to **two game wins**. Two lights under each name track match wins separately from current-game points. Ties replay the same numbered game. Opening seats alternate; a deliberate mid-game redeal keeps earned wins. Next game continues the series; New match resets it after a champion is crowned. Series metadata follows normal solo saves and live-room reconnects; settlement and next-game taps are idempotent. Existing server-restart persistence limits still apply.

Tap your own character, or More → Your reactions, for four original personal voice clips. Both online players receive the reaction, each respecting their table-sound setting. A shared four-second cooldown covers voice reactions and Stacked. Manual reactions do not unlock discoveries or replace full-screen Easter eggs. If a phone blocks a fresh media element, playback falls back to the AudioContext unlocked when entering the table; mute/dismiss also cancel buffered playback.

Both modes use the same shuffled 40-card deck, with no favorable dealing, mid-game swapping or target win rate. The active AI always chooses its highest-ranked public-information move, without looking at the opponent's cards or upcoming stock. Deliberate second-choice mistakes were removed at Pavel's request. This is a fixed heuristic opponent, not a claim of perfect play. Unused legacy full-information search code was removed.

Added checks cover 2–0/2–1 series, tie replay, repeated settlement, inter-round reload, match records, next-game duplication, reaction identity/cooldown/mute, original audio calls, and 1,000 AI positions with hidden-card substitutions. Phone tests remain emulated Chromium, not physical Safari validation.
