# My Story — La Colla

## 2026-12-27 — Birth of La Colla (Catalan Serverless QR P2P Party Co-op)
We set out to create a brand-new, cheeky, slightly edgy collaborative party game for friends, built around authentic **Catalan Festa Major** culture (*seny i rauxa*, *caganer*, *caga tió*, *castells*, *correfoc*, *calçots*, *porró*, and *Rodalies* dark humor) with **pure serverless WebRTC P2P connections via QR code scan**.

### Key Milestones
- Created the standalone repo `lemonzi/la-colla` without touching `meadowhex`.
- Engineered `public/js/sdp-codec.js` to shrink ~2 KB WebRTC DataChannel SDPs down to ~220–272 character `LC1:` QR payloads (fast-scanning even in dim bars), supporting both offline LAN/hotspot `host` candidates and online STUN `srflx` candidates.
- Built 4 distinct collaborative asymmetric party modes (*El Caganer Amagat*, *Caga Tió! Blitz* with synced *Pinya!* holds, *Coartada de Festa Major*, and *Veritat o Rauxa* with *Pacte del Diable* redemption dares), bilingual `EN / CA` toggle, and a 3-tier Rauxa spice dial (*Vermut*, *Correfoc*, *Raval 4 AM*).
- Crafted a zero-emoji custom SVG sprite library, procedural Web Audio (*gralla*, *tabal*, *tió* knocks, *correfoc* sparks), and a live 60fps Canvas 2D Barcelona skyline & reactive *Castell* tower.
- Verified with Node unit tests (6/6 passing), offline 296 KB single-file bundle (`dist/la-colla.html`), and a live Chromium mobile QA wave that proved a real two-tab WebRTC DataChannel handshake (272-char Offer <-> 271-char Answer) syncing Round 1 live across separate screens.
- Converted the entire game 100% to authentic Catalan (`lang="ca"`), removed all English labels and the language switcher, added an inline home rules summary + prominent `Normes` button & 4-section Catalan rules modal, and switched SW HTML navigation to network-first with offline fallback.
- Upgraded to 1-scan short URL QR (`#r=...`, ~48 chars via bundled PeerJS EU) inline in the Host Lobby + fixed offline 2-way QR ICE/STUN/IPv6/dedup bugs, decluttered mobile copy to fit above the fold, added 2×2 multi-select mode chips, and gave all 4 games bespoke visual craft (SVG semicircular Porró gauge, 3D arcade Caga Tió console, Pulp Noir `CONFIDENCIAL` newspaper, and Hot-Seat spotlight medallion) plus per-role `JUGA` instruction strips.
- Completed a full **Barcelona La Mercè Risograph Poster** visual overhaul after mobile feedback ("Segueix sent lletjot"): replaced dark-purple nested boxes with sunlit warm cotton paper (`#F3E9D4`), crisp `#FFFBF2` cards with `2.5px` `#16121A` ink outlines and offset print shadows, `Bricolage Grotesque` + `DM Sans` + `Space Mono` typography, a single perforated Festa Major Ticket Card for the Host Lobby, chunky flat-fill vinyl-sticker SVG personas, silkscreen Festa canvas with swaying *garlandes* revealed ONLY during gameplay, interactive 1–5 Tió step buttons, and a tactile riso pill toggle switch.

### Current State
- Live over HTTPS at `https://lemonzi.github.io/la-colla/` (repo `lemonzi/la-colla`), 100% in Catalan, Barcelona Risograph Poster aesthetic (`sw.js` `la-colla-v9`), 9/9 unit tests passing, visually audited at `390x844` across Home, Host Lobby Ticket, Round 1 Caganer, and Round 2 Caga Tió with zero overflow or JS errors.
