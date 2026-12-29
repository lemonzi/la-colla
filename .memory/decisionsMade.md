# Decisions Made — La Colla

## 2026-12-27 — Pure Serverless 2-Step QR WebRTC Handshake
- **Decision**: Use a star-topology WebRTC DataChannel mesh (`CollaNetwork`) paired via Offer QR -> Answer QR scan-back, with custom compact `LC1:` SDP encoding (`sdp-codec.js`).
- **Why**: Zero backend, zero accounts, zero cloud costs, works over GitHub Pages HTTPS or even offline local Wi-Fi/hotspot. Raw SDPs (~2 KB) produce overly dense QRs; compacting `ufrag`, `pwd`, base64url 32-byte SHA-256 DTLS fingerprint, and prioritized UDP candidates keeps QRs at ~220–275 chars.
- **Fallbacks**: Bundled `jsQR` alongside native `BarcodeDetector` (for iOS Safari), QR photo upload, collapsible raw-code `<details>` drawer, 2-tab `BroadcastChannel` demo, and Solo + Bot Colla instant play.

## 2026-12-27 — Catalan Modernisme Craft & Zero External CDNs
- **Decision**: Bundle `qrcode` and `jsqr` locally via `esbuild` into `public/vendor/qr-lib.js` (153 KB), use zero-emoji custom inline SVGs (`sprites.js`), procedural Web Audio (`audio.js`), and native `<dialog>`, `<input type="range">`, and `<input type="checkbox" switch>` per Modern Web Guidance.
- **Why**: Eliminates cross-platform emoji drift, guarantees 100% offline PWA reliability, and keeps the standalone single-file HTML bundle under 300 KB.

## 2026-12-27 — Service Worker Asset Navigation Guard
- **Decision**: Guard `sw.js` `event.request.mode === 'navigate'` fallback so static asset requests bypass `./index.html`, and use network-first with offline fallback for HTML/JS/CSS (`la-colla-v5`).
- **Why**: Ensures GitHub Pages updates appear on first reload on real phones while keeping 100% offline playability.

## 2026-12-27 — 1-Scan QR URL Default (PeerJS EU) + Fixed 2-Way Offline QR Fallback
- **Decision**: Make **1-scan short URL QR** (`https://lemonzi.github.io/la-colla/#r=<ROOM>`, ~48 chars) via bundled offline `peerjs` (`0.peerjs.com` EU) the default host mode, rendered inline right in the lobby so 2–6 friends scan the exact same QR with their native phone camera and connect directly over WebRTC P2P with zero second scan.
- **2-Way Offline QR Fixes**: Fixed STUN cutoff in `waitForIceGathering` (wait 450ms *after* `srflx` arrives or 3.2s max instead of 900ms after 2ms `.local` host), fixed IPv6 `raddr :: rport 0`, preserved up to 6 candidates, added `replacePlayerId` to eliminate ghost duplicate guests on `HELLO` re-keying, and kept full `#j=LC1:...` direct-URL offline mode under "Sense internet (QR doble)".

## 2026-12-27 — Barcelona La Mercè Risograph Poster Redesign
- **Decision**: Pivot completely from dark-purple card stacks to a sunlit light-paper **Catalan Risograph Poster** aesthetic (`#F3E9D4` dotted cotton paper, `#FFFBF2` cards, `2.5px` `#16121A` borders, hard offset print shadows, vermilion `#E03A2B`, cobalt `#1957A6`, saffron `#F5B700`, pine `#197A54`), hide the `#stage-card` Castell banner until active gameplay starts (`screen === 'game'`), unify the Host Lobby into a single perforated **Festa Major Ticket Card** (`.ticket-card`), redraw personas as chunky vinyl stickers (`sprites.js`), and style `<input type="checkbox" switch>` as a crisp cross-browser tactile riso pill toggle.
- **Why**: Dark purple + glowing gold borders + 4 nested boxes on mobile felt generic and crowded. Warm risograph print styling gives unmistakable Catalan indie party-game personality, fits the entire Lobby Ticket cleanly above the fold on `390x844`, and guarantees high contrast in bright bars or sunlit terraces.

