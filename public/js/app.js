import { renderQrToCanvas } from '../vendor/qr-lib.js';
import { sound } from './audio.js';
import { AVATARS, MODE_META, PACKS, PACK_IDS, SPICE_LEVELS, UI_STRINGS, t } from './content.js';
import {
  DEFAULT_ALLOWED_MODES,
  MODE_ORDER,
  addPlayer,
  applyPlayerAction,
  buildPlayerView,
  buildRoundQueue,
  buildTvView,
  createInitialState,
  normalizeModeRounds,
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
import { isSoloTestMatch, trackMatchEnd, trackMatchStart, trackRoundStart } from './telemetry.js';

const HOME_PRESETS = [
  {
    id: 'classic',
    label: 'Clàssic',
    packs: ['barcelona', 'girona', 'banyoles', 'costa_brava', 'tarragona', 'lleida', 'pirineu', 'valles', 'sobretaula', 'festa'],
    modes: DEFAULT_ALLOWED_MODES,
    spice: 'correfoc'
  },
  {
    id: 'girones',
    label: 'Girona · CB',
    packs: ['girona', 'banyoles', 'costa_brava', 'sobretaula', 'festa'],
    modes: DEFAULT_ALLOWED_MODES,
    spice: 'correfoc'
  },
  {
    id: 'bcn',
    label: 'Només BCN',
    packs: ['barcelona', 'valles', 'sobretaula', 'festa'],
    modes: DEFAULT_ALLOWED_MODES,
    spice: 'correfoc'
  },
  {
    id: 'nadal',
    label: 'Especial Nadal',
    packs: ['nadal'],
    modes: ['caganer', 'coartada', 'tio', 'rauxa', 'dites', 'qui_colla'],
    spice: 'vermut'
  },
  {
    id: 'cap_dany',
    label: 'Cap d’Any',
    packs: ['cap_dany'],
    modes: ['caganer', 'coartada', 'dites', 'bomba', 'qui_colla', 'rauxa'],
    spice: 'correfoc'
  },
  {
    id: 'raval',
    label: 'Rauxa 4 AM · 18+',
    packs: [...PACK_IDS],
    modes: ['caganer', 'coartada', 'rauxa', 'dites', 'bomba', 'qui_colla'],
    spice: 'raval'
  }
];

function sameStringSet(a, b) {
  return Array.isArray(a) && Array.isArray(b) && a.length === b.length && b.every((x) => a.includes(x));
}

const MODE_NAMES_CA = {
  caganer: 'CAGANER',
  tio: 'TIÓ',
  coartada: 'COARTADA',
  rauxa: 'RAUXA',
  dites: 'DITES',
  bomba: 'BOMBA',
  qui_colla: 'QUI?',
  preu_just: 'PREU JUST'
};

const MODE_SHORT_LABELS = {
  caganer: 'Caganer',
  coartada: 'Coartada',
  tio: 'Caga Tió',
  rauxa: 'Rauxa',
  dites: 'Dites',
  bomba: 'La Bomba',
  qui_colla: 'Qui…?',
  preu_just: 'Preu Just'
};

function getStepDecimals(step) {
  const str = String(step ?? 1);
  const idx = str.indexOf('.');
  return idx >= 0 ? str.length - idx - 1 : 0;
}

function formatPreuValue(val, step = 1) {
  const num = Number(val);
  if (!Number.isFinite(num)) return '0';
  const decimals = getStepDecimals(step);
  return decimals > 0
    ? num.toFixed(decimals).replace('.', ',')
    : Math.round(num).toLocaleString('ca-ES');
}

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
    name: '',
    avatar: '',
    spice: 'correfoc'
  };
}

function saveProfile(p) {
  try {
    localStorage.setItem('la_colla_profile', JSON.stringify(p));
  } catch {}
}

const SESSION_TTL_MS = 3 * 60 * 60 * 1000;
const TAB_ID_KEY = 'la_colla_tab_id';
const SESSION_KEY = 'la_colla_session';
const HOST_SNAPSHOT_KEY = 'la_colla_host_snapshot';

function getOrCreateTabId() {
  try {
    let id = sessionStorage.getItem(TAB_ID_KEY);
    if (!id) {
      id = `p_${Math.random().toString(36).slice(2, 8)}${Date.now().toString(36).slice(-3)}`;
      sessionStorage.setItem(TAB_ID_KEY, id);
    }
    return id;
  } catch {
    return null;
  }
}

function saveStickySession(session) {
  try {
    const payload = JSON.stringify({ ...session, updatedAt: Date.now() });
    sessionStorage.setItem(SESSION_KEY, payload);
    localStorage.setItem(SESSION_KEY, payload);
  } catch {}
}

function loadStickySession(roomCode = null) {
  const tryParse = (raw) => {
    if (!raw) return null;
    try {
      const s = JSON.parse(raw);
      if (!s || !s.roomCode || !s.role || !s.updatedAt) return null;
      if (Date.now() - Number(s.updatedAt) > SESSION_TTL_MS) return null;
      if (roomCode && String(s.roomCode).toUpperCase() !== String(roomCode).toUpperCase()) return null;
      return s;
    } catch {
      return null;
    }
  };
  try {
    return tryParse(sessionStorage.getItem(SESSION_KEY)) || tryParse(localStorage.getItem(SESSION_KEY));
  } catch {
    return null;
  }
}

function saveHostSnapshot(hostState) {
  if (!hostState) return;
  try {
    const raw = JSON.stringify(hostState);
    sessionStorage.setItem(HOST_SNAPSHOT_KEY, raw);
    localStorage.setItem(HOST_SNAPSHOT_KEY, raw);
  } catch {}
}

function loadHostSnapshot(roomCode) {
  const tryParse = (raw) => {
    if (!raw) return null;
    try {
      const st = JSON.parse(raw);
      if (!st || !st.roomCode) return null;
      if (roomCode && String(st.roomCode).toUpperCase() !== String(roomCode).toUpperCase()) return null;
      return st;
    } catch {
      return null;
    }
  };
  try {
    return tryParse(sessionStorage.getItem(HOST_SNAPSHOT_KEY)) || tryParse(localStorage.getItem(HOST_SNAPSHOT_KEY));
  } catch {
    return null;
  }
}

function clearStickySession() {
  try {
    sessionStorage.removeItem(SESSION_KEY);
    sessionStorage.removeItem(HOST_SNAPSHOT_KEY);
    localStorage.removeItem(SESSION_KEY);
    localStorage.removeItem(HOST_SNAPSHOT_KEY);
  } catch {}
}

function setStickyRoomHash(roomCode) {
  if (!roomCode) return;
  try {
    const nextHash = `#r=${encodeURIComponent(String(roomCode).toUpperCase())}`;
    if (window.location.hash !== nextHash) {
      history.replaceState(null, '', `${window.location.pathname}${window.location.search}${nextHash}`);
    }
  } catch {}
}

function clearRoomHash() {
  try {
    if (window.location.hash) {
      history.replaceState(null, '', `${window.location.pathname}${window.location.search}`);
    }
  } catch {}
}

