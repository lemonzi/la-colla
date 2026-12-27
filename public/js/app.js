import { renderQrToCanvas } from '../vendor/qr-lib.js';
import { sound } from './audio.js';
import { AVATARS, MODE_META, SPICE_LEVELS, UI_STRINGS, t } from './content.js';
import {
  addPlayer,
  applyPlayerAction,
  buildPlayerView,
  buildRoundQueue,
  buildTvView,
  createInitialState,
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
  buildTvUrl,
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
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed.avatar === 'caganer') parsed.avatar = 'gegant';
      if (parsed.avatar === 'tio') parsed.avatar = 'graller';
      return parsed;
    }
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
    this.caganerRounds = 1;
    this.selectedModes = ['caganer', 'tio', 'coartada', 'rauxa'];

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

    // Esborranys locals perquè els re-renders no esborrin l'entrada ni tallin l'slider
    this.caganerClueDraft = '';
    this.caganerDialDraft = 50;
    this.showCaganerHints = false;
    this.activeGuessRenderKey = '';
    this.activeBriefingKey = '';
    this.tabRoomDraft = 'FOC-42';

    // Referències DOM
    this.root = document.getElementById('app-root');
    this.stageCard = document.getElementById('stage-card');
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

    this.briefingDialog = document.getElementById('briefing-dialog');
    this.briefingDialogBody = document.getElementById('briefing-dialog-body');
    this.briefingDialog?.addEventListener('cancel', (ev) => ev.preventDefault());

    this.stage = new FestaStage(document.getElementById('festa-canvas'));
    this.scanner = new QrScanner();

    this.net = new CollaNetwork({
      onPeerConnected: ({ peerId, profile }) => this.onHostPeerConnected(peerId, profile),
      onPeerRenamed: ({ oldId, peerId, profile }) => this.onHostPeerRenamed(oldId, peerId, profile),
      onPeerDisconnected: ({ peerId, profile }) => this.onHostPeerDisconnected(peerId, profile),
      onTvConnected: () => {
        this.showToast('Pantalla TV connectada!');
        this.syncAllViews();
      },
      onTvDisconnected: () => this.showToast('Pantalla TV desconnectada.'),
      onGuestConnected: ({ roomCode, hostName }) => this.onGuestConnected(roomCode, hostName),
      onHostDisconnected: () => this.onHostDisconnected(),
      onIceStatus: (info) => this.onIceStatus(info),
      onMessage: ({ from, msg }) => this.onNetMessage(from, msg)
    });

    this.hostLoopId = 0;
    this.botLoopId = 0;
    this.timerUiId = 0;
    this.toastTimer = 0;
    this.presentationConn = null;
    this.tvBc = null;

    // Instal·lació PWA (Android/Chrome + guia iOS Safari)
    this.deferredInstallPrompt = null;
    this.isStandalone = Boolean(
      window.matchMedia?.('(display-mode: standalone)')?.matches ||
      window.navigator.standalone === true
    );
    this.isIosSafari = /iPad|iPhone|iPod/.test(navigator.userAgent) && !window.MSStream;

    this.initChrome();
    this.installDialogFallbacks();
    this.registerServiceWorker();
    this.initPwaInstall();
    this.render();
    this.checkUrlInviteHash();
    window.addEventListener('hashchange', () => this.checkUrlInviteHash());
  }

  initPwaInstall() {
    window.addEventListener('beforeinstallprompt', (ev) => {
      ev.preventDefault();
      this.deferredInstallPrompt = ev;
      if (this.screen === 'home') this.renderHome();
    });
    window.addEventListener('appinstalled', () => {
      this.deferredInstallPrompt = null;
      this.isStandalone = true;
      this.showToast('La Colla instal·lada al mòbil!');
      if (this.screen === 'home') this.renderHome();
    });
  }

  async triggerPwaInstall() {
    sound.playTap();
    if (this.deferredInstallPrompt) {
      const promptEvent = this.deferredInstallPrompt;
      promptEvent.prompt();
      try {
        const choice = await promptEvent.userChoice;
        if (choice?.outcome === 'accepted') {
          this.deferredInstallPrompt = null;
          if (this.screen === 'home') this.renderHome();
        }
      } catch {}
      return;
    }

    this.qrDialogTitle.textContent = 'Instal·lar La Colla';
    this.qrDialogBody.innerHTML = `
      <ul class="rules-list">
        <li><strong>1.</strong> Toca el botó <strong>Compartir</strong> del navegador (a baix o a dalt).</li>
        <li><strong>2.</strong> Tria <strong>Afegir a la pantalla d’inici</strong>.</li>
        <li><strong>3.</strong> Obre <strong>La Colla</strong> com una app a pantalla completa!</li>
      </ul>
    `;
    this.qrDialog.showModal();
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
      navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' })
        .then((reg) => reg.update().catch(() => {}))
        .catch(() => {});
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

    const tvView = buildTvView(this.hostState);
    this.net.broadcastToTvs({ kind: 'TV_VIEW', view: tvView });
    if (this.tvBc) {
      try { this.tvBc.postMessage({ kind: 'TV_VIEW', view: tvView }); } catch {}
    }
    if (this.presentationConn?.state === 'connected') {
      try { this.presentationConn.send(JSON.stringify({ kind: 'TV_VIEW', view: tvView })); } catch {}
    }
  }

  ensureTvBroadcastChannel(roomCode) {
    if (this.tvBc) {
      try { this.tvBc.close(); } catch {}
      this.tvBc = null;
    }
    if (typeof BroadcastChannel === 'undefined' || !roomCode) return;
    this.tvBc = new BroadcastChannel(`la-colla-tv-${roomCode}`);
    this.tvBc.onmessage = (ev) => {
      if (ev.data?.kind === 'TV_HELLO' && this.hostState) {
        this.tvBc.postMessage({ kind: 'TV_VIEW', view: buildTvView(this.hostState) });
      }
    };
  }

  isRoomController() {
    return this.net.role === 'host' || Boolean(this.view?.isController);
  }

  sendHostCommand(cmd) {
    if (this.net.role === 'host' && this.hostState) {
      if (cmd.type === 'SET_MODES') {
        if (Array.isArray(cmd.allowedModes) && cmd.allowedModes.length > 0) {
          this.hostState.allowedModes = cmd.allowedModes;
        }
        if (cmd.caganerRounds !== undefined) {
          this.hostState.caganerRounds = Math.max(1, Math.min(4, Number(cmd.caganerRounds) || 1));
        }
        this.hostState.roundQueue = buildRoundQueue(this.hostState.allowedModes, this.hostState.caganerRounds);
        this.hostState.totalRounds = this.hostState.roundQueue.length;
        this.syncAllViews();
      } else if (cmd.type === 'START_GAME') {
        startGame(this.hostState, {
          spice: cmd.spice || this.spice,
          lang: 'ca',
          caganerRounds: cmd.caganerRounds ?? this.caganerRounds,
          allowedModes: cmd.allowedModes || this.selectedModes
        });
        this.syncAllViews();
      } else if (cmd.type === 'NEXT_ROUND') {
        startNextRound(this.hostState);
        this.syncAllViews();
      }
    } else if (this.view?.isController) {
      this.net.sendToHost({ kind: 'HOST_CMD', cmd });
    }
  }

  async openTvModal() {
    sound.playTap();
    const roomCode = this.view?.roomCode || this.hostState?.roomCode || '';
    const tvUrl = buildTvUrl(roomCode);
    const hasPresentation = typeof window !== 'undefined' && typeof window.PresentationRequest !== 'undefined';

    this.qrDialogTitle.textContent = 'Mode TV (Pantalla Gran)';
    this.qrDialogBody.innerHTML = `
      <p class="muted">
        Projecta el tauler 16:9 a la tele del menjador perquè tota la família vegi el Castell, les pistes públiques i el marcador (sense ensenyar mai secrets!).
      </p>
      ${roomCode ? `
        <div class="clue-card" style="text-align:center;">
          <div class="field-label">CODI DE SALA PER A LA TV</div>
          <strong style="font-family:var(--font-mono);font-size:1.3rem;color:var(--vermilion);">${escapeHtml(roomCode)}</strong>
        </div>
      ` : ''}
      ${hasPresentation ? `
        <button type="button" class="btn btn-primary btn-full" id="btn-cast-presentation">
          ${getSpriteSvg('tv', { size: 19 })} Projectar a la TV (Cast / HDMI)
        </button>
      ` : ''}
      <div class="btn-stack">
        <a class="btn btn-cobalt btn-sm" href="${escapeHtml(tvUrl)}" target="_blank" rel="noopener">
          ${getSpriteSvg('tv', { size: 16 })} Obrir Pantalla TV
        </a>
        <button type="button" class="btn btn-gold btn-sm" id="btn-copy-tv-url">
          ${getSpriteSvg('copy', { size: 15 })} Copiar enllaç TV
        </button>
      </div>
      <p class="muted" style="font-size:0.78rem;">
        Consell: també pots obrir <strong>${escapeHtml(buildTvUrl('').replace(/^https?:\/\//, ''))}</strong> directament a la Smart TV o en un portàtil amb Google Cast i escanejar el QR gegant des del sofà!
      </p>
    `;

    this.qrDialogBody.querySelector('#btn-cast-presentation')?.addEventListener('click', async () => {
      try {
        const req = new window.PresentationRequest([tvUrl]);
        const conn = await req.start();
        this.presentationConn = conn;
        conn.addEventListener('connect', () => {
          this.showToast('Projectant a la TV!');
          if (this.hostState) {
            try { conn.send(JSON.stringify({ kind: 'TV_VIEW', view: buildTvView(this.hostState) })); } catch {}
          }
        });
        conn.addEventListener('close', () => {
          if (this.presentationConn === conn) this.presentationConn = null;
        });
        if (conn.state === 'connected' && this.hostState) {
          try { conn.send(JSON.stringify({ kind: 'TV_VIEW', view: buildTvView(this.hostState) })); } catch {}
        }
        this.qrDialog.close();
      } catch (err) {
        if (err?.name !== 'AbortError') {
          this.showToast('Cap dispositiu Cast trobat — fes servir «Obrir Pantalla TV» o copia l’enllaç!', 3600);
        }
      }
    });

    this.qrDialogBody.querySelector('#btn-copy-tv-url')?.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(tvUrl);
        this.showToast('Enllaç de Pantalla TV copiat!');
      } catch {
        this.showToast(tvUrl, 4000);
      }
    });

    this.qrDialog.showModal();
  }

  applyIncomingView(view) {
    const prevMode = this.view?.round?.mode;
    const prevSub = this.view?.round?.subPhase;
    const prevPhase = this.view?.phase;
    const prevRoundIdx = this.view?.roundIndex;
    this.view = view;
    this.screen = view.phase === 'lobby' ? 'lobby' : 'game';
    if (Array.isArray(view.allowedModes) && view.allowedModes.length > 0 && this.net.role !== 'host') {
      this.selectedModes = [...view.allowedModes];
    }
    if (view.caganerRounds && this.net.role !== 'host') {
      this.caganerRounds = view.caganerRounds;
    }

    if (
      view.phase !== 'playing' ||
      prevPhase !== 'playing' ||
      prevRoundIdx !== view.roundIndex ||
      prevMode !== view.round?.mode ||
      prevSub !== view.round?.subPhase
    ) {
      this.caganerClueDraft = '';
      this.caganerDialDraft = 50;
      this.showCaganerHints = false;
      this.activeGuessRenderKey = '';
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
      if (msg.kind === 'TV_HELLO') {
        this.syncAllViews();
      } else if (msg.kind === 'HELLO' && msg.profile) {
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
        caganerRounds: this.caganerRounds,
        playStyle: 'p2p'
      });
      this.ensureTvBroadcastChannel(roomCode);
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
      caganerRounds: this.caganerRounds,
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
      caganerRounds: this.caganerRounds,
      playStyle: 'solo'
    });
    startGame(this.hostState, {
      spice: this.spice,
      lang: 'ca',
      caganerRounds: this.caganerRounds,
      allowedModes: this.selectedModes
    });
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
        caganerRounds: this.caganerRounds,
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
        <div class="ticket-top" style="padding:4px 0 8px;">
          <div class="section-kicker">${getSpriteSvg('qr', { size: 16 })} PAS 1 — L’AMIC ESCANEJA AMB LA CÀMERA</div>
          <div class="qr-canvas-wrap"><canvas id="host-offer-qr"></canvas></div>
          <div class="qr-meta">${meta.bytes} caràcters • ${escapeHtml(meta.label)} • Obre el joc sol</div>
        </div>
        <p class="muted" style="text-align:center;">
          1) L’amic apunta amb la <strong>càmera del mòbil</strong> i obre l’enllaç.<br>
          2) Prem el botó groc per escanejar el seu QR de resposta!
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
        <details style="font-size:0.78rem;color:var(--ink-soft);">
          <summary style="cursor:pointer;font-weight:700;">Mostra l’enllaç d’invitació (sense càmera)</summary>
          <textarea readonly id="host-offer-code-text" class="code-textarea" style="margin-top:6px;">${escapeHtml(inviteUrl)}</textarea>
        </details>
      `;

      const canvas = this.qrDialogBody.querySelector('#host-offer-qr');
      await renderQrToCanvas(canvas, inviteUrl, { width: 224, dark: '#16121A', light: '#FFFFFF' });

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
        this.scanStatus.textContent = 'Càmera no disponible en aquest dispositiu. Fes servir «Foto QR» o enganxa l’enllaç aquí sota.';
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
        <div class="ticket-top" style="padding:4px 0 8px;">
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
        <details style="font-size:0.78rem;color:var(--ink-soft);">
          <summary style="cursor:pointer;font-weight:700;">Mostra el codi de resposta (sense càmera)</summary>
          <textarea readonly id="guest-answer-code-text" class="code-textarea" style="margin-top:6px;">${escapeHtml(answerCode)}</textarea>
        </details>
      `;
      await renderQrToCanvas(this.qrDialogBody.querySelector('#guest-answer-qr'), answerCode, { width: 224, dark: '#16121A', light: '#FFFFFF' });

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
      this.qrDialogBody.innerHTML = `<p class="muted" style="color:var(--vermilion);font-weight:700;">${escapeHtml(err.message)}</p>`;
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
    const iconSlot = document.getElementById('rules-banner-icon');
    if (iconSlot) iconSlot.innerHTML = getSpriteSvg('senyera', { size: 22 });

    this.rulesDialogBody.innerHTML = `
      <div class="rules-section">
        <div class="rules-pillars">
          <div class="rules-pillar">
            <span class="rules-pillar-ico">${getSpriteSvg('flame', { size: 18 })}</span>
            <strong>Castell 10/10</strong>
            <span>Pugeu pisos junts</span>
          </div>
          <div class="rules-pillar">
            <span class="rules-pillar-ico">${getSpriteSvg('barretina', { size: 18 })}</span>
            <strong>3 Barretines</strong>
            <span>Vides de la colla</span>
          </div>
          <div class="rules-pillar">
            <span class="rules-pillar-ico">${getSpriteSvg('qr', { size: 18 })}</span>
            <strong>1 sol QR</strong>
            <span>Sense comptes</span>
          </div>
        </div>
        <p class="rules-intro">
          Tots jugueu <strong>al mateix equip</strong>. Supereu les proves per coronar el Castell abans de perdre les 3 Barretines!
        </p>
      </div>

      <div class="rules-section">
        <div class="rules-sec-head">
          <span class="rules-sec-title">Com connectar-se</span>
        </div>
        <div class="rules-steps-grid">
          <div class="rules-step-card">
            <span class="rules-step-num">01</span>
            <div>
              <strong>Crea la sala</strong>
              <p>Algú prem <em>Crear Sala</em> (o obre la TV) i ensenya el QR.</p>
            </div>
          </div>
          <div class="rules-step-card">
            <span class="rules-step-num">02</span>
            <div>
              <strong>Escaneja i juga</strong>
              <p>La resta apunta amb la càmera del mòbil i entra a l’instant.</p>
            </div>
          </div>
        </div>
      </div>

      <div class="rules-section">
        <div class="rules-sec-head">
          <span class="rules-sec-title">Les 4 proves</span>
        </div>
        <div class="rules-modes-list">
          <div class="rules-mode-card">
            <span class="rules-mode-ico rules-mode-ico--caganer">${getSpriteSvg('caganer', { size: 21 })}</span>
            <div class="rules-mode-copy">
              <div class="rules-mode-top">
                <strong>El Caganer</strong>
                <span class="rules-mode-tag">0–100</span>
              </div>
              <p>Un jugador veu la diana secreta i dona una pista; la colla clava l’agulla al dial.</p>
            </div>
          </div>

          <div class="rules-mode-card">
            <span class="rules-mode-ico rules-mode-ico--tio">${getSpriteSvg('tio', { size: 21 })}</span>
            <div class="rules-mode-copy">
              <div class="rules-mode-top">
                <strong>Caga Tió! Blitz</strong>
                <span class="rules-mode-tag">42s</span>
              </div>
              <p>Crideu ordres creuades pels mòbils dels altres i aguanteu la <strong>PINYA!</strong> alhora.</p>
            </div>
          </div>

          <div class="rules-mode-card">
            <span class="rules-mode-ico rules-mode-ico--coartada">${getSpriteSvg('coartada', { size: 21 })}</span>
            <div class="rules-mode-copy">
              <div class="rules-mode-top">
                <strong>Coartada</strong>
                <span class="rules-mode-tag">65s</span>
              </div>
              <p>Pistes secretes diferents a cada mòbil: quadreu UNA història i coincidiu a l’interrogatori.</p>
            </div>
          </div>

          <div class="rules-mode-card">
            <span class="rules-mode-ico rules-mode-ico--rauxa">${getSpriteSvg('rauxa', { size: 21 })}</span>
            <div class="rules-mode-copy">
              <div class="rules-mode-top">
                <strong>Veritat o Rauxa</strong>
                <span class="rules-mode-tag">AL FOC</span>
              </div>
              <p>Un amic tria en secret què faria de veritat i la colla intenta endevinar-ho.</p>
            </div>
          </div>
        </div>
      </div>
    `;
    this.rulesDialog.showModal();
  }

  returnHome() {
    sound.playTap();
    this.stopHostLoops();
    this.net.reset();
    if (this.briefingDialog?.open) {
      try { this.briefingDialog.close(); } catch {}
    }
    this.activeBriefingKey = '';
    this.activeGuessRenderKey = '';
    if (this.tvBc) {
      try { this.tvBc.close(); } catch {}
      this.tvBc = null;
    }
    if (this.presentationConn) {
      try { this.presentationConn.terminate?.(); } catch {}
      this.presentationConn = null;
    }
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
    const showStage = this.screen === 'game';
    if (this.stageCard) {
      const wasHidden = this.stageCard.hidden;
      this.stageCard.hidden = !showStage;
      if (showStage && wasHidden) {
        this.stage.resize();
        requestAnimationFrame(() => this.stage.resize());
      }
    }

    const v = this.view;
    const tier = v ? v.castellTier : 1;
    const lives = v ? v.barretines : 3;
    const heat = v ? v.escandol : 20;

    this.hudTier.innerHTML = `CASTELL <strong>${tier}/10</strong>`;
    this.hudHeat.innerHTML = `ESCÀNDOL <strong>${heat}%</strong>`;

    let caps = '';
    for (let i = 0; i < 3; i++) {
      caps += `<span class="life-cap ${i >= lives ? 'lost' : ''}">${getSpriteSvg('barretina', { size: 17 })}</span>`;
    }
    this.hudLives.innerHTML = `<span class="lives-row">${caps}</span>`;

    if (v && (v.phase === 'playing' || v.phase === 'round_result')) {
      this.stageRoomLabel.textContent = `${v.players.length} JUG.`;
      this.stageRoundLabel.textContent = `RONDA ${v.roundIndex}/${v.totalRounds}`;
    } else {
      this.stageRoomLabel.textContent = '';
      this.stageRoundLabel.textContent = '';
    }
  }

  updateLiveTimers() {
    const r = this.view?.round;
    if (!r || r.subPhase === 'briefing') return;
    if (r.mode === 'coartada' && r.subPhase === 'prep' && r.prepEndsAt) {
      const total = r.prepDurationMs || 65000;
      const rem = Math.max(0, r.prepEndsAt - Date.now());
      const pct = Math.min(100, (rem / total) * 100);
      const fill = document.getElementById('prep-timer-fill');
      const lbl = document.getElementById('prep-timer-sec');
      if (fill) fill.style.width = `${pct}%`;
      if (lbl) lbl.textContent = `${Math.ceil(rem / 1000)}s`;
    }
    if (r.mode === 'tio' && r.subPhase === 'blitz' && r.endsAt) {
      const total = r.blitzDurationMs || 42000;
      const rem = Math.max(0, r.endsAt - Date.now());
      const pct = Math.min(100, (rem / total) * 100);
      const fill = document.getElementById('tio-timer-fill');
      const lbl = document.getElementById('tio-timer-sec');
      if (fill) fill.style.width = `${pct}%`;
      if (lbl) lbl.textContent = `${Math.ceil(rem / 1000)}s`;
    }
  }

  syncBriefingDialog() {
    if (!this.briefingDialog || !this.briefingDialogBody) return;
    const v = this.view;
    const r = v?.round;
    const shouldShow = this.screen === 'game' && v?.phase === 'playing' && r?.subPhase === 'briefing';
    if (!shouldShow) {
      if (this.briefingDialog.open) {
        try { this.briefingDialog.close(); } catch {}
      }
      this.activeBriefingKey = '';
      return;
    }

    const isController = this.isRoomController();
    const key = `${v.roundIndex}:${r.mode}:${isController ? 'c' : 'g'}`;
    if (this.activeBriefingKey === key && this.briefingDialog.open) return;
    this.activeBriefingKey = key;

    const meta = MODE_META[r.mode] || {};
    const steps = meta.briefingSteps || [];
    const durationSec = r.mode === 'coartada'
      ? Math.round((r.prepDurationMs || 65000) / 1000)
      : Math.round((r.blitzDurationMs || 42000) / 1000);
    const stepsHtml = steps.map((s, idx) => `
      <li class="briefing-step">
        <span class="briefing-num">${idx + 1}</span>
        <span>${escapeHtml(s)}</span>
      </li>
    `).join('');

    const caseTeaser = r.mode === 'coartada' && r.kase
      ? `<div class="briefing-teaser"><strong>CAS:</strong> ${escapeHtml(t(r.kase.headline, 'ca'))}</div>`
      : '';

    this.briefingDialogBody.innerHTML = `
      <div class="briefing-header">
        <span class="card-medallion card-medallion--lg">${getSpriteSvg(meta.icon || r.mode, { size: 28 })}</span>
        <div>
          <div class="section-kicker">INSTRUCCIONS • ABANS DEL TEMPS</div>
          <h1 id="briefing-dialog-title" class="briefing-title">${escapeHtml(t(meta.title, 'ca'))}</h1>
        </div>
        <span class="briefing-clock">${durationSec}s</span>
      </div>
      ${caseTeaser}
      <ol class="briefing-steps">${stepsHtml}</ol>
      ${isController ? `
        <button type="button" class="btn btn-primary btn-full" id="btn-briefing-start" autofocus>
          ${getSpriteSvg('flame', { size: 19 })} Comença el temps! (${durationSec}s)
        </button>
      ` : `
        <div class="briefing-wait">
          <span class="status-dot"></span>
          <span>Esperant que el Cap de Colla premi <strong>«Comença el temps!»</strong>…</span>
        </div>
      `}
    `;

    this.briefingDialogBody.querySelector('#btn-briefing-start')?.addEventListener('click', () => {
      sound.playGrallaFanfare();
      this.sendAction({ type: 'ROUND_START_TIMER' });
    });

    if (!this.briefingDialog.open) {
      this.briefingDialog.showModal();
    }
  }

  render() {
    this.updateHud();
    if (this.screen === 'home') {
      this.activeGuessRenderKey = '';
      this.renderHome();
    } else if (this.screen === 'lobby') {
      this.activeGuessRenderKey = '';
      this.renderLobby();
    } else {
      this.renderGame();
    }
    this.syncBriefingDialog();
  }

  renderHome() {
    const avatarsHtml = AVATARS.map((av) => `
      <button type="button" class="avatar-btn ${this.selectedAvatar === av.id ? 'selected' : ''}" data-avatar="${av.id}" style="--av-color:${av.color};">
        <span class="sticker-circle">${getSpriteSvg(av.id, { size: 26 })}</span>
        <span>${escapeHtml(t(av.name, 'ca'))}</span>
      </button>
    `).join('');

    const spiceHtml = SPICE_LEVELS.map((sp) => `
      <button type="button" class="spice-btn ${this.spice === sp.id ? 'selected' : ''}" data-spice="${sp.id}">
        ${escapeHtml(t(sp.label, 'ca'))}
      </button>
    `).join('');

    const currentSpiceObj = SPICE_LEVELS.find((s) => s.id === this.spice) || SPICE_LEVELS[1];

    this.root.innerHTML = `
      <section class="panel">
        <div class="field-group">
          <label class="field-label" for="input-nickname">Sobrenom</label>
          <input id="input-nickname" class="text-input" value="${escapeHtml(this.playerName)}" maxlength="18" autocomplete="nickname" />
        </div>

        <div class="field-group">
          <span class="field-label">Personatge</span>
          <div class="avatar-grid">${avatarsHtml}</div>
        </div>

        <div class="field-group">
          <div class="field-label-row">
            <span class="field-label">Nivell de rauxa</span>
            <span class="field-hint" id="spice-tagline">${escapeHtml(t(currentSpiceObj.tagline, 'ca'))}</span>
          </div>
          <div class="spice-grid">${spiceHtml}</div>
        </div>

        <div class="btn-stack">
          <button type="button" class="btn btn-primary" id="btn-host-qr">
            ${getSpriteSvg('qr', { size: 19 })} Crear Sala
          </button>
          <button type="button" class="btn btn-cobalt" id="btn-join-qr">
            ${getSpriteSvg('camera', { size: 19 })} Entrar
          </button>
          <button type="button" class="btn btn-gold btn-full" id="btn-solo-play">
            ${getSpriteSvg('flame', { size: 19 })} Jugar Sol (Bots)
          </button>
        </div>
      </section>
      <div class="lobby-foot-links" style="justify-content:center;gap:18px;">
        <a class="text-link-btn" href="./tv/" target="_blank" rel="noopener">Pantalla TV</a>
        ${!this.isStandalone && (this.deferredInstallPrompt || this.isIosSafari) ? `
          <button type="button" class="text-link-btn" id="btn-install-pwa">↓ Instal·lar app</button>
        ` : ''}
        <span style="font-family:var(--font-mono);font-size:0.72rem;color:var(--ink-soft);">v18</span>
      </div>
    `;

    const nameInput = this.root.querySelector('#input-nickname');
    nameInput.addEventListener('input', () => {
      this.playerName = nameInput.value;
    });

    const avatarBtns = this.root.querySelectorAll('[data-avatar]');
    avatarBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        sound.playTap();
        this.selectedAvatar = btn.dataset.avatar;
        this.persistProfile();
        avatarBtns.forEach((b) => b.classList.toggle('selected', b === btn));
      });
    });

    const spiceBtns = this.root.querySelectorAll('[data-spice]');
    const spiceTaglineEl = this.root.querySelector('#spice-tagline');
    spiceBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        sound.playTap();
        this.spice = btn.dataset.spice;
        this.persistProfile();
        spiceBtns.forEach((b) => b.classList.toggle('selected', b === btn));
        const spObj = SPICE_LEVELS.find((s) => s.id === this.spice);
        if (spiceTaglineEl && spObj) spiceTaglineEl.textContent = t(spObj.tagline, 'ca');
      });
    });

    this.root.querySelector('#btn-host-qr').addEventListener('click', () => this.launchHostQr());
    this.root.querySelector('#btn-join-qr').addEventListener('click', () => this.launchJoinQr());
    this.root.querySelector('#btn-solo-play').addEventListener('click', () => this.launchSoloPlay());
    this.root.querySelector('#btn-install-pwa')?.addEventListener('click', () => this.triggerPwaInstall());
  }

  renderLobby() {
    const v = this.view;
    if (!v) {
      this.root.innerHTML = `
        <section class="panel">
          <div class="section-kicker">${getSpriteSvg('qr', { size: 16 })} CONNECTANT…</div>
          <p class="muted">${escapeHtml(this.connectingStatus || 'Obrint sala…')}</p>
          <button type="button" class="btn btn-ghost btn-sm" id="btn-leave-lobby">Cancel·lar</button>
        </section>
      `;
      this.root.querySelector('#btn-leave-lobby').addEventListener('click', () => this.returnHome());
      return;
    }

    const isHost = this.net.role === 'host';
    const isController = this.isRoomController();
    const rosterHtml = v.players.map((p) => `
      <div class="player-chip ${p.id === v.viewerId ? 'is-me' : ''}">
        <span class="status-dot ${p.connected ? '' : 'warn'}"></span>
        ${getSpriteSvg(p.avatar, { size: 19 })}
        <span>${escapeHtml(p.name)}</span>
        ${p.isHost ? '<span class="tag">CAP</span>' : ''}
        ${p.isBot ? '<span class="tag">BOT</span>' : ''}
      </div>
    `).join('');

    const modeChips = [
      { id: 'caganer', icon: 'caganer', label: 'Caganer' },
      { id: 'tio', icon: 'tio', label: 'Caga Tió' },
      { id: 'coartada', icon: 'coartada', label: 'Coartada' },
      { id: 'rauxa', icon: 'rauxa', label: 'Rauxa' }
    ].map((m) => {
      const on = this.selectedModes.includes(m.id);
      return `
        <button type="button" class="mode-pill" data-mode-toggle="${m.id}" aria-pressed="${on ? 'true' : 'false'}">
          <span class="mode-pill-left">${getSpriteSvg(m.icon, { size: 18 })} ${m.label}</span>
          <span class="mode-check" aria-hidden="true">✓</span>
        </button>
      `;
    }).join('');

    const roomUrl = buildRoomUrl(v.roomCode);

    this.root.innerHTML = `
      <section class="ticket-card">
        <div class="ticket-top">
          ${isHost && this.net.mode === 'peerjs' ? `
            <div class="qr-stage-top">
              <span class="qr-code-pill">${escapeHtml(v.roomCode)}</span>
              <button type="button" class="btn btn-cobalt btn-sm" id="btn-copy-room-url">
                ${getSpriteSvg('copy', { size: 14 })} Copiar
              </button>
            </div>
            <div class="qr-canvas-wrap"><canvas id="lobby-room-qr"></canvas></div>
          ` : `
            <div class="qr-stage-top">
              <span class="section-kicker">${getSpriteSvg('senyera', { size: 17 })} SALA FESTA MAJOR</span>
              <span class="qr-code-pill">${escapeHtml(v.roomCode)}</span>
            </div>
          `}
        </div>

        <div class="ticket-tear" aria-hidden="true">
          <span class="ticket-notch-l"></span>
          <span class="ticket-notch-r"></span>
        </div>

        <div class="ticket-bottom">
          ${this.connectingStatus ? `<div class="clue-card">${escapeHtml(this.connectingStatus)}</div>` : ''}

          <div class="field-group">
            <span class="field-label">Colla (${v.players.length}/6)</span>
            <div class="roster-list">${rosterHtml}</div>
          </div>

          ${!isHost ? `
            <div style="display:flex;gap:8px;">
              <input id="guest-lobby-name" class="text-input" value="${escapeHtml(this.playerName)}" maxlength="18" autocomplete="nickname" aria-label="El teu sobrenom" />
              <button type="button" class="btn btn-gold btn-sm" id="btn-guest-save-name">Canvia</button>
            </div>
          ` : ''}

          ${isController ? `
            ${isHost && this.net.mode === 'webrtc' ? `
              <button type="button" class="btn btn-cobalt btn-full btn-sm" id="btn-add-friend-qr">
                ${getSpriteSvg('qr', { size: 17 })} + Afegir Amic (QR)
              </button>
            ` : ''}

            <div class="field-group">
              <span class="field-label">Proves actives</span>
              <div class="mode-pills-grid" role="group" aria-label="Proves actives">${modeChips}</div>
            </div>

            <div class="caganer-rounds-row" id="caganer-rounds-row" ${this.selectedModes.includes('caganer') ? '' : 'hidden'}>
              <span class="field-label" style="margin:0;">Rondes d’El Caganer</span>
              <div class="rounds-stepper" role="group" aria-label="Nombre de rondes d'El Caganer">
                ${[1, 2, 3, 4].map((n) => `
                  <button type="button" class="round-num-btn ${this.caganerRounds === n ? 'selected' : ''}" data-cag-rounds="${n}" aria-pressed="${this.caganerRounds === n ? 'true' : 'false'}">${n}</button>
                `).join('')}
              </div>
            </div>

            <button type="button" class="btn btn-primary btn-full" id="btn-start-match">
              ${getSpriteSvg('flame', { size: 19 })} <span id="start-match-label">Encén el Correfoc! (${buildRoundQueue(this.selectedModes, this.caganerRounds).length} rondes)</span>
            </button>
          ` : `
            <p class="muted" style="text-align:center;">Esperant el Cap de Colla…</p>
          `}
        </div>
      </section>

      <div class="lobby-foot-links">
        <button type="button" class="text-link-btn" id="btn-leave-lobby">← Sortir</button>
        ${isHost ? `<button type="button" class="text-link-btn" id="btn-open-tv">Pantalla TV</button>` : ''}
        ${isHost && this.net.mode === 'peerjs' ? `<button type="button" class="text-link-btn" id="btn-switch-offline-qr">QR offline</button>` : ''}
      </div>
    `;

    this.root.querySelector('#btn-leave-lobby').addEventListener('click', () => this.returnHome());
    this.root.querySelector('#btn-open-tv')?.addEventListener('click', () => this.openTvModal());

    if (isHost) {
      const lobbyQrCanvas = this.root.querySelector('#lobby-room-qr');
      if (lobbyQrCanvas) {
        renderQrToCanvas(lobbyQrCanvas, roomUrl, {
          width: 184,
          errorCorrectionLevel: 'M',
          dark: '#16121A',
          light: '#FFFFFF'
        }).catch(() => {});
      }
      this.root.querySelector('#btn-copy-room-url')?.addEventListener('click', async () => {
        try {
          await navigator.clipboard.writeText(roomUrl);
          this.showToast('Enllaç copiat!');
        } catch {
          this.showToast(roomUrl, 4000);
        }
      });
      this.root.querySelector('#btn-switch-offline-qr')?.addEventListener('click', () => {
        this.launchOfflineHostQr();
      });
      this.root.querySelector('#btn-add-friend-qr')?.addEventListener('click', () => {
        sound.playTap();
        this.openHostInviteQrModal();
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
        this.showToast(`Sobrenom: ${next}`);
      };
      saveBtn?.addEventListener('click', commitName);
      nameInp?.addEventListener('keydown', (ev) => {
        if (ev.key === 'Enter') commitName();
      });
    }

    if (isController) {
      const syncLobbyConfig = () => {
        const total = buildRoundQueue(this.selectedModes, this.caganerRounds).length;
        const lbl = this.root.querySelector('#start-match-label');
        if (lbl) lbl.textContent = `Encén el Correfoc! (${total} ${total === 1 ? 'ronda' : 'rondes'})`;
        const cagRow = this.root.querySelector('#caganer-rounds-row');
        if (cagRow) cagRow.hidden = !this.selectedModes.includes('caganer');

        if (!isHost) {
          this.sendHostCommand({
            type: 'SET_MODES',
            allowedModes: this.selectedModes,
            caganerRounds: this.caganerRounds
          });
        } else if (this.hostState) {
          this.hostState.allowedModes = [...this.selectedModes];
          this.hostState.caganerRounds = this.caganerRounds;
          this.hostState.roundQueue = buildRoundQueue(this.selectedModes, this.caganerRounds);
          this.hostState.totalRounds = this.hostState.roundQueue.length;
          const tvView = buildTvView(this.hostState);
          this.net.broadcastToTvs({ kind: 'TV_VIEW', view: tvView });
          if (this.tvBc) try { this.tvBc.postMessage({ kind: 'TV_VIEW', view: tvView }); } catch {}
          if (this.presentationConn?.state === 'connected') {
            try { this.presentationConn.send(JSON.stringify({ kind: 'TV_VIEW', view: tvView })); } catch {}
          }
        }
      };

      this.root.querySelectorAll('[data-mode-toggle]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const id = btn.dataset.modeToggle;
          const active = this.selectedModes.includes(id);
          if (active && this.selectedModes.length <= 1) {
            this.showToast('Deixa com a mínim 1 prova activa!');
            return;
          }
          sound.playTap();
          if (active) {
            this.selectedModes = this.selectedModes.filter((m) => m !== id);
            btn.setAttribute('aria-pressed', 'false');
          } else {
            this.selectedModes = [...this.selectedModes, id];
            btn.setAttribute('aria-pressed', 'true');
          }
          syncLobbyConfig();
        });
      });

      const cagBtns = this.root.querySelectorAll('[data-cag-rounds]');
      cagBtns.forEach((btn) => {
        btn.addEventListener('click', () => {
          sound.playTap();
          this.caganerRounds = Number(btn.dataset.cagRounds) || 1;
          cagBtns.forEach((b) => {
            const on = b === btn;
            b.classList.toggle('selected', on);
            b.setAttribute('aria-pressed', on ? 'true' : 'false');
          });
          syncLobbyConfig();
        });
      });

      this.root.querySelector('#btn-start-match')?.addEventListener('click', () => {
        sound.playGrallaFanfare();
        this.sendHostCommand({
          type: 'START_GAME',
          spice: this.spice,
          caganerRounds: this.caganerRounds,
          allowedModes: this.selectedModes
        });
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

  renderPorroGaugeSvg({ target = null, needle = null, pins = [], uid = 'mob' }) {
    const cx = 140;
    const cy = 132;
    const rOut = 108;
    const rIn = 70;
    const rMid = (rOut + rIn) / 2;
    const clipId = `porro-clip-${uid}`;
    const gradBaseId = `porro-base-${uid}`;
    const gradRimId = `porro-rim-${uid}`;

    const clamp = (v) => Math.max(0, Math.min(100, v));
    const valToRad = (v) => Math.PI - (clamp(v) / 100) * Math.PI;
    const polar = (v, rad = rOut) => {
      const a = valToRad(v);
      return [cx + Math.cos(a) * rad, cy - Math.sin(a) * rad];
    };
    const arcStroke = (v1, v2, rad) => {
      const a1 = clamp(v1);
      const a2 = clamp(v2);
      if (a2 <= a1) return '';
      const [x1, y1] = polar(a1, rad);
      const [x2, y2] = polar(a2, rad);
      const large = (a2 - a1) > 50 ? 1 : 0;
      return `M ${x1.toFixed(1)} ${y1.toFixed(1)} A ${rad} ${rad} 0 ${large} 1 ${x2.toFixed(1)} ${y2.toFixed(1)}`;
    };
    const annularWedge = (v1, v2, outer = rOut, inner = rIn) => {
      const a1 = clamp(v1);
      const a2 = clamp(v2);
      if (a2 <= a1) return '';
      const [ox1, oy1] = polar(a1, outer);
      const [ox2, oy2] = polar(a2, outer);
      const [ix2, iy2] = polar(a2, inner);
      const [ix1, iy1] = polar(a1, inner);
      const large = (a2 - a1) > 50 ? 1 : 0;
      return `M ${ox1.toFixed(1)} ${oy1.toFixed(1)} A ${outer} ${outer} 0 ${large} 1 ${ox2.toFixed(1)} ${oy2.toFixed(1)} L ${ix2.toFixed(1)} ${iy2.toFixed(1)} A ${inner} ${inner} 0 ${large} 0 ${ix1.toFixed(1)} ${iy1.toFixed(1)} Z`;
    };

    const ringPath = annularWedge(0, 100, rOut, rIn);

    const ticks = [];
    for (let v = 5; v < 100; v += 5) {
      const isMajor = v % 10 === 0;
      const isQuarter = v % 25 === 0;
      const len = isQuarter ? 12 : (isMajor ? 8.5 : 5);
      const [x1, y1] = polar(v, rIn);
      const [x2, y2] = polar(v, rIn + len);
      ticks.push(`<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="#16121A" stroke-opacity="${isMajor ? 0.55 : 0.25}" stroke-width="${isQuarter ? 2.2 : (isMajor ? 1.6 : 1.1)}" stroke-linecap="round"/>`);
    }

    let targetZones = '';
    let targetOuterPip = '';
    if (target !== null) {
      const closeWedge = annularWedge(target - 22, target + 22, rOut, rIn);
      const bullWedge = annularWedge(target - 10, target + 10, rOut, rIn);
      const coreWedge = annularWedge(target - 2.2, target + 2.2, rOut, rIn);
      const [bx, by] = polar(target, rMid);
      const [lx, ly] = polar(target - 16, rMid);
      const [rx, ry] = polar(target + 16, rMid);
      const [px, py] = polar(target, rOut + 8);
      targetZones = `
        <path d="${closeWedge}" fill="#F5B700" stroke="#16121A" stroke-width="1.8"/>
        <path d="${bullWedge}" fill="#E03A2B" stroke="#16121A" stroke-width="1.8"/>
        <path d="${coreWedge}" fill="#FFD859" opacity="0.92"/>
        ${target - 16 >= 4 ? `<text x="${lx.toFixed(1)}" y="${(ly + 3.5).toFixed(1)}" text-anchor="middle" font-size="9.5" font-weight="900" font-family="var(--font-mono)" fill="#16121A">+1</text>` : ''}
        ${target + 16 <= 96 ? `<text x="${rx.toFixed(1)}" y="${(ry + 3.5).toFixed(1)}" text-anchor="middle" font-size="9.5" font-weight="900" font-family="var(--font-mono)" fill="#16121A">+1</text>` : ''}
        <text x="${bx.toFixed(1)}" y="${(by + 4).toFixed(1)}" text-anchor="middle" font-size="11" font-weight="900" font-family="var(--font-mono)" fill="#FFFBF2" stroke="#16121A" stroke-width="2.4" paint-order="stroke">+2</text>
      `;
      targetOuterPip = `
        <circle cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="5" fill="#F5B700" stroke="#16121A" stroke-width="2"/>
      `;
    }

    const pinSvg = this.buildPorroPinsSvg(pins, cx, cy, rOut);

    let needleSvg = '';
    if (needle !== null) {
      const deg = -90 + (clamp(needle) / 100) * 180;
      const tipY = cy - rIn - 11;
      needleSvg = `
        <g id="porro-needle-group" transform="rotate(${deg.toFixed(1)} ${cx} ${cy})">
          <polygon points="${cx + 2},${cy + 2} ${cx - 3.5},${cy - 12} ${cx + 2},${tipY + 2} ${cx + 7.5},${cy - 12}" fill="rgba(22,18,26,0.18)"/>
          <polygon points="${cx},${cy} ${cx - 5.2},${cy - 12} ${cx},${tipY} ${cx + 5.2},${cy - 12}" fill="#16121A" stroke="#16121A" stroke-width="1.2" stroke-linejoin="round"/>
          <polygon points="${cx},${tipY} ${cx - 3.6},${tipY + 15} ${cx},${tipY + 11.5} ${cx + 3.6},${tipY + 15}" fill="#E03A2B"/>
          <line x1="${cx}" y1="${cy - 16}" x2="${cx}" y2="${tipY + 18}" stroke="#FFFBF2" stroke-width="1.4" stroke-linecap="round" opacity="0.85"/>
        </g>
      `;
    }

    return `
      <div class="gauge-wrap">
        <svg id="porro-svg-dial" class="gauge-svg" viewBox="0 0 280 158" aria-hidden="true">
          <defs>
            <clipPath id="${clipId}">
              <path d="${ringPath}"/>
            </clipPath>
            <linearGradient id="${gradBaseId}" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stop-color="#DCEBFF"/>
              <stop offset="50%" stop-color="#FFFBF2"/>
              <stop offset="100%" stop-color="#FFE1DA"/>
            </linearGradient>
            <linearGradient id="${gradRimId}" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stop-color="#1957A6"/>
              <stop offset="50%" stop-color="#F5B700"/>
              <stop offset="100%" stop-color="#E03A2B"/>
            </linearGradient>
          </defs>

          <path d="${ringPath}" transform="translate(3, 3.5)" fill="#16121A" opacity="0.16"/>
          <path d="${arcStroke(0, 100, rOut + 6)}" fill="none" stroke="url(#${gradRimId})" stroke-width="3.6" stroke-linecap="round" opacity="0.9"/>
          <path d="${ringPath}" fill="url(#${gradBaseId})"/>

          <g clip-path="url(#${clipId})">
            ${targetZones}
            ${ticks.join('')}
          </g>

          <path d="${ringPath}" fill="none" stroke="#16121A" stroke-width="3" stroke-linejoin="round"/>
          <path d="M ${cx - 24} ${cy} A 24 24 0 0 1 ${cx + 24} ${cy} Z" fill="#F9F0DC" stroke="#16121A" stroke-width="2.2"/>

          ${targetOuterPip}
          <g id="porro-pins-layer">${pinSvg}</g>
          ${needleSvg}

          <circle cx="${cx}" cy="${cy}" r="13" fill="#F5B700" stroke="#16121A" stroke-width="2.8"/>
          <circle cx="${cx}" cy="${cy}" r="7.2" fill="#FFFBF2" stroke="#16121A" stroke-width="2"/>
          <circle cx="${cx}" cy="${cy}" r="2.8" fill="#E03A2B"/>

          <rect x="37" y="140" width="28" height="16" rx="8" fill="#DCEBFF" stroke="#16121A" stroke-width="1.6"/>
          <text x="51" y="151.5" text-anchor="middle" font-size="10" font-weight="900" font-family="var(--font-mono)" fill="#113F7A">0</text>
          <rect x="211" y="140" width="36" height="16" rx="8" fill="#FFE1DA" stroke="#16121A" stroke-width="1.6"/>
          <text x="229" y="151.5" text-anchor="middle" font-size="10" font-weight="900" font-family="var(--font-mono)" fill="#B92619">100</text>
        </svg>
      </div>
    `;
  }

  buildPorroPinsSvg(pins = [], cx = 140, cy = 132, rOut = 108) {
    const clamp = (v) => Math.max(0, Math.min(100, v));
    const polar = (v, rad) => {
      const a = Math.PI - (clamp(v) / 100) * Math.PI;
      return [cx + Math.cos(a) * rad, cy - Math.sin(a) * rad];
    };
    return (pins || []).map((pin) => {
      const [p1x, p1y] = polar(pin.value, rOut + 1);
      const [p2x, p2y] = polar(pin.value, rOut + 12);
      return `
        <g>
          <line x1="${p1x.toFixed(1)}" y1="${p1y.toFixed(1)}" x2="${p2x.toFixed(1)}" y2="${p2y.toFixed(1)}" stroke="#16121A" stroke-width="2"/>
          <circle cx="${p2x.toFixed(1)}" cy="${p2y.toFixed(1)}" r="6" fill="${pin.color || '#1957A6'}" stroke="#16121A" stroke-width="2"/>
          <title>${escapeHtml(pin.name)}: ${pin.value}</title>
        </g>
      `;
    }).join('');
  }

  renderSpectrumPlates(leftTxt, rightTxt) {
    return `
      <div class="spectrum-plates">
        <div class="spectrum-plate spectrum-plate--left">
          <span class="spectrum-num">0</span>
          <span>${escapeHtml(leftTxt)}</span>
        </div>
        <div class="spectrum-plate spectrum-plate--right">
          <span>${escapeHtml(rightTxt)}</span>
          <span class="spectrum-num">100</span>
        </div>
      </div>
    `;
  }

  // ---- PROVA 1: EL CAGANER AMAGAT ----
  renderCaganer(v, r) {
    const clueGiver = v.players.find((p) => p.id === r.clueGiverId);
    const leftTxt = t(r.spectrum.left, 'ca');
    const rightTxt = t(r.spectrum.right, 'ca');

    if (r.subPhase === 'clue') {
      this.activeGuessRenderKey = '';
      if (r.isClueGiver) {
        const hints = (r.spectrum.hints.ca || [])
          .map((h) => `<button type="button" class="hint-chip ${this.caganerClueDraft === h ? 'picked' : ''}" data-hint="${escapeHtml(h)}"><span class="hint-plus" aria-hidden="true">+</span><span>${escapeHtml(h)}</span></button>`)
          .join('');
        this.root.innerHTML = `
          <section class="panel panel-framed">
            <div class="card-banner card-banner--caganer">
              <div class="card-banner-left">
                <span class="card-medallion">${getSpriteSvg('caganer', { size: 22 })}</span>
                <div>
                  <div class="card-banner-title">El Caganer</div>
                  <div class="card-banner-sub">Escriu una pista secreta</div>
                </div>
              </div>
              <span class="card-pill card-pill--ink">ETS TU</span>
            </div>

            <div class="panel-body">
              <p class="game-lead">Només tu veus la diana. Inventa una pista perquè la colla clavi l’agulla!</p>

              ${this.renderPorroGaugeSvg({ target: r.secretTarget, needle: r.secretTarget, uid: 'clue' })}
              <div class="gauge-readout-wrap">
                <span class="gauge-readout-pill">OBJECTIU <strong>${r.secretTarget}</strong></span>
              </div>

              ${this.renderSpectrumPlates(leftTxt, rightTxt)}

              <input id="caganer-clue-input" class="text-input" maxlength="90" value="${escapeHtml(this.caganerClueDraft)}" placeholder="Escriu la teva pista…" aria-label="La teva pista" />

              <div class="hint-section">
                <button type="button" class="hint-reveal-btn" id="btn-toggle-hints" aria-expanded="${this.showCaganerHints ? 'true' : 'false'}">
                  ${getSpriteSvg('spark', { size: 15 })}
                  <span id="hint-reveal-label">${this.showCaganerHints ? 'Amaga idees' : 'Sense idees? Mostra suggeriments'}</span>
                </button>
                <div class="hint-chips" id="caganer-hints-box" ${this.showCaganerHints ? '' : 'hidden'}>${hints}</div>
              </div>

              <button type="button" class="btn btn-primary btn-full" id="btn-send-clue">
                ${getSpriteSvg('flame', { size: 18 })} Envia pista
              </button>
            </div>
          </section>
        `;

        const inp = this.root.querySelector('#caganer-clue-input');
        const chipEls = this.root.querySelectorAll('[data-hint]');
        const toggleBtn = this.root.querySelector('#btn-toggle-hints');
        const toggleLbl = this.root.querySelector('#hint-reveal-label');
        const hintsBox = this.root.querySelector('#caganer-hints-box');

        toggleBtn?.addEventListener('click', () => {
          sound.playTap();
          this.showCaganerHints = !this.showCaganerHints;
          if (hintsBox) hintsBox.hidden = !this.showCaganerHints;
          toggleBtn.setAttribute('aria-expanded', this.showCaganerHints ? 'true' : 'false');
          if (toggleLbl) toggleLbl.textContent = this.showCaganerHints ? 'Amaga idees' : 'Sense idees? Mostra suggeriments';
        });

        inp.addEventListener('input', () => {
          this.caganerClueDraft = inp.value;
          chipEls.forEach((c) => c.classList.toggle('picked', c.dataset.hint === inp.value));
        });
        chipEls.forEach((chip) => {
          chip.addEventListener('click', () => {
            sound.playTap();
            this.caganerClueDraft = chip.dataset.hint;
            inp.value = chip.dataset.hint;
            chipEls.forEach((c) => c.classList.toggle('picked', c === chip));
          });
        });
        this.root.querySelector('#btn-send-clue').addEventListener('click', () => {
          const clue = inp.value.trim();
          if (!clue) {
            this.showToast('Escriu una pista abans d’enviar!');
            return;
          }
          sound.playSparkBurst();
          this.sendAction({ type: 'CAGANER_CLUE', clue });
        });
      } else {
        this.root.innerHTML = `
          <section class="panel panel-framed">
            <div class="card-banner card-banner--caganer">
              <div class="card-banner-left">
                <span class="card-medallion">${getSpriteSvg('caganer', { size: 22 })}</span>
                <div>
                  <div class="card-banner-title">El Caganer</div>
                  <div class="card-banner-sub">Esperant pista</div>
                </div>
              </div>
              <span class="card-pill">${escapeHtml((clueGiver?.name || 'CAGANER').toUpperCase())}</span>
            </div>
            <div class="panel-body">
              <p class="game-lead">Quan arribi la pista, discutiu en veu alta on cau entre 0 i 100!</p>
              ${this.renderPorroGaugeSvg({ needle: 50, uid: 'wait' })}
              <h2 class="panel-heading" style="text-align:center;">${escapeHtml(clueGiver?.name || 'El Caganer')} pensa una pista…</h2>
              ${this.renderSpectrumPlates(leftTxt, rightTxt)}
            </div>
          </section>
        `;
      }
      return;
    }

    // Fase d'endevinar — actualització in-place sense interrompre mai l'arrossegat del dit!
    const myGuess = r.guesses[v.viewerId];
    const isLocked = Boolean(myGuess?.locked);
    const dialVal = isLocked ? (myGuess?.value ?? this.caganerDialDraft) : this.caganerDialDraft;
    const pins = Object.entries(r.guesses).map(([pid, g]) => {
      const p = v.players.find((pl) => pl.id === pid);
      const av = AVATARS.find((a) => a.id === p?.avatar);
      return { name: p?.name || '?', value: g.value, color: av?.color || '#1957A6' };
    });

    const guessKey = `${v.roundIndex}:${r.clueText}:${r.isClueGiver ? 'g' : 'p'}`;
    if (this.activeGuessRenderKey === guessKey && this.root.querySelector('#porro-pins-layer')) {
      const pinsLayer = this.root.querySelector('#porro-pins-layer');
      if (pinsLayer) pinsLayer.innerHTML = this.buildPorroPinsSvg(pins);
      const sl = this.root.querySelector('#porro-dial-range');
      const lockBtn = this.root.querySelector('#btn-lock-dial');
      const nudges = this.root.querySelectorAll('[data-dial-nudge]');
      if (sl) sl.disabled = isLocked;
      nudges.forEach((b) => { b.disabled = isLocked; });
      if (lockBtn) {
        lockBtn.disabled = isLocked;
        lockBtn.textContent = isLocked ? 'Confirmat! Esperant la Colla…' : `${this.tr('lockIn')} (${sl ? sl.value : dialVal})`;
      }
      return;
    }

    this.activeGuessRenderKey = guessKey;
    this.root.innerHTML = `
      <section class="panel panel-framed">
        <div class="card-banner card-banner--caganer">
          <div class="card-banner-left">
            <span class="card-medallion">${getSpriteSvg('caganer', { size: 22 })}</span>
            <div>
              <div class="card-banner-title">Dial del Porró</div>
              <div class="card-banner-sub">Pista de ${escapeHtml(clueGiver?.name || 'El Caganer')}</div>
            </div>
          </div>
          <span class="card-pill card-pill--ink">${r.isClueGiver ? `OBJ ${r.secretTarget}` : 'CLAVA-HO'}</span>
        </div>

        <div class="panel-body">
          <p class="game-lead">${r.isClueGiver ? 'No facis pistes amb la cara! Espera que la colla confirmi el dial.' : 'Toca el dial, llisca la barra o ajusta amb −/+ per clavar el número!'}</p>

          <div class="clue-quote-box">«${escapeHtml(r.clueText)}»</div>

          ${this.renderPorroGaugeSvg({
            target: r.isClueGiver ? r.secretTarget : null,
            needle: r.isClueGiver ? null : dialVal,
            pins,
            uid: 'guess'
          })}

          ${!r.isClueGiver ? `
            <div class="dial-stepper-bar">
              <button type="button" class="dial-nudge-btn" data-dial-nudge="-5" ${isLocked ? 'disabled' : ''} aria-label="Restar 5">−5</button>
              <button type="button" class="dial-nudge-btn" data-dial-nudge="-1" ${isLocked ? 'disabled' : ''} aria-label="Restar 1">−1</button>
              <span class="gauge-readout-pill">DIAL <strong id="dial-val-readout">${dialVal}</strong></span>
              <button type="button" class="dial-nudge-btn" data-dial-nudge="1" ${isLocked ? 'disabled' : ''} aria-label="Sumar 1">+1</button>
              <button type="button" class="dial-nudge-btn" data-dial-nudge="5" ${isLocked ? 'disabled' : ''} aria-label="Sumar 5">+5</button>
            </div>
          ` : ''}

          ${this.renderSpectrumPlates(leftTxt, rightTxt)}

          ${!r.isClueGiver ? `
            <div class="porro-slider-wrap">
              <input id="porro-dial-range" class="porro-slider" type="range" min="0" max="100" step="1" value="${dialVal}" aria-label="Dial del Porró" aria-valuetext="${dialVal} de 100" ${isLocked ? 'disabled' : ''} />
            </div>
            <button type="button" class="btn btn-gold btn-full" id="btn-lock-dial" ${isLocked ? 'disabled' : ''}>
              ${isLocked ? 'Confirmat! Esperant la Colla…' : `${this.tr('lockIn')} (${dialVal})`}
            </button>
          ` : (this.isRoomController() ? `
            <button type="button" class="btn btn-primary btn-full" id="btn-force-reveal">Descobreix ara!</button>
          ` : `<p class="muted" style="text-align:center;">Objectiu secret: <strong>${r.secretTarget}</strong></p>`)}
        </div>
      </section>
    `;

    const slider = this.root.querySelector('#porro-dial-range');
    const svgDial = this.root.querySelector('#porro-svg-dial');
    if (slider) {
      const setDialValue = (rawVal, sendNet = false) => {
        if (slider.disabled) return;
        const val = Math.max(0, Math.min(100, Math.round(Number(rawVal) || 0)));
        this.caganerDialDraft = val;
        slider.value = String(val);
        slider.style.setProperty('--attr-min', '0');
        slider.style.setProperty('--attr-max', '100');
        slider.style.setProperty('--control-value', String(val));
        slider.setAttribute('aria-valuetext', `${val} de 100`);
        const ro = this.root.querySelector('#dial-val-readout');
        if (ro) ro.textContent = String(val);
        const needle = this.root.querySelector('#porro-needle-group');
        if (needle) {
          const deg = -90 + (val / 100) * 180;
          needle.setAttribute('transform', `rotate(${deg.toFixed(1)} 140 132)`);
        }
        const lockBtn = this.root.querySelector('#btn-lock-dial');
        if (lockBtn && !lockBtn.disabled) lockBtn.textContent = `${this.tr('lockIn')} (${val})`;
        if (sendNet) {
          this.sendAction({ type: 'CAGANER_SLIDE', value: val, lock: false });
        }
      };

      setDialValue(dialVal, false);

      slider.addEventListener('input', () => setDialValue(slider.value, false));
      slider.addEventListener('change', () => {
        sound.playTap();
        setDialValue(slider.value, true);
      });

      this.root.querySelectorAll('[data-dial-nudge]').forEach((btn) => {
        btn.addEventListener('click', () => {
          sound.playTap();
          const delta = Number(btn.dataset.dialNudge) || 0;
          setDialValue(this.caganerDialDraft + delta, true);
        });
      });

      // Permet arrossegar o tocar directament el dial semicircular SVG!
      if (svgDial) {
        svgDial.classList.add('gauge-interactive');
        let dragging = false;
        const pointToValue = (ev) => {
          const rect = svgDial.getBoundingClientRect();
          if (!rect.width || !rect.height) return this.caganerDialDraft;
          const sx = ((ev.clientX - rect.left) / rect.width) * 280;
          const sy = ((ev.clientY - rect.top) / rect.height) * 158;
          const dx = sx - 140;
          const dy = 132 - sy;
          let angle = Math.atan2(dy, dx); // PI (esquerra) -> 0 (dreta)
          if (angle < 0) angle = dx < 0 ? Math.PI : 0;
          return Math.round(((Math.PI - angle) / Math.PI) * 100);
        };
        svgDial.addEventListener('pointerdown', (ev) => {
          if (slider.disabled) return;
          dragging = true;
          svgDial.setPointerCapture?.(ev.pointerId);
          setDialValue(pointToValue(ev), false);
        });
        svgDial.addEventListener('pointermove', (ev) => {
          if (!dragging || slider.disabled) return;
          setDialValue(pointToValue(ev), false);
        });
        const endDrag = () => {
          if (!dragging) return;
          dragging = false;
          sound.playTap();
          this.sendAction({ type: 'CAGANER_SLIDE', value: this.caganerDialDraft, lock: false });
        };
        svgDial.addEventListener('pointerup', endDrag);
        svgDial.addEventListener('pointercancel', endDrag);
      }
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
    if (r.subPhase === 'briefing') {
      this.root.innerHTML = `
        <section class="panel panel-framed">
          <div class="card-banner card-banner--coartada">
            <div class="card-banner-left">
              <span class="card-medallion">${getSpriteSvg('coartada', { size: 22 })}</span>
              <div>
                <div class="card-banner-title">Coartada</div>
                <div class="card-banner-sub">Llegiu les instruccions</div>
              </div>
            </div>
            <span class="card-pill card-pill--timer">${Math.round((r.prepDurationMs || 65000) / 1000)}s</span>
          </div>
          <div class="panel-body">
            <p class="muted" style="text-align:center;">El temporitzador està aturat fins que el Cap de Colla premi <strong>Comença el temps!</strong></p>
          </div>
        </section>
      `;
      return;
    }

    if (r.subPhase === 'prep') {
      const cluesHtml = r.myClues.map((c, idx) => `
        <div class="intel-slip">
          <span class="intel-tag">PISTA 0${idx + 1}</span>
          <span>${escapeHtml(t(c, 'ca'))}</span>
        </div>
      `).join('');
      const totalMs = r.prepDurationMs || 65000;
      const rem = Math.max(0, Math.ceil(((r.prepEndsAt || Date.now()) - Date.now()) / 1000));
      const pct = Math.min(100, (Math.max(0, (r.prepEndsAt || Date.now()) - Date.now()) / totalMs) * 100);
      this.root.innerHTML = `
        <section class="panel panel-framed">
          <div class="card-banner card-banner--coartada">
            <div class="card-banner-left">
              <span class="card-medallion">${getSpriteSvg('coartada', { size: 22 })}</span>
              <div>
                <div class="card-banner-title">Coartada</div>
                <div class="card-banner-sub">Quadreu la versió oficial</div>
              </div>
            </div>
            <span class="card-pill card-pill--timer" id="prep-timer-sec">${rem}s</span>
          </div>

          <div class="panel-body">
            <div class="timer-bar-bg"><div id="prep-timer-fill" class="timer-bar-fill" style="width:${pct}%;"></div></div>

            <p class="game-lead"><strong>1.</strong> No ensenyeu el mòbil! <strong>2.</strong> Poseu en comú les pistes en veu alta i pacteu UNA excusa. <strong>3.</strong> Després marqueu tots la mateixa resposta!</p>

            <div class="newspaper-banner">
              <div class="newspaper-masthead">
                <span>EL DIARI DEL CAOS • BCN</span>
                <span class="noir-stamp">CONFIDENCIAL</span>
              </div>
              <h3>${escapeHtml(t(r.kase.headline, 'ca'))}</h3>
              <p class="muted" style="font-size:0.83rem;">${escapeHtml(t(r.kase.brief, 'ca'))}</p>
            </div>

            <div class="field-group">
              <span class="field-label">Les teves pistes secretes (només les veus tu)</span>
              ${cluesHtml}
            </div>

            ${this.isRoomController() ? `
              <button type="button" class="btn btn-primary btn-full" id="btn-start-interrogation">
                Coartada llesta! A l’interrogatori →
              </button>
            ` : `<p class="muted" style="text-align:center;">Poseu-vos d’acord abans que s’acabi el temps!</p>`}
          </div>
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

    const dotsHtml = v.players.map((p) =>
      `<span class="progress-dot ${r.answeredIds.includes(p.id) ? 'done' : ''}" title="${escapeHtml(p.name)}"></span>`
    ).join('');

    this.root.innerHTML = `
      <section class="panel panel-framed">
        <div class="card-banner card-banner--coartada">
          <div class="card-banner-left">
            <span class="card-medallion">${getSpriteSvg('coartada', { size: 22 })}</span>
            <div>
              <div class="card-banner-title">Interrogatori</div>
              <div class="card-banner-sub">Pregunta ${r.qIndex + 1} de ${r.kase.questionCount}</div>
            </div>
          </div>
          <div class="progress-dots" aria-label="${r.answeredIds.length} de ${v.players.length} han respost">${dotsHtml}</div>
        </div>
        <div class="panel-body">
          <p class="game-lead">En silenci! Heu de triar TOTS la mateixa resposta segons la coartada pactada.</p>
          <h2 class="panel-heading">${escapeHtml(t(qObj.q, 'ca'))}</h2>
          <div class="option-grid">${optsHtml}</div>
        </div>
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
    if (r.subPhase === 'briefing') {
      const secs = Math.round((r.blitzDurationMs || 42000) / 1000);
      this.root.innerHTML = `
        <section class="panel panel-framed">
          <div class="card-banner card-banner--tio">
            <div class="card-banner-left">
              <span class="card-medallion">${getSpriteSvg('tio', { size: 22 })}</span>
              <div>
                <div class="card-banner-title">Caga Tió! Blitz</div>
                <div class="card-banner-sub">Prepareu els dits i la veu</div>
              </div>
            </div>
            <span class="card-pill card-pill--timer">${secs}s</span>
          </div>
          <div class="panel-body">
            <p class="muted" style="text-align:center;">El temporitzador està aturat fins que el Cap de Colla premi <strong>Comença el temps!</strong></p>
          </div>
        </section>
      `;
      return;
    }

    const totalMs = r.blitzDurationMs || 42000;
    const remMs = Math.max(0, (r.endsAt || Date.now()) - Date.now());
    const rem = Math.max(0, Math.ceil(remMs / 1000));
    const pct = Math.min(100, (remMs / totalMs) * 100);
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

    const pipsHtml = Array.from({ length: r.targetScore }, (_, i) =>
      `<span class="tio-pip ${i < r.completed ? 'filled' : ''}"></span>`
    ).join('');

    const boardHtml = r.myBoard.map((ctrl) => {
      const val = r.controlValues[ctrl.instanceId];
      const lbl = t(ctrl.label, 'ca');
      if (ctrl.type === 'tap') {
        return `
          <div class="console-module console-module--tap">
            <div class="console-head"><span>${escapeHtml(lbl)}</span><span class="console-val-tag">COPS: ${Number(val) || 0}</span></div>
            <button type="button" class="arcade-btn" data-tio-tap="${ctrl.instanceId}" data-cur="${Number(val) || 0}">
              ${getSpriteSvg('tio', { size: 20 })} ${escapeHtml(lbl)}!
            </button>
          </div>
        `;
      }
      if (ctrl.type === 'toggle') {
        const on = Boolean(val);
        return `
          <div class="console-module console-module--toggle">
            <label class="console-head" style="cursor:pointer;">
              <span><span class="switch-led ${on ? 'on' : ''}"></span>${escapeHtml(lbl)} — <strong>${on ? 'ACTIU' : 'APAGAT'}</strong></span>
              <input type="checkbox" switch data-tio-toggle="${ctrl.instanceId}" ${on ? 'checked' : ''} aria-label="${escapeHtml(lbl)}" />
            </label>
          </div>
        `;
      }
      const numVal = Number(val) || 1;
      const stepsHtml = [1, 2, 3, 4, 5].map((n) =>
        `<button type="button" class="led-step ${n === numVal ? 'active' : ''}" data-tio-step="${ctrl.instanceId}" data-val="${n}">${n}</button>`
      ).join('');
      return `
        <div class="console-module console-module--slider">
          <div class="console-head">
            <label for="sl_${ctrl.instanceId}">${escapeHtml(lbl)}</label>
            <span class="console-val-tag">${numVal} / 5</span>
          </div>
          <div class="led-steps">${stepsHtml}</div>
          <input id="sl_${ctrl.instanceId}" class="porro-slider porro-slider--compact" type="range" min="1" max="5" step="1" value="${numVal}" data-tio-slider="${ctrl.instanceId}" />
        </div>
      `;
    }).join('');

    this.root.innerHTML = `
      <section class="panel panel-framed">
        <div class="card-banner card-banner--tio">
          <div class="card-banner-left">
            <span class="card-medallion">${getSpriteSvg('tio', { size: 22 })}</span>
            <div>
              <div class="card-banner-title">Caga Tió! Blitz</div>
              <div class="card-banner-sub">Ordres ${r.completed} / ${r.targetScore}</div>
            </div>
          </div>
          <span class="card-pill card-pill--timer" id="tio-timer-sec">${rem}s</span>
        </div>

        <div class="panel-body">
          <div class="tio-progress-track" aria-hidden="true">${pipsHtml}</div>
          <div class="timer-bar-bg"><div id="tio-timer-fill" class="timer-bar-fill" style="width:${pct}%;"></div></div>

          <p class="game-lead">L’ordre és per a un ALTRE mòbil! Crideu fort i toqueu el que us cridin.</p>

          ${pinyaActive ? `
            <div class="pinya-banner">
              <div style="font-size:0.74rem;font-weight:900;letter-spacing:0.1em;color:#FFF0B8;">PINYA • ${pinyaCount}/${v.players.length}</div>
              <button type="button" class="btn btn-gold btn-full" id="btn-pinya-hold" style="margin-top:8px;">
                ${iHoldPinya ? 'AGUANTANT!!' : escapeHtml(this.tr('pinyaHold'))}
              </button>
            </div>
          ` : ''}

          <div class="order-banner">
            <div class="order-target-pill">
              ${targetOwner ? `CRIDA A ${escapeHtml(targetOwner.name.toUpperCase())}:` : 'ORDRE:'}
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
        </div>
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

    this.root.querySelectorAll('[data-tio-step]').forEach((btn) => {
      btn.addEventListener('click', () => {
        sound.playTap();
        this.sendAction({ type: 'TIO_CONTROL', instanceId: btn.dataset.tioStep, value: Number(btn.dataset.val) });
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
    const hotAvatar = AVATARS.find((a) => a.id === hotPlayer?.avatar) || AVATARS[0];
    const letters = ['A', 'B', 'C', 'D'];

    const optsHtml = r.dilemma.options.map((opt, idx) => `
      <button type="button" class="option-btn ${r.myChoice === idx ? 'selected' : ''}" data-rauxa-opt="${idx}" ${r.myChoice !== null ? 'disabled' : ''}>
        <span class="opt-letter">${letters[idx]}</span>
        <span>${escapeHtml(t(opt, 'ca'))}</span>
      </button>
    `).join('');

    const bannerHtml = `
      <div class="card-banner card-banner--rauxa">
        <div class="card-banner-left">
          <span class="card-medallion">${getSpriteSvg(hotAvatar.id, { size: 24 })}</span>
          <div>
            <div class="card-banner-title">${r.isHotSeat ? 'Ets al Foc!' : escapeHtml(hotPlayer?.name || 'Al Foc')}</div>
            <div class="card-banner-sub">Veritat o Rauxa</div>
          </div>
        </div>
        <span class="card-pill card-pill--saffron">${r.subPhase === 'hotseat' ? 'DECISIÓ' : 'VOTACIÓ'}</span>
      </div>
    `;

    if (r.subPhase === 'hotseat') {
      if (r.isHotSeat) {
        this.root.innerHTML = `
          <section class="panel panel-framed">
            ${bannerHtml}
            <div class="panel-body">
              <p class="game-lead">Tria en secret què faries DE VERITAT — després la colla intentarà endevinar-ho!</p>
              <p class="dilemma-card">${escapeHtml(t(r.dilemma.prompt, 'ca'))}</p>
              <div class="option-grid">${optsHtml}</div>
            </div>
          </section>
        `;
      } else {
        this.root.innerHTML = `
          <section class="panel panel-framed">
            ${bannerHtml}
            <div class="panel-body">
              <p class="game-lead">Espera que ${escapeHtml(hotPlayer?.name || 'l’amic')} triï en secret; després votareu què ha triat!</p>
              <p class="dilemma-card">${escapeHtml(t(r.dilemma.prompt, 'ca'))}</p>
            </div>
          </section>
        `;
      }
    } else {
      if (r.isHotSeat) {
        const dotsHtml = v.players.filter((p) => p.id !== r.hotSeatId).map((p) =>
          `<span class="progress-dot ${r.predictedIds.includes(p.id) ? 'done' : ''}" title="${escapeHtml(p.name)}"></span>`
        ).join('');
        this.root.innerHTML = `
          <section class="panel panel-framed">
            ${bannerHtml}
            <div class="panel-body">
              <p class="game-lead">Posa cara de pòquer mentre la colla debat què has triat!</p>
              <div style="display:flex;align-items:center;justify-content:space-between;">
                <h2 class="panel-heading">Vots rebuts</h2>
                <div class="progress-dots">${dotsHtml}</div>
              </div>
            </div>
          </section>
        `;
      } else {
        this.root.innerHTML = `
          <section class="panel panel-framed">
            ${bannerHtml}
            <div class="panel-body">
              <p class="game-lead">Debatiu en veu alta i voteu què creieu que ha triat ${escapeHtml(hotPlayer?.name || 'en secret')}!</p>
              <p class="dilemma-card">${escapeHtml(t(r.dilemma.prompt, 'ca'))}</p>
              <div class="option-grid">${optsHtml}</div>
            </div>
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

  // ---- RESULTAT DE RONDA ----
  renderRoundResult(v) {
    const res = v.lastResult;
    if (!res) return;
    const isHost = this.isRoomController();

    let extraHtml = '';
    if (res.mode === 'caganer' && res.revealData) {
      const { target, average } = res.revealData;
      extraHtml = `
        ${this.renderPorroGaugeSvg({ target, needle: average, uid: 'res' })}
        <div class="gauge-readout-wrap">
          <span class="gauge-readout-pill">OBJ <strong>${target}</strong> · COLLA <strong>${average}</strong></span>
        </div>
      `;
    } else if (res.mode === 'rauxa' && res.revealData) {
      const chosenOpt = res.revealData.dilemma.options[res.revealData.hotSeatChoice];
      extraHtml = `<div class="intel-slip"><span class="intel-tag">${escapeHtml(res.revealData.hotSeatName.toUpperCase())}</span><span>«${escapeHtml(t(chosenOpt, 'ca'))}»</span></div>`;
    }

    const deltaLabel = `${res.deltaTier >= 0 ? `+${res.deltaTier}` : res.deltaTier} ${Math.abs(res.deltaTier) === 1 ? 'PIS' : 'PISOS'}`;

    this.root.innerHTML = `
      <section class="panel panel-framed">
        <div class="card-banner ${res.success ? 'card-banner--win' : 'card-banner--fail'}">
          <div class="card-banner-left">
            <span class="card-medallion">${getSpriteSvg(res.success ? 'spark' : 'diable', { size: 20 })}</span>
            <div>
              <div class="card-banner-title">${res.success ? 'Castell Amunt!' : 'El Castell Tremola!'}</div>
              <div class="card-banner-sub">Resultat de ronda</div>
            </div>
          </div>
          <span class="card-pill card-pill--ink">${deltaLabel}</span>
        </div>
        <div class="panel-body">
          <h2 class="panel-heading">${escapeHtml(t(res.headline, 'ca'))}</h2>
          <p class="muted">${escapeHtml(t(res.detail, 'ca'))}</p>
          ${extraHtml}

          ${isHost ? `
            <button type="button" class="btn btn-primary btn-full" id="btn-next-round">
              ${escapeHtml(this.tr('nextRound'))} →
            </button>
          ` : `<p class="muted" style="text-align:center;">Esperant el Cap de Colla…</p>`}
        </div>
      </section>
    `;

    this.root.querySelector('#btn-next-round')?.addEventListener('click', () => {
      sound.playTap();
      this.sendHostCommand({ type: 'NEXT_ROUND' });
    });
  }

  // ---- FINAL DE FESTA MAJOR ----
  renderGameOver(v) {
    const isHost = this.isRoomController();
    const rank = v.rank;
    const histHtml = v.history.map((h) => `
      <span class="player-chip" style="border-color:${h.success ? 'var(--pine)' : 'var(--vermilion)'};">
        R${h.round} ${escapeHtml(MODE_NAMES_CA[h.mode] || h.mode.toUpperCase())} ${h.success ? '✓' : '✕'}
      </span>
    `).join('');

    this.root.innerHTML = `
      <section class="panel panel-framed">
        <div class="card-banner card-banner--caganer">
          <div class="card-banner-left">
            <span class="card-medallion">${getSpriteSvg('senyera', { size: 22 })}</span>
            <div>
              <div class="card-banner-title">Final de Festa Major</div>
              <div class="card-banner-sub">${v.history.length} rondes jugades</div>
            </div>
          </div>
          <span class="card-pill card-pill--ink">${v.castellTier}/10</span>
        </div>
        <div class="panel-body">
          <h2 class="panel-heading">${escapeHtml(t(rank.title, 'ca'))}</h2>
          <p class="muted">${escapeHtml(t(rank.blurb, 'ca'))}</p>

          <div class="btn-stack" style="text-align:center;">
            <div class="clue-card">
              <div style="font-size:0.7rem;color:var(--ink-soft);">CASTELL FINAL</div>
              <strong style="font-size:1.38rem;color:var(--vermilion);font-family:var(--font-display);">${v.castellTier} / 10</strong>
            </div>
            <div class="clue-card">
              <div style="font-size:0.7rem;color:var(--ink-soft);">ESCÀNDOL TOTAL</div>
              <strong style="font-size:1.38rem;color:var(--cobalt);font-family:var(--font-display);">${v.escandol}%</strong>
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
        </div>
      </section>
    `;

    this.root.querySelector('#btn-play-again')?.addEventListener('click', () => {
      sound.playGrallaFanfare();
      this.sendHostCommand({
        type: 'START_GAME',
        spice: this.spice,
        caganerRounds: this.caganerRounds,
        allowedModes: this.selectedModes
      });
    });

    this.root.querySelector('#btn-back-home')?.addEventListener('click', () => this.returnHome());
  }
}

window.laCollaApp = new LaCollaApp();
