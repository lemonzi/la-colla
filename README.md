# LA COLLA — Catalan Party Co-op (Serverless QR P2P)

A cheeky, slightly edgy, collaborative **Catalan-themed party game** built for playing with friends around a table or bar using **pure serverless WebRTC P2P connections via QR code scan**.

## Features

- **Pure Serverless QR P2P (Zero Backend):** Host generates a compact WebRTC Offer QR (`LC1:...`, ~190–250 chars via custom SDP minification), Friend scans it with their phone camera and shows an Accept QR back, Host scans back — direct phone-to-phone WebRTC DataChannel locked! Works over local Wi-Fi, hotspot, or cellular, with zero accounts and zero external CDNs.
- **Offline Camera Scanner + Fallbacks:** Uses hardware `BarcodeDetector` when available and automatically falls back to a locally bundled `jsQR` decoder (works on iOS Safari, Android Chrome, and desktop), plus QR photo upload and Copy/Paste code fallbacks.
- **4 Collaborative Catalan Party Modes:**
  1. **El Caganer Amagat:** Secret *Seny ↔ Rauxa* wavelength clue & live multi-phone Porró Dial.
  2. **Caga Tió! Blitz:** High-speed cross-phone chaotic console where your phone shows orders for *someone else's* screen, plus synchronized crimson **PINYA!** multi-phone holds.
  3. **Coartada de Festa Major:** Asymmetric secret scandal clues split across phones — stitch one unified alibi aloud before rapid-fire synchronized interrogation!
  4. **Veritat o Rauxa:** Hot-seat Catalan dilemmas where your crew debates and predicts your real chaotic move, with optional **Pacte del Diable** group redemption dares!
- **Bilingual (`EN` + `CA`) & 3-Tier Rauxa Spice Dial:** Toggle between English (with Catalan flavor) and full Català anytime; dial spice from *Vermut* -> *Correfoc* -> *Raval 4 AM*.
- **Instant Solo / Bot Colla & 2-Tab Sync Demo:** Test all 4 modes right away with 3 Catalan bot teammates, or open two browser tabs and sync via `BroadcastChannel`.
- **Barcelona Modernisme Craft:** Live 60fps Canvas 2D Barcelona skyline & reactive *Castell* tower, custom zero-emoji Catalan SVG sprites, procedural Web Audio (*gralla*, *tabal*, *tió* knocks, *correfoc* sparks), and offline-first PWA / single-file HTML build.

## Local Development & Tests

```bash
bun install        # or npm install
npm run build      # bundles offline QR libs + dist/la-colla.html
npm test           # runs SDP codec & 4-mode game engine tests
npm start          # serves on http://localhost:8080
```