## 2026-12-27 — Native PWA Installability & Persona/Minigame Separation
- **Decision**: Ship dedicated supersampled raster PNG icons (`192×192`, `512×512` separated into `purpose: "any"` and `purpose: "maskable"`, plus `180×180` `apple-touch-icon.png`), wire `beforeinstallprompt` + iOS install modal, and separate playable personas (`Gegant`, `Graller`) from minigame names/icons (*Caganer*, *Caga Tió*, *Coartada*, *Rauxa*) with automatic `localStorage` migration.
- **Why**: Chrome/Android WebAPK installability requires explicit raster 192/512 PNG icons with separate `any` and `maskable` purposes (SVG-only fails install criteria), and sharing names between playable characters and minigames creates thematic confusion.

## 2026-12-27 — 100% Serverless 16:9 Living-Room Mode TV (`tv.html`)
- **Decision**: Build a dedicated 16:9 TV board (`public/tv.html` + `tv.css` + `js/tv-app.js`) backed by a strict zero-spoiler `buildTvView(state)` projection and three serverless sync transports: W3C Presentation API (`PresentationRequest` for Chromecast/HDMI projection without a paid Cast App ID), `BroadcastChannel` (local Cast-tab sync), and PeerJS WebRTC (`metadata: { isTv: true }` for spectator TVs + Jackbox TV-Host mode where the first phone becomes `isController`).
- **Why**: Lets families play together on the living-room TV with zero backend and zero Cast Developer Console fees, while guaranteeing secret targets, private Coartada clues, Tió boards, and Hot-Seat choices never leak onto the shared screen.

## 2026-12-27 — Hybrid Direct WebRTC + Zero-Dependency MQTT-WSS Relay (`mqtt-relay.js`)
- **Decision**: Pair direct PeerJS WebRTC DataChannels (with `peer.on('disconnected')` auto-reconnect and `clientId` metadata deduplication) with a zero-dependency ~180-line MQTT 3.1.1 over WSS relay (`public/js/mqtt-relay.js`) using dual public brokers (`broker.hivemq.com:8884/mqtt` + `broker.emqx.io:8084/mqtt`) and `_mid` deduplication. Host listens on both brokers and replies on whichever broker each peer arrived on; Guests/TVs connect to primary and auto-failover to backup in 2.4s while attempting WebRTC upgrade in parallel.
- **Why**: STUN-only WebRTC silently times out whenever phones are on 4G/5G CGNAT (Symmetric NAT), Guest Wi-Fi AP isolation, or home routers without NAT hairpinning + browser mDNS masking. Racing MQTT-WSS guarantees <1s connection reliability across every phone and Smart TV with zero backend servers or paid TURN credentials.

## 2026-12-27 — `v16` Visual Polish, Pre-Timer Briefings, Zero-Interrupt Slider & Catalan Content DB
- **Decision**:
  1. **Pre-timer `briefing` subPhase**: Timed modes (*Coartada* 65s, *Caga Tió!* 42s) always enter `subPhase: 'briefing'` with timers paused (`prepEndsAt/endsAt: null`) and a synchronized native `<dialog id="briefing-dialog">` showing numbered 1-2-3 steps until the Cap de Colla taps `"Comença el temps!"` (`ROUND_START_TIMER`).
  2. **Zero-interrupt mobile number picker**: Patch `#porro-pins-layer` and lock state in place (`activeGuessRenderKey`) during Caganer Guess so remote P2P updates never destroy `<input id="porro-dial-range">` mid-drag, paired with `touch-action: pan-x`, `52px` tall touch rail, `-5/-1/+1/+5` nudge buttons, and direct SVG semicircular dial pointer drag.
  3. **Precision Clipped Porró Gauge + Docked Stage HUD**: Replace thick-stroke overlapping yellow arcs with a true SVG annular sector (`<clipPath>`) and unbroken `#16121A` ink rim, dock the Stage HUD cleanly above the Barcelona panorama so nothing overlaps the moon or *garlandes*, and frame each game card with a mode-colored Risograph Poster Banner on crisp `#FFFBF2` paper.
  4. **Expanded Randomized Database & Streamlined Pacing**: Move prompts into `public/js/content-db.js` (20 spectrums, 8 Coartada cases, 20 Tió controls, 16 Rauxa dilemmas + randomized headlines) with non-repeating Fisher-Yates draw, remove *Pacte del Diable* and redundant 5th round, add configurable `caganerRounds` (`1–4`), randomize Round 1 clue-giver/hot-seat order, and hide Caganer pre-written hints behind an optional toggle button.