class LaCollaApp {
  constructor() {
    this.saved = loadSavedProfile();
    this.tabId = getOrCreateTabId();
    this.lang = 'ca';
    this.spice = this.saved.spice || 'correfoc';
    this.selectedAvatar = this.saved.avatar || '';
    this.playerName = String(this.saved.name || '').trim();
    this.pendingJoinInvite = null; // { kind: 'room', roomId } | { kind: 'offer', signalCode } | null
    const savedPacks = Array.isArray(this.saved.allowedPacks)
      ? this.saved.allowedPacks.filter((p) => PACK_IDS.includes(p))
      : [];
    const savedModes = Array.isArray(this.saved.allowedModes)
      ? this.saved.allowedModes.filter((m) => MODE_ORDER.includes(m))
      : [];
    this.modeRounds = normalizeModeRounds(this.saved.modeRounds, this.saved.caganerRounds || 1);
    this.caganerRounds = this.modeRounds.caganer;
    this.selectedPacks = savedPacks.length > 0 ? savedPacks : [...PACK_IDS];
    this.selectedModes = savedModes.length > 0 ? savedModes : [...DEFAULT_ALLOWED_MODES];

    this.screen = 'home'; // 'home' | 'lobby' | 'game'
    this.hostState = null;
    this.view = null;
    this.lastFxSeq = 0;

    // Host failover state (kept in JS memory only on guests)
    this.failoverSnapshot = null;
    this.lastHostSeenAt = 0;
    this.currentHostTerm = 0;
    this.lastBackupSentAt = 0;
    this.hostHbTimer = 0;
    this.failoverWatchTimer = 0;
    this.promotingToHost = false;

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
    this.ditesDraft = '';
    this.ditesHintIdx = 0;
    this.preuDraft = null;
    this.activeGuessRenderKey = '';
    this.activeDitesWriteKey = '';
    this.activePreuRenderKey = '';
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

    this.settingsDialog = document.getElementById('settings-dialog');
    this.settingsDialogBody = document.getElementById('settings-dialog-body');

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
      onRoomBroadcast: ({ from, msg }) => this.onRoomBroadcast(from, msg),
      onIceStatus: (info) => this.onIceStatus(info),
      onMessage: ({ from, msg }) => this.onNetMessage(from, msg)
    });
    if (this.tabId) this.net.localId = this.tabId;

    this.hostLoopId = 0;
    this.botLoopId = 0;
    this.timerUiId = 0;
    this.toastTimer = 0;
    this.slideThrottleTimer = 0;
    this.pendingSlideAction = null;
    this.lastSlideSentAt = 0;
    this.syncCoalesceTimer = 0;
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
      const saved = loadStickySession(roomId);
      if (saved && !this.hostState && this.screen === 'home') {
        if (saved.role === 'host') {
          const snap = loadHostSnapshot(roomId);
          if (snap) {
            this.resumeHostFromSnapshot(snap, saved.localId || this.tabId);
            return;
          }
        } else if (saved.role === 'guest' && this.playerName) {
          this.joinPeerRoomByCode(roomId, { localId: saved.localId || this.tabId, isResume: true });
          return;
        }
      }
      if (this.hostState && String(this.hostState.roomCode).toUpperCase() === roomId) return;
      if (this.view && String(this.view.roomCode).toUpperCase() === roomId) return;
      this.pendingJoinInvite = { kind: 'room', roomId };
      this.screen = 'home';
      this.render();
      this.focusNicknameInput();
      return;
    }
    if (hash.startsWith('#j=')) {
      const signalCode = extractSignalCode(hash);
      if (!signalCode) return;
      clearRoomHash();
      this.pendingJoinInvite = { kind: 'offer', signalCode };
      this.screen = 'home';
      this.render();
      this.focusNicknameInput();
    }
  }

  focusNicknameInput() {
    requestAnimationFrame(() => {
      const el = this.root.querySelector('#input-nickname');
      if (el) {
        el.focus();
        if (el.value) el.select?.();
      }
    });
  }

  tr(key) {
    return UI_STRINGS.ca[key] || key;
  }

  initChrome() {
    console.info('[LA COLLA] v31');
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
    this.caganerRounds = this.modeRounds.caganer;
    saveProfile({
      name: this.playerName,
      avatar: this.selectedAvatar,
      spice: this.spice,
      allowedPacks: this.selectedPacks,
      allowedModes: this.selectedModes,
      caganerRounds: this.modeRounds.caganer,
      modeRounds: this.modeRounds
    });
  }

  getGeoSummaryText() {
    const geoIds = ['barcelona', 'girona', 'banyoles', 'costa_brava'];
    const labels = {
      barcelona: 'Barcelona',
      girona: 'Girona',
      banyoles: 'Banyoles',
      costa_brava: 'Costa Brava'
    };
    const active = geoIds.filter((id) => this.selectedPacks.includes(id));
    if (active.length === 4) return 'Tot el territori';
    if (active.length === 0) {
      if (this.selectedPacks.length === 1) {
        const only = PACKS.find((p) => p.id === this.selectedPacks[0]);
        if (only) return `Només ${t(only.label, 'ca')}`;
      }
      return 'Només temàtiques';
    }
    if (active.length === 1) return `Només ${labels[active[0]]}`;
    if (active.length === 2) return `${labels[active[0]]} i ${labels[active[1]]}`;
    return `${active.length} zones`;
  }

  getSpiceShortLabel() {
    return t(SPICE_LEVELS.find((s) => s.id === this.spice)?.label, 'ca') || 'Correfoc';
  }

  getActiveHomePresetId() {
    const hit = HOME_PRESETS.find((pr) =>
      pr.spice === this.spice &&
      sameStringSet(this.selectedPacks, pr.packs) &&
      sameStringSet(this.selectedModes, pr.modes)
    );
    return hit ? hit.id : '';
  }

  renderSummaryPillsHtml(total) {
    const ravalBadge = this.spice === 'raval' ? ' <span class="badge-18">18+</span>' : '';
    return `
      <span class="settings-summary-pill">${this.selectedModes.length}/${MODE_ORDER.length} proves · ${total}r</span>
      <span class="settings-summary-pill settings-summary-pill--geo">${escapeHtml(this.getGeoSummaryText())}</span>
      <span class="settings-summary-pill">${this.selectedPacks.length}/${PACK_IDS.length} baralles</span>
      <span class="settings-summary-pill settings-summary-pill--spice">${escapeHtml(this.getSpiceShortLabel())}${ravalBadge}</span>
    `;
  }

  syncSettingsLive() {
    this.caganerRounds = this.modeRounds.caganer;
    this.persistProfile();
    const total = buildRoundQueue(this.selectedModes, this.modeRounds).length;
    const isHost = this.net.role === 'host';
    const pillsHtml = this.renderSummaryPillsHtml(total);

    // Actualitza les dreceres i píndoles del Lobby (només Cap de Colla)
    const activePresetId = this.getActiveHomePresetId();
    this.root.querySelectorAll('[data-lobby-preset]').forEach((b) => {
      const isOn = b.dataset.lobbyPreset === activePresetId;
      b.classList.toggle('is-on', isOn);
      b.setAttribute('aria-pressed', isOn ? 'true' : 'false');
    });

    // Actualitza la targeta resum i el botó d'inici al Lobby (respectant mín. 2 jugadors)
    const startLbl = this.root.querySelector('#start-match-label');
    if (startLbl) {
      const players = this.view?.players || this.hostState?.players || [];
      const humanCount = players.filter((p) => p.connected && !p.isBot).length;
      const playStyle = this.view?.playStyle || this.hostState?.playStyle || 'p2p';
      const canStart = playStyle === 'solo' || humanCount >= 2;
      startLbl.textContent = canStart
        ? `Encén el Correfoc! (${total} ${total === 1 ? 'ronda' : 'rondes'})`
        : 'Esperant 1 amic més… (mín. 2)';
      const startBtn = this.root.querySelector('#btn-start-match');
      if (startBtn) startBtn.disabled = !canStart;
    }
    const pillsWrap = this.root.querySelector('#lobby-settings-pills');
    if (pillsWrap) {
      pillsWrap.innerHTML = pillsHtml;
    }

    if (this.screen === 'lobby' && this.isRoomController()) {
      if (!isHost) {
        this.sendHostCommand({
          type: 'SET_CONFIG',
          allowedModes: this.selectedModes,
          allowedPacks: this.selectedPacks,
          caganerRounds: this.modeRounds.caganer,
          modeRounds: this.modeRounds,
          spice: this.spice
        });
      } else if (this.hostState) {
        this.hostState.allowedModes = [...this.selectedModes];
        this.hostState.allowedPacks = [...this.selectedPacks];
        this.hostState.modeRounds = normalizeModeRounds(this.modeRounds);
        this.hostState.caganerRounds = this.hostState.modeRounds.caganer;
        this.hostState.spice = this.spice;
        this.hostState.roundQueue = buildRoundQueue(this.selectedModes, this.hostState.modeRounds);
        this.hostState.totalRounds = this.hostState.roundQueue.length;
        const tvView = buildTvView(this.hostState);
        this.net.broadcastToTvs({ kind: 'TV_VIEW', view: tvView });
        if (this.tvBc) try { this.tvBc.postMessage({ kind: 'TV_VIEW', view: tvView }); } catch {}
        if (this.presentationConn?.state === 'connected') {
          try { this.presentationConn.send(JSON.stringify({ kind: 'TV_VIEW', view: tvView })); } catch {}
        }
      }
    }
  }

  openSettingsDialog() {
    if (!this.settingsDialog || !this.settingsDialogBody) return;
    const iconEl = document.getElementById('settings-banner-icon');
    if (iconEl) iconEl.innerHTML = getSpriteSvg('spark', { size: 22 });

    const GEO_IDS = ['barcelona', 'girona', 'banyoles', 'costa_brava', 'tarragona', 'lleida', 'pirineu', 'valles'];
    const THEME_IDS = ['sobretaula', 'festa', 'nadal', 'cap_dany'];
    const geoPacks = PACKS.filter((p) => GEO_IDS.includes(p.id));
    const themePacks = PACKS.filter((p) => THEME_IDS.includes(p.id));

    const MODE_SHORT_DESC = {
      caganer: 'Una pista (o 2 amb 6+ amics!) i el dial del Porró.',
      coartada: 'Mateix cas per a tothom: compartiu detalls i pacteu UNA excusa.',
      tio: 'Ordres creuades a crits i botó PINYA! simultani.',
      rauxa: 'Dilemes de colla per endevinar què faria qui és al Foc.',
      dites: 'Inventa definicions falses per a dites i mots catalans.',
      bomba: 'Repte ràpid: crida una paraula i passa la bomba!',
      qui_colla: 'Vota qui de la colla encaixa en situacions ben nostres.',
      preu_just: 'Estima xifres i preus locals de prop amb el dial.'
    };

    const renderPackCard = (p) => {
      const on = this.selectedPacks.includes(p.id);
      return `
        <button type="button" class="settings-pack-card ${on ? 'is-on' : ''}" data-pack="${p.id}" data-cfg-pack="${p.id}" aria-pressed="${on ? 'true' : 'false'}">
          ${getSpriteSvg(`pack_${p.id}`, { size: 18 })}
          <span class="settings-pack-body">
            <span class="settings-pack-name">${escapeHtml(t(p.label, 'ca'))}</span>
            <span class="settings-pack-tag">${escapeHtml(t(p.tagline, 'ca'))}</span>
          </span>
          <span class="settings-check-mini" aria-hidden="true">✓</span>
        </button>
      `;
    };

    const sameSet = (a, b) => a.length === b.length && b.every((x) => a.includes(x));
    const activeGeo = GEO_IDS.filter((id) => this.selectedPacks.includes(id));

    this.settingsDialogBody.innerHTML = `
      <section class="settings-section">
        <div class="settings-sec-head">
          <h2 class="settings-sec-title">Àmbit geogràfic</h2>
          <span class="settings-sec-count" id="cfg-geo-count">${activeGeo.length}/${GEO_IDS.length} zones</span>
        </div>
        <div class="preset-row" role="group" aria-label="Dreceres de territori">
          <button type="button" class="preset-chip ${sameSet(activeGeo, GEO_IDS) ? 'is-on' : ''}" data-geo-preset="all">Tot</button>
          <button type="button" class="preset-chip ${sameSet(activeGeo, ['girona', 'banyoles', 'costa_brava']) ? 'is-on' : ''}" data-geo-preset="girones">Girona · CB</button>
          <button type="button" class="preset-chip ${sameSet(activeGeo, ['tarragona', 'lleida']) ? 'is-on' : ''}" data-geo-preset="pon_tgn">Tarragona · Lleida</button>
          <button type="button" class="preset-chip ${sameSet(activeGeo, ['pirineu', 'valles']) ? 'is-on' : ''}" data-geo-preset="pir_val">Pirineu · Vallès</button>
          <button type="button" class="preset-chip ${sameSet(activeGeo, ['banyoles']) ? 'is-on' : ''}" data-geo-preset="banyoles">Banyoles</button>
          <button type="button" class="preset-chip ${sameSet(activeGeo, ['barcelona']) ? 'is-on' : ''}" data-geo-preset="bcn">Només BCN</button>
          <button type="button" class="preset-chip ${activeGeo.length === 0 ? 'is-on' : ''}" data-geo-preset="none">Cap zona</button>
        </div>
        <div class="settings-pack-grid">${geoPacks.map(renderPackCard).join('')}</div>
      </section>

      <section class="settings-section">
        <div class="settings-sec-head">
          <h2 class="settings-sec-title">Baralles temàtiques</h2>
          <span class="settings-sec-count" id="cfg-theme-count">${THEME_IDS.filter((id) => this.selectedPacks.includes(id)).length}/${THEME_IDS.length}</span>
        </div>
        <div class="settings-pack-grid">${themePacks.map(renderPackCard).join('')}</div>
      </section>

      <section class="settings-section">
        <div class="settings-sec-head">
          <h2 class="settings-sec-title">Quins jocs i rondes volem?</h2>
          <span class="settings-sec-count" id="cfg-modes-count">${this.selectedModes.length}/${MODE_ORDER.length}</span>
        </div>
        <div class="preset-row" role="group" aria-label="Dreceres de jocs">
          <button type="button" class="preset-chip ${sameSet(this.selectedModes, MODE_ORDER) ? 'is-on' : ''}" data-mode-preset="all">Tots (8)</button>
          <button type="button" class="preset-chip ${sameSet(this.selectedModes, ['dites', 'bomba', 'qui_colla', 'preu_just']) ? 'is-on' : ''}" data-mode-preset="new4">Els 4 nous</button>
          <button type="button" class="preset-chip ${sameSet(this.selectedModes, ['caganer', 'coartada', 'tio', 'rauxa']) ? 'is-on' : ''}" data-mode-preset="classic">Clàssics (4)</button>
          <button type="button" class="preset-chip ${sameSet(this.selectedModes, DEFAULT_ALLOWED_MODES) ? 'is-on' : ''}" data-mode-preset="default">Ràpida (5)</button>
        </div>
        <div class="settings-mode-list">
          ${MODE_ORDER.map((id) => {
            const on = this.selectedModes.includes(id);
            const cnt = this.modeRounds[id] || 1;
            const title = t(MODE_META[id]?.title, 'ca') || id;
            return `
              <div class="settings-mode-wrap ${on ? 'is-on' : ''}" data-cfg-mode-wrap="${id}">
                <button type="button" class="settings-mode-row ${on ? 'is-on' : ''}" data-cfg-mode="${id}" aria-pressed="${on ? 'true' : 'false'}">
                  <span class="settings-mode-left">
                    <span class="settings-mode-ico">${getSpriteSvg(id, { size: 19 })}</span>
                    <span class="settings-mode-text">
                      <span class="settings-mode-name">${escapeHtml(title)}</span>
                      <span class="settings-mode-desc">${escapeHtml(MODE_SHORT_DESC[id] || '')}</span>
                    </span>
                  </span>
                  <span class="settings-check" aria-hidden="true">✓</span>
                </button>
                <div class="settings-rounds-bar" data-cfg-rounds-bar="${id}" ${on ? '' : 'hidden'}>
                  <span class="settings-rounds-label">Rondes d’aquest joc</span>
                  <div class="settings-rounds-mini" role="group" aria-label="Rondes de ${escapeHtml(title)}">
                    <button type="button" class="mini-round-btn" data-mode-round-delta="-1" data-mode-round-id="${id}" aria-label="Restar una ronda a ${escapeHtml(title)}" ${cnt <= 1 ? 'disabled' : ''}>−</button>
                    <span class="mini-round-val" data-mode-round-val="${id}">${cnt}</span>
                    <button type="button" class="mini-round-btn" data-mode-round-delta="1" data-mode-round-id="${id}" aria-label="Afegir una ronda a ${escapeHtml(title)}" ${cnt >= 4 ? 'disabled' : ''}>+</button>
                  </div>
                </div>
              </div>
            `;
          }).join('')}
        </div>
      </section>

      <section class="settings-section">
        <div class="settings-sec-head">
          <h2 class="settings-sec-title">Nivell de rauxa</h2>
          <span class="field-hint" id="cfg-spice-tagline">${escapeHtml(t(SPICE_LEVELS.find((s) => s.id === this.spice)?.tagline, 'ca'))}</span>
        </div>
        <div class="spice-grid">
          ${SPICE_LEVELS.map((sp) => `
            <button type="button" class="spice-btn ${this.spice === sp.id ? 'selected' : ''}" data-cfg-spice="${sp.id}" aria-pressed="${this.spice === sp.id ? 'true' : 'false'}">${escapeHtml(t(sp.label, 'ca').replace(/\s*\(18\+\)\s*$/, ''))}${sp.adult ? ' <span class="badge-18">18+</span>' : ''}</button>
          `).join('')}
        </div>
      </section>
    `;

    const refreshDialogBadges = () => {
      const aGeo = GEO_IDS.filter((id) => this.selectedPacks.includes(id));
      const aTheme = THEME_IDS.filter((id) => this.selectedPacks.includes(id));
      const geoCnt = this.settingsDialogBody.querySelector('#cfg-geo-count');
      if (geoCnt) geoCnt.textContent = `${aGeo.length}/${GEO_IDS.length} zones`;
      const thCnt = this.settingsDialogBody.querySelector('#cfg-theme-count');
      if (thCnt) thCnt.textContent = `${aTheme.length}/${THEME_IDS.length}`;
      const mdCnt = this.settingsDialogBody.querySelector('#cfg-modes-count');
      if (mdCnt) mdCnt.textContent = `${this.selectedModes.length}/${MODE_ORDER.length}`;

      this.settingsDialogBody.querySelectorAll('[data-cfg-pack]').forEach((b) => {
        const on = this.selectedPacks.includes(b.dataset.cfgPack);
        b.classList.toggle('is-on', on);
        b.setAttribute('aria-pressed', on ? 'true' : 'false');
      });
      this.settingsDialogBody.querySelectorAll('[data-cfg-mode]').forEach((b) => {
        const id = b.dataset.cfgMode;
        const on = this.selectedModes.includes(id);
        b.classList.toggle('is-on', on);
        b.setAttribute('aria-pressed', on ? 'true' : 'false');
        const wrap = this.settingsDialogBody.querySelector(`[data-cfg-mode-wrap="${id}"]`);
        if (wrap) wrap.classList.toggle('is-on', on);
        const bar = this.settingsDialogBody.querySelector(`[data-cfg-rounds-bar="${id}"]`);
        if (bar) bar.hidden = !on;
        const cnt = this.modeRounds[id] || 1;
        const valEl = this.settingsDialogBody.querySelector(`[data-mode-round-val="${id}"]`);
        if (valEl) valEl.textContent = String(cnt);
        const dec = this.settingsDialogBody.querySelector(`[data-mode-round-id="${id}"][data-mode-round-delta="-1"]`);
        if (dec) dec.disabled = cnt <= 1;
        const inc = this.settingsDialogBody.querySelector(`[data-mode-round-id="${id}"][data-mode-round-delta="1"]`);
        if (inc) inc.disabled = cnt >= 4;
      });
      const geoPresets = {
        all: GEO_IDS,
        girones: ['girona', 'banyoles', 'costa_brava'],
        pon_tgn: ['tarragona', 'lleida'],
        pir_val: ['pirineu', 'valles'],
        banyoles: ['banyoles'],
        bcn: ['barcelona'],
        none: []
      };
      this.settingsDialogBody.querySelectorAll('[data-geo-preset]').forEach((b) => {
        b.classList.toggle('is-on', sameSet(aGeo, geoPresets[b.dataset.geoPreset] || []));
      });
      const modePresets = {
        all: MODE_ORDER,
        new4: ['dites', 'bomba', 'qui_colla', 'preu_just'],
        classic: ['caganer', 'coartada', 'tio', 'rauxa'],
        default: DEFAULT_ALLOWED_MODES
      };
      this.settingsDialogBody.querySelectorAll('[data-mode-preset]').forEach((b) => {
        b.classList.toggle('is-on', sameSet(this.selectedModes, modePresets[b.dataset.modePreset] || []));
      });

      const total = buildRoundQueue(this.selectedModes, this.modeRounds).length;
      const doneBtn = document.getElementById('settings-dialog-done');
      if (doneBtn) doneBtn.textContent = `Fet! (${total} ${total === 1 ? 'ronda' : 'rondes'})`;
    };

    refreshDialogBadges();

    this.settingsDialogBody.querySelectorAll('[data-cfg-pack]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.cfgPack;
        const on = this.selectedPacks.includes(id);
        if (on && this.selectedPacks.length <= 1) {
          this.showToast('Deixa com a mínim 1 baralla activa!');
          return;
        }
        sound.playTap();
        this.selectedPacks = on
          ? this.selectedPacks.filter((p) => p !== id)
          : [...this.selectedPacks, id];
        refreshDialogBadges();
        this.syncSettingsLive();
      });
    });

    this.settingsDialogBody.querySelectorAll('[data-geo-preset]').forEach((btn) => {
      btn.addEventListener('click', () => {
        sound.playTap();
        const key = btn.dataset.geoPreset;
        const targetGeo = key === 'all'
          ? GEO_IDS
          : key === 'girones'
            ? ['girona', 'banyoles', 'costa_brava']
            : key === 'pon_tgn'
              ? ['tarragona', 'lleida']
              : key === 'pir_val'
                ? ['pirineu', 'valles']
                : key === 'banyoles'
                  ? ['banyoles']
                  : key === 'none'
                    ? []
                    : ['barcelona'];
        let keptThemes = this.selectedPacks.filter((p) => THEME_IDS.includes(p));
        if (key === 'none' && keptThemes.length === 0) {
          keptThemes = ['sobretaula', 'festa'];
        }
        this.selectedPacks = [...targetGeo, ...keptThemes];
        refreshDialogBadges();
        this.syncSettingsLive();
      });
    });

    this.settingsDialogBody.querySelectorAll('[data-cfg-mode]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.cfgMode;
        const on = this.selectedModes.includes(id);
        if (on && this.selectedModes.length <= 1) {
          this.showToast('Deixa com a mínim 1 joc actiu!');
          return;
        }
        sound.playTap();
        this.selectedModes = on
          ? this.selectedModes.filter((m) => m !== id)
          : [...this.selectedModes, id];
        refreshDialogBadges();
        this.syncSettingsLive();
      });
    });

    this.settingsDialogBody.querySelectorAll('[data-mode-round-delta]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.modeRoundId;
        const delta = Number(btn.dataset.modeRoundDelta) || 0;
        const next = Math.max(1, Math.min(4, (this.modeRounds[id] || 1) + delta));
        if (next === (this.modeRounds[id] || 1)) return;
        sound.playTap();
        this.modeRounds[id] = next;
        refreshDialogBadges();
        this.syncSettingsLive();
      });
    });

    this.settingsDialogBody.querySelectorAll('[data-mode-preset]').forEach((btn) => {
      btn.addEventListener('click', () => {
        sound.playTap();
        const key = btn.dataset.modePreset;
        this.selectedModes = key === 'all'
          ? [...MODE_ORDER]
          : key === 'new4'
            ? ['dites', 'bomba', 'qui_colla', 'preu_just']
            : key === 'classic'
              ? ['caganer', 'coartada', 'tio', 'rauxa']
              : [...DEFAULT_ALLOWED_MODES];
        refreshDialogBadges();
        this.syncSettingsLive();
      });
    });

    this.settingsDialogBody.querySelectorAll('[data-cfg-spice]').forEach((btn) => {
      btn.addEventListener('click', () => {
        sound.playTap();
        this.spice = btn.dataset.cfgSpice;
        this.settingsDialogBody.querySelectorAll('[data-cfg-spice]').forEach((b) => {
          const on = b.dataset.cfgSpice === this.spice;
          b.classList.toggle('selected', on);
          b.setAttribute('aria-pressed', on ? 'true' : 'false');
        });
        const spObj = SPICE_LEVELS.find((s) => s.id === this.spice);
        const tagEl = this.settingsDialogBody.querySelector('#cfg-spice-tagline');
        if (tagEl && spObj) tagEl.textContent = t(spObj.tagline, 'ca');
        // També sincronitza els botons de la pantalla d'Inici si estan muntats
        this.root.querySelectorAll('[data-spice]').forEach((b) => {
          const on = b.dataset.spice === this.spice;
          b.classList.toggle('selected', on);
          b.setAttribute('aria-pressed', on ? 'true' : 'false');
        });
        const homeTag = this.root.querySelector('#spice-tagline');
        if (homeTag && spObj) homeTag.textContent = t(spObj.tagline, 'ca');
        this.syncSettingsLive();
      });
    });

    if (!this.settingsDialog.open) this.settingsDialog.showModal();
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
      name: (this.playerName || '').trim().slice(0, 18) || 'Tu',
      avatar: this.selectedAvatar || ''
    };
  }

  requirePlayerName() {
    const clean = (this.playerName || '').trim();
    const input = this.root.querySelector('#input-nickname');
    const errEl = this.root.querySelector('#name-error-msg');
    if (clean.length > 0) {
      this.playerName = clean;
      if (input) input.classList.remove('is-invalid');
      if (errEl) errEl.hidden = true;
      return true;
    }
    sound.playWobble();
    if (input) {
      input.classList.remove('is-invalid');
      void input.offsetWidth;
      input.classList.add('is-invalid');
      input.focus();
    }
    if (errEl) {
      errEl.textContent = 'Escriu el teu nom abans d’entrar!';
      errEl.hidden = false;
    }
    return false;
  }

  // ==========================================================
  // CICLE DE VIDA I SINCRONITZACIÓ P2P
  // ==========================================================

  startHostLoops() {
    this.stopHostLoops();
    this.stopFailoverWatchdog();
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

    if (this.net.mode === 'peerjs') {
      this.hostHbTimer = setInterval(() => {
        if (this.net.role !== 'host' || !this.hostState) return;
        this.net.publishToRoomAll({
          kind: 'HOST_HB',
          term: this.hostState.hostTerm || 1,
          hostId: this.net.localId
        });
      }, 2500);
    }
  }

  stopHostLoops() {
    clearInterval(this.hostLoopId);
    clearInterval(this.botLoopId);
    clearInterval(this.hostHbTimer);
    this.hostLoopId = 0;
    this.botLoopId = 0;
    this.hostHbTimer = 0;
  }

  startFailoverWatchdog() {
    this.stopFailoverWatchdog();
    this.lastHostSeenAt = Date.now();
    this.failoverWatchTimer = setInterval(() => {
      if (this.net.role !== 'guest' || this.net.mode !== 'peerjs') return;
      if (!this.failoverSnapshot || !this.net.hasOpenMqtt() || this.promotingToHost) return;
      const snap = this.failoverSnapshot;
      const activeGuests = (snap.players || [])
        .filter((p) => !p.isBot && p.connected && p.id !== snap.hostId);
      const myRank = activeGuests.findIndex((p) => p.id === this.net.localId);
      if (myRank < 0) return;
      const thresholdMs = 7500 + myRank * 2000;
      if (Date.now() - this.lastHostSeenAt >= thresholdMs) {
        this.attemptHostPromotion();
      }
    }, 1500);
  }

  stopFailoverWatchdog() {
    clearInterval(this.failoverWatchTimer);
    this.failoverWatchTimer = 0;
  }

  async attemptHostPromotion() {
    if (this.promotingToHost || !this.failoverSnapshot || this.net.role !== 'guest') return;
    this.promotingToHost = true;
    try {
      const next = JSON.parse(JSON.stringify(this.failoverSnapshot));
      const oldHostId = next.hostId;
      const newTerm = Math.max(this.currentHostTerm, next.hostTerm || 1) + 1;
      next.hostTerm = newTerm;
      next.hostId = this.net.localId;
      for (const p of (next.players || [])) {
        if (p.id === oldHostId) p.connected = false;
        p.isHost = (p.id === this.net.localId);
      }
      this.hostState = next;
      this.currentHostTerm = newTerm;
      this.stopFailoverWatchdog();

      await this.net.promoteGuestToHost(next.roomCode, this.net.localId, this.getMyProfile());
      saveStickySession({ roomCode: next.roomCode, role: 'host', localId: this.net.localId });
      saveHostSnapshot(this.hostState);
      setStickyRoomHash(next.roomCode);
      this.ensureTvBroadcastChannel(next.roomCode);
      this.startHostLoops();
      this.net.publishToRoomAll({
        kind: 'HOST_MIGRATED',
        term: newTerm,
        hostId: this.net.localId,
        newHostName: this.playerName || 'Un amic'
      });
      this.showToast('Has agafat el relleu com a amfitrió de la sala!', 3500);
      this.syncAllViews();
    } catch {
      this.lastHostSeenAt = Date.now();
    } finally {
      this.promotingToHost = false;
    }
  }

  async resumeHostFromSnapshot(snap, savedLocalId) {
    this.screen = snap.phase === 'lobby' ? 'lobby' : 'game';
    this.connectingStatus = 'Recuperant la sala…';
    this.render();
    try {
      const { roomCode } = await this.net.startPeerHost(this.getMyProfile(), {
        roomCode: snap.roomCode,
        localId: savedLocalId || snap.hostId || this.tabId
      });
      this.connectingStatus = '';
      this.hostState = snap;
      this.hostState.hostId = this.net.localId;
      this.hostState.hostTerm = Math.max(1, Number(this.hostState.hostTerm) || 1);
      for (const p of (this.hostState.players || [])) {
        if (p.id === this.net.localId) {
          p.connected = true;
          p.isHost = true;
        }
      }
      this.currentHostTerm = this.hostState.hostTerm;
      saveStickySession({ roomCode, role: 'host', localId: this.net.localId });
      saveHostSnapshot(this.hostState);
      setStickyRoomHash(roomCode);
      this.ensureTvBroadcastChannel(roomCode);
      this.startHostLoops();
      this.showToast('Sala recuperada!', 2800);
      this.syncAllViews();
    } catch (err) {
      this.connectingStatus = '';
      clearStickySession();
      clearRoomHash();
      this.screen = 'home';
      this.showToast(err?.message || 'No s’ha pogut recuperar la sala.', 3500);
      this.render();
    }
  }

  onRoomBroadcast(_from, msg) {
    if (!msg) return;
    if (msg.kind === 'HOST_HB') {
      const term = Number(msg.term) || 1;
      if (this.net.role === 'guest' && term >= this.currentHostTerm) {
        this.currentHostTerm = term;
        this.lastHostSeenAt = Date.now();
      }
    } else if (msg.kind === 'HOST_BACKUP' && msg.state) {
      const term = Number(msg.term) || 1;
      if (this.net.role === 'guest' && term >= this.currentHostTerm) {
        this.currentHostTerm = term;
        this.lastHostSeenAt = Date.now();
        this.failoverSnapshot = msg.state;
      }
    } else if (msg.kind === 'HOST_MIGRATED') {
      const term = Number(msg.term) || 1;
      if (term <= this.currentHostTerm) return;
      this.currentHostTerm = term;
      this.lastHostSeenAt = Date.now();
      if (this.net.role === 'host' && msg.hostId !== this.net.localId) {
        // An older host came back after failover — step down cleanly to guest!
        this.stopHostLoops();
        const rc = this.hostState?.roomCode || this.net.roomCode;
        this.hostState = null;
        if (rc) this.joinPeerRoomByCode(rc, { localId: this.net.localId, isResume: true });
      } else if (this.net.role === 'guest') {
        this.showToast(`${msg.newHostName || 'Un amic'} ha agafat el relleu com a amfitrió!`, 3500);
        this.net.sendToHost({ kind: 'HELLO', profile: this.getMyProfile() });
      }
    }
  }

  scheduleSyncAllViews(delayMs = 120) {
    if (this.syncCoalesceTimer) return;
    this.syncCoalesceTimer = setTimeout(() => {
      this.syncCoalesceTimer = 0;
      this.syncAllViews();
    }, delayMs);
  }

  recordGameStartTelemetry(hostType = 'phone') {
    if (!this.hostState) return;
    const solo = isSoloTestMatch(this.hostState);
    const humanCount = this.hostState.players.filter((p) => !p.isBot).length;
    trackMatchStart({
      hostType,
      spice: this.hostState.spice,
      playerCount: humanCount || this.hostState.players.length,
      packs: this.hostState.allowedPacks,
      isSolo: solo
    });
    if (this.hostState.round?.mode) trackRoundStart(this.hostState.round.mode, { isSolo: solo });
  }

  syncAllViews() {
    if (this.syncCoalesceTimer) {
      clearTimeout(this.syncCoalesceTimer);
      this.syncCoalesceTimer = 0;
    }
    if (!this.hostState) return;
    if (this.net.mode === 'peerjs') {
      this.hostState.hostId = this.hostState.hostId || this.net.localId;
      this.hostState.hostTerm = this.hostState.hostTerm || 1;
      saveHostSnapshot(this.hostState);
      saveStickySession({ roomCode: this.hostState.roomCode, role: 'host', localId: this.net.localId });
      setStickyRoomHash(this.hostState.roomCode);
      const now = Date.now();
      if (now - this.lastBackupSentAt >= 800) {
        this.lastBackupSentAt = now;
        this.net.publishToRoomAll({
          kind: 'HOST_BACKUP',
          term: this.hostState.hostTerm,
          hostId: this.hostState.hostId,
          state: this.hostState
        });
      }
    }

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

  applyHostConfigCommand(cmd) {
    if (!this.hostState || !cmd) return;
    if (Array.isArray(cmd.allowedModes) && cmd.allowedModes.length > 0) {
      this.hostState.allowedModes = [...cmd.allowedModes];
    }
    if (Array.isArray(cmd.allowedPacks) && cmd.allowedPacks.length > 0) {
      this.hostState.allowedPacks = [...cmd.allowedPacks];
    }
    if (cmd.modeRounds && typeof cmd.modeRounds === 'object') {
      this.hostState.modeRounds = normalizeModeRounds(cmd.modeRounds, this.hostState.caganerRounds);
      this.hostState.caganerRounds = this.hostState.modeRounds.caganer;
    } else if (cmd.caganerRounds !== undefined) {
      this.hostState.caganerRounds = Math.max(1, Math.min(4, Number(cmd.caganerRounds) || 1));
      this.hostState.modeRounds = normalizeModeRounds(this.hostState.modeRounds, this.hostState.caganerRounds);
      this.hostState.modeRounds.caganer = this.hostState.caganerRounds;
    }
    if (cmd.spice) {
      this.hostState.spice = cmd.spice;
    }
    this.hostState.roundQueue = buildRoundQueue(this.hostState.allowedModes, this.hostState.modeRounds || this.hostState.caganerRounds);
    this.hostState.totalRounds = this.hostState.roundQueue.length;
  }

  sendHostCommand(cmd) {
    if (this.net.role === 'host' && this.hostState) {
      if (cmd.type === 'SET_CONFIG' || cmd.type === 'SET_MODES') {
        this.applyHostConfigCommand(cmd);
        this.syncAllViews();
      } else if (cmd.type === 'START_GAME') {
        const humanCount = this.hostState.players.filter((p) => p.connected && !p.isBot).length;
        if (this.hostState.playStyle !== 'solo' && humanCount < 2) {
          this.showToast('Calen com a mínim 2 jugadors per començar! (Per provar sol, entra al Mode Demo des de Normes.)', 3800);
          return;
        }
        startGame(this.hostState, {
          spice: cmd.spice || this.spice,
          lang: 'ca',
          caganerRounds: cmd.caganerRounds ?? this.caganerRounds,
          modeRounds: cmd.modeRounds || this.modeRounds,
          allowedModes: cmd.allowedModes || this.selectedModes,
          allowedPacks: cmd.allowedPacks || this.selectedPacks
        });
        this.recordGameStartTelemetry(this.hostState.playStyle === 'solo' ? 'solo' : 'phone');
        this.syncAllViews();
      } else if (cmd.type === 'NEXT_ROUND') {
        startNextRound(this.hostState);
        const solo = isSoloTestMatch(this.hostState);
        if (this.hostState.phase === 'playing' && this.hostState.round?.mode) {
          trackRoundStart(this.hostState.round.mode, { isSolo: solo });
        } else if (this.hostState.phase === 'game_over') {
          trackMatchEnd({ isSolo: solo });
        }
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
    if (view?.hostTerm) {
      this.currentHostTerm = Math.max(this.currentHostTerm || 0, Number(view.hostTerm) || 1);
    }
    if (this.net.role === 'guest') {
      this.lastHostSeenAt = Date.now();
    }
    this.screen = view.phase === 'lobby' ? 'lobby' : 'game';
    if (Array.isArray(view.allowedModes) && view.allowedModes.length > 0 && this.net.role !== 'host') {
      this.selectedModes = [...view.allowedModes];
    }
    if (Array.isArray(view.allowedPacks) && view.allowedPacks.length > 0 && this.net.role !== 'host') {
      this.selectedPacks = [...view.allowedPacks];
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
      this.ditesDraft = '';
      this.ditesHintIdx = 0;
      this.preuDraft = null;
      this.activeGuessRenderKey = '';
      this.activeDitesWriteKey = '';
      this.activePreuRenderKey = '';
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
        const isLiveSlide =
          (msg.action.type === 'CAGANER_SLIDE' || msg.action.type === 'PREU_JUST_SLIDE') && !msg.action.lock;
        if (isLiveSlide) {
          this.scheduleSyncAllViews(120);
        } else {
          this.syncAllViews();
        }
      } else if (msg.kind === 'HOST_CMD' && msg.cmd) {
        const sender = this.hostState.players.find((p) => p.id === from);
        if (sender?.isHost) {
          if (msg.cmd.type === 'SET_CONFIG' || msg.cmd.type === 'SET_MODES') {
            this.applyHostConfigCommand(msg.cmd);
            this.syncAllViews();
          } else if (msg.cmd.type === 'START_GAME') {
            const humanCount = this.hostState.players.filter((p) => p.connected && !p.isBot).length;
            if (this.hostState.playStyle !== 'solo' && humanCount < 2) {
              this.showToast('Calen com a mínim 2 jugadors per començar! (Per provar sol, entra al Mode Demo des de Normes.)', 3800);
              return;
            }
            startGame(this.hostState, {
              spice: msg.cmd.spice || this.hostState.spice,
              lang: 'ca',
              caganerRounds: msg.cmd.caganerRounds ?? this.hostState.caganerRounds,
              modeRounds: msg.cmd.modeRounds || this.hostState.modeRounds,
              allowedModes: msg.cmd.allowedModes || this.hostState.allowedModes,
              allowedPacks: msg.cmd.allowedPacks || this.hostState.allowedPacks
            });
            this.recordGameStartTelemetry(this.hostState.playStyle === 'solo' ? 'solo' : 'phone');
            this.syncAllViews();
          } else if (msg.cmd.type === 'NEXT_ROUND') {
            startNextRound(this.hostState);
            const solo = isSoloTestMatch(this.hostState);
            if (this.hostState.phase === 'playing' && this.hostState.round?.mode) {
              trackRoundStart(this.hostState.round.mode, { isSolo: solo });
            } else if (this.hostState.phase === 'game_over') {
              trackMatchEnd({ isSolo: solo });
            }
            this.syncAllViews();
          }
        }
      }
    } else {
      if (msg.kind === 'STATE_VIEW' && msg.view) {
        this.applyIncomingView(msg.view);
      }
    }
  }

  dispatchActionNow(action) {
    const isLiveSlide =
      (action.type === 'CAGANER_SLIDE' || action.type === 'PREU_JUST_SLIDE') && !action.lock;
    if (this.net.role === 'host' && this.hostState) {
      applyPlayerAction(this.hostState, this.net.localId, action);
      if (isLiveSlide) {
        this.scheduleSyncAllViews(120);
      } else {
        this.syncAllViews();
      }
    } else {
      this.net.sendToHost({ kind: 'ACTION', action });
    }
  }

  sendAction(action) {
    const isSlide = action?.type === 'CAGANER_SLIDE' || action?.type === 'PREU_JUST_SLIDE';
    if (!isSlide) {
      this.dispatchActionNow(action);
      return;
    }
    if (action.lock) {
      if (this.slideThrottleTimer) {
        clearTimeout(this.slideThrottleTimer);
        this.slideThrottleTimer = 0;
      }
      this.pendingSlideAction = null;
      this.lastSlideSentAt = Date.now();
      this.dispatchActionNow(action);
      return;
    }

    const THROTTLE_MS = 140;
    const now = Date.now();
    const elapsed = now - this.lastSlideSentAt;
    if (elapsed >= THROTTLE_MS) {
      this.lastSlideSentAt = now;
      this.pendingSlideAction = null;
      this.dispatchActionNow(action);
    } else {
      this.pendingSlideAction = action;
      if (!this.slideThrottleTimer) {
        this.slideThrottleTimer = setTimeout(() => {
          this.slideThrottleTimer = 0;
          const pending = this.pendingSlideAction;
          this.pendingSlideAction = null;
          if (pending) {
            this.lastSlideSentAt = Date.now();
            this.dispatchActionNow(pending);
          }
        }, Math.max(20, THROTTLE_MS - elapsed));
      }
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
    this.connectingStatus = 'Obrint sala…';
    this.render();

    try {
      const { roomCode } = await this.net.startPeerHost(this.getMyProfile(), { localId: this.tabId });
      this.connectingStatus = '';
      this.hostState = createInitialState({
        roomCode,
        hostPlayer: { ...this.getMyProfile(), id: this.net.localId },
        lang: 'ca',
        spice: this.spice,
        caganerRounds: this.caganerRounds,
        modeRounds: this.modeRounds,
        allowedModes: this.selectedModes,
        allowedPacks: this.selectedPacks,
        playStyle: 'p2p'
      });
      this.currentHostTerm = this.hostState.hostTerm || 1;
      saveStickySession({ roomCode, role: 'host', localId: this.net.localId });
      saveHostSnapshot(this.hostState);
      setStickyRoomHash(roomCode);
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
      modeRounds: this.modeRounds,
      allowedModes: this.selectedModes,
      allowedPacks: this.selectedPacks,
      playStyle: 'p2p'
    });
    this.startHostLoops();
    this.syncAllViews();
    this.openHostInviteQrModal();
  }

  async joinPeerRoomByCode(roomId, { localId = null, isResume = false } = {}) {
    this.persistProfile();
    const upperRoom = String(roomId || '').trim().toUpperCase();
    this.screen = 'lobby';
    this.view = null;
    this.connectingStatus = isResume ? `Reconnectant a la sala ${upperRoom}…` : `Connectant a la sala ${upperRoom}…`;
    this.render();

    try {
      const targetId = localId || this.tabId || this.net.localId;
      await this.net.joinPeerRoom(upperRoom, this.getMyProfile(), { localId: targetId });
      saveStickySession({ roomCode: upperRoom, role: 'guest', localId: this.net.localId });
      setStickyRoomHash(upperRoom);
      this.startFailoverWatchdog();
    } catch (err) {
      this.connectingStatus = '';
      if (isResume) {
        clearStickySession();
        clearRoomHash();
      }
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
      modeRounds: this.modeRounds,
      allowedModes: this.selectedModes,
      allowedPacks: this.selectedPacks,
      playStyle: 'solo'
    });
    startGame(this.hostState, {
      spice: this.spice,
      lang: 'ca',
      caganerRounds: this.caganerRounds,
      modeRounds: this.modeRounds,
      allowedModes: this.selectedModes,
      allowedPacks: this.selectedPacks
    });
    this.recordGameStartTelemetry('solo');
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
        modeRounds: this.modeRounds,
        allowedModes: this.selectedModes,
        allowedPacks: this.selectedPacks,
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
            <span class="rules-pillar-ico">${getSpriteSvg('qui_colla', { size: 18 })}</span>
            <strong>2–10 amics</strong>
            <span>Tots en grup</span>
          </div>
          <div class="rules-pillar">
            <span class="rules-pillar-ico">${getSpriteSvg('spark', { size: 18 })}</span>
            <strong>8 proves</strong>
            <span>Sense eliminats</span>
          </div>
          <div class="rules-pillar">
            <span class="rules-pillar-ico">${getSpriteSvg('qr', { size: 18 })}</span>
            <strong>Sense comptes</strong>
            <span>Entra per QR</span>
          </div>
        </div>
        <p class="rules-intro">
          Sense regles complicades ni eliminats: entreu amb un QR, jugueu totes les rondes que trieu i passeu una bona estona!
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
          <span class="rules-sec-title">Les 8 proves</span>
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
            <span class="rules-mode-ico rules-mode-ico--dites">${getSpriteSvg('dites', { size: 21 })}</span>
            <div class="rules-mode-copy">
              <div class="rules-mode-top">
                <strong>Dites i Mots</strong>
                <span class="rules-mode-tag">ENGANY</span>
              </div>
              <p>Inventa una definició creïble per despistar la colla i endevina la resposta autèntica.</p>
            </div>
          </div>

          <div class="rules-mode-card">
            <span class="rules-mode-ico rules-mode-ico--bomba">${getSpriteSvg('bomba', { size: 21 })}</span>
            <div class="rules-mode-copy">
              <div class="rules-mode-top">
                <strong>Passa la Bomba!</strong>
                <span class="rules-mode-tag">RÀPID</span>
              </div>
              <p>Digues una paraula de la categoria en veu alta i passa la bomba abans que peti la metxa.</p>
            </div>
          </div>

          <div class="rules-mode-card">
            <span class="rules-mode-ico rules-mode-ico--qui_colla">${getSpriteSvg('qui_colla', { size: 21 })}</span>
            <div class="rules-mode-copy">
              <div class="rules-mode-top">
                <strong>Qui de la Colla…?</strong>
                <span class="rules-mode-tag">CONSENS</span>
              </div>
              <p>Voteu en secret qui encaixa millor amb la pregunta. Si coincidiu, la colla suma pis.</p>
            </div>
          </div>

          <div class="rules-mode-card">
            <span class="rules-mode-ico rules-mode-ico--preu_just">${getSpriteSvg('preu_just', { size: 21 })}</span>
            <div class="rules-mode-copy">
              <div class="rules-mode-top">
                <strong>El Preu Just</strong>
                <span class="rules-mode-tag">ESTIMA</span>
              </div>
              <p>Calculeu a ull preus, distàncies i xifres de casa nostra. Com més a prop, més punts.</p>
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
              <p>Mateix cas per a tothom: cada mòbil rep 2 detalls diferents per compartir en veu alta i pactar UNA excusa.</p>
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
      <div class="rules-solo-box">
        <span class="rules-solo-label">Vols provar-ho sol abans de jugar amb amics?</span>
        <button type="button" class="btn btn-ghost btn-full btn-sm" id="btn-rules-solo-play">
          ${getSpriteSvg('flame', { size: 15 })} Mode Demo (1 jugador + bots)
        </button>
      </div>
    `;
    this.rulesDialogBody.querySelector('#btn-rules-solo-play')?.addEventListener('click', () => {
      try { this.rulesDialog.close(); } catch {}
      this.launchSoloPlay();
    });
    this.rulesDialog.showModal();
  }

  returnHome() {
    sound.playTap();
    this.stopHostLoops();
    this.stopFailoverWatchdog();
    clearStickySession();
    clearRoomHash();
    this.failoverSnapshot = null;
    this.currentHostTerm = 0;
    clearTimeout(this.slideThrottleTimer);
    clearTimeout(this.syncCoalesceTimer);
    this.slideThrottleTimer = 0;
    this.syncCoalesceTimer = 0;
    this.pendingSlideAction = null;
    this.net.reset();
    if (this.briefingDialog?.open) {
      try { this.briefingDialog.close(); } catch {}
    }
    this.activeBriefingKey = '';
    this.activeGuessRenderKey = '';
    this.activeDitesWriteKey = '';
    this.activePreuRenderKey = '';
    this.ditesDraft = '';
    this.ditesHintIdx = 0;
    this.preuDraft = null;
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

  renderSkipVoteBar(v, label = 'Salta qui falta') {
    if (!v || (v.players || []).filter((p) => !p.isBot && p.connected).length < 2) return '';
    const sv = v.skipVotes || { count: 0, needed: 1, myVoted: false };
    const softAt = v.round?.softDeadlineAt;
    const softSec = softAt ? Math.max(0, Math.ceil((softAt - Date.now()) / 1000)) : null;
    return `
      <div class="skip-vote-bar">
        <button type="button" class="btn-skip-vote ${sv.myVoted ? 'is-voted' : ''}" data-action-skip-vote>
          ${sv.myVoted ? 'Votat ✓' : escapeHtml(label)} (${sv.count}/${sv.needed})
        </button>
        ${softSec !== null ? `<span class="soft-timer-pill" data-soft-deadline="${softAt}">⏱ ${softSec}s</span>` : ''}
      </div>
    `;
  }

  bindSkipVoteBtn() {
    this.root.querySelector('[data-action-skip-vote]')?.addEventListener('click', () => {
      sound.playTap();
      this.sendAction({ type: 'SKIP_VOTE' });
    });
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
    const wins = (v?.history || []).filter((h) => h.success).length;

    this.hudTier.innerHTML = v && v.totalRounds
      ? `RONDA <strong>${v.roundIndex}/${v.totalRounds}</strong>`
      : 'RONDA <strong>—</strong>';
    this.hudLives.innerHTML = `SUPERADES <strong>${wins}</strong>`;
    this.hudHeat.innerHTML = `COLLA <strong>${v ? v.players.length : 0}</strong>`;

    this.stageRoomLabel.textContent = '';
    this.stageRoundLabel.textContent = '';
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
    this.root?.querySelectorAll('[data-soft-deadline]').forEach((el) => {
      const deadline = Number(el.dataset.softDeadline);
      if (!Number.isFinite(deadline) || deadline <= 0) return;
      const sec = Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
      el.textContent = `⏱ ${sec}s`;
    });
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
      : r.mode === 'bomba'
        ? (meta.durationSec || 36)
        : Math.round((r.blitzDurationMs || 42000) / 1000);
    const stepsHtml = steps.map((s, idx) => `
      <li class="briefing-step">
        <span class="briefing-num">${idx + 1}</span>
        <span>${escapeHtml(s)}</span>
      </li>
    `).join('');

    const caseTeaser = r.mode === 'coartada' && r.kase
      ? `
        <div class="briefing-case-box">
          <span class="briefing-case-kicker">QUÈ HA PASSAT?</span>
          <div class="briefing-case-headline">${escapeHtml(t(r.kase.headline, 'ca'))}</div>
          <p class="briefing-case-brief">${escapeHtml(t(r.kase.brief, 'ca'))}</p>
        </div>
      `
      : (r.mode === 'bomba' && r.prompt
        ? `<div class="briefing-teaser"><strong>CATEGORIA:</strong> ${escapeHtml(t(r.prompt.category, 'ca'))}</div>`
        : '');

    this.briefingDialogBody.innerHTML = `
      <div class="briefing-header">
        <span class="card-medallion card-medallion--lg">${getSpriteSvg(meta.icon || r.mode, { size: 28 })}</span>
        <div>
          <div class="section-kicker">INSTRUCCIONS • ABANS DEL TEMPS</div>
          <h1 id="briefing-dialog-title" class="briefing-title">${escapeHtml(t(meta.title, 'ca'))}</h1>
        </div>
        <span class="briefing-clock">${r.mode === 'bomba' ? `~${durationSec}s` : `${durationSec}s`}</span>
      </div>
      ${caseTeaser}
      <ol class="briefing-steps">${stepsHtml}</ol>
      ${isController ? `
        <button type="button" class="btn btn-primary btn-full" id="btn-briefing-start" autofocus>
          ${getSpriteSvg('flame', { size: 19 })} Comença el temps! (${r.mode === 'bomba' ? `~${durationSec}s` : `${durationSec}s`})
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
      this.activeDitesWriteKey = '';
      this.activePreuRenderKey = '';
      this.renderHome();
    } else if (this.screen === 'lobby') {
      this.activeGuessRenderKey = '';
      this.activeDitesWriteKey = '';
      this.activePreuRenderKey = '';
      this.renderLobby();
    } else {
      this.renderGame();
    }
    this.syncBriefingDialog();
  }

  renderHome() {
    const buildGarlanda = (extraClass = '') => `
      <svg class="home-garlanda ${extraClass}" viewBox="0 0 360 22" preserveAspectRatio="none" aria-hidden="true">
        <path d="M0 3 Q180 12 360 3" fill="none" stroke="#16121A" stroke-width="2" />
        <polygon points="8,3.5 34,5 20,19" fill="#E03A2B" stroke="#16121A" stroke-width="1.6" stroke-linejoin="round" />
        <polygon points="44,5.5 70,6.5 56,20.5" fill="#F5B700" stroke="#16121A" stroke-width="1.6" stroke-linejoin="round" />
        <polygon points="80,6.5 106,7 93,21" fill="#1957A6" stroke="#16121A" stroke-width="1.6" stroke-linejoin="round" />
        <polygon points="116,7.2 142,7.5 129,21" fill="#197A54" stroke="#16121A" stroke-width="1.6" stroke-linejoin="round" />
        <polygon points="152,7.5 178,7.5 165,21" fill="#E03A2B" stroke="#16121A" stroke-width="1.6" stroke-linejoin="round" />
        <polygon points="188,7.5 214,7.5 201,21" fill="#F5B700" stroke="#16121A" stroke-width="1.6" stroke-linejoin="round" />
        <polygon points="224,7.2 250,6.8 237,20.8" fill="#1957A6" stroke="#16121A" stroke-width="1.6" stroke-linejoin="round" />
        <polygon points="260,6.6 286,6 273,20" fill="#197A54" stroke="#16121A" stroke-width="1.6" stroke-linejoin="round" />
        <polygon points="296,5.8 322,4.8 310,19" fill="#E03A2B" stroke="#16121A" stroke-width="1.6" stroke-linejoin="round" />
        <polygon points="332,4.2 354,3.4 344,17.5" fill="#F5B700" stroke="#16121A" stroke-width="1.6" stroke-linejoin="round" />
      </svg>
    `;

    if (this.pendingJoinInvite) {
      const isRoom = this.pendingJoinInvite.kind === 'room';
      const title = isRoom
        ? `Entrant a la sala ${this.pendingJoinInvite.roomId}`
        : 'Unint-te a La Colla';

      this.root.innerHTML = `
        <section class="panel quick-join-card">
          ${buildGarlanda('home-garlanda--dialog')}
          <div class="section-kicker">${getSpriteSvg('qr', { size: 16 })} INVITACIÓ PER QR</div>
          <h2 class="quick-join-title">${escapeHtml(title)}</h2>
          <p class="home-intro">Escriu el teu nom per entrar directe a la partida.</p>
          <div class="field-group">
            <label class="field-label" for="input-nickname">El teu nom</label>
            <input id="input-nickname" class="text-input" placeholder="Com et dius?" value="${escapeHtml(this.playerName)}" maxlength="18" autocomplete="nickname" autofocus required />
            <p id="name-error-msg" class="field-error" role="alert" hidden></p>
          </div>
          <div class="btn-stack">
            <button type="button" class="btn btn-primary btn-full" id="btn-quick-join">
              ${getSpriteSvg('flame', { size: 19 })} Entrar a la sala
            </button>
            <button type="button" class="btn btn-ghost btn-full btn-sm" id="btn-cancel-quick-join">
              Tornar a l’inici
            </button>
          </div>
        </section>
      `;

      const nameInput = this.root.querySelector('#input-nickname');
      const errEl = this.root.querySelector('#name-error-msg');
      const submitQuickJoin = () => {
        if (!this.requirePlayerName()) return;
        const invite = this.pendingJoinInvite;
        this.pendingJoinInvite = null;
        this.persistProfile();
        if (invite.kind === 'room') {
          this.joinPeerRoomByCode(invite.roomId);
        } else {
          this.joinFromOfferCode(invite.signalCode);
        }
      };

      nameInput.addEventListener('input', () => {
        this.playerName = nameInput.value;
        if (this.playerName.trim().length > 0) {
          nameInput.classList.remove('is-invalid');
          if (errEl) errEl.hidden = true;
        }
      });
      nameInput.addEventListener('keydown', (ev) => {
        if (ev.key === 'Enter') {
          ev.preventDefault();
          submitQuickJoin();
        }
      });
      this.root.querySelector('#btn-quick-join')?.addEventListener('click', submitQuickJoin);
      this.root.querySelector('#btn-cancel-quick-join')?.addEventListener('click', () => {
        sound.playTap();
        this.pendingJoinInvite = null;
        this.renderHome();
      });
      return;
    }

    const stickers = [
      { id: 'caganer', bg: '#FFE0DC', rot: '-7deg', size: 24 },
      { id: 'porro', bg: '#FFF0B8', rot: '5deg', size: 24 },
      { id: 'dites', bg: '#DCEBFF', rot: '-4deg', size: 27 },
      { id: 'bomba', bg: '#D8F3E5', rot: '6deg', size: 24 },
      { id: 'tio', bg: '#F6E2F0', rot: '-5deg', size: 24 }
    ].map((s) => `
      <span class="home-sticker" style="--st-bg:${s.bg};--st-rot:${s.rot};">${getSpriteSvg(s.id, { size: s.size })}</span>
    `).join('');

    this.root.innerHTML = `
      <section class="ticket-card home-ticket-card">
        <div class="home-poster">
          ${buildGarlanda()}
          <span class="home-kicker-pill">FESTA MAJOR · 2–10 AMICS</span>
          <div class="home-sticker-parade" aria-hidden="true">${stickers}</div>
          <h2 class="home-poster-title">Riu i fes el burro amb la colla!</h2>
          <p class="home-intro">Sense comptes ni apps: entreu per QR i passeu-ho bé amb 8 proves catalanes.</p>
        </div>

        <div class="ticket-tear" aria-hidden="true">
          <span class="ticket-notch-l"></span>
          <span class="ticket-notch-r"></span>
        </div>

        <div class="ticket-bottom home-ticket-bottom">
          <div class="field-group">
            <label class="field-label" for="input-nickname">El teu nom</label>
            <input id="input-nickname" class="text-input" placeholder="Com et dius?" value="${escapeHtml(this.playerName)}" maxlength="18" autocomplete="nickname" required />
            <p id="name-error-msg" class="field-error" role="alert" hidden></p>
          </div>

          <div class="btn-stack home-primary-actions">
            <button type="button" class="btn btn-primary" id="btn-host-qr">
              ${getSpriteSvg('qr', { size: 19 })} Crear Sala
            </button>
            <button type="button" class="btn btn-cobalt" id="btn-join-qr">
              ${getSpriteSvg('camera', { size: 19 })} Entrar
            </button>
          </div>

          <div class="home-highlights" aria-label="Punts forts">
            <span class="home-highlight-pill">${getSpriteSvg('spark', { size: 13 })} 8 proves</span>
            <span class="home-highlight-pill">${getSpriteSvg('senyera', { size: 13 })} 100% català</span>
          </div>
        </div>
      </section>
      <div class="lobby-foot-links" style="justify-content:center;gap:18px;">
        <a class="text-link-btn" href="./tv/" target="_blank" rel="noopener">Pantalla TV</a>
        ${!this.isStandalone && (this.deferredInstallPrompt || this.isIosSafari) ? `
          <button type="button" class="text-link-btn" id="btn-install-pwa">↓ Instal·lar app</button>
        ` : ''}
      </div>
    `;

    const nameInput = this.root.querySelector('#input-nickname');
    const errEl = this.root.querySelector('#name-error-msg');
    nameInput.addEventListener('input', () => {
      this.playerName = nameInput.value;
      if (this.playerName.trim().length > 0) {
        nameInput.classList.remove('is-invalid');
        if (errEl) errEl.hidden = true;
      }
    });

    this.root.querySelector('#btn-host-qr').addEventListener('click', () => {
      if (!this.requirePlayerName()) return;
      this.launchHostQr();
    });
    this.root.querySelector('#btn-join-qr').addEventListener('click', () => {
      if (!this.requirePlayerName()) return;
      this.launchJoinQr();
    });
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

    const roomUrl = buildRoomUrl(v.roomCode);
    const activePresetId = this.getActiveHomePresetId();
    const totalRounds = buildRoundQueue(this.selectedModes, this.modeRounds).length;
    const lobbyPresetsHtml = HOME_PRESETS.map((pr) => {
      const on = pr.id === activePresetId;
      return `<button type="button" class="preset-chip ${on ? 'is-on' : ''}" data-lobby-preset="${pr.id}" aria-pressed="${on ? 'true' : 'false'}">${escapeHtml(pr.label)}</button>`;
    }).join('');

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
            <span class="field-label">Colla (${v.players.length}/10)</span>
            <div class="roster-list ${v.players.length > 6 ? 'player-grid-compact' : ''}">${rosterHtml}</div>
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

            <div class="settings-summary-card settings-summary-card--stacked">
              <div class="settings-summary-head">
                <span class="settings-summary-title">Configuració de la partida</span>
                <button type="button" class="btn btn-gold btn-sm" id="btn-lobby-settings">
                  ${getSpriteSvg('spark', { size: 14 })} Personalitza
                </button>
              </div>
              <div class="preset-row lobby-preset-row" role="group" aria-label="Dreceres de partida">${lobbyPresetsHtml}</div>
              <div class="settings-summary-meta" id="lobby-settings-pills">${this.renderSummaryPillsHtml(totalRounds)}</div>
            </div>

            ${(() => {
              const humanCount = v.players.filter((p) => p.connected && !p.isBot).length;
              const canStart = v.playStyle === 'solo' || humanCount >= 2;
              return `
                <button type="button" class="btn btn-primary btn-full" id="btn-start-match" ${canStart ? '' : 'disabled'}>
                  ${getSpriteSvg('flame', { size: 19 })} <span id="start-match-label">${canStart ? `Encén el Correfoc! (${totalRounds} ${totalRounds === 1 ? 'ronda' : 'rondes'})` : 'Esperant 1 amic més… (mín. 2)'}</span>
                </button>
                ${!canStart ? `<p class="muted" style="text-align:center;font-size:0.78rem;margin:2px 0 0;">Comparteix el QR o el codi. Per provar sol, entra al <strong>Mode Demo</strong> des de Normes.</p>` : ''}
              `;
            })()}
          ` : `
            <p class="muted" style="text-align:center;">Esperant el Cap de Colla…</p>
          `}
        </div>
      </section>

      <div class="lobby-foot-links">
        <button type="button" class="text-link-btn" id="btn-leave-lobby">← Sortir de la sala</button>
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
      this.root.querySelectorAll('[data-lobby-preset]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const preset = HOME_PRESETS.find((pr) => pr.id === btn.dataset.lobbyPreset);
          if (!preset) return;
          sound.playTap();
          this.selectedPacks = [...preset.packs];
          this.selectedModes = [...preset.modes];
          this.spice = preset.spice;
          this.modeRounds = normalizeModeRounds({}, 1);
          this.syncSettingsLive();
        });
      });

      this.root.querySelector('#btn-lobby-settings')?.addEventListener('click', () => {
        sound.playTap();
        this.openSettingsDialog();
      });

      this.root.querySelector('#btn-start-match')?.addEventListener('click', () => {
        sound.playGrallaFanfare();
        this.sendHostCommand({
          type: 'START_GAME',
          spice: this.spice,
          caganerRounds: this.caganerRounds,
          modeRounds: this.modeRounds,
          allowedModes: this.selectedModes,
          allowedPacks: this.selectedPacks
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
    else if (r.mode === 'dites') this.renderDitesRound(v, r);
    else if (r.mode === 'bomba') this.renderBombaRound(v, r);
    else if (r.mode === 'qui_colla') this.renderQuiCollaRound(v, r);
    else if (r.mode === 'preu_just') this.renderPreuJustRound(v, r);
  }

  renderPorroGaugeSvg({ target = null, needle = null, pins = [], uid = 'mob' }) {
    const cx = 140;
    const cy = 132;
    const rOut = 108;
    const rIn = 70;
    const clipId = `porro-clip-${uid}`;
    const gradBaseId = `porro-base-${uid}`;

    const clamp = (v) => Math.max(0, Math.min(100, v));
    const valToRad = (v) => Math.PI - (clamp(v) / 100) * Math.PI;
    const polar = (v, rad = rOut) => {
      const a = valToRad(v);
      return [cx + Math.cos(a) * rad, cy - Math.sin(a) * rad];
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
      const [tx1, ty1] = polar(target, rIn + 2);
      const [tx2, ty2] = polar(target, rOut - 2);
      const tDeg = -90 + (clamp(target) / 100) * 180;
      targetZones = `
        <path d="${closeWedge}" fill="#F5B700" stroke="#16121A" stroke-width="1.8"/>
        <path d="${bullWedge}" fill="#E03A2B" stroke="#16121A" stroke-width="1.8"/>
        <line x1="${tx1.toFixed(1)}" y1="${ty1.toFixed(1)}" x2="${tx2.toFixed(1)}" y2="${ty2.toFixed(1)}" stroke="#FFFBF2" stroke-width="2.2" stroke-dasharray="4 3" stroke-linecap="round"/>
      `;
      targetOuterPip = `<g transform="rotate(${tDeg.toFixed(1)} ${cx} ${cy})"><polygon points="${cx},${cy - rOut - 2} ${cx - 6},${cy - rOut - 12} ${cx + 6},${cy - rOut - 12}" fill="#F5B700" stroke="#16121A" stroke-width="2" stroke-linejoin="round"/></g>`;
    }

    const pinSvg = this.buildPorroPinsSvg(pins, cx, cy, rOut);

    let needleSvg = '';
    if (needle !== null) {
      const deg = -90 + (clamp(needle) / 100) * 180;
      const tipY = cy - rIn - 24;
      needleSvg = `
        <g id="porro-needle-group" transform="rotate(${deg.toFixed(1)} ${cx} ${cy})">
          <polygon points="${cx - 4.8},${cy} ${cx},${tipY} ${cx + 4.8},${cy}" fill="#16121A" stroke="#16121A" stroke-width="1.4" stroke-linejoin="round"/>
          <line x1="${cx}" y1="${cy - 14}" x2="${cx}" y2="${tipY + 13}" stroke="#FFFBF2" stroke-width="1.8" stroke-linecap="round"/>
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
          </defs>

          <path d="${ringPath}" transform="translate(3, 3.5)" fill="#16121A" opacity="0.16"/>
          <path d="${ringPath}" fill="url(#${gradBaseId})"/>

          <g clip-path="url(#${clipId})">
            ${targetZones}
            ${ticks.join('')}
          </g>

          <path d="${ringPath}" fill="none" stroke="#16121A" stroke-width="3" stroke-linejoin="round"/>

          ${targetOuterPip}
          <g id="porro-pins-layer">${pinSvg}</g>
          ${needleSvg}

          <circle cx="${cx}" cy="${cy}" r="12.5" fill="#F5B700" stroke="#16121A" stroke-width="2.8"/>
          <circle cx="${cx}" cy="${cy}" r="6.8" fill="#FFFBF2" stroke="#16121A" stroke-width="2"/>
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
      if (r.isClueGiver && !r.myClueSubmitted) {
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
                  <div class="card-banner-sub">${r.cluesNeededCount > 1 ? `Escriu la pista (${r.cluesSubmittedCount || 0}/${r.cluesNeededCount})` : 'Escriu una pista secreta'}</div>
                </div>
              </div>
              <span class="card-pill card-pill--ink">ETS TU</span>
            </div>

            <div class="panel-body">
              <p class="game-lead">${r.cluesNeededCount > 1 ? 'Doneu pista 2 persones alhora amb el mateix objectiu! No mireu la de l’altre.' : 'Només tu veus la diana. Inventa una pista perquè la colla clavi l’agulla!'}</p>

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
        const giverNames = (Array.isArray(r.clueGiverIds) && r.clueGiverIds.length > 0 ? r.clueGiverIds : [r.clueGiverId])
          .map((id) => v.players.find((p) => p.id === id)?.name || 'Amic')
          .join(' i ');
        const waitTitle = r.myClueSubmitted
          ? 'Pista enviada! Esperant l’altra pista…'
          : `${giverNames} ${(r.cluesNeededCount || 1) > 1 ? 'pensen les pistes…' : 'pensa una pista…'}`;
        this.root.innerHTML = `
          <section class="panel panel-framed">
            <div class="card-banner card-banner--caganer">
              <div class="card-banner-left">
                <span class="card-medallion">${getSpriteSvg('caganer', { size: 22 })}</span>
                <div>
                  <div class="card-banner-title">El Caganer</div>
                  <div class="card-banner-sub">${r.cluesNeededCount > 1 ? `Esperant pistes (${r.cluesSubmittedCount || 0}/${r.cluesNeededCount})` : 'Esperant pista'}</div>
                </div>
              </div>
              <span class="card-pill">${escapeHtml(giverNames.slice(0, 14).toUpperCase())}</span>
            </div>
            <div class="panel-body">
              <p class="game-lead">${r.myClueSubmitted ? 'No ensenyis la diana! En breu tota la colla mourà el dial.' : 'Quan arribi la pista, discutiu en veu alta on cau entre 0 i 100!'}</p>
              ${this.renderPorroGaugeSvg({ target: r.isClueGiver ? r.secretTarget : null, needle: r.isClueGiver ? r.secretTarget : 50, uid: 'wait' })}
              <h2 class="panel-heading" style="text-align:center;">${escapeHtml(waitTitle)}</h2>
              ${this.renderSpectrumPlates(leftTxt, rightTxt)}
              ${this.renderSkipVoteBar(v, 'Avança')}
            </div>
          </section>
        `;
        this.bindSkipVoteBtn();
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

          ${Array.isArray(r.clueEntries) && r.clueEntries.length > 1 ? `
            <div class="caganer-dual-clues">
              ${r.clueEntries.map((ce) => `
                <div class="caganer-dual-clue-card">
                  <span class="caganer-dual-clue-author">${escapeHtml(ce.name)}</span>
                  <span class="caganer-dual-clue-text">«${escapeHtml(ce.text)}»</span>
                </div>
              `).join('')}
            </div>
          ` : `<div class="clue-quote-box">«${escapeHtml(r.clueText)}»</div>`}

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
            ${isLocked ? this.renderSkipVoteBar(v, 'Salta qui falta') : ''}
          ` : (this.isRoomController() ? `
            <button type="button" class="btn btn-primary btn-full" id="btn-force-reveal">Descobreix ara!</button>
            ${this.renderSkipVoteBar(v, 'Salta qui falta')}
          ` : `<p class="muted" style="text-align:center;">Objectiu secret: <strong>${r.secretTarget}</strong></p>${this.renderSkipVoteBar(v, 'Salta qui falta')}`)}
        </div>
      </section>
    `;

    this.bindSkipVoteBtn();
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

  // ---- PROVA 2: LA COARTADA ----
  renderCoartada(v, r) {
    if (r.subPhase === 'briefing') {
      this.root.innerHTML = `
        <section class="panel panel-framed">
          <div class="card-banner card-banner--coartada">
            <div class="card-banner-left">
              <span class="card-medallion">${getSpriteSvg('coartada', { size: 22 })}</span>
              <div>
                <div class="card-banner-title">La Coartada</div>
                <div class="card-banner-sub">Llegiu el cas i les instruccions</div>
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
          <span class="intel-tag">DETALL 0${idx + 1}</span>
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
                <div class="card-banner-title">La Coartada</div>
                <div class="card-banner-sub">Quadreu la versió oficial</div>
              </div>
            </div>
            <span class="card-pill card-pill--timer" id="prep-timer-sec">${rem}s</span>
          </div>

          <div class="panel-body">
            <div class="timer-bar-bg"><div id="prep-timer-fill" class="timer-bar-fill" style="width:${pct}%;"></div></div>

            <p class="game-lead">Expliqueu els vostres detalls en veu alta i pacteu <strong>UNA sola versió</strong> del que va passar. Després haureu de coincidir tots a l’interrogatori!</p>

            <div class="newspaper-banner">
              <div class="newspaper-masthead">
                <span>EL DIARI DEL CAOS • CATALUNYA</span>
                <span class="noir-stamp">ÚLTIMA HORA</span>
              </div>
              <h3>${escapeHtml(t(r.kase.headline, 'ca'))}</h3>
              <p class="muted" style="font-size:0.83rem;">${escapeHtml(t(r.kase.brief, 'ca'))}</p>
            </div>

            <div class="field-group">
              <span class="field-label">La teva part de la història (comparteix-ho en veu alta!)</span>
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
          ${r.myAnswer !== null ? this.renderSkipVoteBar(v, 'Salta qui falta') : ''}
        </div>
      </section>
    `;

    this.bindSkipVoteBtn();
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
              ${this.renderSkipVoteBar(v, 'Salta torn')}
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
              ${this.renderSkipVoteBar(v, 'Salta qui falta')}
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
              ${r.myChoice !== null ? this.renderSkipVoteBar(v, 'Salta qui falta') : ''}
            </div>
          </section>
        `;
      }
    }

    this.bindSkipVoteBtn();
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

  // ---- PROVA 5: DITES I MOTS ----
  renderDitesRound(v, r) {
    const round = r || v.round;
    const isWrite = round.subPhase === 'write';
    const kindLabel = round.kind === 'dita' ? 'DITA POPULAR' : 'MOT CURIÓS';
    const promptTxt = t(round.prompt, 'ca');
    const submittedIds = round.submittedIds || [];
    const votedIds = round.votedIds || [];

    if (isWrite) {
      this.activePreuRenderKey = '';
      const hasSubmitted = Boolean(round.mySubmission);
      const writeKey = `${v.roundIndex}:dites:write:${hasSubmitted ? 'done' : 'edit'}`;

      if (!hasSubmitted && this.activeDitesWriteKey === writeKey && this.root.querySelector('#dites-input')) {
        const dotsWrap = this.root.querySelector('#dites-submit-dots');
        if (dotsWrap) {
          dotsWrap.innerHTML = v.players.map((p) =>
            `<span class="progress-dot ${submittedIds.includes(p.id) ? 'done' : ''}" title="${escapeHtml(p.name)}"></span>`
          ).join('');
          dotsWrap.setAttribute('aria-label', `${submittedIds.length} de ${v.players.length} han enviat`);
        }
        return;
      }

      this.activeDitesWriteKey = writeKey;
      const dotsHtml = v.players.map((p) =>
        `<span class="progress-dot ${submittedIds.includes(p.id) ? 'done' : ''}" title="${escapeHtml(p.name)}"></span>`
      ).join('');
      const hasHints = Array.isArray(round.fakeHints) && round.fakeHints.length > 0;

      this.root.innerHTML = `
        <section class="panel panel-framed">
          <div class="card-banner card-banner--dites" data-mode="dites">
            <div class="card-banner-left">
              <span class="card-medallion">${getSpriteSvg('dites', { size: 22 })}</span>
              <div>
                <div class="card-banner-title">Dites i Mots</div>
                <div class="card-banner-sub">${hasSubmitted ? 'Esperant la colla' : 'Inventa una trampa'}</div>
              </div>
            </div>
            <div class="progress-dots" id="dites-submit-dots" aria-label="${submittedIds.length} de ${v.players.length} han enviat">${dotsHtml}</div>
          </div>

          <div class="panel-body">
            <div class="dites-card">
              <span class="dites-kind-pill">${escapeHtml(kindLabel)}</span>
              <p class="dites-prompt">${escapeHtml(promptTxt)}</p>
            </div>

            ${hasSubmitted ? `
              <div class="clue-card" style="text-align:center;">
                <div class="field-label">La teva definició</div>
                <strong style="color:var(--ink);">«${escapeHtml(round.mySubmission)}»</strong>
              </div>
              <p class="muted" style="text-align:center;">Esperant que la resta de la colla enviï la seva… (${submittedIds.length}/${v.players.length})</p>
              ${this.renderSkipVoteBar(v, 'Salta qui falta')}
            ` : `
              <p class="game-lead">Escriu un significat o final ben creïble per despistar la colla. Després votareu quina és la de veritat!</p>
              <textarea id="dites-input" class="dites-textarea" maxlength="140" rows="3" placeholder="Ex: allò que dius quan et deixes les claus a dins i el pa encara és calent…" aria-label="La teva definició inventada">${escapeHtml(this.ditesDraft)}</textarea>
              ${hasHints ? `
                <button type="button" class="hint-reveal-btn" id="btn-dites-quick-idea">
                  ${getSpriteSvg('spark', { size: 15 })}
                  <span>Idea ràpida</span>
                </button>
              ` : ''}
              <button type="button" class="btn btn-primary btn-full" id="btn-dites-submit">
                ${getSpriteSvg('dites', { size: 18 })} Enviar definició
              </button>
            `}
          </div>
        </section>
      `;

      const inp = this.root.querySelector('#dites-input');
      if (inp) {
        inp.addEventListener('input', () => {
          this.ditesDraft = inp.value;
        });
        this.root.querySelector('#btn-dites-quick-idea')?.addEventListener('click', () => {
          sound.playTap();
          const hints = round.fakeHints || [];
          if (!hints.length) return;
          const pick = t(hints[this.ditesHintIdx % hints.length], 'ca');
          this.ditesHintIdx += 1;
          this.ditesDraft = pick;
          inp.value = pick;
          inp.focus();
        });
        this.root.querySelector('#btn-dites-submit')?.addEventListener('click', () => {
          const text = inp.value.trim();
          if (!text) {
            this.showToast('Escriu una definició abans d’enviar!');
            return;
          }
          sound.playSparkBurst();
          this.ditesDraft = '';
          this.sendAction({ type: 'DITES_SUBMIT', text });
        });
      }
      this.bindSkipVoteBtn();
      return;
    }

    // Subfase de votació (sense revelar mai quina és la real!)
    this.activeDitesWriteKey = '';
    const letters = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'];
    const dotsHtml = v.players.map((p) =>
      `<span class="progress-dot ${votedIds.includes(p.id) ? 'done' : ''}" title="${escapeHtml(p.name)}"></span>`
    ).join('');
    const optsHtml = (round.options || []).map((opt, idx) => {
      const isSelected = round.myVote === opt.id;
      const isMine = Boolean(opt.isMine);
      const disabled = Boolean(round.myVote) || isMine;
      return `
        <button type="button" class="dites-option ${isSelected ? 'is-selected' : ''} ${isMine ? 'is-own' : ''}" data-dites-opt="${escapeHtml(opt.id)}" ${disabled ? 'disabled' : ''}>
          <span class="dites-option-letter">${letters[idx] || idx + 1}</span>
          <span style="min-width:0;flex:1;">
            <span>${escapeHtml(opt.text)}</span>
            ${isMine ? '<span class="dites-own-pill">LA TEVA</span>' : ''}
          </span>
        </button>
      `;
    }).join('');

    this.root.innerHTML = `
      <section class="panel panel-framed">
        <div class="card-banner card-banner--dites" data-mode="dites">
          <div class="card-banner-left">
            <span class="card-medallion">${getSpriteSvg('dites', { size: 22 })}</span>
            <div>
              <div class="card-banner-title">Dites i Mots</div>
              <div class="card-banner-sub">${round.myVote ? 'Vot registrat' : 'Tria la real!'}</div>
            </div>
          </div>
          <div class="progress-dots" aria-label="${votedIds.length} de ${v.players.length} han votat">${dotsHtml}</div>
        </div>

        <div class="panel-body">
          <div class="dites-card">
            <span class="dites-kind-pill">${escapeHtml(kindLabel)}</span>
            ${(round.batchCount || 1) > 1 ? `<span class="batch-pill">Votació ${(round.batchIndex || 0) + 1}/${round.batchCount}</span>` : ''}
            <p class="dites-prompt">${escapeHtml(promptTxt)}</p>
          </div>
          <p class="game-lead">${round.myVote ? 'Esperant que voti la resta de la colla…' : 'Quina creus que és la resposta de veritat? No pots votar la teva!'}</p>
          <div class="dites-options">${optsHtml}</div>
          ${round.myVote ? this.renderSkipVoteBar(v, 'Salta qui falta') : ''}
        </div>
      </section>
    `;

    this.bindSkipVoteBtn();
    this.root.querySelectorAll('[data-dites-opt]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (btn.disabled) return;
        sound.playTap();
        this.sendAction({ type: 'DITES_VOTE', optionId: btn.dataset.ditesOpt });
      });
    });
  }

  // ---- PROVA 6: PASSA LA BOMBA! ----
  renderBombaRound(v, r) {
    const round = r || v.round;
    if (round.subPhase === 'briefing') {
      const secs = MODE_META.bomba?.durationSec || 36;
      this.root.innerHTML = `
        <section class="panel panel-framed">
          <div class="card-banner card-banner--bomba" data-mode="bomba">
            <div class="card-banner-left">
              <span class="card-medallion">${getSpriteSvg('bomba', { size: 22 })}</span>
              <div>
                <div class="card-banner-title">Passa la Bomba!</div>
                <div class="card-banner-sub">Prepareu la llengua ràpida</div>
              </div>
            </div>
            <span class="card-pill card-pill--timer">~${secs}s</span>
          </div>
          <div class="panel-body">
            <p class="muted" style="text-align:center;">La metxa està parada fins que el Cap de Colla premi <strong>Comença el temps!</strong></p>
          </div>
        </section>
      `;
      return;
    }

    const fuseState = round.fuseState === 'panic' || round.fuseState === 'warm' ? round.fuseState : 'calm';
    const fuseLabels = {
      calm: 'METXA LLARGA',
      warm: 'S’ESCALFA LA METXA!',
      panic: 'CORRE! A PUNT DE PETAR!'
    };
    const holder = v.players.find((p) => p.id === round.holderId);
    const holderAv = AVATARS.find((a) => a.id === holder?.avatar) || AVATARS[0];
    const isHolder = round.holderId === v.viewerId;
    const categoryTxt = t(round.prompt?.category, 'ca');
    const examplesHtml = (round.prompt?.examples || []).slice(0, 2).map((ex) =>
      `<span class="bomba-example-chip">ex. ${escapeHtml(t(ex, 'ca'))}</span>`
    ).join('');
    const otherPlayers = v.players.filter((p) => p.id !== v.viewerId && p.connected !== false);
    const targetsHtml = otherPlayers.map((p) => `
      <button type="button" class="bomba-target-chip" data-bomba-target="${escapeHtml(p.id)}">
        ${getSpriteSvg(p.avatar, { size: 15 })}
        <span>${escapeHtml(p.name)}</span>
      </button>
    `).join('');

    this.root.innerHTML = `
      <section class="panel panel-framed">
        <div class="card-banner card-banner--bomba" data-mode="bomba">
          <div class="card-banner-left">
            <span class="card-medallion">${getSpriteSvg('bomba', { size: 22 })}</span>
            <div>
              <div class="card-banner-title">Passa la Bomba!</div>
              <div class="card-banner-sub">${isHolder ? 'Et toca dir paraula!' : `La té ${escapeHtml(holder?.name || 'algú')}`}</div>
            </div>
          </div>
          <span class="card-pill card-pill--ink">${round.passCount} / ${round.targetPasses}</span>
        </div>

        <div class="panel-body">
          <div class="bomba-arena bomba-fuse-${fuseState}">
            <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">
              <span class="bomba-fuse-status bomba-fuse-${fuseState}">${escapeHtml(fuseLabels[fuseState])}</span>
              <span class="console-val-tag">PASSADES ${round.passCount}/${round.targetPasses}</span>
            </div>
            <div class="bomba-fuse-track" aria-hidden="true">
              <div class="bomba-fuse-bar bomba-fuse-${fuseState}"></div>
            </div>

            <div class="bomba-category-box">
              <div class="field-label" style="margin:0;">Categoria en veu alta</div>
              <h2 class="bomba-category-title">${escapeHtml(categoryTxt)}</h2>
              ${examplesHtml ? `<div class="bomba-examples">${examplesHtml}</div>` : ''}
            </div>

            <div class="bomba-holder-row">
              <span class="bomba-bomb-badge" style="color:${fuseState === 'panic' ? '#FFFFFF' : holderAv.color};">
                ${getSpriteSvg(isHolder ? 'bomba' : (holder?.avatar || 'bomba'), { size: 24 })}
              </span>
              <div class="bomba-holder-copy">
                <strong>${isHolder ? 'TENS LA BOMBA!' : `La té ${escapeHtml(holder?.name || 'la colla')}`}</strong>
                <span>${isHolder ? 'Digues una paraula i passa-la corrents!' : 'Escolta i prepara’t per si t’arriba!'}</span>
              </div>
            </div>

            ${isHolder ? `
              <button type="button" class="bomba-pass-btn" id="btn-bomba-pass-next">
                ${getSpriteSvg('bomba', { size: 24 })} PASSA LA BOMBA!
              </button>
              ${otherPlayers.length > 1 ? `
                <div class="bomba-targets-row" aria-label="Passa a un company concret">
                  ${targetsHtml}
                </div>
              ` : ''}
            ` : `
              <p class="muted" style="text-align:center;margin:2px 0 0;">Sense espòilers de temps: aguanteu la tensió!</p>
            `}
          </div>
        </div>
      </section>
    `;

    this.root.querySelector('#btn-bomba-pass-next')?.addEventListener('click', () => {
      sound.playTioKnock();
      this.sendAction({ type: 'BOMBA_PASS' });
    });

    this.root.querySelectorAll('[data-bomba-target]').forEach((btn) => {
      btn.addEventListener('click', () => {
        sound.playTioKnock();
        this.sendAction({ type: 'BOMBA_PASS', targetId: btn.dataset.bombaTarget });
      });
    });
  }

  // ---- PROVA 7: QUI DE LA COLLA…? ----
  renderQuiCollaRound(v, r) {
    const round = r || v.round;
    const votedIds = round.votedIds || [];
    const hasVoted = Boolean(round.myVote);
    const dotsHtml = v.players.map((p) =>
      `<span class="progress-dot ${votedIds.includes(p.id) ? 'done' : ''}" title="${escapeHtml(p.name)}"></span>`
    ).join('');

    const playersHtml = v.players.map((p) => {
      const av = AVATARS.find((a) => a.id === p.avatar) || AVATARS[0];
      const selected = round.myVote === p.id;
      return `
        <button type="button" class="qui-player-btn ${selected ? 'is-selected' : ''}" data-qui-target="${escapeHtml(p.id)}" ${hasVoted ? 'disabled' : ''}>
          <span class="sticker-circle" style="border-color:${av.color};">${getSpriteSvg(p.avatar, { size: 22 })}</span>
          <span class="qui-player-btn-name">${escapeHtml(p.name)}</span>
        </button>
      `;
    }).join('');

    this.root.innerHTML = `
      <section class="panel panel-framed">
        <div class="card-banner card-banner--qui_colla" data-mode="qui_colla">
          <div class="card-banner-left">
            <span class="card-medallion">${getSpriteSvg('qui_colla', { size: 22 })}</span>
            <div>
              <div class="card-banner-title">Qui de la Colla…?</div>
              <div class="card-banner-sub">${hasVoted ? 'Vot secret enviat' : 'Vota sense dubtar'}</div>
            </div>
          </div>
          <div class="progress-dots" aria-label="${votedIds.length} de ${v.players.length} han votat">${dotsHtml}</div>
        </div>

        <div class="panel-body">
          <div class="qui-prompt-card">${escapeHtml(t(round.prompt, 'ca'))}</div>
          <p class="game-lead">${hasVoted ? 'Esperant el veredicte de la resta de la colla…' : 'Si com a mínim la meitat coincidiu, pugeu un pis al Castell!'}</p>
          <div class="qui-grid">${playersHtml}</div>
          ${hasVoted ? this.renderSkipVoteBar(v, 'Salta qui falta') : ''}
        </div>
      </section>
    `;

    this.bindSkipVoteBtn();
    this.root.querySelectorAll('[data-qui-target]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (btn.disabled) return;
        sound.playSparkBurst();
        this.sendAction({ type: 'QUI_COLLA_VOTE', targetId: btn.dataset.quiTarget });
      });
    });
  }

  // ---- PROVA 8: EL PREU JUST ----
  renderPreuJustRound(v, r) {
    const round = r || v.round;
    const item = round.item || {};
    const min = Number.isFinite(Number(item.min)) ? Number(item.min) : 0;
    const max = Number.isFinite(Number(item.max)) ? Number(item.max) : 100;
    const step = Number(item.step) > 0 ? Number(item.step) : 1;
    const decimals = getStepDecimals(step);
    const bigStepRaw = step * 5;
    const bigStep = decimals > 0 ? Number(bigStepRaw.toFixed(decimals)) : Math.round(bigStepRaw);
    const unit = item.unit || '';
    const myGuess = round.myGuess || { value: min, locked: false };
    const isLocked = Boolean(myGuess.locked);
    const lockedIds = round.lockedIds || [];

    const clampStep = (raw) => {
      const n = Number(raw);
      const clamped = Number.isFinite(n) ? Math.max(min, Math.min(max, n)) : min;
      const snapped = min + Math.round((clamped - min) / step) * step;
      const rounded = decimals > 0 ? Number(snapped.toFixed(decimals)) : Math.round(snapped);
      return Math.max(min, Math.min(max, rounded));
    };

    const currentVal = isLocked
      ? clampStep(myGuess.value)
      : (this.preuDraft !== null ? clampStep(this.preuDraft) : clampStep(myGuess.value));
    this.preuDraft = currentVal;

    const preuKey = `${v.roundIndex}:${item.id}`;
    if (this.activePreuRenderKey === preuKey && this.root.querySelector('#preu-range')) {
      const dotsWrap = this.root.querySelector('#preu-locked-dots');
      if (dotsWrap) {
        dotsWrap.innerHTML = v.players.map((p) =>
          `<span class="progress-dot ${lockedIds.includes(p.id) ? 'done' : ''}" title="${escapeHtml(p.name)}"></span>`
        ).join('');
        dotsWrap.setAttribute('aria-label', `${lockedIds.length} de ${v.players.length} bloquejats`);
      }
      const sl = this.root.querySelector('#preu-range');
      const lockBtn = this.root.querySelector('#btn-lock-preu');
      const nudges = this.root.querySelectorAll('[data-preu-nudge]');
      if (sl) sl.disabled = isLocked;
      nudges.forEach((b) => { b.disabled = isLocked; });
      if (lockBtn) {
        lockBtn.disabled = isLocked;
        const shown = sl ? sl.value : currentVal;
        lockBtn.textContent = isLocked
          ? 'Bloquejat! Esperant la Colla…'
          : `Bloquejar estimació (${formatPreuValue(shown, step)}${unit ? ` ${unit}` : ''})`;
      }
      const skipSlot = this.root.querySelector('#preu-skip-slot');
      if (skipSlot) {
        skipSlot.innerHTML = isLocked ? this.renderSkipVoteBar(v, 'Salta qui falta') : '';
        if (isLocked) this.bindSkipVoteBtn();
      }
      return;
    }

    this.activePreuRenderKey = preuKey;
    const dotsHtml = v.players.map((p) =>
      `<span class="progress-dot ${lockedIds.includes(p.id) ? 'done' : ''}" title="${escapeHtml(p.name)}"></span>`
    ).join('');

    this.root.innerHTML = `
      <section class="panel panel-framed">
        <div class="card-banner card-banner--preu_just" data-mode="preu_just">
          <div class="card-banner-left">
            <span class="card-medallion">${getSpriteSvg('preu_just', { size: 22 })}</span>
            <div>
              <div class="card-banner-title">El Preu Just</div>
              <div class="card-banner-sub">${isLocked ? 'Estimació bloquejada' : 'Calcula a ull'}</div>
            </div>
          </div>
          <div class="progress-dots" id="preu-locked-dots" aria-label="${lockedIds.length} de ${v.players.length} bloquejats">${dotsHtml}</div>
        </div>

        <div class="panel-body">
          <div class="preu-card">
            <h2 class="preu-question">${escapeHtml(t(item.question, 'ca'))}</h2>
            <div class="preu-range-meta">
              <span>${escapeHtml(formatPreuValue(min, step))}${unit ? ` ${escapeHtml(unit)}` : ''}</span>
              <span>PAS ${escapeHtml(formatPreuValue(step, step))}</span>
              <span>${escapeHtml(formatPreuValue(max, step))}${unit ? ` ${escapeHtml(unit)}` : ''}</span>
            </div>

            <div class="preu-readout" aria-live="polite">
              <strong id="preu-val-readout">${escapeHtml(formatPreuValue(currentVal, step))}</strong>
              ${unit ? `<span class="preu-unit">${escapeHtml(unit)}</span>` : ''}
            </div>

            <div class="porro-slider-wrap">
              <input id="preu-range" class="porro-slider" type="range" min="${min}" max="${max}" step="${step}" value="${currentVal}" aria-label="La teva estimació" aria-valuetext="${escapeHtml(formatPreuValue(currentVal, step))}${unit ? ` ${escapeHtml(unit)}` : ''}" ${isLocked ? 'disabled' : ''} />
            </div>

            <div class="preu-nudge-row">
              <button type="button" class="preu-nudge-btn" data-preu-nudge="${-bigStep}" ${isLocked ? 'disabled' : ''} aria-label="Restar ${escapeHtml(formatPreuValue(bigStep, step))}">−${escapeHtml(formatPreuValue(bigStep, step))}</button>
              <button type="button" class="preu-nudge-btn" data-preu-nudge="${-step}" ${isLocked ? 'disabled' : ''} aria-label="Restar ${escapeHtml(formatPreuValue(step, step))}">−${escapeHtml(formatPreuValue(step, step))}</button>
              <button type="button" class="preu-nudge-btn" data-preu-nudge="${step}" ${isLocked ? 'disabled' : ''} aria-label="Sumar ${escapeHtml(formatPreuValue(step, step))}">+${escapeHtml(formatPreuValue(step, step))}</button>
              <button type="button" class="preu-nudge-btn" data-preu-nudge="${bigStep}" ${isLocked ? 'disabled' : ''} aria-label="Sumar ${escapeHtml(formatPreuValue(bigStep, step))}">+${escapeHtml(formatPreuValue(bigStep, step))}</button>
            </div>
          </div>

          <button type="button" class="btn btn-gold btn-full" id="btn-lock-preu" ${isLocked ? 'disabled' : ''}>
            ${isLocked
              ? 'Bloquejat! Esperant la Colla…'
              : `Bloquejar estimació (${escapeHtml(formatPreuValue(currentVal, step))}${unit ? ` ${escapeHtml(unit)}` : ''})`}
          </button>
          <div id="preu-skip-slot">${isLocked ? this.renderSkipVoteBar(v, 'Salta qui falta') : ''}</div>
        </div>
      </section>
    `;
    if (isLocked) this.bindSkipVoteBtn();

    const slider = this.root.querySelector('#preu-range');
    const readout = this.root.querySelector('#preu-val-readout');
    const lockBtn = this.root.querySelector('#btn-lock-preu');

    const setPreuValue = (rawVal, sendNet = false) => {
      if (!slider || slider.disabled) return;
      const val = clampStep(rawVal);
      this.preuDraft = val;
      slider.value = String(val);
      slider.style.setProperty('--attr-min', String(min));
      slider.style.setProperty('--attr-max', String(max));
      slider.style.setProperty('--control-value', String(val));
      const formatted = formatPreuValue(val, step);
      slider.setAttribute('aria-valuetext', `${formatted}${unit ? ` ${unit}` : ''}`);
      if (readout) readout.textContent = formatted;
      if (lockBtn && !lockBtn.disabled) {
        lockBtn.textContent = `Bloquejar estimació (${formatted}${unit ? ` ${unit}` : ''})`;
      }
      if (sendNet) {
        this.sendAction({ type: 'PREU_JUST_SLIDE', value: val, lock: false });
      }
    };

    setPreuValue(currentVal, false);

    slider?.addEventListener('input', () => setPreuValue(slider.value, false));
    slider?.addEventListener('change', () => {
      sound.playTap();
      setPreuValue(slider.value, true);
    });

    this.root.querySelectorAll('[data-preu-nudge]').forEach((btn) => {
      btn.addEventListener('click', () => {
        sound.playTap();
        const delta = Number(btn.dataset.preuNudge) || 0;
        setPreuValue((this.preuDraft ?? currentVal) + delta, true);
      });
    });

    lockBtn?.addEventListener('click', () => {
      if (lockBtn.disabled) return;
      sound.playSparkBurst();
      const val = slider ? clampStep(slider.value) : currentVal;
      this.sendAction({ type: 'PREU_JUST_SLIDE', value: val, lock: true });
    });
  }

  // ---- RESULTAT DE RONDA ----
  renderRoundResult(v) {
    const res = v.lastResult;
    if (!res) return;
    const isHost = this.isRoomController();
    const nameOf = (id) => v.players.find((p) => p.id === id)?.name || 'Algú';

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
      extraHtml = `<div class="intel-slip"><span class="intel-tag">${escapeHtml((res.revealData.hotSeatName || 'AL FOC').toUpperCase())}</span><span>«${escapeHtml(t(chosenOpt, 'ca'))}»</span></div>`;
    } else if (res.mode === 'dites' && res.revealData) {
      const { options = [], answer } = res.revealData;
      const itemsHtml = options.map((opt) => {
        const votersNames = (opt.votes || []).map(nameOf);
        const authorTxt = opt.isReal ? 'RESPOSTA REAL' : `Inventada per ${nameOf(opt.authorId)}`;
        const voteTxt = votersNames.length > 0
          ? `${opt.isReal ? 'Encertat' : 'Enganyat'}: ${votersNames.join(', ')}`
          : '0 vots';
        return `
          <div class="dites-result-item ${opt.isReal ? 'is-real' : ''}">
            <span>${escapeHtml(opt.text)}</span>
            <div class="dites-result-meta">
              <span>${escapeHtml(authorTxt)}</span>
              <span>${escapeHtml(voteTxt)}</span>
            </div>
          </div>
        `;
      }).join('');
      extraHtml = `
        <div class="intel-slip">
          <span class="intel-tag">REAL</span>
          <span>«${escapeHtml(t(answer, 'ca'))}»</span>
        </div>
        <div class="dites-options">${itemsHtml}</div>
      `;
    } else if (res.mode === 'bomba' && res.revealData) {
      const { passCount, targetPasses, explodedOnName, prompt } = res.revealData;
      const defused = passCount >= targetPasses;
      const statusTitle = defused
        ? 'BOMBA DESACTIVADA!'
        : (res.success ? `Ha petat a ${explodedOnName}, però salvada!` : `Ha petat a les mans de ${explodedOnName}!`);
      extraHtml = `
        <div class="bomba-arena ${defused ? 'bomba-fuse-calm' : (res.success ? 'bomba-fuse-warm' : 'bomba-fuse-panic')}">
          <div class="bomba-category-box">
            <div class="field-label" style="margin:0;">${escapeHtml(t(prompt?.category, 'ca'))}</div>
            <h3 class="bomba-category-title">${escapeHtml(statusTitle)}</h3>
            <span class="console-val-tag" style="align-self:center;">PASSADES ${passCount} / ${targetPasses}</span>
          </div>
        </div>
      `;
    } else if (res.mode === 'qui_colla' && res.revealData) {
      const { winnerIds = [], tally = {}, total = 1, prompt } = res.revealData;
      const sorted = v.players
        .map((p) => ({ p, count: tally[p.id] || 0 }))
        .filter((x) => x.count > 0 || winnerIds.includes(x.p.id))
        .sort((a, b) => b.count - a.count);
      const rowsHtml = sorted.map(({ p, count }) => {
        const isWinner = winnerIds.includes(p.id);
        const pct = Math.round((count / Math.max(1, total)) * 100);
        return `
          <div class="qui-tally-row ${isWinner ? 'is-winner' : ''}">
            <div class="qui-tally-head">
              <span style="display:inline-flex;align-items:center;gap:6px;">
                ${getSpriteSvg(p.avatar, { size: 17 })}
                <span>${escapeHtml(p.name)}</span>
                ${isWinner ? '<span class="tag">TOP</span>' : ''}
              </span>
              <span style="font-family:var(--font-mono);">${count}/${total}</span>
            </div>
            <div class="qui-tally-track"><div class="qui-tally-fill" style="width:${pct}%;"></div></div>
          </div>
        `;
      }).join('');
      extraHtml = `
        <div class="qui-prompt-card" style="font-size:0.98rem;">${escapeHtml(t(prompt, 'ca'))}</div>
        <div class="qui-tally-list">${rowsHtml}</div>
      `;
    } else if (res.mode === 'preu_just' && res.revealData) {
      const { item, answer, note, unit = '', closestIds = [], guesses = {} } = res.revealData;
      const step = Number(item?.step) > 0 ? Number(item.step) : 1;
      const rowsHtml = v.players
        .map((p) => {
          const g = guesses[p.id];
          if (!g) return null;
          const diff = Math.abs(Number(g.value) - Number(answer));
          return { p, value: g.value, diff, isClosest: closestIds.includes(p.id) };
        })
        .filter(Boolean)
        .sort((a, b) => a.diff - b.diff)
        .map(({ p, value, isClosest }) => `
          <div class="preu-result-row ${isClosest ? 'is-closest' : ''}">
            <span style="display:inline-flex;align-items:center;gap:6px;">
              ${getSpriteSvg(p.avatar, { size: 17 })}
              <span>${escapeHtml(p.name)}</span>
              ${isClosest ? '<span class="tag">MÉS A PROP</span>' : ''}
            </span>
            <strong style="font-family:var(--font-mono);">${escapeHtml(formatPreuValue(value, step))}${unit ? ` ${escapeHtml(unit)}` : ''}</strong>
          </div>
        `).join('');
      extraHtml = `
        <div class="preu-card" style="align-items:center;text-align:center;">
          <div class="field-label" style="margin:0;">Valor real</div>
          <div class="preu-readout">
            <strong>${escapeHtml(formatPreuValue(answer, step))}</strong>
            ${unit ? `<span class="preu-unit">${escapeHtml(unit)}</span>` : ''}
          </div>
          ${note ? `<div class="preu-note-box" style="width:100%;text-align:left;">${escapeHtml(t(note, 'ca'))}</div>` : ''}
        </div>
        <div class="dites-options">${rowsHtml}</div>
      `;
    }

    const deltaLabel = `${res.deltaTier >= 0 ? `+${res.deltaTier}` : res.deltaTier} ${Math.abs(res.deltaTier) === 1 ? 'PIS' : 'PISOS'}`;

    this.root.innerHTML = `
      <section class="panel panel-framed">
        <div class="card-banner ${res.success ? 'card-banner--win' : 'card-banner--fail'}">
          <div class="card-banner-left">
            <span class="card-medallion">${getSpriteSvg(res.success ? 'spark' : 'diable', { size: 20 })}</span>
            <div>
              <div class="card-banner-title">${res.success ? 'Ronda superada!' : 'Quin quadre!'}</div>
              <div class="card-banner-sub">Resultat de ronda</div>
            </div>
          </div>
          <span class="card-pill card-pill--ink">${res.success ? 'SUPERADA ✓' : 'A LA PRÒXIMA'}</span>
        </div>
        <div class="panel-body">
          <h2 class="panel-heading">${escapeHtml(t(res.headline, 'ca'))}</h2>
          <p class="muted">${escapeHtml(t(res.detail, 'ca'))}</p>
          ${extraHtml}

          ${(() => {
            const sv = v.nextRoundVotes || v.skipVotes || { count: 0, needed: 1, myVoted: false };
            const isSolo = (v.players || []).filter((p) => !p.isBot && p.connected).length < 2;
            if (isSolo || isHost) {
              return `
                <button type="button" class="btn btn-primary btn-full" id="btn-next-round">
                  ${escapeHtml(this.tr('nextRound'))} →
                </button>
                ${!isSolo ? this.renderSkipVoteBar(v, 'Següent ronda') : ''}
              `;
            }
            return `
              <button type="button" class="btn btn-primary btn-full" id="btn-skip-next-round">
                ${sv.myVoted ? `Votat ✓ (${sv.count}/${sv.needed})` : `${escapeHtml(this.tr('nextRound'))} (${sv.count}/${sv.needed}) →`}
              </button>
            `;
          })()}
          <div class="lobby-leave-row">
            <button type="button" class="text-link-btn btn-leave-room" id="btn-leave-game">← Sortir de la sala</button>
          </div>
        </div>
      </section>
    `;

    this.root.querySelector('#btn-next-round')?.addEventListener('click', () => {
      sound.playTap();
      this.sendHostCommand({ type: 'NEXT_ROUND' });
    });
    this.root.querySelector('#btn-skip-next-round')?.addEventListener('click', () => {
      sound.playTap();
      this.sendAction({ type: 'SKIP_VOTE' });
    });
    this.root.querySelector('#btn-leave-game')?.addEventListener('click', () => this.returnHome());
    this.bindSkipVoteBtn();
  }

  // ---- FINAL DE PARTIDA ----
  renderGameOver(v) {
    const isHost = this.isRoomController();
    const rank = v.rank;
    const wins = (v.history || []).filter((h) => h.success).length;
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
              <div class="card-banner-title">Final de la partida</div>
              <div class="card-banner-sub">${v.history.length} rondes jugades</div>
            </div>
          </div>
          <span class="card-pill card-pill--ink">${wins}/${v.history.length}</span>
        </div>
        <div class="panel-body">
          <h2 class="panel-heading">${escapeHtml(t(rank.title, 'ca'))}</h2>
          <p class="muted">${escapeHtml(t(rank.blurb, 'ca'))}</p>

          <div class="btn-stack" style="text-align:center;">
            <div class="clue-card">
              <div style="font-size:0.7rem;color:var(--ink-soft);">RONDES SUPERADES</div>
              <strong style="font-size:1.38rem;color:var(--vermilion);font-family:var(--font-display);">${wins} / ${v.history.length}</strong>
            </div>
            <div class="clue-card">
              <div style="font-size:0.7rem;color:var(--ink-soft);">PROVES JUGADES</div>
              <strong style="font-size:1.38rem;color:var(--cobalt);font-family:var(--font-display);">${v.history.length}</strong>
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
        modeRounds: this.modeRounds,
        allowedModes: this.selectedModes,
        allowedPacks: this.selectedPacks
      });
    });

    this.root.querySelector('#btn-back-home')?.addEventListener('click', () => this.returnHome());
  }
}

window.laCollaApp = new LaCollaApp();
