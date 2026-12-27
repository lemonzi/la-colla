# Decisions Made — La Colla

## 2026-12-27 — Pure Serverless 2-Step QR WebRTC Handshake
- **Decision**: Use a star-topology WebRTC DataChannel mesh (`CollaNetwork`) paired via Offer QR -> Answer QR scan-back, with custom compact `LC1:` SDP encoding (`sdp-codec.js`).
- **Why**: Zero backend, zero accounts, zero cloud costs, works over GitHub Pages HTTPS or even offline local Wi-Fi/hotspot. Raw SDPs (~2 KB) produce overly dense QRs; compacting `ufrag`, `pwd`, base64url 32-byte SHA-256 DTLS fingerprint, and prioritized UDP candidates keeps QRs at ~220–275 chars.
- **Fallbacks**: Bundled `jsQR` alongside native `BarcodeDetector` (for iOS Safari), QR photo upload, collapsible raw-code `<details>` drawer, 2-tab `BroadcastChannel` demo, and Solo + Bot Colla instant play.

## 2026-12-27 — Catalan Modernisme Craft & Zero External CDNs
- **Decision**: Bundle `qrcode` and `jsqr` locally via `esbuild` into `public/vendor/qr-lib.js` (153 KB), use zero-emoji custom inline SVGs (`sprites.js`), procedural Web Audio (`audio.js`), and native `<dialog>`, `<input type="range">`, and `<input type="checkbox" switch>` per Modern Web Guidance.
- **Why**: Eliminates cross-platform emoji drift, guarantees 100% offline PWA reliability, and keeps the standalone single-file HTML bundle under 300 KB.

## 2026-12-27 — Service Worker Asset Navigation Guard
- **Decision**: Guard `sw.js` `event.request.mode === 'navigate'` fallback so requests ending in static asset extensions (`.json`, `.svg`, `.ico`, `.js`, `.css`) bypass the `./index.html` rewrite.
- **Why**: Live Chromium QA caught direct navigations to `manifest.json` and `icon.svg` returning HTML under a naive `mode === 'navigate'` check.
