import { renderQrToCanvas } from '../vendor/qr-lib.js';
import { sound } from './audio.js';
import { AVATARS, MODE_META, SPICE_LEVELS, UI_STRINGS, t } from './content.js';
import {
  addPlayer,
  applyPlayerAction,
  buildPlayerView,
  createInitialState,
  redeemDevilPact,
  removeOrMarkOffline,
  runBotStep,
  startGame,
  startNextRound,
  tickHostTimers
} from './game-engine.js';
import { CollaNetwork } from './p2p.js';
import { QrScanner, decodeQrFromImageFile } from './qr-scanner.js';
import { describeQrCompactness } from './sdp-codec.js';
import { getSpriteSvg } from './sprites.js';
import { FestaStage } from './stage-canvas.js';

const DEFAULT_NAMES = ['Jordi', 'Laia', 'Marc', 'Clara', 'Pol', 'Berta', 'Arnau', 'Mireia'];

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function loadSavedProfile() {
  try {
    const raw = localStorage.getItem('la_colla_profile');
    if (raw) return JSON.parse(raw);
  } catch {}
  return {
    name: DEFAULT_NAMES[Math.floor(Math.random() * DEFAULT_NAMES.length)],
    avatar: 'diable',
    lang: 'en',
    spice: 'correfoc'
  };
}

function saveProfile(p) {
  try {
    localStorage.setItem('la_colla_profile', JSON.stringify(p));
  } catch {}
}

class LaCollaApp {
  constructor() {
    this.saved = loadSavedProfile();
    this.lang = this.saved.lang === 'ca' ? 'ca' : 'en';
    this.spice = this.saved.spice || 'correfoc';
    this.selectedAvatar = this.saved.avatar || 'diable';
    this.playerName = this.saved.name || 'Jordi';
    this.totalRounds = 5;
    this.forceMode = '';

    this.screen = 'home'; // 'home' | 'lobby' | 'game'
    this.hostState = null; // Authoritative state when role === 'host'
    this.view = null; // Current player-scoped view rendered on screen
    this.lastFxSeq = 0;

    // QR handshake UI state
    this.activeSlotId = null;
    this.activeOfferCode = '';
    this.activeAnswerCode = '';
    this.pendingScanPurpose = null; // 'join_offer' | 'host_answer'

    // Local form draft state so re-renders don't wipe user typing
    this.caganerClueDraft = '';
    this.caganerDialDraft = 50;
    this.tabRoomDraft = 'FOC-42';

    // DOM refs
    this.root = document.getElementById('app-root');
    this.hudTier = document.getElementById('hud-tier');
    this.hudLives = document.getElementById('hud-lives');
    this.hudHeat = document.getElementById('hud-heat');
    this.stageRoomLabel = document.getElementById('stage-room-label');
    this.stageRoundLabel = document.getElementById('stage-round-label');
    this.toastEl = document.getElementById('toast');

    this.qrDialog = document.getElementById('qr-dialog');
    this.qrDialogTitle = document.getElementById('qr-dialog-title');
    this.qrDialogBody = document.getElementById('qr-dialog-body');

    this.scanDialog = document.getElementById('scan-dialog');
    this.scanDialogTitle = document.getElementById('scan-dialog-title');
    this.scanVideo = document.getElementById('scan-video');
    this.scanStatus = document.getElementById('scan-status');
    this.scanFileInput = document.getElementById('scan-file-input');
    this.scanPasteArea = document.getElementById('scan-paste-area');
    this.scanPasteInput = document.getElementById('scan-paste-input');

    this.rulesDialog = document.getElementById('rules-dialog');
    this.rulesDialogBody = document.getElementById('rules-dialog-body');

    this.stage = new FestaStage(document.getElementById('festa-canvas'));
    this.scanner = new QrScanner();

    this.net = new CollaNetwork({
      onPeerConnected: ({ peerId, profile }) => this.onHostPeerConnected(peerId, profile),
      onPeerDisconnected: ({ peerId, profile }) => this.onHostPeerDisconnected(peerId, profile),
      onGuestConnected: ({ roomCode, hostName }) => this.onGuestConnected(roomCode, hostName),
      onHostDisconnected: () => this.onHostDisconnected(),
      onMessage: ({ from, msg }) => this.onNetMessage(from, msg)
    });

    this.hostLoopId = 0;
    this.botLoopId = 0;
    this.timerUiId = 0;
    this.toastTimer = 0;

    this.initChrome();
    this.installDialogFallbacks();
    this.registerServiceWorker();
    this.render();
  }

  tr(key) {
    return UI_STRINGS[this.lang]?.[key] || UI_STRINGS.en[key] || key;
  }

  initChrome() {
    document.getElementById('brand-icon').innerHTML = getSpriteSvg('flame', { size: 22 });
    this.updateSoundButton();

    document.getElementById('btn-lang').addEventListener('click', () => {
      sound.playTap();
      this.lang = this.lang === 'en' ? 'ca' : 'en';
      this.persistProfile();
      if (this.hostState) {
        this.hostState.lang = this.lang;
        this.syncAllViews();
      } else {
        this.render();
      }
      this.showToast(this.lang === 'ca' ? 'Idioma: Català!' : 'Language: English + Catalan flavor!');
    });

    document.getElementById('btn-sound').addEventListener('click', () => {
      sound.setMuted(!sound.muted);
      if (!sound.muted) sound.playTap();
      this.updateSoundButton();
    });

    document.getElementById('btn-rules').addEventListener('click', () => {
      sound.playTap();
      this.openRulesDialog();
    });

    // Scanner dialog bindings
    this.scanDialog.addEventListener('close', () => {
      this.scanner.stop();
      this.scanDialog.returnValue = '';
    });

    this.qrDialog.addEventListener('close', () => {
      this.qrDialog.returnValue = '';
    });

    this.rulesDialog.addEventListener('close', () => {
      this.rulesDialog.returnValue = '';
    });

    document.getElementById('btn-scan-paste-toggle').addEventListener('click', () => {
      sound.playTap();
      this.scanPasteArea.hidden = !this.scanPasteArea.hidden;
      if (!this.scanPasteArea.hidden) this.scanPasteInput.focus();
    });

    document.getElementById('btn-scan-paste-submit').addEventListener('click', () => {
      const code = this.scanPasteInput.value.trim();
      if (!code) return;
      this.handleScannedCode(code);
    });

    this.scanFileInput.addEventListener('change', async (ev) => {
      const file = ev.target.files?.[0];
      ev.target.value = '';
      if (!file) return;
      this.scanStatus.textContent = this.lang === 'ca' ? 'Analitzant foto QR…' : 'Reading QR from photo…';
      try {
        const decoded = await decodeQrFromImageFile(file);
        this.handleScannedCode(decoded);
      } catch (err) {
        this.scanStatus.textContent = err.message || 'Could not detect a QR code in that photo.';
      }
    });

    // Smooth timer bar ticker (only updates bar widths / clock text, never destroys inputs)
    this.timerUiId = setInterval(() => this.updateLiveTimers(), 200);
  }

  /**
   * Modern Web Guidance fallback for browsers without native <dialog closedby="any"> (Safari).
   */
  installDialogFallbacks() {
    if (!('closedBy' in HTMLDialogElement.prototype)) {
      const outside = (e, dialog) => {
        const r = dialog.getBoundingClientRect();
        return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
      };
      for (const dialog of document.querySelectorAll('dialog[closedby="any"]')) {
        let pressedOutside = false;
        dialog.addEventListener('pointerdown', (e) => { pressedOutside = outside(e, dialog); });
        dialog.addEventListener('pointerup', (e) => {
          if (pressedOutside && outside(e, dialog)) dialog.close();
        });
      }
    }
  }