- **Why**: Direct playtest feedback highlighted visual clutter on the gauge/stage, interrupted slider drags on touchscreens, confusion when timed games started before reading instructions, and desire for deeper randomized Catalan content and tighter pacing.

## 2026-12-27 — `v17` & `v18` Editorial Polish & Illustrated Rules Pamphlet
- **Decision**:
  1. Replace the boxed `.howto-strip` / `JUGA` callout banner across all 4 game modes with a clean, borderless centered `<p class="game-lead">` subtitle (`text-wrap: balance` + delicate dashed hairline divider).
  2. Rebuild the `"Com s’hi juga"` native `<dialog id="rules-dialog">` as an illustrated Festa Major Risograph pamphlet: pinned saffron header banner (`"Festa Major · 2–6 amics"`), 3 icon objective pillars (*Castell 10/10*, *3 Barretines*, *1 sol QR*), 2-column numbered QR step cards without double bullets, 4 illustrated mode mini-cards with vinyl-sticker medallions & tags, thin scrollbar, and pinned `"Som-hi!"` footer.
  3. Rename the Home spice selector label from `"Rauxa"` to `"Nivell de rauxa"` with a right-aligned live tagline (`#spice-tagline`) updating in place on tap.
- **Why**: Eliminates boxed text clutter during active play, turns the rules sheet into a scannable mobile-first visual guide, and clarifies the spice tier selector on first impression.

