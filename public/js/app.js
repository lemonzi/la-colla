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
  replacePlayerId,
  runBotStep,
  startGame,
  startNextRound,
  tickHostTimers
} from './game-engine.js';
import { CollaNetwork } from './p2p.js';
import { QrScanner, decodeQrFromImageFile } from './qr-scanner.js';
import {
  buildInviteUrl,
  buildRoomUrl,
  describeQrCompactness,
  extractRoomId,
  extractSignalCode
} from './sdp-codec.js';
import { getSpriteSvg } from './sprites.js';
import { FestaStage } from './stage-canvas.js';

const DEFAULT_NAMES = ['Jordi', 'Laia', 'Marc', 'Clara', 'Pol', 'Berta', 'Arnau', 'Mireia'];

const MODE_NAMES_CA = {
  caganer: 'CAGANER',
  tio: 'TIÓ',
  coartada: 'COARTADA',
  rauxa: 'RAUXA'
};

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
    this.lang = 'ca';
    this.spice = this.saved.spice || 'correfoc';
    this.selectedAvatar = this.saved.avatar || 'diable';
    this.playerName = this.saved.name || 'Jordi';
    this.totalRounds = 5;
    this.forceMode = '';

    this.screen = 'home'; // 'home' | 'lobby' | 'game'
    this.hostState = null;
    this.view = null;
    this.lastFxSeq = 0;

    // Estat de la connexió QR
    this.activeSlotId = null;
    this.activeOfferCode = '';
    this.activeOfferUrl = '';
    this.activeAnswerCode = '';
    this.pendingScanPurpose = null; // 'join_offer' | 'host_answer'
    this.connectingStatus = '';

    // Esborranys locals perquè els re-renders no esborrin l'entrada
    this.caganerClueDraft = '';
    this.caganerDialDraft = 50;
    this.tabRoomDraft = 'FOC-42';

    // Referències DOM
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
      onPeerRenamed: ({ oldId, peerId, profile }) => this.onHostPeerRenamed(oldId, peerId, profile),
      onPeerDisconnected: ({ peerId, profile }) => this.onHostPeerDisconnected(peerId, profile),
      onGuestConnected: ({ roomCode, hostName }) => this.onGuestConnected(roomCode, hostName),
      onHostDisconnected: () => this.onHostDisconnected(),
      onIceStatus: (info) => this.onIceStatus(info),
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
    this.checkUrlInviteHash();
    window.addEventListener('hashchange', () => this.checkUrlInviteHash());
  }

  checkUrlInviteHash() {
    const hash = window.location.hash || '';
    if (hash.startsWith('#r=')) {
      const roomId = extractRoomId(hash);
      if (!roomId) return;
      try {
        history.replaceState(null, '', window.location.pathname + window.location.search);
      } catch {}
      this.joinPeerRoomByCode(roomId);
      return;
    }
    if (hash.startsWith('#j=')) {
      const signalCode = extractSignalCode(hash);
      if (!signalCode) return;
      try {
        history.replaceState(null, '', window.location.pathname + window.location.search);
      } catch {}
      this.joinFromOfferCode(signalCode);
    }
  }

  tr(key) {
    return UI_STRINGS.ca[key] || key;
  }

  initChrome() {
    document.getElementById('brand-icon').innerHTML = getSpriteSvg('flame', { size: 22 });
    this.updateSoundButton();

    document.getElementById('btn-sound').addEventListener('click', () => {
      sound.setMuted(!sound.muted);
      if (!sound.muted) sound.playTap();
      this.updateSoundButton();
    });

    document.getElementById('btn-rules').addEventListener('click', () => {
      sound.playTap();
      this.openRulesDialog();
    });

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
      this.scanStatus.textContent = 'Analitzant foto del codi QR…';
      try {
        const decoded = await decodeQrFromImageFile(file);
        this.handleScannedCode(decoded);
      } catch (err) {
        this.scanStatus.textContent = err.message || 'No s’ha pogut llegir cap QR en aquesta foto.';
      }
    });

    this.timerUiId = setInterval(() => this.updateLiveTimers(), 200);
  }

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
  // CICLE DE VIDA I SINCRONITZACIÓ P2P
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
    const hostView = buildPlayerView(this.hostState, this.net.localId);
    this.applyIncomingView(hostView);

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

    if (view.phase === 'playing' && (prevPhase !== 'playing' || prevMode !== view.round?.mode || prevSub !== view.round?.subPhase)) {
      this.caganerClueDraft = '';
      this.caganerDialDraft = 50;
    }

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
    this.connectingStatus = '';
    sound.playQrLock();
    this.stage.burst('fireworks');
    if (this.qrDialog.open && this.net.mode === 'webrtc') this.qrDialog.close();
    this.showToast(`${profile.name} s’ha unit a La Colla!`);
    this.syncAllViews();
  }

  onHostPeerRenamed(oldId, peerId, profile) {
    if (!this.hostState) return;
    replacePlayerId(this.hostState, oldId, { ...profile, id: peerId });
    this.syncAllViews();
  }

  onIceStatus({ state, guestName, message }) {
    if (state === 'checking') {
      this.connectingStatus = `Verificant connexió P2P${guestName ? ` amb ${guestName}` : ''}…`;
      this.showToast(this.connectingStatus, 2500);
    } else if (state === 'failed') {
      this.connectingStatus = 'La xarxa bloqueja la connexió directa (NAT estricte). Prova el mode 1-QR o connecteu-vos al mateix Wi-Fi!';
      sound.playWobble();
      this.showToast(this.connectingStatus, 4500);
    } else if (state === 'error' && message) {
      this.showToast(message, 3200);
    }
  }

  onHostPeerDisconnected(peerId, profile) {
    if (!this.hostState) return;
    removeOrMarkOffline(this.hostState, peerId);
    this.showToast(`${profile?.name || 'Un amic'} s’ha desconnectat.`);
    this.syncAllViews();
  }

  onGuestConnected(roomCode, hostName) {
    this.connectingStatus = '';
    sound.playQrLock();
    this.stage.burst('fireworks');
    if (this.qrDialog.open) this.qrDialog.close();
    this.showToast(`Connectat a la sala ${hostName || roomCode}!`);
  }

  onHostDisconnected() {
    sound.playWobble();
    this.showToast('S’ha perdut la connexió amb el Cap de Colla.');
  }

  onNetMessage(from, msg) {
    if (!msg) return;
    if (this.net.role === 'host') {
      if (!this.hostState) return;
      if (msg.kind === 'HELLO' && msg.profile) {
        replacePlayerId(this.hostState, from, { ...msg.profile, id: from });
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
  // INICI DE PARTIDES I CONNEXIÓ QR (1-SCAN + FALLBACK OFFLINE)
  // ==========================================================

  async launchHostQr() {
    sound.playTap();
    this.persistProfile();
    this.screen = 'lobby';
    this.view = null;
    this.connectingStatus = 'Obrint sala P2P en 1 sol QR…';
    this.render();

    try {
      const { roomCode } = await this.net.startPeerHost(this.getMyProfile());
      this.connectingStatus = '';
      this.hostState = createInitialState({
        roomCode,
        hostPlayer: this.getMyProfile(),
        lang: 'ca',
        spice: this.spice,
        totalRounds: this.totalRounds,
        playStyle: 'p2p'
      });
      this.startHostLoops();
      this.syncAllViews();
    } catch (err) {
      this.showToast(err.message || 'Sense senyalitzador — canviant a Mode Sense Internet (QR doble).', 3800);
      this.launchOfflineHostQr();
    }
  }

  launchOfflineHostQr() {
    sound.playTap();
    this.persistProfile();
    this.connectingStatus = '';
    const { roomCode } = this.net.startWebRtcHost(this.getMyProfile());
    this.hostState = createInitialState({
      roomCode,
      hostPlayer: this.getMyProfile(),
      lang: 'ca',
      spice: this.spice,
      totalRounds: this.totalRounds,
      playStyle: 'p2p'
    });
    this.startHostLoops();
    this.syncAllViews();
    this.openHostInviteQrModal();
  }

  async joinPeerRoomByCode(roomId) {
    this.persistProfile();
    this.screen = 'lobby';
    this.view = null;
    this.connectingStatus = `Connectant a la sala ${roomId}…`;
    this.render();

    try {
      await this.net.joinPeerRoom(roomId, this.getMyProfile());
    } catch (err) {
      this.connectingStatus = '';
      sound.playWobble();
      this.showToast(err.message || 'No s’ha pogut entrar a la sala.', 4200);
      this.screen = 'home';
      this.render();
    }
  }

  launchJoinQr() {
    sound.playTap();
    this.persistProfile();
    this.pendingScanPurpose = 'join_offer';
    this.openScannerModal('Escaneja el QR del Cap de Colla');
  }

  launchSoloPlay() {
    sound.playGrallaFanfare();
    this.persistProfile();
    const { roomCode } = this.net.startSolo(this.getMyProfile());
    this.hostState = createInitialState({
      roomCode,
      hostPlayer: this.getMyProfile(),
      lang: 'ca',
      spice: this.spice,
      totalRounds: this.totalRounds,
      playStyle: 'solo'
    });
    startGame(this.hostState, { spice: this.spice, lang: 'ca', totalRounds: this.totalRounds });
    this.startHostLoops();
    this.syncAllViews();
  }

  openTabSyncDialog() {
    sound.playTap();
    this.persistProfile();
    this.qrDialogTitle.textContent = 'Prova en 2 Pestanyes';
    this.qrDialogBody.innerHTML = `
      <p class="muted">Obre aquesta pàgina en una segona pestanya del navegador per provar pantalles asimètriques reals sense càmera.</p>
      <div class="field-group">
        <label class="field-label" for="tab-room-code">Codi de Sala</label>
        <input id="tab-room-code" class="text-input" value="${escapeHtml(this.tabRoomDraft)}" maxlength="12" />
      </div>
      <div class="btn-stack">
        <button type="button" class="btn btn-primary" id="btn-tab-host">Cap de Colla aquí</button>
        <button type="button" class="btn btn-cobalt" id="btn-tab-guest">Unir-se com a Amic</button>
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
        lang: 'ca',
        spice: this.spice,
        totalRounds: this.totalRounds,
        playStyle: 'p2p'
      });
      this.startHostLoops();
      this.qrDialog.close();
      this.syncAllViews();
      this.showToast(`Sala ${code} oberta!`);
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
    this.qrDialogTitle.textContent = 'Convida un Amic per QR';
    this.qrDialogBody.innerHTML = `<p class="muted">Preparant enllaç QR compacte sense servidor…</p>`;
    if (!this.qrDialog.open) this.qrDialog.showModal();

    try {
      const { slotId, offerCode } = await this.net.createInviteSlot();
      const inviteUrl = buildInviteUrl(offerCode);
      this.activeSlotId = slotId;
      this.activeOfferCode = offerCode;
      this.activeOfferUrl = inviteUrl;
      const meta = describeQrCompactness(inviteUrl);

      this.qrDialogBody.innerHTML = `
        <div class="qr-stage">
          <div class="section-kicker">${getSpriteSvg('qr', { size: 16 })} PAS 1 — L’AMIC ESCANEJA AMB LA CÀMERA</div>
          <div class="qr-canvas-wrap"><canvas id="host-offer-qr"></canvas></div>
          <div class="qr-meta">${meta.bytes} caràcters • ${escapeHtml(meta.label)} • Obre el joc sol</div>
        </div>
        <p class="muted" style="text-align:center;">
          1) L’amic apunta amb la <strong>càmera normal del mòbil</strong> (no cal obrir el joc abans!) i obre l’enllaç.<br>
          2) Prem el botó daurat per escanejar el seu QR de resposta!
        </p>
        <button type="button" class="btn btn-gold btn-full" id="btn-host-scan-answer">
          ${getSpriteSvg('camera', { size: 18 })} ${escapeHtml(this.tr('scanAnswerBtn'))}
        </button>
        <div class="btn-stack">
          <button type="button" class="btn btn-ghost btn-sm" id="btn-copy-offer">
            ${getSpriteSvg('copy', { size: 15 })} Copiar Enllaç
          </button>
          <button type="button" class="btn btn-ghost btn-sm" id="btn-regen-offer">Renova QR</button>
        </div>
        <details style="font-size:0.78rem;color:var(--muted);">
          <summary style="cursor:pointer;font-weight:700;">Mostra l’enllaç d’invitació (per xat / sense càmera)</summary>
          <textarea readonly id="host-offer-code-text" class="code-textarea" style="margin-top:6px;">${escapeHtml(inviteUrl)}</textarea>
        </details>
      `;

      const canvas = this.qrDialogBody.querySelector('#host-offer-qr');
      await renderQrToCanvas(canvas, inviteUrl, { width: 232 });

      this.qrDialogBody.querySelector('#btn-host-scan-answer').addEventListener('click', () => {
        sound.playTap();
        this.qrDialog.close();
        this.pendingScanPurpose = 'host_answer';
        this.openScannerModal('Escaneja el QR de Resposta');
      });

      this.qrDialogBody.querySelector('#btn-copy-offer').addEventListener('click', async () => {
        try {
          await navigator.clipboard.writeText(inviteUrl);
          this.showToast('Enllaç d’invitació copiat!');
        } catch {
          this.showToast('No s’ha pogut copiar — fes servir l’enllaç de sota.');
        }
      });

      this.qrDialogBody.querySelector('#btn-regen-offer').addEventListener('click', () => {
        sound.playTap();
        this.openHostInviteQrModal();
      });
    } catch (err) {
      this.qrDialogBody.innerHTML = `<p class="muted">No s’ha pogut generar el QR: ${escapeHtml(err.message)}</p>`;
    }
  }

  openScannerModal(title) {
    this.scanDialogTitle.textContent = title;
    this.scanStatus.textContent = 'Apunta la càmera al codi QR de La Colla…';
    this.scanPasteArea.hidden = true;
    this.scanPasteInput.value = '';
    if (!this.scanDialog.open) this.scanDialog.showModal();

    this.scanner.start(
      this.scanVideo,
      (code) => this.handleScannedCode(code),
      () => {
        this.scanStatus.textContent = 'Càmera no disponible en aquest dispositiu. Fes servir «Escaneja Foto QR» o enganxa l’enllaç o codi aquí sota.';
        this.scanPasteArea.hidden = false;
      }
    );
  }

  async joinFromOfferCode(rawCode) {
    this.qrDialogTitle.textContent = 'Ensenya aquest QR al Cap de Colla';
    this.qrDialogBody.innerHTML = `<p class="muted">Generant resposta directa entre mòbils…</p>`;
    if (!this.qrDialog.open) this.qrDialog.showModal();

    try {
      const { answerCode, roomCode, hostName } = await this.net.joinWithOfferCode(rawCode, this.getMyProfile());
      this.activeAnswerCode = answerCode;
      const meta = describeQrCompactness(answerCode);

      this.qrDialogBody.innerHTML = `
        <div class="qr-stage">
          <div class="section-kicker">${getSpriteSvg('qr', { size: 16 })} PAS 2 — EL CAP ESCANEJA AIXÒ</div>
          <div class="qr-canvas-wrap"><canvas id="guest-answer-qr"></canvas></div>
          <div class="qr-meta">Entrant amb ${escapeHtml(hostName)} (${escapeHtml(roomCode)}) • ${meta.bytes} caràcters</div>
        </div>
        <div class="field-group">
          <label class="field-label" for="guest-quick-name">El teu sobrenom a la colla</label>
          <input id="guest-quick-name" class="text-input" value="${escapeHtml(this.playerName)}" maxlength="18" autocomplete="nickname" />
        </div>
        <p class="muted" style="text-align:center;">
          Quan el Cap de Colla escanegi aquest QR, entraràs automàticament a la sala en directe!
        </p>
        <button type="button" class="btn btn-ghost btn-full btn-sm" id="btn-copy-answer">
          ${getSpriteSvg('copy', { size: 15 })} ${escapeHtml(this.tr('copyCode'))}
        </button>
        <details style="font-size:0.78rem;color:var(--muted);">
          <summary style="cursor:pointer;font-weight:700;">Mostra el codi de resposta (sense càmera)</summary>
          <textarea readonly id="guest-answer-code-text" class="code-textarea" style="margin-top:6px;">${escapeHtml(answerCode)}</textarea>
        </details>
      `;
      await renderQrToCanvas(this.qrDialogBody.querySelector('#guest-answer-qr'), answerCode, { width: 232 });

      const quickName = this.qrDialogBody.querySelector('#guest-quick-name');
      quickName.addEventListener('input', () => {
        this.playerName = quickName.value;
        this.persistProfile();
        this.net.updateProfile(this.getMyProfile());
      });

      this.qrDialogBody.querySelector('#btn-copy-answer').addEventListener('click', async () => {
        try {
          await navigator.clipboard.writeText(answerCode);
          this.showToast('Codi de resposta copiat!');
        } catch {}
      });
    } catch (err) {
      this.qrDialogBody.innerHTML = `<p class="muted" style="color:#FF8E99;">${escapeHtml(err.message)}</p>`;
    }
  }

  async handleScannedCode(rawCode) {
    this.scanner.stop();
    const purpose = this.pendingScanPurpose;
    if (this.scanDialog.open) this.scanDialog.close();

    if (purpose === 'join_offer') {
      const roomId = extractRoomId(rawCode);
      if (roomId) {
        await this.joinPeerRoomByCode(roomId);
        return;
      }
      await this.joinFromOfferCode(rawCode);
    } else if (purpose === 'host_answer') {
      try {
        const { guestName } = await this.net.acceptGuestAnswer(this.activeSlotId, rawCode);
        this.connectingStatus = `Verificant connexió P2P amb ${guestName}…`;
        this.showToast(this.connectingStatus, 3000);
        this.render();
      } catch (err) {
        sound.playWobble();
        this.showToast(err.message || 'Codi QR de resposta no vàlid.', 3500);
      }
    }
  }

  openRulesDialog() {
    this.rulesDialogBody.innerHTML = `
      <div class="field-group">
        <div class="section-kicker">${getSpriteSvg('flame', { size: 15 })} 1. L’OBJECTIU DE LA NIT</div>
        <p class="muted">
          Tots jugueu <strong>al mateix equip</strong>! Sou una colla de Festa Major i heu de superar <strong>5 rondes</strong> cooperatives i picants per coronar el <strong>Castell (pis 10/10)</strong> abans de perdre les <strong>3 Barretines</strong>. Com més bogeria feu, més puja l’<strong>Escàndol</strong>!
        </p>
      </div>

      <div class="field-group">
        <div class="section-kicker">${getSpriteSvg('qr', { size: 15 })} 2. COM CONNECTAR ELS MÒBILS (1 SOL QR!)</div>
        <p class="muted">
          <strong>Sense comptes i en 1 sol escaneig!</strong> Els amics ni tan sols han d’obrir el joc abans:<br>
          <strong>• Pas 1:</strong> Una persona prem <em>Crear Colla (QR)</em> i ensenya el QR gegant de la sala.<br>
          <strong>• Pas 2:</strong> Tots els amics (fins a 6!) apunten al mateix QR amb la <strong>càmera normal del mòbil</strong>, obren l’enllaç i… <strong>dins directament per P2P!</strong><br>
          <strong>• Sense internet?</strong> Dins la sala també teniu el botó <em>Mode sense internet (QR doble)</em> per connectar per Wi-Fi local.
        </p>
      </div>

      <div class="field-group">
        <div class="section-kicker">${getSpriteSvg('spark', { size: 15 })} 3. LES 4 PROVES COOPERATIVES</div>
        <p class="muted">
          <strong>• El Caganer Amagat:</strong> Un jugador veu en secret un número del 0 al 100 entre dos extrems (de <em>Seny</em> a <em>Rauxa</em>) i dóna una pista picant. La resta discuteix i ajusta el <em>Dial del Porró</em> per encertar-lo!<br><br>
          <strong>• Caga Tió! Blitz:</strong> Tens 3 botons al teu mòbil, però l’ordre de dalt és per al mòbil d’un <strong>altre amic</strong>! Crideu fort per la sala i, quan salti l’alerta vermella, premeu <strong>PINYA!</strong> tots alhora.<br><br>
          <strong>• Coartada de Festa Major:</strong> Us han enxampat en un escàndol! Cada mòbil rep <strong>pistes secretes diferents</strong>. Teniu 26 segons per posar-vos d’acord en veu alta i després respondre igual a l’interrogatori sense mirar les pantalles!<br><br>
          <strong>• Veritat o Rauxa:</strong> Un amic passa pel <em>Foc</em> amb un dilema ben bèstia i tria en secret què faria de veritat. La colla debat i intenta endevinar la seva jugada!
        </p>
      </div>

      <div class="field-group">
        <div class="section-kicker">${getSpriteSvg('diable', { size: 15 })} 4. EL PACTE DEL DIABLE</div>
        <p class="muted">
          Si falleu una ronda i perdeu una Barretina, us pot sortir un <strong>Pacte del Diable</strong>: un repte grupal en directe a la taula per recuperar la Barretina (a canvi de disparar l’Escàndol!).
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
  // RENDERITZACIÓ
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

    const spiceObj = SPICE_LEVELS.find((s) => s.id === (v ? v.spice : this.spice));
    const spiceName = spiceObj ? t(spiceObj.label, 'ca').toUpperCase() : 'CORREFOC';

    if (v) {
      this.stageRoomLabel.textContent = `${this.tr('roomLabel')} ${v.roomCode} • ${v.players.length} JUG.`;
      this.stageRoundLabel.textContent = v.phase === 'playing' || v.phase === 'round_result'
        ? `${this.tr('roundLabel')} ${v.roundIndex}/${v.totalRounds}`
        : spiceName;
    } else {
      this.stageRoomLabel.textContent = 'BARCELONA • CONNEXIÓ QR';
      this.stageRoundLabel.textContent = spiceName;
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
        <span>${escapeHtml(t(av.name, 'ca'))}</span>
      </button>
    `).join('');

    const spiceHtml = SPICE_LEVELS.map((sp) => `
      <button type="button" class="spice-btn ${this.spice === sp.id ? 'selected' : ''}" data-spice="${sp.id}">
        <strong>${escapeHtml(t(sp.label, 'ca'))}</strong>
        <span>${escapeHtml(t(sp.tagline, 'ca'))}</span>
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
          <button type="button" class="btn btn-ghost btn-sm" id="btn-tab-demo">
            ${getSpriteSvg('spark', { size: 15 })} ${escapeHtml(this.tr('tabDemoBtn'))}
          </button>
          <button type="button" class="btn btn-ghost btn-sm" id="btn-home-rules">
            ${getSpriteSvg('senyera', { size: 15 })} Com s’hi juga?
          </button>
        </div>
      </section>

      <section class="panel" style="gap:8px;padding:13px 15px;">
        <div class="section-kicker">${getSpriteSvg('senyera', { size: 15 })} COM FUNCIONA LA COLLA</div>
        <p class="muted" style="font-size:0.83rem;">
          <strong>1.</strong> El Cap de Colla crea sala i tots els amics (2–6) escanegen <strong>el mateix QR amb la càmera del mòbil</strong>.<br>
          <strong>2.</strong> Supereu <strong>5 rondes</strong> de caos cooperatiu (<em>Caganer</em>, <em>Caga Tió</em>, <em>Coartada</em> i <em>Rauxa</em>).<br>
          <strong>3.</strong> Feu pujar el <strong>Castell al pis 10</strong> abans de perdre les <strong>3 Barretines</strong>!
        </p>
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
    this.root.querySelector('#btn-home-rules').addEventListener('click', () => {
      sound.playTap();
      this.openRulesDialog();
    });
  }

  renderLobby() {
    const v = this.view;
    if (!v) {
      this.root.innerHTML = `
        <section class="panel">
          <div class="section-kicker">${getSpriteSvg('qr', { size: 16 })} CONNECTANT…</div>
          <p class="muted">${escapeHtml(this.connectingStatus || this.tr('waitingHost'))}</p>
          <button type="button" class="btn btn-ghost" id="btn-leave-lobby">Cancel·lar</button>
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
          ${p.isHost ? '<span class="tag">CAP</span>' : ''}
          ${p.isBot ? '<span class="tag">BOT</span>' : ''}
        </div>
      `;
    }).join('');

    const modeOptions = [
      { id: '', label: 'Barreja de Festa Major (Totes 4 proves)' },
      ...Object.values(MODE_META).map((m) => ({ id: m.id, label: t(m.title, 'ca') }))
    ].map((opt) => `<option value="${opt.id}" ${this.forceMode === opt.id ? 'selected' : ''}>${escapeHtml(opt.label)}</option>`).join('');

    const connBadge = this.net.mode === 'peerjs'
      ? 'P2P • 1 SOL QR'
      : this.net.mode === 'webrtc'
        ? 'SENSE INTERNET • QR DOBLE'
        : this.net.mode === 'broadcast'
          ? '2 PESTANYES'
          : 'LOCAL';

    const roomUrl = buildRoomUrl(v.roomCode);

    this.root.innerHTML = `
      <section class="panel">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
          <div class="section-kicker">${getSpriteSvg('senyera', { size: 16 })} ${escapeHtml(this.tr('roomLabel'))} ${escapeHtml(v.roomCode)}</div>
          <span class="muted" style="font-size:0.72rem;font-weight:800;">${connBadge}</span>
        </div>

        ${isHost && this.net.mode === 'peerjs' ? `
          <div class="qr-stage">
            <div class="section-kicker">${getSpriteSvg('qr', { size: 16 })} ESCANEGEU AMB LA CÀMERA DEL MÒBIL</div>
            <div class="qr-canvas-wrap"><canvas id="lobby-room-qr"></canvas></div>
            <div class="qr-meta">1 sol escaneig • Fins a 6 amics alhora • Codi: <strong>${escapeHtml(v.roomCode)}</strong></div>
            <div class="btn-stack" style="width:100%;">
              <button type="button" class="btn btn-cobalt btn-sm" id="btn-copy-room-url">
                ${getSpriteSvg('copy', { size: 15 })} Copiar Enllaç
              </button>
              <button type="button" class="btn btn-ghost btn-sm" id="btn-switch-offline-qr">
                Sense internet (QR doble)
              </button>
            </div>
            <details style="width:100%;font-size:0.76rem;color:#54465F;">
              <summary style="cursor:pointer;font-weight:700;">Mostra l’enllaç de la sala</summary>
              <textarea readonly id="lobby-room-url-text" class="code-textarea" style="margin-top:6px;">${escapeHtml(roomUrl)}</textarea>
            </details>
          </div>
        ` : ''}

        ${this.connectingStatus ? `<div class="clue-card">${escapeHtml(this.connectingStatus)}</div>` : ''}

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
            <label class="field-label" for="select-mode">Proves de la partida</label>
            <select id="select-mode" class="text-input">${modeOptions}</select>
          </div>

          <div class="btn-stack">
            <button type="button" class="btn btn-primary btn-full" id="btn-start-match">
              ${getSpriteSvg('flame', { size: 19 })} ${escapeHtml(this.tr('startGame'))}
            </button>
          </div>
          <p class="muted" style="font-size:0.76rem;text-align:center;">
            ${v.players.length < 2
              ? 'Escanegeu el QR de dalt o comenceu ara mateix i s’hi sumaran 3 bots catalans!'
              : 'Tota la colla connectada per P2P! Ja podeu encendre el Correfoc.'}
          </p>
        ` : `
          <div class="field-group">
            <label class="field-label" for="guest-lobby-name">El teu sobrenom a la colla</label>
            <div style="display:flex;gap:8px;">
              <input id="guest-lobby-name" class="text-input" value="${escapeHtml(this.playerName)}" maxlength="18" autocomplete="nickname" />
              <button type="button" class="btn btn-gold btn-sm" id="btn-guest-save-name">Canvia</button>
            </div>
          </div>
          <p class="muted">${escapeHtml(this.tr('waitingHost'))}</p>
        `}

        <button type="button" class="btn btn-ghost btn-sm" id="btn-leave-lobby">← ${escapeHtml(this.tr('backLobby'))}</button>
      </section>
    `;

    this.root.querySelector('#btn-leave-lobby').addEventListener('click', () => this.returnHome());

    if (isHost) {
      const lobbyQrCanvas = this.root.querySelector('#lobby-room-qr');
      if (lobbyQrCanvas) {
        renderQrToCanvas(lobbyQrCanvas, roomUrl, { width: 216, errorCorrectionLevel: 'M' }).catch(() => {});
      }
      this.root.querySelector('#btn-copy-room-url')?.addEventListener('click', async () => {
        try {
          await navigator.clipboard.writeText(roomUrl);
          this.showToast('Enllaç de la sala copiat!');
        } catch {
          this.showToast('Copia l’enllaç des del desplegable.');
        }
      });
      this.root.querySelector('#btn-switch-offline-qr')?.addEventListener('click', () => {
        this.launchOfflineHostQr();
      });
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
          lang: 'ca',
          totalRounds: this.totalRounds,
          forceMode: this.forceMode || null
        });
        this.syncAllViews();
      });
    } else {
      const nameInp = this.root.querySelector('#guest-lobby-name');
      const saveBtn = this.root.querySelector('#btn-guest-save-name');
      const commitName = () => {
        const next = (nameInp?.value || '').trim().slice(0, 18);
        if (!next) return;
        sound.playTap();
        this.playerName = next;
        this.persistProfile();
        this.net.updateProfile(this.getMyProfile());
        this.showToast(`Sobrenom actualitzat: ${next}!`);
      };
      saveBtn?.addEventListener('click', commitName);
      nameInp?.addEventListener('keydown', (ev) => {
        if (ev.key === 'Enter') commitName();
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

  // ---- PROVA 1: EL CAGANER AMAGAT ----
  renderCaganer(v, r) {
    const clueGiver = v.players.find((p) => p.id === r.clueGiverId);
    const leftTxt = t(r.spectrum.left, 'ca');
    const rightTxt = t(r.spectrum.right, 'ca');

    if (r.subPhase === 'clue') {
      if (r.isClueGiver) {
        const hints = (r.spectrum.hints.ca || [])
          .map((h) => `<button type="button" class="hint-chip" data-hint="${escapeHtml(h)}">${escapeHtml(h)}</button>`)
          .join('');
        this.root.innerHTML = `
          <section class="panel panel-paper">
            <div class="section-kicker">${getSpriteSvg('caganer', { size: 17 })} ETS EL CAGANER (SECRET!)</div>
            <h2 class="panel-heading">${escapeHtml(t(r.meta.title, 'ca'))}</h2>
            <p class="muted">Només el teu mòbil veu on s’amaga el Caganer. Escriu (o toca) una pista picant perquè la colla encerti aquest punt!</p>

            <div class="spectrum-bar">
              <span class="spectrum-left" style="color:#1D4E6B;">0 • ${escapeHtml(leftTxt)}</span>
              <span class="spectrum-right" style="color:#C82333;">${escapeHtml(rightTxt)} • 100</span>
            </div>

            <div class="dial-track-box">
              <div class="dial-ghost-row">
                <span class="dial-marker target-pin" style="left:${r.secretTarget}%;">OBJECTIU ${r.secretTarget}</span>
              </div>
              <div class="timer-bar-bg" style="height:14px;background:linear-gradient(90deg,#2A6F97,#F4B942,#C82333);"></div>
            </div>

            <div class="field-group">
              <label class="field-label" style="color:#54465F;" for="caganer-clue-input">La teva pista picant</label>
              <input id="caganer-clue-input" class="text-input" maxlength="90" value="${escapeHtml(this.caganerClueDraft)}" placeholder="Ex: Demanar quètxup pels calçots…" />
            </div>

            <div class="hint-chips">${hints}</div>

            <button type="button" class="btn btn-primary btn-full" id="btn-send-clue">
              ${getSpriteSvg('flame', { size: 18 })} Envia la pista a la Colla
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
            this.showToast('Escriu o tria una pista abans d’enviar!');
            return;
          }
          sound.playSparkBurst();
          this.sendAction({ type: 'CAGANER_CLUE', clue });
        });
      } else {
        this.root.innerHTML = `
          <section class="panel">
            <div class="section-kicker">${getSpriteSvg('caganer', { size: 17 })} ${escapeHtml(t(r.meta.title, 'ca'))}</div>
            <h2 class="panel-heading">${escapeHtml(clueGiver?.name || 'El Caganer')} està cuinant una pista…</h2>
            <div class="spectrum-bar">
              <span class="spectrum-left">0 • ${escapeHtml(leftTxt)}</span>
              <span class="spectrum-right">${escapeHtml(rightTxt)} • 100</span>
            </div>
            <p class="muted">Prepareu-vos per discutir fort on cau aquesta animalada entre 0 i 100!</p>
          </section>
        `;
      }
      return;
    }

    // Fase d'endevinar
    const myGuess = r.guesses[v.viewerId];
    const dialVal = myGuess ? myGuess.value : this.caganerDialDraft;
    const isLocked = Boolean(myGuess?.locked);
    const ghostMarkers = Object.entries(r.guesses).map(([pid, g]) => {
      const p = v.players.find((pl) => pl.id === pid);
      return `<span class="dial-marker" style="left:${g.value}%;opacity:${g.locked ? 1 : 0.72};">${escapeHtml(p?.name?.slice(0, 6) || '?')} ${g.value}</span>`;
    }).join('');

    this.root.innerHTML = `
      <section class="panel">
        <div class="section-kicker">${getSpriteSvg('caganer', { size: 17 })} PISTA DE ${escapeHtml((clueGiver?.name || 'EL CAGANER').toUpperCase())}</div>
        <h2 class="panel-heading" style="color:var(--gold);">«${escapeHtml(r.clueText)}»</h2>

        <div class="spectrum-bar">
          <span class="spectrum-left">0 • ${escapeHtml(leftTxt)}</span>
          <span class="spectrum-right">${escapeHtml(rightTxt)} • 100</span>
        </div>

        <div class="dial-track-box">
          <div class="dial-ghost-row">${ghostMarkers}</div>
          ${!r.isClueGiver ? `
            <label class="field-label" for="porro-dial-range">Dial del Porró: <strong id="dial-val-readout" style="color:var(--gold);">${dialVal}</strong> / 100</label>
            <input id="porro-dial-range" class="porro-slider" type="range" min="0" max="100" step="1" value="${dialVal}" aria-valuetext="${dialVal} de 100" ${isLocked ? 'disabled' : ''} />
          ` : `
            <div class="clue-card">Objectiu secret: <strong>${r.secretTarget}</strong> — No facis cares ni pistes amb les celles!</div>
          `}
        </div>

        ${!r.isClueGiver ? `
          <button type="button" class="btn btn-gold btn-full" id="btn-lock-dial" ${isLocked ? 'disabled' : ''}>
            ${isLocked ? 'Confirmat! Esperant la Colla…' : `${this.tr('lockIn')} (${dialVal})`}
          </button>
        ` : (this.net.role === 'host' ? `
          <button type="button" class="btn btn-primary btn-full" id="btn-force-reveal">Descobreix ara!</button>
        ` : `<p class="muted">Mira com sua la colla mentre mouen el dial…</p>`)}
      </section>
    `;

    const slider = this.root.querySelector('#porro-dial-range');
    if (slider) {
      const syncSliderCss = () => {
        slider.style.setProperty('--attr-min', slider.min || '0');
        slider.style.setProperty('--attr-max', slider.max || '100');
        slider.style.setProperty('--control-value', slider.value);
        slider.setAttribute('aria-valuetext', `${slider.value} de 100`);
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

  // ---- PROVA 2: COARTADA DE FESTA MAJOR ----
  renderCoartada(v, r) {
    if (r.subPhase === 'prep') {
      const cluesHtml = r.myClues.map((c) => `<div class="clue-card">${escapeHtml(t(c, 'ca'))}</div>`).join('');
      const rem = Math.max(0, Math.ceil((r.prepEndsAt - Date.now()) / 1000));
      this.root.innerHTML = `
        <section class="panel">
          <div style="display:flex;justify-content:space-between;align-items:center;">
            <div class="section-kicker">${getSpriteSvg('drac', { size: 17 })} ${escapeHtml(t(r.meta.title, 'ca'))}</div>
            <strong id="prep-timer-sec" style="color:var(--gold);">${rem}s</strong>
          </div>
          <div class="timer-bar-bg"><div id="prep-timer-fill" class="timer-bar-fill" style="width:100%;"></div></div>

          <div class="newspaper-banner">
            <div style="font-size:0.65rem;font-weight:900;letter-spacing:0.12em;color:#C82333;">DIARI DEL CAOS • EDICIÓ EXTRA</div>
            <h3>${escapeHtml(t(r.kase.headline, 'ca'))}</h3>
            <p class="muted" style="color:#44354F;font-size:0.82rem;">${escapeHtml(t(r.kase.brief, 'ca'))}</p>
          </div>

          <div class="field-group">
            <span class="field-label">NOMÉS AL TEU MÒBIL — PARLEU RÀPID I QUADREU LA HISTÒRIA!</span>
            ${cluesHtml}
          </div>

          ${this.net.role === 'host' ? `
            <button type="button" class="btn btn-primary btn-full" id="btn-start-interrogation">
              Coartada llesta! Comença l’interrogatori →
            </button>
          ` : `<p class="muted">Parleu de pressa! Cada amic té pistes secretes diferents…</p>`}
        </section>
      `;
      this.root.querySelector('#btn-start-interrogation')?.addEventListener('click', () => {
        sound.playPinyaDrum();
        this.sendAction({ type: 'COARTADA_START_EXAM' });
      });
      return;
    }

    // Fase d'interrogatori
    const qObj = r.kase.currentQuestion;
    const letters = ['A', 'B', 'C', 'D'];
    const optsHtml = qObj.options.map((opt, idx) => `
      <button type="button" class="option-btn ${r.myAnswer === idx ? 'selected' : ''}" data-opt="${idx}" ${r.myAnswer !== null ? 'disabled' : ''}>
        <span class="opt-letter">${letters[idx]}</span>
        <span>${escapeHtml(t(opt, 'ca'))}</span>
      </button>
    `).join('');

    this.root.innerHTML = `
      <section class="panel">
        <div style="display:flex;justify-content:space-between;align-items:center;">
          <div class="section-kicker">${getSpriteSvg('drac', { size: 17 })} INTERROGATORI ${r.qIndex + 1}/${r.kase.questionCount}</div>
          <span class="muted" style="font-size:0.78rem;">${r.answeredIds.length}/${v.players.length} han respost</span>
        </div>
        <h2 class="panel-heading">${escapeHtml(t(qObj.q, 'ca'))}</h2>
        <p class="muted">Prohibit mirar altres pantalles! Coincidiu en la mateixa resposta per enganyar l’inspector!</p>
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

  // ---- PROVA 3: CAGA TIÓ! BLITZ ----
  renderTio(v, r) {
    const rem = Math.max(0, Math.ceil((r.endsAt - Date.now()) / 1000));
    const order = r.myOrder;
    const targetOwner = order ? v.players.find((p) => p.id === order.targetOwnerId) : null;
    const isBotTarget = Boolean(targetOwner?.isBot);

    const formatOrderText = (ord) => {
      if (!ord) return 'ESPERANT ORDRE…';
      const valLabel = ord.control.type === 'toggle'
        ? (ord.targetValue ? 'ACTIU' : 'APAGAT')
        : String(ord.targetValue);
      return t(ord.control.verb, 'ca').replace('{v}', valLabel);
    };

    const botShoutsHtml = (r.botShouts || []).map((bs) => `
      <div class="bot-shout-strip">
        ${escapeHtml(bs.fromName)} et crida: <u>${escapeHtml(formatOrderText(bs.order))}</u>
      </div>
    `).join('');

    const pinyaActive = Boolean(r.pinyaEvent?.active);
    const pinyaCount = pinyaActive ? Object.keys(r.pinyaEvent.holders || {}).length : 0;
    const iHoldPinya = Boolean(r.pinyaEvent?.holders?.[v.viewerId]);

    const boardHtml = r.myBoard.map((ctrl) => {
      const val = r.controlValues[ctrl.instanceId];
      const lbl = t(ctrl.label, 'ca');
      if (ctrl.type === 'tap') {
        return `
          <div class="console-module" style="border-color:${ctrl.color};">
            <div class="console-head"><span style="color:${ctrl.color};">${escapeHtml(lbl)}</span><span>COPS: ${Number(val) || 0}</span></div>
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
              <span style="color:${ctrl.color};">${escapeHtml(lbl)} — <strong>${on ? 'ACTIU' : 'APAGAT'}</strong></span>
              <input type="checkbox" switch data-tio-toggle="${ctrl.instanceId}" ${on ? 'checked' : ''} aria-label="${escapeHtml(lbl)}" />
            </label>
          </div>
        `;
      }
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
        <p class="muted" style="font-size:0.78rem;">Crideu les ordres de dalt als amics i obeïu el que us cridin als vostres botons!</p>

        ${pinyaActive ? `
          <div class="pinya-banner">
            <div style="font-size:0.74rem;font-weight:900;letter-spacing:0.1em;color:var(--gold);">ALERTA PINYA • ${pinyaCount}/${v.players.length} AGUANTANT</div>
            <button type="button" class="btn btn-gold btn-full" id="btn-pinya-hold" style="margin-top:8px;">
              ${iHoldPinya ? 'AGUANTANT LA PINYA!! NO AFLUIXIS!' : escapeHtml(this.tr('pinyaHold'))}
            </button>
          </div>
        ` : ''}

        <div class="order-banner">
          <div class="order-target-pill">
            ${targetOwner ? `CRIDA AL MÒBIL DE ${escapeHtml(targetOwner.name.toUpperCase())}:` : 'ORDRE:'}
          </div>
          <div class="order-command">${escapeHtml(formatOrderText(order))}</div>
          ${isBotTarget ? `
            <button type="button" class="btn btn-gold btn-sm" id="btn-yell-bot" style="margin-top:4px;">
              Crida a ${escapeHtml(targetOwner.name)}!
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

  // ---- PROVA 4: VERITAT O RAUXA ----
  renderRauxa(v, r) {
    const hotPlayer = v.players.find((p) => p.id === r.hotSeatId);
    const letters = ['A', 'B', 'C', 'D'];

    const optsHtml = r.dilemma.options.map((opt, idx) => `
      <button type="button" class="option-btn ${r.myChoice === idx ? 'selected' : ''}" data-rauxa-opt="${idx}" ${r.myChoice !== null ? 'disabled' : ''}>
        <span class="opt-letter">${letters[idx]}</span>
        <span>${escapeHtml(t(opt, 'ca'))}</span>
      </button>
    `).join('');

    if (r.subPhase === 'hotseat') {
      if (r.isHotSeat) {
        this.root.innerHTML = `
          <section class="panel panel-paper">
            <div class="section-kicker">${getSpriteSvg('porro', { size: 17 })} ETS AL FOC (CADIRA CALENTA!)</div>
            <h2 class="panel-heading">${escapeHtml(t(r.dilemma.prompt, 'ca'))}</h2>
            <p class="muted">Tria en secret què faries DE VERITAT! Després la colla intentarà endevinar-ho.</p>
            <div class="option-grid">${optsHtml}</div>
          </section>
        `;
      } else {
        this.root.innerHTML = `
          <section class="panel">
            <div class="section-kicker">${getSpriteSvg('porro', { size: 17 })} AL FOC: ${escapeHtml(hotPlayer?.name || 'Amic')}</div>
            <h2 class="panel-heading">${escapeHtml(t(r.dilemma.prompt, 'ca'))}</h2>
            <p class="muted">Esperant que ${escapeHtml(hotPlayer?.name || 'la víctima')} confessi en secret la seva jugada…</p>
          </section>
        `;
      }
    } else {
      if (r.isHotSeat) {
        this.root.innerHTML = `
          <section class="panel">
            <div class="section-kicker">${getSpriteSvg('porro', { size: 17 })} CARA DE PÒQUER!</div>
            <h2 class="panel-heading">La colla t’està psicoanalitzant…</h2>
            <p class="muted">${r.predictedIds.length}/${v.players.length - 1} amics ja han votat.</p>
          </section>
        `;
      } else {
        this.root.innerHTML = `
          <section class="panel">
            <div class="section-kicker">${getSpriteSvg('porro', { size: 17 })} ENDEVINA QUÈ FARÀ ${escapeHtml((hotPlayer?.name || 'L’AMIC').toUpperCase())}!</div>
            <h2 class="panel-heading">${escapeHtml(t(r.dilemma.prompt, 'ca'))}</h2>
            <p class="muted">Debatiu en veu alta i encerteu què ha triat ${escapeHtml(hotPlayer?.name || 'en secret')}! (${r.predictedIds.length}/${v.players.length - 1} vots)</p>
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

  // ---- RESULTAT DE RONDA I PACTE DEL DIABLE ----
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
            <span class="dial-marker target-pin" style="left:${target}%;">OBJECTIU ${target}</span>
            <span class="dial-marker" style="left:${average}%;top:18px;">COLLA ${average}</span>
          </div>
          <div class="timer-bar-bg" style="height:12px;margin-top:20px;background:linear-gradient(90deg,#2A6F97,#F4B942,#C82333);"></div>
        </div>
      `;
    } else if (res.mode === 'rauxa' && res.revealData) {
      const chosenOpt = res.revealData.dilemma.options[res.revealData.hotSeatChoice];
      extraHtml = `<div class="clue-card"><strong>${escapeHtml(res.revealData.hotSeatName)} ha triat:</strong> «${escapeHtml(t(chosenOpt, 'ca'))}»</div>`;
    }

    const deltaLabel = `${res.deltaTier >= 0 ? `+${res.deltaTier}` : res.deltaTier} ${Math.abs(res.deltaTier) === 1 ? 'PIS' : 'PISOS'}`;

    this.root.innerHTML = `
      <section class="panel">
        <span class="result-badge ${res.success ? 'win' : 'fail'}">
          ${res.success ? 'CASTELL AMUNT!' : 'EL CASTELL TREMOLA!'} • ${deltaLabel}
        </span>
        <h2 class="panel-heading">${escapeHtml(t(res.headline, 'ca'))}</h2>
        <p class="muted">${escapeHtml(t(res.detail, 'ca'))}</p>
        ${extraHtml}

        ${res.pact && !v.pactUsedThisRound ? `
          <div class="pact-box">
            <div class="section-kicker">${getSpriteSvg('diable', { size: 17 })} REPTE DE REDEMPCIÓ</div>
            <p class="muted" style="color:var(--paper);">${escapeHtml(t(res.pact, 'ca'))}</p>
            ${isHost ? `
              <button type="button" class="btn btn-gold btn-sm" id="btn-redeem-pact">
                ${escapeHtml(this.tr('pactBtn'))}
              </button>
            ` : `<span class="muted" style="font-size:0.75rem;">El Cap de Colla pot confirmar-ho quan completeu el repte!</span>`}
          </div>
        ` : (v.pactUsedThisRound ? `<div class="clue-card">Pacte del Diable complert! +1 Barretina recuperada!</div>` : '')}

        ${isHost ? `
          <button type="button" class="btn btn-primary btn-full" id="btn-next-round">
            ${escapeHtml(this.tr('nextRound'))} →
          </button>
        ` : `<p class="muted">Esperant que el Cap de Colla llanci la següent ronda…</p>`}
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

  // ---- FINAL DE FESTA MAJOR ----
  renderGameOver(v) {
    const isHost = this.net.role === 'host';
    const rank = v.rank;
    const histHtml = v.history.map((h) => `
      <span class="player-chip" style="border-color:${h.success ? '#2E8B57' : '#C82333'};">
        R${h.round} ${escapeHtml(MODE_NAMES_CA[h.mode] || h.mode.toUpperCase())} ${h.success ? '✓' : '✕'}
      </span>
    `).join('');

    this.root.innerHTML = `
      <section class="panel panel-paper">
        <div class="section-kicker">${getSpriteSvg('senyera', { size: 17 })} FINAL DE FESTA MAJOR</div>
        <h2 class="panel-heading">${escapeHtml(t(rank.title, 'ca'))}</h2>
        <p class="muted">${escapeHtml(t(rank.blurb, 'ca'))}</p>

        <div class="btn-stack" style="text-align:center;">
          <div class="clue-card" style="background:rgba(26,19,32,0.06);">
            <div style="font-size:0.7rem;color:#54465F;">CASTELL FINAL</div>
            <strong style="font-size:1.35rem;color:#C82333;">${v.castellTier} / 10</strong>
          </div>
          <div class="clue-card" style="background:rgba(26,19,32,0.06);">
            <div style="font-size:0.7rem;color:#54465F;">ESCÀNDOL TOTAL</div>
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
      startGame(this.hostState, { spice: this.spice, lang: 'ca', totalRounds: this.totalRounds, forceMode: this.forceMode || null });
      this.syncAllViews();
    });

    this.root.querySelector('#btn-back-home')?.addEventListener('click', () => this.returnHome());
  }
}

window.laCollaApp = new LaCollaApp();