  registerServiceWorker() {
    if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
      navigator.serviceWorker.register('./sw.js').catch(() => {});
    }
  }

  persistProfile() {
    saveProfile({
      name: this.playerName,
      avatar: this.selectedAvatar,
      lang: this.lang,
      spice: this.spice
    });
  }

  updateSoundButton() {
    const btn = document.getElementById('btn-sound');
    btn.innerHTML = getSpriteSvg(sound.muted ? 'sound_off' : 'sound_on', { size: 18 });
  }

  showToast(msg, ms = 2600) {
    this.toastEl.textContent = msg;
    this.toastEl.classList.add('visible');
    clearTimeout(this.toastTimer);
    this.toastTimer = setTimeout(() => {
      this.toastEl.classList.remove('visible');
    }, ms);
  }

  getMyProfile() {
    return {
      id: this.net.localId,
      name: (this.playerName || 'Jordi').trim().slice(0, 18) || 'Jordi',
      avatar: this.selectedAvatar
    };
  }

  // ==========================================================
  // HOST & GUEST LIFECYCLE + P2P SYNC
  // ==========================================================

  startHostLoops() {
    this.stopHostLoops();
    this.hostLoopId = setInterval(() => {
      if (!this.hostState) return;
      if (tickHostTimers(this.hostState, Date.now())) {
        this.syncAllViews();
      }
    }, 350);

    this.botLoopId = setInterval(() => {
      if (!this.hostState) return;
      if (runBotStep(this.hostState)) {
        this.syncAllViews();
      }
    }, 1500);
  }

  stopHostLoops() {
    clearInterval(this.hostLoopId);
    clearInterval(this.botLoopId);
    this.hostLoopId = 0;
    this.botLoopId = 0;
  }

  syncAllViews() {
    if (!this.hostState) return;
    // Update host's own view
    const hostView = buildPlayerView(this.hostState, this.net.localId);
    this.applyIncomingView(hostView);

    // Send personalized privacy-preserving view to each remote peer
    for (const p of this.hostState.players) {
      if (p.id === this.net.localId || p.isBot) continue;
      const peerView = buildPlayerView(this.hostState, p.id);
      this.net.sendToPeer(p.id, { kind: 'STATE_VIEW', view: peerView });
    }
  }

  applyIncomingView(view) {
    const prevMode = this.view?.round?.mode;
    const prevSub = this.view?.round?.subPhase;
    const prevPhase = this.view?.phase;
    this.view = view;
    this.screen = view.phase === 'lobby' ? 'lobby' : 'game';

    // Reset local input drafts when entering a fresh round or subphase
    if (view.phase === 'playing' && (prevPhase !== 'playing' || prevMode !== view.round?.mode || prevSub !== view.round?.subPhase)) {
      this.caganerClueDraft = '';
      this.caganerDialDraft = 50;
    }

    // Trigger canvas & audio FX on new fxEvent
    if (view.fxEvent && view.fxEvent.seq > this.lastFxSeq) {
      this.lastFxSeq = view.fxEvent.seq;
      const ft = view.fxEvent.type;
      if (ft === 'fireworks') {
        this.stage.burst('fireworks');
        sound.playGrallaFanfare();
      } else if (ft === 'sparks') {
        this.stage.burst('sparks');
        sound.playSparkBurst();
      } else if (ft === 'wobble') {
        this.stage.burst('wobble');
        sound.playWobble();
      } else if (ft === 'tio_hit') {
        this.stage.burst('sparks');
        sound.playTioKnock();
      } else if (ft === 'pinya_alert') {
        sound.playPinyaDrum();
      }
    }

    this.stage.setState({ castellTier: view.castellTier, escandol: view.escandol });
    this.render();
  }

  onHostPeerConnected(peerId, profile) {
    if (!this.hostState) return;
    addPlayer(this.hostState, { ...profile, id: peerId });
    sound.playQrLock();
    this.stage.burst('fireworks');
    if (this.qrDialog.open) this.qrDialog.close();
    this.showToast(`${profile.name} joined La Colla!`);
    this.syncAllViews();
  }

  onHostPeerDisconnected(peerId, profile) {
    if (!this.hostState) return;
    removeOrMarkOffline(this.hostState, peerId);
    this.showToast(`${profile?.name || 'Friend'} disconnected`);
    this.syncAllViews();
  }

  onGuestConnected(roomCode, hostName) {
    sound.playQrLock();
    this.stage.burst('fireworks');
    if (this.qrDialog.open) this.qrDialog.close();
    this.showToast(`Connected to ${hostName || roomCode}!`);
  }

  onHostDisconnected() {
    sound.playWobble();
    this.showToast('Lost connection to Host.');
  }

  onNetMessage(from, msg) {
    if (!msg) return;
    if (this.net.role === 'host') {
      if (!this.hostState) return;
      if (msg.kind === 'HELLO' && msg.profile) {
        addPlayer(this.hostState, { ...msg.profile, id: from });
        this.syncAllViews();
      } else if (msg.kind === 'ACTION' && msg.action) {
        applyPlayerAction(this.hostState, from, msg.action);
        this.syncAllViews();
      }
    } else {
      if (msg.kind === 'STATE_VIEW' && msg.view) {
        this.applyIncomingView(msg.view);
      }
    }
  }

  sendAction(action) {
    if (this.net.role === 'host' && this.hostState) {
      applyPlayerAction(this.hostState, this.net.localId, action);
      this.syncAllViews();
    } else {
      this.net.sendToHost({ kind: 'ACTION', action });
    }
  }

  // ==========================================================
  // FLOW LAUNCHERS (HOST QR, JOIN QR, SOLO, 2-TAB DEMO)
  // ==========================================================

  launchHostQr() {
    sound.playTap();
    this.persistProfile();
    const { roomCode } = this.net.startWebRtcHost(this.getMyProfile());
    this.hostState = createInitialState({
      roomCode,
      hostPlayer: this.getMyProfile(),
      lang: this.lang,
      spice: this.spice,
      totalRounds: this.totalRounds,
      playStyle: 'p2p'
    });
    this.startHostLoops();
    this.syncAllViews();
    this.openHostInviteQrModal();
  }

  launchJoinQr() {
    sound.playTap();
    this.persistProfile();
    this.pendingScanPurpose = 'join_offer';
    this.openScannerModal(
      this.lang === 'ca' ? 'Escaneja el QR de l’Amfitrió' : 'Scan Host’s Invite QR'
    );
  }

  launchSoloPlay() {
    sound.playGrallaFanfare();
    this.persistProfile();
    const { roomCode } = this.net.startSolo(this.getMyProfile());
    this.hostState = createInitialState({
      roomCode,
      hostPlayer: this.getMyProfile(),
      lang: this.lang,
      spice: this.spice,
      totalRounds: this.totalRounds,
      playStyle: 'solo'
    });
    startGame(this.hostState, { spice: this.spice, lang: this.lang, totalRounds: this.totalRounds });
    this.startHostLoops();
    this.syncAllViews();
  }

  openTabSyncDialog() {
    sound.playTap();
    this.persistProfile();
    this.qrDialogTitle.textContent = this.lang === 'ca' ? 'Demo P2P en 2 Pestanyes' : '2-Tab P2P Sync Demo';
    this.qrDialogBody.innerHTML = `
      <p class="muted">${this.lang === 'ca'
        ? 'Obre aquesta pàgina en una segona pestanya del navegador per provar pantalles asimètriques reals sense càmera.'
        : 'Open this page in a second browser tab to test real multi-phone asymmetric screens with zero camera.'}</p>
      <div class="field-group">
        <label class="field-label" for="tab-room-code">Room Code</label>
        <input id="tab-room-code" class="text-input" value="${escapeHtml(this.tabRoomDraft)}" maxlength="12" />
      </div>
      <div class="btn-stack">
        <button type="button" class="btn btn-primary" id="btn-tab-host">Host This Tab</button>
        <button type="button" class="btn btn-cobalt" id="btn-tab-guest">Join as Friend</button>
      </div>
    `;
    const input = this.qrDialogBody.querySelector('#tab-room-code');
    input.addEventListener('input', () => { this.tabRoomDraft = input.value.toUpperCase(); });
    this.qrDialogBody.querySelector('#btn-tab-host').addEventListener('click', () => {
      const code = (input.value || 'FOC-42').trim().toUpperCase();
      this.tabRoomDraft = code;
      this.net.startBroadcastTab('host', code, this.getMyProfile());
      this.hostState = createInitialState({
        roomCode: code,
        hostPlayer: this.getMyProfile(),
        lang: this.lang,
        spice: this.spice,
        totalRounds: this.totalRounds,
        playStyle: 'p2p'
      });
      this.startHostLoops();
      this.qrDialog.close();
      this.syncAllViews();
      this.showToast(`Hosting Tab Room ${code}`);
    });
    this.qrDialogBody.querySelector('#btn-tab-guest').addEventListener('click', () => {
      const code = (input.value || 'FOC-42').trim().toUpperCase();
      this.tabRoomDraft = code;
      this.net.startBroadcastTab('guest', code, this.getMyProfile());
      this.qrDialog.close();
      this.screen = 'lobby';
      this.render();
    });
    this.qrDialog.showModal();
  }

  async openHostInviteQrModal() {
    this.qrDialogTitle.textContent = this.lang === 'ca' ? 'Convida un Amic per QR' : 'Add Friend via Serverless QR';
    this.qrDialogBody.innerHTML = `<p class="muted">${this.lang === 'ca' ? 'Generant senyal WebRTC compacte…' : 'Packing compact WebRTC signal…'}</p>`;
    if (!this.qrDialog.open) this.qrDialog.showModal();

    try {
      const { slotId, offerCode } = await this.net.createInviteSlot();
      this.activeSlotId = slotId;
      this.activeOfferCode = offerCode;
      const meta = describeQrCompactness(offerCode);

      this.qrDialogBody.innerHTML = `
        <div class="qr-stage">
          <div class="section-kicker">${getSpriteSvg('qr', { size: 16 })} STEP 1 — FRIEND SCANS THIS</div>
          <div class="qr-canvas-wrap"><canvas id="host-offer-qr"></canvas></div>
          <div class="qr-meta">${meta.bytes} chars • ${escapeHtml(meta.label)} • Zero Server</div>
        </div>
        <p class="muted" style="text-align:center;">
          ${this.lang === 'ca'
            ? '1) El teu amic prem "Unir-se per QR" i escaneja aquest codi. 2) Escaneja el seu QR d’acceptació!'
            : '1) Friend taps "Join via QR" & scans this code. 2) Tap below to scan their Accept QR back!'}
        </p>
        <button type="button" class="btn btn-gold btn-full" id="btn-host-scan-answer">
          ${getSpriteSvg('camera', { size: 18 })} ${escapeHtml(this.tr('scanAnswerBtn'))}
        </button>
        <div class="btn-stack">
          <button type="button" class="btn btn-ghost btn-sm" id="btn-copy-offer">
            ${getSpriteSvg('copy', { size: 15 })} ${escapeHtml(this.tr('copyCode'))}
          </button>
          <button type="button" class="btn btn-ghost btn-sm" id="btn-regen-offer">Refresh QR</button>
        </div>
        <details style="font-size:0.78rem;color:var(--muted);">
          <summary style="cursor:pointer;font-weight:700;">Show raw code (for chat / no-camera)</summary>
          <textarea readonly id="host-offer-code-text" class="code-textarea" style="margin-top:6px;">${escapeHtml(offerCode)}</textarea>
        </details>
      `;

      const canvas = this.qrDialogBody.querySelector('#host-offer-qr');
      await renderQrToCanvas(canvas, offerCode, { width: 232 });

      this.qrDialogBody.querySelector('#btn-host-scan-answer').addEventListener('click', () => {
        sound.playTap();
        this.qrDialog.close();
        this.pendingScanPurpose = 'host_answer';
        this.openScannerModal(this.lang === 'ca' ? 'Escaneja el QR de l’Amic' : 'Scan Friend’s Accept QR');
      });

      this.qrDialogBody.querySelector('#btn-copy-offer').addEventListener('click', async () => {
        try {
          await navigator.clipboard.writeText(offerCode);
          this.showToast('Invite code copied!');
        } catch {
          this.showToast('Copy failed — use raw code below');
        }
      });

      this.qrDialogBody.querySelector('#btn-regen-offer').addEventListener('click', () => {
        sound.playTap();
        this.openHostInviteQrModal();
      });
    } catch (err) {
      this.qrDialogBody.innerHTML = `<p class="muted">Could not build QR offer: ${escapeHtml(err.message)}</p>`;
    }
  }

  openScannerModal(title) {
    this.scanDialogTitle.textContent = title;
    this.scanStatus.textContent = this.lang === 'ca'
      ? 'Apunta la càmera al codi QR de La Colla…'
      : 'Point your camera at a La Colla QR code…';
    this.scanPasteArea.hidden = true;
    this.scanPasteInput.value = '';
    if (!this.scanDialog.open) this.scanDialog.showModal();

    this.scanner.start(
      this.scanVideo,
      (code) => this.handleScannedCode(code),
      (err) => {
        const msg = (err.message || 'Camera unavailable').replace(/\.$/, '');
        this.scanStatus.textContent = `${msg}. Use Scan QR Photo or Paste Code below.`;
        this.scanPasteArea.hidden = false;
      }
    );
  }

  async handleScannedCode(rawCode) {
    this.scanner.stop();
    const purpose = this.pendingScanPurpose;
    if (this.scanDialog.open) this.scanDialog.close();

    if (purpose === 'join_offer') {
      this.qrDialogTitle.textContent = this.lang === 'ca' ? 'Mostra aquest QR a l’Amfitrió' : 'Show This QR to Host';
      this.qrDialogBody.innerHTML = `<p class="muted">Building direct P2P answer…</p>`;
      this.qrDialog.showModal();

      try {
        const { answerCode, roomCode, hostName } = await this.net.joinWithOfferCode(rawCode, this.getMyProfile());
        this.activeAnswerCode = answerCode;
        const meta = describeQrCompactness(answerCode);

        this.qrDialogBody.innerHTML = `
          <div class="qr-stage">
            <div class="section-kicker">${getSpriteSvg('qr', { size: 16 })} STEP 2 — HOST SCANS THIS BACK</div>
            <div class="qr-canvas-wrap"><canvas id="guest-answer-qr"></canvas></div>
            <div class="qr-meta">Joining ${escapeHtml(hostName)} (${escapeHtml(roomCode)}) • ${meta.bytes} chars</div>
          </div>
          <p class="muted" style="text-align:center;">
            ${this.lang === 'ca'
              ? 'Quan l’amfitrió escanegi aquest QR, entraràs automàticament a la sala P2P!'
              : 'As soon as the Host scans this QR, your phones lock in directly over WebRTC!'}
          </p>
          <button type="button" class="btn btn-ghost btn-full btn-sm" id="btn-copy-answer">
            ${getSpriteSvg('copy', { size: 15 })} ${escapeHtml(this.tr('copyCode'))}
          </button>
          <details style="font-size:0.78rem;color:var(--muted);">
            <summary style="cursor:pointer;font-weight:700;">Show raw accept code (for chat / no-camera)</summary>
            <textarea readonly id="guest-answer-code-text" class="code-textarea" style="margin-top:6px;">${escapeHtml(answerCode)}</textarea>
          </details>
        `;
        await renderQrToCanvas(this.qrDialogBody.querySelector('#guest-answer-qr'), answerCode, { width: 232 });
        this.qrDialogBody.querySelector('#btn-copy-answer').addEventListener('click', async () => {
          try {
            await navigator.clipboard.writeText(answerCode);
            this.showToast('Accept code copied!');
          } catch {}
        });
      } catch (err) {
        this.qrDialogBody.innerHTML = `<p class="muted" style="color:#FF8E99;">${escapeHtml(err.message)}</p>`;
      }
    } else if (purpose === 'host_answer') {
      try {
        const { guestName } = await this.net.acceptGuestAnswer(this.activeSlotId, rawCode);
        this.showToast(`Linking P2P with ${guestName}…`);
      } catch (err) {
        sound.playWobble();
        this.showToast(err.message || 'Invalid Accept QR', 3500);
      }
    }
  }

  openRulesDialog() {
    this.rulesDialogBody.innerHTML = `
      <div class="field-group">
        <div class="section-kicker">${getSpriteSvg('flame', { size: 15 })} THE GOAL</div>
        <p class="muted">
          ${this.lang === 'ca'
            ? 'Sou una colla de Festa Major! Supereu 5 rondes cooperatives i picants per coronar el Castell (Nivell 10) abans de perdre les 3 Barretines.'
            : 'Your friend group is a chaotic Festa Major colla! Survive 5 edgy co-op rounds to crown your Castell (Tier 10) before losing all 3 Barretines.'}
        </p>
      </div>
      <div class="field-group">
        <div class="section-kicker">${getSpriteSvg('qr', { size: 15 })} SERVERLESS QR P2P</div>
        <p class="muted">
          ${this.lang === 'ca'
            ? 'Sense servidor ni comptes! L’amfitrió mostra un QR d’invitació, l’amic l’escaneja i mostra un QR de retorn. Un cop escanejat, els mòbils es connecten directament via WebRTC.'
            : 'Zero backend, zero logins! Host shows an Invite QR -> Friend scans it & shows an Accept QR back -> Host scans it -> Direct phone-to-phone WebRTC DataChannel! Works over Wi-Fi, hotspot, or cellular.'}
        </p>
      </div>
      <div class="field-group">
        <div class="section-kicker">${getSpriteSvg('spark', { size: 15 })} 4 PARTY MODES</div>
        <p class="muted">
          <strong>1. El Caganer Amagat:</strong> Secret wavelength clue & shared Porró dial.<br>
          <strong>2. Caga Tió! Blitz:</strong> Orders on your phone are for teammates’ screens + synced PINYA holds.<br>
          <strong>3. Coartada de Festa Major:</strong> Split secret clues -> stitch an alibi aloud -> match interrogation answers.<br>
          <strong>4. Veritat o Rauxa:</strong> Predict your friend’s unhinged Catalan dilemma choice!
        </p>
      </div>
    `;
    this.rulesDialog.showModal();
  }

  returnHome() {
    sound.playTap();
    this.stopHostLoops();
    this.net.reset();
    this.hostState = null;
    this.view = null;
    this.screen = 'home';
    this.stage.setState({ castellTier: 1, escandol: 20 });
    this.render();
  }

  // ==========================================================
  // RENDERING
  // ==========================================================

  updateHud() {
    const v = this.view;
    const tier = v ? v.castellTier : 1;
    const lives = v ? v.barretines : 3;
    const heat = v ? v.escandol : 20;

    document.getElementById('brand-sub').textContent = this.tr('appSub');
    this.hudTier.innerHTML = `${escapeHtml(this.tr('tierLabel'))} <strong>${tier}/10</strong>`;
    this.hudHeat.innerHTML = `${escapeHtml(this.tr('heatLabel'))} <strong>${heat}%</strong>`;

    let caps = '';
    for (let i = 0; i < 3; i++) {
      caps += `<span class="life-cap ${i >= lives ? 'lost' : ''}">${getSpriteSvg('barretina', { size: 18 })}</span>`;
    }
    this.hudLives.innerHTML = `<span class="lives-row">${caps}</span>`;

    if (v) {
      this.stageRoomLabel.textContent = `${this.tr('roomLabel')} ${v.roomCode} • ${v.players.length}P`;
      this.stageRoundLabel.textContent = v.phase === 'playing' || v.phase === 'round_result'
        ? `${this.tr('roundLabel')} ${v.roundIndex}/${v.totalRounds}`
        : v.spice.toUpperCase();
    } else {
      this.stageRoomLabel.textContent = 'BARCELONA • P2P QR';
      this.stageRoundLabel.textContent = this.spice.toUpperCase();
    }
  }

  updateLiveTimers() {
    const r = this.view?.round;
    if (!r) return;
    if (r.mode === 'coartada' && r.subPhase === 'prep') {
      const rem = Math.max(0, r.prepEndsAt - Date.now());
      const pct = Math.min(100, (rem / 26000) * 100);
      const fill = document.getElementById('prep-timer-fill');
      const lbl = document.getElementById('prep-timer-sec');
      if (fill) fill.style.width = `${pct}%`;
      if (lbl) lbl.textContent = `${Math.ceil(rem / 1000)}s`;
    }
    if (r.mode === 'tio' && r.subPhase === 'blitz') {
      const rem = Math.max(0, r.endsAt - Date.now());
      const pct = Math.min(100, (rem / 36000) * 100);
      const fill = document.getElementById('tio-timer-fill');
      const lbl = document.getElementById('tio-timer-sec');
      if (fill) fill.style.width = `${pct}%`;
      if (lbl) lbl.textContent = `${Math.ceil(rem / 1000)}s`;
    }
  }

  render() {
    this.updateHud();
    if (this.screen === 'home') {
      this.renderHome();
    } else if (this.screen === 'lobby') {
      this.renderLobby();
    } else {
      this.renderGame();
    }
  }

  renderHome() {
    const avatarsHtml = AVATARS.map((av) => `
      <button type="button" class="avatar-btn ${this.selectedAvatar === av.id ? 'selected' : ''}" data-avatar="${av.id}">
        <span style="color:${av.color}">${getSpriteSvg(av.id, { size: 24 })}</span>
        <span>${escapeHtml(t(av.name, this.lang))}</span>
      </button>
    `).join('');

    const spiceHtml = SPICE_LEVELS.map((sp) => `
      <button type="button" class="spice-btn ${this.spice === sp.id ? 'selected' : ''}" data-spice="${sp.id}">
        <strong>${escapeHtml(t(sp.label, this.lang))}</strong>
        <span>${escapeHtml(t(sp.tagline, this.lang))}</span>
      </button>
    `).join('');

    this.root.innerHTML = `
      <section class="panel">
        <div class="field-group">
          <label class="field-label" for="input-nickname">${escapeHtml(this.tr('yourName'))}</label>
          <input id="input-nickname" class="text-input" value="${escapeHtml(this.playerName)}" maxlength="18" autocomplete="nickname" />
        </div>

        <div class="field-group">
          <span class="field-label">${escapeHtml(this.tr('pickPersona'))}</span>
          <div class="avatar-grid">${avatarsHtml}</div>
        </div>

        <div class="field-group">
          <span class="field-label">${escapeHtml(this.tr('spiceLabel'))}</span>
          <div class="spice-grid">${spiceHtml}</div>
        </div>

        <div class="btn-stack">
          <button type="button" class="btn btn-primary" id="btn-host-qr">
            ${getSpriteSvg('qr', { size: 19 })} ${escapeHtml(this.tr('hostBtn'))}
          </button>
          <button type="button" class="btn btn-cobalt" id="btn-join-qr">
            ${getSpriteSvg('camera', { size: 19 })} ${escapeHtml(this.tr('joinBtn'))}
          </button>
          <button type="button" class="btn btn-gold btn-full" id="btn-solo-play">
            ${getSpriteSvg('flame', { size: 19 })} ${escapeHtml(this.tr('soloBtn'))}
          </button>
          <button type="button" class="btn btn-ghost btn-full btn-sm" id="btn-tab-demo">
            ${getSpriteSvg('spark', { size: 16 })} ${escapeHtml(this.tr('tabDemoBtn'))}
          </button>
        </div>
      </section>
    `;

    const nameInput = this.root.querySelector('#input-nickname');
    nameInput.addEventListener('input', () => {
      this.playerName = nameInput.value;
    });

    this.root.querySelectorAll('[data-avatar]').forEach((btn) => {
      btn.addEventListener('click', () => {
        sound.playTap();
        this.selectedAvatar = btn.dataset.avatar;
        this.persistProfile();
        this.renderHome();
      });
    });

    this.root.querySelectorAll('[data-spice]').forEach((btn) => {
      btn.addEventListener('click', () => {
        sound.playTap();
        this.spice = btn.dataset.spice;
        this.persistProfile();
        this.renderHome();
      });
    });

    this.root.querySelector('#btn-host-qr').addEventListener('click', () => this.launchHostQr());
    this.root.querySelector('#btn-join-qr').addEventListener('click', () => this.launchJoinQr());
    this.root.querySelector('#btn-solo-play').addEventListener('click', () => this.launchSoloPlay());
    this.root.querySelector('#btn-tab-demo').addEventListener('click', () => this.openTabSyncDialog());
  }

  renderLobby() {
    const v = this.view;
    if (!v) {
      this.root.innerHTML = `
        <section class="panel">
          <div class="section-kicker">${getSpriteSvg('qr', { size: 16 })} CONNECTING…</div>
          <p class="muted">${escapeHtml(this.tr('waitingHost'))}</p>
          <button type="button" class="btn btn-ghost" id="btn-leave-lobby">Cancel</button>
        </section>
      `;
      this.root.querySelector('#btn-leave-lobby').addEventListener('click', () => this.returnHome());
      return;
    }

    const isHost = this.net.role === 'host';
    const rosterHtml = v.players.map((p) => {
      const av = AVATARS.find((a) => a.id === p.avatar) || AVATARS[0];
      return `
        <div class="player-chip ${p.id === v.viewerId ? 'is-me' : ''}">
          <span class="status-dot ${p.connected ? '' : 'warn'}"></span>
          <span style="color:${av.color}">${getSpriteSvg(p.avatar, { size: 17 })}</span>
          <span>${escapeHtml(p.name)}</span>
          ${p.isHost ? '<span class="tag">HOST</span>' : ''}
          ${p.isBot ? '<span class="tag">BOT</span>' : ''}
        </div>
      `;
    }).join('');

    const modeOptions = [
      { id: '', label: this.lang === 'ca' ? 'Barreja Festa Major (Tots 4)' : 'Festa Major Mix (All 4 Modes)' },
      ...Object.values(MODE_META).map((m) => ({ id: m.id, label: t(m.title, this.lang) }))
    ].map((opt) => `<option value="${opt.id}" ${this.forceMode === opt.id ? 'selected' : ''}>${escapeHtml(opt.label)}</option>`).join('');

    this.root.innerHTML = `
      <section class="panel">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
          <div class="section-kicker">${getSpriteSvg('senyera', { size: 16 })} ${escapeHtml(this.tr('roomLabel'))} ${escapeHtml(v.roomCode)}</div>
          <span class="muted" style="font-size:0.75rem;">${this.net.mode.toUpperCase()} P2P</span>
        </div>
        <div class="field-group">
          <span class="field-label">${escapeHtml(this.tr('connectedPeers'))} (${v.players.length}/6)</span>
          <div class="roster-list">${rosterHtml}</div>
        </div>

        ${isHost ? `
          ${this.net.mode === 'webrtc' ? `
            <button type="button" class="btn btn-cobalt btn-full" id="btn-add-friend-qr">
              ${getSpriteSvg('qr', { size: 19 })} ${escapeHtml(this.tr('addFriendQr'))}
            </button>
          ` : ''}

          <div class="field-group">
            <label class="field-label" for="select-mode">Playlist</label>
            <select id="select-mode" class="text-input">${modeOptions}</select>
          </div>

          <div class="btn-stack">
            <button type="button" class="btn btn-primary btn-full" id="btn-start-match">
              ${getSpriteSvg('flame', { size: 19 })} ${escapeHtml(this.tr('startGame'))}
            </button>
          </div>
          <p class="muted" style="font-size:0.76rem;text-align:center;">
            ${v.players.length < 2
              ? (this.lang === 'ca' ? 'Pots afegir amics per QR o començar ara i s’hi sumaran 3 bots catalans!' : 'Add friends via QR above, or start now and 3 Catalan bot teammates will jump in!')
              : (this.lang === 'ca' ? 'Tota la colla a punt! Encén el Correfoc.' : 'Crew linked directly P2P! Ready to light the Correfoc.')}
          </p>
        ` : `
          <p class="muted">${escapeHtml(this.tr('waitingHost'))}</p>
        `}

        <button type="button" class="btn btn-ghost btn-sm" id="btn-leave-lobby">← ${escapeHtml(this.tr('backLobby'))}</button>
      </section>
    `;

    this.root.querySelector('#btn-leave-lobby').addEventListener('click', () => this.returnHome());
    if (isHost) {
      this.root.querySelector('#btn-add-friend-qr')?.addEventListener('click', () => {
        sound.playTap();
        this.openHostInviteQrModal();
      });
      const sel = this.root.querySelector('#select-mode');
      sel?.addEventListener('change', () => { this.forceMode = sel.value; });
      this.root.querySelector('#btn-start-match').addEventListener('click', () => {
        sound.playGrallaFanfare();
        startGame(this.hostState, {
          spice: this.spice,
          lang: this.lang,
          totalRounds: this.totalRounds,
          forceMode: this.forceMode || null
        });
        this.syncAllViews();
      });
    }
  }

  renderGame() {
    const v = this.view;
    if (!v) return;
    if (v.phase === 'round_result') {
      this.renderRoundResult(v);
      return;
    }
    if (v.phase === 'game_over') {
      this.renderGameOver(v);
      return;
    }
    const r = v.round;
    if (!r) return;

    if (r.mode === 'caganer') this.renderCaganer(v, r);
    else if (r.mode === 'coartada') this.renderCoartada(v, r);
    else if (r.mode === 'tio') this.renderTio(v, r);
    else if (r.mode === 'rauxa') this.renderRauxa(v, r);
  }

  // ---- MODE 1: EL CAGANER AMAGAT ----
  renderCaganer(v, r) {
    const clueGiver = v.players.find((p) => p.id === r.clueGiverId);
    const leftTxt = t(r.spectrum.left, this.lang);
    const rightTxt = t(r.spectrum.right, this.lang);

    if (r.subPhase === 'clue') {
      if (r.isClueGiver) {
        const hints = (r.spectrum.hints[this.lang] || r.spectrum.hints.en)
          .map((h) => `<button type="button" class="hint-chip" data-hint="${escapeHtml(h)}">${escapeHtml(h)}</button>`)
          .join('');
        this.root.innerHTML = `
          <section class="panel panel-paper">
            <div class="section-kicker">${getSpriteSvg('caganer', { size: 17 })} YOU ARE EL CAGANER (SECRET!)</div>
            <h2 class="panel-heading">${escapeHtml(t(r.meta.title, this.lang))}</h2>
            <p class="muted">${this.lang === 'ca'
              ? 'Només tu veus on és el Caganer. Escriu (o tria) una pista perquè la colla clavi el número!'
              : 'Only YOUR phone sees the secret target. Drop a cheeky clue so the colla nails this spot!'}</p>

            <div class="spectrum-bar">
              <span class="spectrum-left" style="color:#1D4E6B;">0 • ${escapeHtml(leftTxt)}</span>
              <span class="spectrum-right" style="color:#C82333;">${escapeHtml(rightTxt)} • 100</span>
            </div>

            <div class="dial-track-box">
              <div class="dial-ghost-row">
                <span class="dial-marker target-pin" style="left:${r.secretTarget}%;">TARGET ${r.secretTarget}</span>
              </div>
              <div class="timer-bar-bg" style="height:14px;background:linear-gradient(90deg,#2A6F97,#F4B942,#C82333);"></div>
            </div>

            <div class="field-group">
              <label class="field-label" style="color:#54465F;" for="caganer-clue-input">Your Spicy Clue</label>
              <input id="caganer-clue-input" class="text-input" maxlength="90" value="${escapeHtml(this.caganerClueDraft)}" placeholder="${this.lang === 'ca' ? 'Ex: Demanar quètxup pels calçots…' : 'e.g., Putting ketchup on calçots…'}" />
            </div>

            <div class="hint-chips">${hints}</div>

            <button type="button" class="btn btn-primary btn-full" id="btn-send-clue">
              ${getSpriteSvg('flame', { size: 18 })} Send Clue to La Colla
            </button>
          </section>
        `;

        const inp = this.root.querySelector('#caganer-clue-input');
        inp.addEventListener('input', () => { this.caganerClueDraft = inp.value; });
        this.root.querySelectorAll('[data-hint]').forEach((chip) => {
          chip.addEventListener('click', () => {
            sound.playTap();
            this.caganerClueDraft = chip.dataset.hint;
            inp.value = chip.dataset.hint;
          });
        });
        this.root.querySelector('#btn-send-clue').addEventListener('click', () => {
          const clue = inp.value.trim();
          if (!clue) {
            this.showToast('Write or tap a clue first!');
            return;
          }
          sound.playSparkBurst();
          this.sendAction({ type: 'CAGANER_CLUE', clue });
        });
      } else {
        this.root.innerHTML = `
          <section class="panel">
            <div class="section-kicker">${getSpriteSvg('caganer', { size: 17 })} ${escapeHtml(t(r.meta.title, this.lang))}</div>
            <h2 class="panel-heading">${escapeHtml(clueGiver?.name || 'Caganer')} is cooking a clue…</h2>
            <div class="spectrum-bar">
              <span class="spectrum-left">0 • ${escapeHtml(leftTxt)}</span>
              <span class="spectrum-right">${escapeHtml(rightTxt)} • 100</span>
            </div>
            <p class="muted">${this.lang === 'ca' ? 'Prepareu-vos per discutir on cau aquesta animalada!' : 'Get ready to argue loudly over where their clue lands!'}</p>
          </section>
        `;
      }
      return;
    }

    // Guess phase
    const myGuess = r.guesses[v.viewerId];
    const dialVal = myGuess ? myGuess.value : this.caganerDialDraft;
    const isLocked = Boolean(myGuess?.locked);
    const ghostMarkers = Object.entries(r.guesses).map(([pid, g]) => {
      const p = v.players.find((pl) => pl.id === pid);
      return `<span class="dial-marker" style="left:${g.value}%;opacity:${g.locked ? 1 : 0.72};">${escapeHtml(p?.name?.slice(0, 6) || '?')} ${g.value}</span>`;
    }).join('');

    this.root.innerHTML = `
      <section class="panel">
        <div class="section-kicker">${getSpriteSvg('caganer', { size: 17 })} ${escapeHtml(clueGiver?.name || 'Caganer')}’S CLUE</div>
        <h2 class="panel-heading" style="color:var(--gold);">“${escapeHtml(r.clueText)}”</h2>

        <div class="spectrum-bar">
          <span class="spectrum-left">0 • ${escapeHtml(leftTxt)}</span>
          <span class="spectrum-right">${escapeHtml(rightTxt)} • 100</span>
        </div>

        <div class="dial-track-box">
          <div class="dial-ghost-row">${ghostMarkers}</div>
          ${!r.isClueGiver ? `
            <label class="field-label" for="porro-dial-range">Porró Dial: <strong id="dial-val-readout" style="color:var(--gold);">${dialVal}</strong> / 100</label>
            <input id="porro-dial-range" class="porro-slider" type="range" min="0" max="100" step="1" value="${dialVal}" aria-valuetext="${dialVal} out of 100" ${isLocked ? 'disabled' : ''} />
          ` : `
            <div class="clue-card">Secret Target: <strong>${r.secretTarget}</strong> — Don’t give it away with your eyebrows!</div>
          `}
        </div>

        ${!r.isClueGiver ? `
          <button type="button" class="btn btn-gold btn-full" id="btn-lock-dial" ${isLocked ? 'disabled' : ''}>
            ${isLocked ? 'Locked In! Waiting for Colla…' : `${this.tr('lockIn')} (${dialVal})`}
          </button>
        ` : (this.net.role === 'host' ? `
          <button type="button" class="btn btn-primary btn-full" id="btn-force-reveal">Reveal Now!</button>
        ` : `<p class="muted">Watch your crew sweat while they steer the dial…</p>`)}
      </section>
    `;

    const slider = this.root.querySelector('#porro-dial-range');
    if (slider) {
      const syncSliderCss = () => {
        slider.style.setProperty('--attr-min', slider.min || '0');
        slider.style.setProperty('--attr-max', slider.max || '100');
        slider.style.setProperty('--control-value', slider.value);
        slider.setAttribute('aria-valuetext', `${slider.value} out of 100`);
        const ro = this.root.querySelector('#dial-val-readout');
        if (ro) ro.textContent = slider.value;
        const lockBtn = this.root.querySelector('#btn-lock-dial');
        if (lockBtn && !isLocked) lockBtn.textContent = `${this.tr('lockIn')} (${slider.value})`;
      };
      syncSliderCss();
      slider.addEventListener('input', () => {
        this.caganerDialDraft = Number(slider.value);
        syncSliderCss();
      });
      slider.addEventListener('change', () => {
        sound.playTap();
        this.sendAction({ type: 'CAGANER_SLIDE', value: Number(slider.value), lock: false });
      });
    }

    this.root.querySelector('#btn-lock-dial')?.addEventListener('click', () => {
      sound.playSparkBurst();
      const val = slider ? Number(slider.value) : this.caganerDialDraft;
      this.sendAction({ type: 'CAGANER_SLIDE', value: val, lock: true });
    });

    this.root.querySelector('#btn-force-reveal')?.addEventListener('click', () => {
      sound.playSparkBurst();
      this.sendAction({ type: 'CAGANER_FORCE_LOCK' });
    });
  }

  // ---- MODE 2: COARTADA DE FESTA MAJOR ----
  renderCoartada(v, r) {
    if (r.subPhase === 'prep') {
      const cluesHtml = r.myClues.map((c) => `<div class="clue-card">${escapeHtml(t(c, this.lang))}</div>`).join('');
      const rem = Math.max(0, Math.ceil((r.prepEndsAt - Date.now()) / 1000));
      this.root.innerHTML = `
        <section class="panel">
          <div style="display:flex;justify-content:space-between;align-items:center;">
            <div class="section-kicker">${getSpriteSvg('drac', { size: 17 })} ${escapeHtml(t(r.meta.title, this.lang))}</div>
            <strong id="prep-timer-sec" style="color:var(--gold);">${rem}s</strong>
          </div>
          <div class="timer-bar-bg"><div id="prep-timer-fill" class="timer-bar-fill" style="width:100%;"></div></div>

          <div class="newspaper-banner">
            <div style="font-size:0.65rem;font-weight:900;letter-spacing:0.12em;color:#C82333;">DIARI DEL CAOS • EXTRA</div>
            <h3>${escapeHtml(t(r.kase.headline, this.lang))}</h3>
            <p class="muted" style="color:#44354F;font-size:0.82rem;">${escapeHtml(t(r.kase.brief, this.lang))}</p>
          </div>

          <div class="field-group">
            <span class="field-label">ONLY ON YOUR PHONE — SHOUT & SYNC YOUR ALIBI!</span>
            ${cluesHtml}
          </div>

          ${this.net.role === 'host' ? `
            <button type="button" class="btn btn-primary btn-full" id="btn-start-interrogation">
              Story Ready! Start Interrogation →
            </button>
          ` : `<p class="muted">Talk fast! Every friend holds different clues…</p>`}
        </section>
      `;
      this.root.querySelector('#btn-start-interrogation')?.addEventListener('click', () => {
        sound.playPinyaDrum();
        this.sendAction({ type: 'COARTADA_START_EXAM' });
      });
      return;
    }

    // Interrogation subphase
    const qObj = r.kase.currentQuestion;
    const letters = ['A', 'B', 'C', 'D'];
    const optsHtml = qObj.options.map((opt, idx) => `
      <button type="button" class="option-btn ${r.myAnswer === idx ? 'selected' : ''}" data-opt="${idx}" ${r.myAnswer !== null ? 'disabled' : ''}>
        <span class="opt-letter">${letters[idx]}</span>
        <span>${escapeHtml(t(opt, this.lang))}</span>
      </button>
    `).join('');

    this.root.innerHTML = `
      <section class="panel">
        <div style="display:flex;justify-content:space-between;align-items:center;">
          <div class="section-kicker">${getSpriteSvg('drac', { size: 17 })} INTERROGATION Q${r.qIndex + 1}/${r.kase.questionCount}</div>
          <span class="muted" style="font-size:0.78rem;">${r.answeredIds.length}/${v.players.length} answered</span>
        </div>
        <h2 class="panel-heading">${escapeHtml(t(qObj.q, this.lang))}</h2>
        <p class="muted">${this.lang === 'ca' ? 'No mireu les pantalles dels altres! Coincidiu en la resposta!' : 'No peeking! Pick the SAME answer as your crew to beat the inspector!'}</p>
        <div class="option-grid">${optsHtml}</div>
      </section>
    `;

    this.root.querySelectorAll('[data-opt]').forEach((btn) => {
      btn.addEventListener('click', () => {
        sound.playTap();
        this.sendAction({ type: 'COARTADA_ANSWER', optionIndex: Number(btn.dataset.opt) });
      });
    });
  }

  // ---- MODE 3: CAGA TIÓ! BLITZ ----
  renderTio(v, r) {
    const rem = Math.max(0, Math.ceil((r.endsAt - Date.now()) / 1000));
    const order = r.myOrder;
    const targetOwner = order ? v.players.find((p) => p.id === order.targetOwnerId) : null;
    const isBotTarget = Boolean(targetOwner?.isBot);

    const formatOrderText = (ord) => {
      if (!ord) return 'STAND BY…';
      const valLabel = ord.control.type === 'toggle'
        ? (ord.targetValue ? 'ON' : 'OFF')
        : String(ord.targetValue);
      return t(ord.control.verb, this.lang).replace('{v}', valLabel);
    };

    const botShoutsHtml = (r.botShouts || []).map((bs) => `
      <div class="bot-shout-strip">
        ${escapeHtml(bs.fromName)} yells to YOU: <u>${escapeHtml(formatOrderText(bs.order))}</u>
      </div>
    `).join('');

    const pinyaActive = Boolean(r.pinyaEvent?.active);
    const pinyaCount = pinyaActive ? Object.keys(r.pinyaEvent.holders || {}).length : 0;
    const iHoldPinya = Boolean(r.pinyaEvent?.holders?.[v.viewerId]);

    const boardHtml = r.myBoard.map((ctrl) => {
      const val = r.controlValues[ctrl.instanceId];
      const lbl = t(ctrl.label, this.lang);
      if (ctrl.type === 'tap') {
        return `
          <div class="console-module" style="border-color:${ctrl.color};">
            <div class="console-head"><span style="color:${ctrl.color};">${escapeHtml(lbl)}</span><span>HITS: ${Number(val) || 0}</span></div>
            <button type="button" class="btn btn-primary btn-full" data-tio-tap="${ctrl.instanceId}" data-cur="${Number(val) || 0}">
              ${getSpriteSvg('tio', { size: 19 })} ${escapeHtml(lbl)}!
            </button>
          </div>
        `;
      }
      if (ctrl.type === 'toggle') {
        const on = Boolean(val);
        return `
          <div class="console-module" style="border-color:${ctrl.color};">
            <label class="console-head" style="cursor:pointer;">
              <span style="color:${ctrl.color};">${escapeHtml(lbl)} — <strong>${on ? 'ON' : 'OFF'}</strong></span>
              <input type="checkbox" switch data-tio-toggle="${ctrl.instanceId}" ${on ? 'checked' : ''} aria-label="${escapeHtml(lbl)}" />
            </label>
          </div>
        `;
      }
      // slider 1..5
      const numVal = Number(val) || 1;
      return `
        <div class="console-module" style="border-color:${ctrl.color};">
          <div class="console-head">
            <label for="sl_${ctrl.instanceId}" style="color:${ctrl.color};">${escapeHtml(lbl)}</label>
            <strong>${numVal} / 5</strong>
          </div>
          <input id="sl_${ctrl.instanceId}" class="porro-slider" type="range" min="1" max="5" step="1" value="${numVal}" data-tio-slider="${ctrl.instanceId}" />
        </div>
      `;
    }).join('');

    this.root.innerHTML = `
      <section class="panel">
        <div style="display:flex;justify-content:space-between;align-items:center;">
          <div class="section-kicker">${getSpriteSvg('tio', { size: 17 })} CAGA TIÓ! (${r.completed}/${r.targetScore})</div>
          <strong id="tio-timer-sec" style="color:var(--gold);">${rem}s</strong>
        </div>
        <div class="timer-bar-bg"><div id="tio-timer-fill" class="timer-bar-fill" style="width:${Math.min(100, (rem / 36) * 100)}%;"></div></div>

        ${pinyaActive ? `
          <div class="pinya-banner">
            <div style="font-size:0.74rem;font-weight:900;letter-spacing:0.1em;color:var(--gold);">SYNC ALERT • ${pinyaCount}/${v.players.length} HOLDING</div>
            <button type="button" class="btn btn-gold btn-full" id="btn-pinya-hold" style="margin-top:8px;">
              ${iHoldPinya ? 'HOLDING PINYA!! KEEP IT UP!' : escapeHtml(this.tr('pinyaHold'))}
            </button>
          </div>
        ` : ''}

        <div class="order-banner">
          <div class="order-target-pill">
            ${targetOwner ? `YELL AT ${escapeHtml(targetOwner.name.toUpperCase())}'S PHONE:` : 'ORDER:'}
          </div>
          <div class="order-command">${escapeHtml(formatOrderText(order))}</div>
          ${isBotTarget ? `
            <button type="button" class="btn btn-gold btn-sm" id="btn-yell-bot" style="margin-top:4px;">
              Shout at ${escapeHtml(targetOwner.name)}!
            </button>
          ` : ''}
        </div>

        ${botShoutsHtml}

        <div class="tio-console">${boardHtml}</div>
      </section>
    `;

    this.root.querySelector('#btn-yell-bot')?.addEventListener('click', () => {
      sound.playTioKnock();
      this.sendAction({ type: 'TIO_YELL_BOT' });
    });

    const pinyaBtn = this.root.querySelector('#btn-pinya-hold');
    if (pinyaBtn) {
      pinyaBtn.addEventListener('pointerdown', () => {
        sound.playPinyaDrum();
        this.sendAction({ type: 'TIO_PINYA_HOLD', holding: true });
      });
      pinyaBtn.addEventListener('click', () => {
        if (!iHoldPinya) this.sendAction({ type: 'TIO_PINYA_HOLD', holding: true });
      });
    }

    this.root.querySelectorAll('[data-tio-tap]').forEach((btn) => {
      btn.addEventListener('click', () => {
        sound.playTioKnock();
        const cur = Number(btn.dataset.cur) || 0;
        this.sendAction({ type: 'TIO_CONTROL', instanceId: btn.dataset.tioTap, value: cur + 1 });
      });
    });

    this.root.querySelectorAll('[data-tio-toggle]').forEach((inp) => {
      inp.addEventListener('change', () => {
        sound.playTap();
        this.sendAction({ type: 'TIO_CONTROL', instanceId: inp.dataset.tioToggle, value: inp.checked });
      });
    });

    this.root.querySelectorAll('[data-tio-slider]').forEach((sl) => {
      sl.style.setProperty('--attr-min', '1');
      sl.style.setProperty('--attr-max', '5');
      sl.style.setProperty('--control-value', sl.value);
      sl.addEventListener('input', () => {
        sl.style.setProperty('--control-value', sl.value);
      });
      sl.addEventListener('change', () => {
        sound.playTap();
        this.sendAction({ type: 'TIO_CONTROL', instanceId: sl.dataset.tioSlider, value: Number(sl.value) });
      });
    });
  }

  // ---- MODE 4: VERITAT O RAUXA ----
  renderRauxa(v, r) {
    const hotPlayer = v.players.find((p) => p.id === r.hotSeatId);
    const letters = ['A', 'B', 'C', 'D'];

    const optsHtml = r.dilemma.options.map((opt, idx) => `
      <button type="button" class="option-btn ${r.myChoice === idx ? 'selected' : ''}" data-rauxa-opt="${idx}" ${r.myChoice !== null ? 'disabled' : ''}>
        <span class="opt-letter">${letters[idx]}</span>
        <span>${escapeHtml(t(opt, this.lang))}</span>
      </button>
    `).join('');

    if (r.subPhase === 'hotseat') {
      if (r.isHotSeat) {
        this.root.innerHTML = `
          <section class="panel panel-paper">
            <div class="section-kicker">${getSpriteSvg('porro', { size: 17 })} YOU ARE AL FOC (HOT SEAT!)</div>
            <h2 class="panel-heading">${escapeHtml(t(r.dilemma.prompt, this.lang))}</h2>
            <p class="muted">${this.lang === 'ca' ? 'Tria en secret què faries de veritat!' : 'Secretly lock in what you would ACTUALLY do!'}</p>
            <div class="option-grid">${optsHtml}</div>
          </section>
        `;
      } else {
        this.root.innerHTML = `
          <section class="panel">
            <div class="section-kicker">${getSpriteSvg('porro', { size: 17 })} HOT SEAT: ${escapeHtml(hotPlayer?.name || 'Friend')}</div>
            <h2 class="panel-heading">${escapeHtml(t(r.dilemma.prompt, this.lang))}</h2>
            <p class="muted">Waiting for ${escapeHtml(hotPlayer?.name || 'them')} to lock in their shameful truth…</p>
          </section>
        `;
      }
    } else {
      // Predict phase
      if (r.isHotSeat) {
        this.root.innerHTML = `
          <section class="panel">
            <div class="section-kicker">${getSpriteSvg('porro', { size: 17 })} KEEP A POKER FACE!</div>
            <h2 class="panel-heading">Your colla is psychoanalyzing you…</h2>
            <p class="muted">${r.predictedIds.length}/${v.players.length - 1} friends have voted.</p>
          </section>
        `;
      } else {
        this.root.innerHTML = `
          <section class="panel">
            <div class="section-kicker">${getSpriteSvg('porro', { size: 17 })} PREDICT ${escapeHtml((hotPlayer?.name || 'FRIEND').toUpperCase())}!</div>
            <h2 class="panel-heading">${escapeHtml(t(r.dilemma.prompt, this.lang))}</h2>
            <p class="muted">Debate aloud & guess what ${escapeHtml(hotPlayer?.name || 'they')} secretly picked! (${r.predictedIds.length}/${v.players.length - 1} voted)</p>
            <div class="option-grid">${optsHtml}</div>
          </section>
        `;
      }
    }

    this.root.querySelectorAll('[data-rauxa-opt]').forEach((btn) => {
      btn.addEventListener('click', () => {
        sound.playSparkBurst();
        const idx = Number(btn.dataset.rauxaOpt);
        this.sendAction({
          type: r.subPhase === 'hotseat' ? 'RAUXA_HOTSEAT' : 'RAUXA_PREDICT',
          optionIndex: idx
        });
      });
    });
  }

  // ---- ROUND RESULT & PACTE DEL DIABLE ----
  renderRoundResult(v) {
    const res = v.lastResult;
    if (!res) return;
    const isHost = this.net.role === 'host';

    let extraHtml = '';
    if (res.mode === 'caganer' && res.revealData) {
      const { target, average } = res.revealData;
      extraHtml = `
        <div class="dial-track-box">
          <div class="dial-ghost-row">
            <span class="dial-marker target-pin" style="left:${target}%;">TARGET ${target}</span>
            <span class="dial-marker" style="left:${average}%;top:18px;">CREW ${average}</span>
          </div>
          <div class="timer-bar-bg" style="height:12px;margin-top:20px;background:linear-gradient(90deg,#2A6F97,#F4B942,#C82333);"></div>
        </div>
      `;
    } else if (res.mode === 'rauxa' && res.revealData) {
      const chosenOpt = res.revealData.dilemma.options[res.revealData.hotSeatChoice];
      extraHtml = `<div class="clue-card"><strong>${escapeHtml(res.revealData.hotSeatName)} picked:</strong> “${escapeHtml(t(chosenOpt, this.lang))}”</div>`;
    }

    this.root.innerHTML = `
      <section class="panel">
        <span class="result-badge ${res.success ? 'win' : 'fail'}">
          ${res.success ? 'CASTELL UP!' : 'CASTELL WOBBLE!'} • ${res.deltaTier >= 0 ? `+${res.deltaTier}` : res.deltaTier} TIER
        </span>
        <h2 class="panel-heading">${escapeHtml(t(res.headline, this.lang))}</h2>
        <p class="muted">${escapeHtml(t(res.detail, this.lang))}</p>
        ${extraHtml}

        ${res.pact && !v.pactUsedThisRound ? `
          <div class="pact-box">
            <div class="section-kicker">${getSpriteSvg('diable', { size: 17 })} REDEMPTION DARE</div>
            <p class="muted" style="color:var(--paper);">${escapeHtml(t(res.pact, this.lang))}</p>
            ${isHost ? `
              <button type="button" class="btn btn-gold btn-sm" id="btn-redeem-pact">
                ${escapeHtml(this.tr('pactBtn'))}
              </button>
            ` : `<span class="muted" style="font-size:0.75rem;">Host can confirm once the crew does the dare!</span>`}
          </div>
        ` : (v.pactUsedThisRound ? `<div class="clue-card">Pacte del Diable fulfilled! +1 Barretina restored!</div>` : '')}

        ${isHost ? `
          <button type="button" class="btn btn-primary btn-full" id="btn-next-round">
            ${escapeHtml(this.tr('nextRound'))} →
          </button>
        ` : `<p class="muted">Waiting for Host to launch next round…</p>`}
      </section>
    `;

    this.root.querySelector('#btn-redeem-pact')?.addEventListener('click', () => {
      redeemDevilPact(this.hostState);
      this.syncAllViews();
    });

    this.root.querySelector('#btn-next-round')?.addEventListener('click', () => {
      sound.playTap();
      startNextRound(this.hostState, this.forceMode || null);
      this.syncAllViews();
    });
  }

  // ---- GAME OVER FINALE ----
  renderGameOver(v) {
    const isHost = this.net.role === 'host';
    const rank = v.rank;
    const histHtml = v.history.map((h) => `
      <span class="player-chip" style="border-color:${h.success ? '#2E8B57' : '#C82333'};">
        R${h.round} ${escapeHtml(h.mode.toUpperCase())} ${h.success ? '✓' : '✕'}
      </span>
    `).join('');

    this.root.innerHTML = `
      <section class="panel panel-paper">
        <div class="section-kicker">${getSpriteSvg('senyera', { size: 17 })} FESTA MAJOR FINALE</div>
        <h2 class="panel-heading">${escapeHtml(t(rank.title, this.lang))}</h2>
        <p class="muted">${escapeHtml(t(rank.blurb, this.lang))}</p>

        <div class="btn-stack" style="text-align:center;">
          <div class="clue-card" style="background:rgba(26,19,32,0.06);">
            <div style="font-size:0.7rem;color:#54465F;">FINAL CASTELL</div>
            <strong style="font-size:1.35rem;color:#C82333;">${v.castellTier} / 10</strong>
          </div>
          <div class="clue-card" style="background:rgba(26,19,32,0.06);">
            <div style="font-size:0.7rem;color:#54465F;">ESCÀNDOL HEAT</div>
            <strong style="font-size:1.35rem;color:#E05A2B;">${v.escandol}%</strong>
          </div>
        </div>

        <div class="roster-list">${histHtml}</div>

        ${isHost ? `
          <div class="btn-stack">
            <button type="button" class="btn btn-primary" id="btn-play-again">${escapeHtml(this.tr('playAgain'))}</button>
            <button type="button" class="btn btn-ghost" id="btn-back-home">${escapeHtml(this.tr('backLobby'))}</button>
          </div>
        ` : `
          <button type="button" class="btn btn-ghost btn-full" id="btn-back-home">${escapeHtml(this.tr('backLobby'))}</button>
        `}
      </section>
    `;

    this.root.querySelector('#btn-play-again')?.addEventListener('click', () => {
      sound.playGrallaFanfare();
      startGame(this.hostState, { spice: this.spice, lang: this.lang, totalRounds: this.totalRounds, forceMode: this.forceMode || null });
      this.syncAllViews();
    });

    this.root.querySelector('#btn-back-home')?.addEventListener('click', () => this.returnHome());
  }
}

window.laCollaApp = new LaCollaApp();