## 2026-12-28 — `v20` Territorial/Thematic Packs & 4 New Catalan Popular Games
- **Decision**:
  1. **Segment "catalanitat" via 7 `PACKS`**: `barcelona`, `girona`, `banyoles`, `costa_brava`, `sobretaula`, `festa`, and `nadal` (`filterByPacks` + `filterBySpice` with safe fallbacks, synced via `allowedPacks` across Lobby, `HOST_CMD`, `buildPlayerView`, and `buildTvView`). Keep *castell*/*barretines* as a light unifying thread rather than over-saturating every prompt.
  2. **Add 4 new popular games** (total 8 in `MODE_ORDER`, defaulting to `['caganer', 'dites', 'bomba', 'qui_colla', 'preu_just']` for immediate variety): `dites` (bluffing Catalan proverbs/rare words), `bomba` (`briefing` + timed pass-the-bomb with qualitative `fuseState: calm|warm|panic`, never exposing exact `endsAt`), `qui_colla` (hyper-Catalan voting, never generic), and `preu_just` (numeric estimation reusing tactile slider/nudge controls). Intentionally omitted *L’Infiltrat* and *Paraula Prohibida* per user direction.
  3. **Strict TV zero-spoiler & schema tests**: `tests/game.test.mjs` enforces unique IDs, valid packs/spices, minimum counts per pack across all 8 datasets (328 items total), zero `v19` leftovers, zero unexpected non-Latin chars, and zero secret leaks in `buildTvView`.
- **Why**: Mixing Christmas, castellers, fuet, and Barcelona clichés in one undifferentiated pool felt repetitive; territorial packs centered on Barcelona, Girona, Banyoles, and Costa Brava plus classic popular-game formats dramatically expand replayability and cultural authenticity.

## 2026-12-28 — `v21` Dedicated Settings Dialog, Mandatory Visual QA & Natural Catalan Voice
- **Decision**:
  1. Move pack/mode/round/spice customization out of the tall inline Lobby chip stack into a dedicated `<dialog id="settings-dialog">` with geographic presets (*Tot*, *Girona · Banyoles · CB*, *Banyoles*, *Només BCN*), game presets (*Tots (8)*, *Els 4 nous*, *Clàssics (4)*, *Ràpida (5)*), `localStorage` persistence, and live `SET_CONFIG` sync — leaving a compact summary card in the Lobby so the Host Ticket fits comfortably on `390×844`.
  2. Always run live browser visual QA (`390×844` + `1280×720`) and a Catalan linguistic audit before finishing UI/content tasks.
  3. Keep natural spoken Catalan slang (*after*, *peli*, *DRIVE-THRU*, *crush*, *chill*, *offline*, *pija*, *hackejat*, *post-it*) rather than stiff purism, while fixing real grammatical/Castilian slips and typographic apostrophes (`’`).

## 2026-12-28 — `v23` Per-Mode Rounds, *La Coartada* Clarity, *Nadal* Balance & Hidden UI Version
- **Decision**:
  1. **Per-mode rounds (`normalizeModeRounds`)**: Every active mode supports `1–4` rounds in `#settings-dialog` (`.settings-rounds-bar` inside each active mode row), synced live via `SET_CONFIG` and persisted in `localStorage`. `buildRoundQueue(allowedModes, roundsConfig)` accepts either the new `modeRounds` map or a legacy integer `caganerRounds` for backward compatibility.
  2. ***La Coartada* clarity over false secrecy**: Rename from `"Coartada de Festa Major"` to `"La Coartada"` since scenarios cover all packs. Display the shared scenario (`QUÈ HA PASSAT?` + `kase.headline` + `kase.brief`) already during `subPhase: 'briefing'` on phones and TV while keeping `myClues: []` hidden until `prep`. Frame the 2 per-phone items as `"DETALL 01"` / `"DETALL 02"` to **share aloud** and unify into one story — eliminating the contradictory `"pistes secretes — no ensenyeu la pantalla"` copy.
  3. **Balanced *Nadal* pack (64 items)**: Ensure `pack: 'nadal'` blends the full Catalan winter festive cycle (*Tió*, *Nadal*, *escudella i carn d’olla*, *canelons / Sant Esteve*, *Cap d’Any*, *Els Pastorets*, *Reis / Tortell*, *neules i torrons*, *pessebre*, *amic invisible*) across all 8 game modes.
  4. **Hidden numeric version in UI**: Remove visible `vNN` labels from Home and Mode TV chrome and emit `console.info('[LA COLLA] vNN')` / `console.info('[LA COLLA] vNN · Mode TV')` instead for debugging, while retaining `CACHE_NAME` (`la-colla-vNN`) and `?v=NN` query params for GitHub Pages cache-busting.
- **Why**: Players expected rounds control for every mode, were confused by `"Festa Major"` titles and `"secret"` clues they had to discuss publicly, wanted richer authentic Catalan Christmas coverage, and preferred a cleaner UI free of visible version tags.

## 2026-12-28 — `v24` Welcome Screen Focus, Auto-Avatars, Weighted *Raval 4 AM* & 100% Thematic Presets
- **Decision**:
  1. **Remove cosmetic character picker & fake default names**: Avatars carry zero mechanics, so `addPlayer` auto-assigns distinct icons from `AVATARS` on join. Home starts blank (remembering only a previously entered name) with clear required validation; scanning `#r=`/`#j=` opens a dedicated **QR Quick-Join** card with `#input-nickname` auto-focused so guests type their name and tap Enter.
  2. **Combined 1-tap Home presets & buried Solo mode**: Replace the Home spice/avatar clutter with a short 2-line intro, 5 combined presets (*Clàssic*, *Girona · CB*, *Només BCN*, *Especial Nadal*, *Rauxa 4 AM*), and a prominent `.home-config-card` (**«Personalitza la partida»**). Move the test-only Solo bot button into the bottom of `#rules-dialog`.
  3. **Weighted spice selection (`pickWeightedBySpice`)**: Under `raval`, weight items `raval: 10`, `correfoc: 3`, `vermut: 1` (and under `correfoc`, `correfoc: 3`, `vermut: 1`) so *Raval 4 AM* strongly surfaces the edgiest prompts instead of drowning them in mild ones.
  4. **100% thematic preset & clearer pack naming**: Add 1-tap **`Cap zona`** in `#settings-dialog` (ensuring at least one thematic pack stays active) and rename `sobretaula` to **`Bar i sobretaula`**.
- **Why**: Direct UX feedback flagged redundant character picking, annoying fake pre-filled names on QR scan, prominent test-only Solo mode, buried settings, unclear `Sobretaula` naming, and watered-down `Raval 4 AM` draws.

## 2026-12-28 — Standing Workflow Rule: Always Push Verified Commits
- **Decision**: Always push verified commits automatically to `origin/main` after committing (no need to ask for confirmation before pushing), and verify the resulting GitHub Pages workflow run succeeds cleanly.
- **Why**: Explicit user request (*«si fes sempre push»*).

## 2026-12-28 — `v25` Host-Only Lobby Configuration & Ultra-Clean Home
- **Decision**: Move the 5 combined 1-tap presets and prominent **`Personalitza`** card out of the Home screen and exclusively into the **Lobby Ticket Card for `isController`** (`.settings-summary-card--stacked`). Leave Home strictly for identity & routing: short intro, required name input, **`Crear Sala`**, and **`Entrar`**.
- **Why**: Guests tapping `Entrar` do not configure the match, so showing presets/settings on Home created unnecessary confusion before choosing Host vs. Guest. Placing them inside the Lobby keeps Home razor-focused (`266px` tall) while keeping the full Host Lobby Ticket Card comfortably above the `844px` fold (`644px`).

## 2026-12-28 — `v26` Risograph Poster Ticket Home & Remove Top-Level Castell/Barretines Meta-Game
- **Decision**:
  1. **Decorate Home visually without adding UX clutter**: Turn Home into a `.ticket-card.home-ticket-card` with vector SVG *garlanda* bunting, halftone paper top, 5 tilted Catalan vinyl stickers, bold **`Riu i fes el burro amb la colla!`** title, perforated tear, name + `Crear Sala`/`Entrar`, and 3 non-interactive highlight pills.
  2. **Remove top-level `Castell / Barretines / Escàndol` UI & early-end logic**: Display only **`RONDA`**, **`SUPERADES`**, and **`COLLA / JUGADORS`** across Mobile HUD, TV header, Rules, Round Results, and Game Over. Always play all configured rounds (`startNextRound` checks only `roundIndex >= totalRounds`, `finishRound` always enters `round_result`). Keep internal `castellTier`/`barretines`/`escandol` state fields in `game-engine.js` for backward compatibility with existing tests.
- **Why**: Explicit user feedback (*«el tema castell i barretines no l’he entès mai, fem-ho més fàcil. Al final el que vol la gent és fer el burro. Ja afegirem jocs competitius (per equips) en el futur»*). Removing artificial lives keeps party sessions flowing smoothly and paves the way for future team modes.

## 2026-12-28 — `v28` Prod-Readiness: MQTT Rate Protection & Anonymous GoatCounter Telemetry
- **Decision**:
  1. **Client throttle + host broadcast coalescing**: Throttle unlocked `CAGANER_SLIDE` / `PREU_JUST_SLIDE` sends at `140ms` (leading + trailing; `lock: true` flushes immediately) and coalesce host/TV-Host broadcasts at `120ms` (`scheduleSyncAllViews` / `scheduleSyncJackboxViews`).
  2. **Zero-PII GoatCounter telemetry (`public/js/telemetry.js`)**: Integrate GoatCounter (`la-colla.goatcounter.com`, cookieless, disabled on `localhost`/`127.0.0.1`/`file:`) emitting only anonymous event counters (`match-start`/`solo-start`, `host/*`, `spice/*`, `players/*`, `pack/*`, `mode/*`, `match-end`) — never names, room codes, or free text.
- **Why**: Protects shared public MQTT brokers (`broker.hivemq.com` / `broker.emqx.io`) during rapid slider dragging and viral traffic spikes, and gives lightweight usage insights (popular games/packs) with zero cookies or personal data.

## 2026-12-28 — `v29` Simplified Porró SVG Dial & Clean Round Result Copy
- **Decision**:
  1. Strip overlapping clutter from `renderPorroGaugeSvg` (`app.js` + `tv-app.js`): drop the outer rainbow arc wire, `coreWedge` stripe inside the red bullseye, `+1`/`+2` labels, needle shadow/red barb, and cream semicircle hub backdrop. Keep exact `cx/cy/rOut/rIn` geometry and `#porro-needle-group` rotation contract while adding a white dashed exact-target hairline, an outer-rim gold triangle caret, and a single tapered dark needle with white center spine.
  2. Remove remaining `pisos`/`Barretina`/`Castell` text from `detail.ca` round result messages in `game-engine.js` to match the simplified `v26` HUD (leaving internal state variables intact for test compatibility).
- **Why**: Direct screenshot feedback showed the needle, `+2` text, and yellow `coreWedge` stripe clashing awkwardly on the dial, and leftover `pisos`/`Barretina` messages contradicted the removed meta-game HUD.

## 2026-12-28 — `v30` Separate Solo/Bot Test Games in Telemetry (`event/solo/...`)
- **Decision**: Add `isSoloTestMatch(state)` (`playStyle === 'solo'` OR `humans.length <= 1 && bots.length > 0`) and namespace every GoatCounter event from solo/bot games under `event/solo/...` (`match-start`, `host/*`, `spice/*`, `pack/*`, `mode/*`, `match-end`), omitting `event/players/*`. Count only human players for `event/players/*` on real matches.
- **Why**: Previously, solo/bot test runs only changed the start event to `event/solo-start` while still logging `event/host/*`, `event/spice/*`, `event/players/*`, `event/pack/*`, `event/mode/*`, and `event/match-end` into the same buckets as real friend-group matches, and 1-human P2P/TV lobbies auto-filled with bots weren't separated at all.

## 2026-12-28 — `v31` Sticky `#r=ROOM` Recovery, Host Failover, 10-Player Scaling & Min-2 Guard
- **Decision**:
  1. **Use `#r=<ROOM>` hash (not `/sala/<ROOM>`)** for sticky refresh recovery + MQTT `/all` topic host failover (`HOST_HB`, `HOST_BACKUP`, `HOST_MIGRATED`). GitHub Pages returns 404 on hard-refreshing arbitrary subpaths without physical files; hash URLs already match 1-scan QR invites and survive reloads seamlessly. Keep `/tv` `#r=<ROOM>` strictly Spectator mode.
  2. **Collective pacing over host bottleneck**: `SKIP_VOTE` (>50% connected humans) + `SOFT_TIMER_MS = 14000` (auto-arms at ≥75% response rate), plus `MAX_PLAYERS = 10`, dual-clue *El Caganer* (≥6 humans, shared target, parallel hidden clues), `dites` 2-batch parallel split (≥7), `bomba` `targetPasses <= 14`, and `tio` *Pinya!* 75% (≥6).
  3. **Strict min-2 players for real rooms**: `startGame` only auto-adds bots when `playStyle === 'solo'`; normal P2P/TV lobbies disable Start until ≥2 connected non-bot humans join (with both UI and host-side guards).
  4. **Explicit `18+` marking & 5 new Catalan packs**: Mark `raval` with `adult: true` / `18+` badge and add `tarragona`, `lleida`, `pirineu`, `valles`, and `cap_dany` (`extra-packs-db.js`, total **507** items / **12** packs).
- **Why**: Direct user requests to prevent accidental phone refreshes from destroying rooms, avoid host bottlenecks and slow large-group turns, forbid silent auto-bot fills in normal rooms, mark adult content clearly, and expand Catalan regional + New Year's Eve coverage.

## 2026-12-28 — `v32` Focused Modularization (`ui-shared.js`, `session-store.js`, `render-games.js`)
- **Decision**: Split duplicated and monolithic UI code out of `app.js` and `tv-app.js` into three zero-build ES modules (`ui-shared.js`, `session-store.js`, `render-games.js`), keeping all DOM IDs, CSS classes, and protocols identical, and guard `sw.js` `ASSETS` completeness via unit test.
- **Why**: `app.js` had grown to 4,300 lines with duplicated helpers across `app.js`/`tv-app.js` (e.g., `renderPorroGaugeSvg`, `escapeHtml`, `formatNumCa`, config patching, soft-deadline ticking). Extracting these trimmed `app.js` by 40% (`-1,730` lines) and eliminated drift risks between mobile and TV without introducing build complexity.

## 2026-12-29 — `v33` Lazy Loading, Split Vendor Chunks, Accessible Ghost Loaders & Error Boundaries
- **Decision**:
  1. **Split vendor & metadata**: Break `public/vendor/qr-lib.js` into `qrcode.js` (25 KB), `peerjs.js` (86 KB), and `jsqr.js` (128 KB), and extract DB-free `content-meta.js` so `app.js` and `tv-app.js` defer all heavy game/DB/canvas/scanner/vendor modules (`627 KB / 854 KB = 73%` deferred from Home first paint). Load `peerjs.js` non-blockingly so MQTT-WSS opens rooms immediately, and load `jsqr.js` only when native `BarcodeDetector` is unavailable or fails.
  2. **Shared resilience module (`resilience.js`)**: Centralize `lazyImport` (memoized, inflight-deduped, retry/backoff, skips retries when offline, clears cache on failure), Catalan `formatUserError` translator (hides raw JS errors while preserving Catalan messages), VoiceOver-safe `createStatusAnnouncer`, `installGlobalErrorBoundary` (ignores third-party fonts/analytics noise), and `scheduleIdle`.
  3. **Accessible Risograph ghost loaders & SW split**: Add pre-JS boot skeletons (`aria-busy="true" inert aria-hidden="true"`), external `role="status"` live region, `color-mix(in oklab, ...)` tones, `@media (prefers-reduced-motion: no-preference)` shimmer, and `@media (forced-colors: active)` safe fallback. Split `sw.js` (`la-colla-v33`) into `CORE_ASSETS` (installed on `install`) and `LAZY_ASSETS` (warmed non-blockingly on `activate`).
- **Why**: Faster first paint on mobile 4G/5G connections, smoother transitions while chunks load, resilient Catalan error recovery instead of blank screens or raw errors, and clean offline caching without blocking initial SW installation.

## 2026-12-29 — `v34` Simultaneous *El Caganer*, Collective Briefing Ack, `overflow-x: clip`, Swapped Spectrums & Minimal Solo Telemetry
- **Decision**:
  1. **Use `overflow-x: clip` on `body` only** (never `overflow-x: hidden` on `html, body`) so mobile browsers never trap vertical scrolling, paired with compact gameplay spacing and `calc(56px + env(safe-area-inset-bottom))` bottom clearance.
  2. **All players write *El Caganer* clues simultaneously** (unique spectrum & target per human, shuffled guessing order, `card_reveal` between cards, multi-card aggregate summary).
  3. **Swap 32 inverted quality/rating spectrums** (`0` = worst/chaos → `100` = best/flawless), keeping intensity/quantity scales calm→extreme.
  4. **Collective `BRIEFING_ACK` over Cap de Colla bottleneck**: ≥50% ready starts a `5s` countdown (`BRIEFING_COUNTDOWN_MS = 5000`); 100% skips it immediately; briefing copy capped at 2 bullets.
  5. **Article-free Catalan templates** (`Pista: ${name}`, `CRIDA: ${name}`, `BUM! ${name} s’ha quedat la bomba!`) to avoid broken personal articles (`de`/`en`/`el`/`la`).
  6. **Minimal solo telemetry**: solo/bot test matches emit only `event/solo/match-start` (dropping all detailed `host`/`spice`/`pack`/`mode`/`match-end` solo counters).
- **Why**: Direct mobile playtest feedback exposed scroll trapping/cut-off buttons, confusing inverted 0–100 scales, turn-based waiting in *El Caganer*, overly wordy/backwards briefing modals with too much Cap de Colla control, awkward personal articles, and unnecessary solo telemetry noise.

## 2026-12-29 — `v35` Session-Deduped Error/Failover Telemetry, `event/pack/all` Collapsing & Parallel Lazy Boot
- **Decision**:
  1. **Emit only whitelisted, session-deduped error/failover slugs** (`event/err/connect-timeout`, `event/err/chunk-load`, `event/err/runtime`, `event/net/failover`) via `trackOncePerSession`, never raw error text or stack traces. Wire `chunk-load` via `setLazyImportErrorHandler` so `resilience.js` stays zero-dependency.
  2. **Collapse unfiltered pack telemetry** to `event/pack/all` instead of firing 12 individual pack events per default match.
  3. **Parallelize boot (`Promise.all`) + guarded Home idle prefetch** so lazy loading feels instant without slowing Home first paint or adding any artificial loading delay, and guard `LAZY_LOAD_FAILED` in `launchHostQr()` against looping into `launchOfflineHostQr()`.
  4. **Guard simultaneous *El Caganer* clues against disconnected authors** (`isConnectedPlayer`) and remove dead `.caganer-dual-clues*` CSS.
- **Why**: High-signal observability on real phones without SDK bloat or GoatCounter noise, faster room creation, and cleaner post-refactor state/CSS invariants.


