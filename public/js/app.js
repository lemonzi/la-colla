import { sound } from './audio.js';
import {
  AVATARS,
  DEFAULT_ALLOWED_MODES,
  MODE_META,
  MODE_ORDER,
  PACKS,
  PACK_IDS,
  SPICE_LEVELS,
  UI_STRINGS,
  buildRoundQueue,
  normalizeModeRounds,
  t
} from './content-meta.js';
import { CollaNetwork } from './p2p.js';
import {
  createStatusAnnouncer,
  formatUserError,
  installGlobalErrorBoundary,
  lazyImport,
  scheduleIdle,
  setLazyImportErrorHandler
} from './resilience.js';
import {
  buildInviteUrl,
  buildRoomUrl,
  buildTvUrl,
  describeQrCompactness,
  extractRoomId,
  extractSignalCode
} from './sdp-codec.js';
import {
  clearRoomHash,
  clearStickySession,
  getOrCreateTabId,
  loadHostSnapshot,
  loadStickySession,
  saveHostSnapshot,
  saveStickySession,
  setStickyRoomHash
} from './session-store.js';
import { getSpriteSvg } from './sprites.js';
import {
  isSoloTestMatch,
  trackError,
  trackFailover,
  trackMatchEnd,
  trackMatchStart,
  trackRoundStart
} from './telemetry.js';
import {
  applyHostConfigPatch,
  escapeHtml,
  tickSoftDeadlines
} from './ui-shared.js';

const loadQrLib = () => lazyImport(
  () => import('../vendor/qrcode.js'),
  { key: 'vendor/qrcode', label: 'el generador de codis QR' }
);
const loadQrScannerMod = () => lazyImport(
  () => import('./qr-scanner.js'),
  { key: 'js/qr-scanner', label: 'l’escàner QR' }
);
const loadStageCanvasMod = () => lazyImport(
  () => import('./stage-canvas.js'),
  { key: 'js/stage-canvas', label: 'l’escenari animat' }
);
const loadRenderGamesMod = () => lazyImport(
  () => import('./render-games.js'),
  { key: 'js/render-games', label: 'la vista de joc' }
);
const loadGameEngineMod = () => lazyImport(
  () => import('./game-engine.js'),
  { key: 'js/game-engine', label: 'el motor de la partida' }
);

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
    this.loadingStatusEl = document.getElementById('loading-status');
    this.netBannerEl = document.getElementById('net-status-banner');
    this.statusAnnouncer = createStatusAnnouncer(this.loadingStatusEl);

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

    // Mòduls carregats sota demanda (lazy loading)
    this.stage = null;
    this.stagePromise = null;
    this.scanner = null;
    this.scannerLoading = false;
    this.engine = null;
    this.gameRenderers = null;
    this.gameRenderersLoading = false;
    this.gameRenderError = '';
    this.errorCardState = null;
    this.cancelIdlePrefetch = null;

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
    this.initConnectivityAndErrors();
    this.installDialogFallbacks();
    this.registerServiceWorker();
    this.initPwaInstall();
    this.render();
    this.checkUrlInviteHash();
    window.addEventListener('hashchange', () => this.checkUrlInviteHash());
  }

  initConnectivityAndErrors() {
    this.updateNetworkBanner();
    window.addEventListener('offline', () => {
      this.updateNetworkBanner();
      this.showToast('Has perdut la connexió. Algunes funcions necessiten internet.', 3600);
    });
    window.addEventListener('online', () => {
      this.updateNetworkBanner();
      this.showToast('Connexió recuperada!', 2200);
    });
    setLazyImportErrorHandler(() => trackError('chunk-load'));
    this.cleanupErrorBoundary = installGlobalErrorBoundary({
      onError: (message) => {
        trackError('runtime');
        this.showToast(message, 4000);
      }
    });
  }

  updateNetworkBanner() {
    if (!this.netBannerEl) return;
    const isOffline = typeof navigator !== 'undefined' && navigator.onLine === false;
    this.netBannerEl.hidden = !isOffline;
    if (isOffline) {
      this.netBannerEl.textContent = 'Sense connexió — pots jugar al Mode Demo o al Mode QR offline.';
    } else {
      this.netBannerEl.textContent = '';
    }
  }

  async ensureEngine() {
    if (this.engine) return this.engine;
    this.engine = await loadGameEngineMod();
    return this.engine;
  }

  async ensureGameRenderers() {
    if (this.gameRenderers) return this.gameRenderers;
    if (this.gameRenderersLoading) return null;
    this.gameRenderersLoading = true;
    this.gameRenderError = '';
    try {
      this.gameRenderers = await loadRenderGamesMod();
      return this.gameRenderers;
    } catch (err) {
      this.gameRenderError = formatUserError(err, 'No s’ha pogut carregar la vista de joc.');
      return null;
    } finally {
      this.gameRenderersLoading = false;
    }
  }

  async ensureStageReady() {
    if (this.stage) return this.stage;
    if (this.stagePromise) return this.stagePromise;
    this.stagePromise = loadStageCanvasMod()
      .then(({ FestaStage }) => {
        const canvas = document.getElementById('festa-canvas');
        if (!canvas) return null;
        this.stage = new FestaStage(canvas);
        if (this.view) {
          this.stage?.setState({ castellTier: this.view.castellTier, escandol: this.view.escandol });
        }
        requestAnimationFrame(() => this.stage?.resize());
        return this.stage;
      })
      .catch(() => null)
      .finally(() => {
        this.stagePromise = null;
      });
    return this.stagePromise;
  }

  prefetchGameAssets() {
    if (typeof navigator !== 'undefined' && navigator.onLine === false) return;
    if (!this.gameRenderers) loadRenderGamesMod().then((m) => { this.gameRenderers = m; }).catch(() => {});
    if (!this.stage) loadStageCanvasMod().catch(() => {});
  }

  async renderQrWithGhost(canvas, text, options = {}) {
    if (!canvas) return;
    const wrap = canvas.closest('.qr-canvas-wrap');
    if (wrap) wrap.setAttribute('data-qr-loading', 'true');
    try {
      const { renderQrToCanvas } = await loadQrLib();
      await renderQrToCanvas(canvas, text, options);
      if (wrap) wrap.removeAttribute('data-qr-loading');
    } catch (err) {
      if (wrap) {
        wrap.setAttribute('data-qr-loading', 'error');
        const msg = formatUserError(err, 'No s’ha pogut generar el codi QR.');
        let fallback = wrap.querySelector('.qr-error-fallback');
        if (!fallback) {
          fallback = document.createElement('p');
          fallback.className = 'qr-error-fallback';
          wrap.appendChild(fallback);
        }
        fallback.textContent = msg;
      }
    }
  }

  showErrorCard({
    title = 'Alguna cosa ha fallat',
    message = 'Hi ha hagut un error inesperat. Torna-ho a provar.',
    retryLabel = 'Torna a provar',
    onRetry = null,
    secondaryLabel = 'Tornar a l’inici',
    onSecondary = null
  } = {}) {
    this.errorCardState = { title, message, retryLabel, onRetry, secondaryLabel, onSecondary };
    this.statusAnnouncer.announce(`${title}. ${message}`);
    this.renderErrorCard();
  }

  renderErrorCard() {
    const err = this.errorCardState;
    if (!err) return;
    this.root.innerHTML = `
      <section class="panel panel-framed error-card" role="alert">
        <div class="card-banner card-banner--fail">
          <div class="card-banner-left">
            <span class="card-medallion">${getSpriteSvg('diable', { size: 22 })}</span>
            <div>
              <div class="card-banner-title">${escapeHtml(err.title)}</div>
              <div class="card-banner-sub">Comprova la connexió o reintenta</div>
            </div>
          </div>
          <span class="card-pill card-pill--ink">UPS!</span>
        </div>
        <div class="panel-body">
          <p class="error-card-msg">${escapeHtml(err.message)}</p>
          <div class="btn-stack">
            ${err.onRetry ? `<button type="button" class="btn btn-primary" id="btn-error-retry">${escapeHtml(err.retryLabel || 'Torna a provar')}</button>` : ''}
            <button type="button" class="btn btn-ghost" id="btn-error-secondary">${escapeHtml(err.secondaryLabel || 'Tornar a l’inici')}</button>
          </div>
        </div>
      </section>
    `;
    this.root.querySelector('#btn-error-retry')?.addEventListener('click', () => {
      sound.playTap();
      const retry = err.onRetry;
      this.errorCardState = null;
      this.statusAnnouncer.clear();
      retry?.();
    });
    this.root.querySelector('#btn-error-secondary')?.addEventListener('click', () => {
      this.errorCardState = null;
      this.statusAnnouncer.clear();
      if (err.onSecondary) err.onSecondary();
      else this.returnHome();
    });
  }

  renderGhostLobbyCard(statusText) {
    this.statusAnnouncer.announce(statusText || 'Connectant a la sala…');
    this.root.innerHTML = `
      <section class="ticket-card">
        <div class="skeleton" aria-busy="true" inert aria-hidden="true">
          <div class="ticket-top">
            <div class="qr-stage-top" style="width:100%;">
              <span class="skeleton-pill" style="width:118px;height:28px;"></span>
              <span class="skeleton-pill" style="width:84px;height:30px;"></span>
            </div>
            <div class="skeleton-qr"></div>
          </div>
          <div class="ticket-tear">
            <span class="ticket-notch-l"></span>
            <span class="ticket-notch-r"></span>
          </div>
          <div class="ticket-bottom">
            <div class="skeleton-line skeleton-line--sm" style="width:40%;"></div>
            <div style="display:flex;gap:8px;flex-wrap:wrap;">
              <span class="skeleton-chip"></span>
              <span class="skeleton-chip" style="width:86px;"></span>
            </div>
            <div class="skeleton-btn"></div>
          </div>
        </div>
        <div class="ticket-bottom" style="padding-top:0;">
          <p class="muted" style="text-align:center;margin:0;">${escapeHtml(statusText || 'Obrint sala…')}</p>
          <button type="button" class="btn btn-ghost btn-full btn-sm" id="btn-leave-lobby">Cancel·lar</button>
        </div>
      </section>
    `;
    this.root.querySelector('#btn-leave-lobby')?.addEventListener('click', () => this.returnHome());
  }

  renderGameSkeleton() {
    this.statusAnnouncer.announce('Preparant la ronda…');
    this.root.innerHTML = `
      <section class="panel panel-framed skeleton" aria-busy="true" inert aria-hidden="true">
        <div class="skeleton-banner"></div>
        <div class="panel-body">
          <div class="skeleton-line skeleton-line--lg" style="width:76%;"></div>
          <div class="skeleton-line" style="width:94%;"></div>
          <div class="skeleton-block" style="height:150px;"></div>
          <div class="skeleton-btn"></div>
        </div>
      </section>
    `;
  }

  renderModalQrSkeleton(message) {
    return `
      <div class="skeleton" aria-busy="true" inert aria-hidden="true">
        <div class="ticket-top" style="padding:4px 0 8px;">
          <div class="skeleton-line skeleton-line--sm" style="width:62%;"></div>
          <div class="skeleton-qr" style="width:224px;height:224px;"></div>
          <div class="skeleton-line skeleton-line--sm" style="width:48%;"></div>
        </div>
        <div class="skeleton-btn" style="margin-top:8px;"></div>
      </div>
      <p class="muted" style="text-align:center;margin-top:8px;">${escapeHtml(message)}</p>
    `;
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
    console.info('[LA COLLA] v35');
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
      this.scanner?.stop();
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
        const { decodeQrFromImageFile } = await loadQrScannerMod();
        const decoded = await decodeQrFromImageFile(file);
        this.handleScannedCode(decoded);
      } catch (err) {
        this.scanStatus.textContent = formatUserError(err, 'No s’ha pogut llegir cap QR en aquesta foto.');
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
        const tvView = this.engine.buildTvView(this.hostState);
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
      if (!this.hostState || !this.engine) return;
      if (this.engine.tickHostTimers(this.hostState, Date.now())) {
        this.syncAllViews();
      }
    }, 350);

    this.botLoopId = setInterval(() => {
      if (!this.hostState || !this.engine) return;
      if (this.engine.runBotStep(this.hostState)) {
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
      await this.ensureEngine();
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
      trackFailover();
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
      await this.ensureEngine();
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
      this.showErrorCard({
        title: 'No s’ha pogut recuperar la sala',
        message: formatUserError(err, 'No s’ha pogut recuperar la sala. Torna-ho a provar o crea’n una de nova.'),
        onRetry: () => this.resumeHostFromSnapshot(snap, savedLocalId),
        onSecondary: () => {
          clearStickySession();
          clearRoomHash();
          this.returnHome();
        }
      });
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
    if (!this.hostState || !this.engine) return;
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

    const hostView = this.engine.buildPlayerView(this.hostState, this.net.localId);
    this.applyIncomingView(hostView);

    for (const p of this.hostState.players) {
      if (p.id === this.net.localId || p.isBot) continue;
      const peerView = this.engine.buildPlayerView(this.hostState, p.id);
      this.net.sendToPeer(p.id, { kind: 'STATE_VIEW', view: peerView });
    }

    const tvView = this.engine.buildTvView(this.hostState);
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
        this.tvBc.postMessage({ kind: 'TV_VIEW', view: this.engine.buildTvView(this.hostState) });
      }
    };
  }

  isRoomController() {
    return this.net.role === 'host' || Boolean(this.view?.isController);
  }

  applyHostConfigCommand(cmd) {
    applyHostConfigPatch(this.hostState, cmd, { packIds: PACK_IDS });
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
        this.engine.startGame(this.hostState, {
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
        this.engine.startNextRound(this.hostState);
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
            try { conn.send(JSON.stringify({ kind: 'TV_VIEW', view: this.engine.buildTvView(this.hostState) })); } catch {}
          }
        });
        conn.addEventListener('close', () => {
          if (this.presentationConn === conn) this.presentationConn = null;
        });
        if (conn.state === 'connected' && this.hostState) {
          try { conn.send(JSON.stringify({ kind: 'TV_VIEW', view: this.engine.buildTvView(this.hostState) })); } catch {}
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
    const prevCardIdx = this.view?.round?.cardIndex;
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
      prevSub !== view.round?.subPhase ||
      prevCardIdx !== view.round?.cardIndex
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
        this.stage?.burst('fireworks');
        sound.playGrallaFanfare();
      } else if (ft === 'sparks') {
        this.stage?.burst('sparks');
        sound.playSparkBurst();
      } else if (ft === 'wobble') {
        this.stage?.burst('wobble');
        sound.playWobble();
      } else if (ft === 'tio_hit') {
        this.stage?.burst('sparks');
        sound.playTioKnock();
      } else if (ft === 'pinya_alert') {
        sound.playPinyaDrum();
      }
    }

    this.stage?.setState({ castellTier: view.castellTier, escandol: view.escandol });
    this.render();
  }

  onHostPeerConnected(peerId, profile) {
    if (!this.hostState) return;
    this.engine.addPlayer(this.hostState, { ...profile, id: peerId });
    this.connectingStatus = '';
    sound.playQrLock();
    this.stage?.burst('fireworks');
    if (this.qrDialog.open && this.net.mode === 'webrtc') this.qrDialog.close();
    this.showToast(`${profile.name} s’ha unit a La Colla!`);
    this.syncAllViews();
  }

  onHostPeerRenamed(oldId, peerId, profile) {
    if (!this.hostState) return;
    this.engine.replacePlayerId(this.hostState, oldId, { ...profile, id: peerId });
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
    this.engine.removeOrMarkOffline(this.hostState, peerId);
    this.showToast(`${profile?.name || 'Un amic'} s’ha desconnectat.`);
    this.syncAllViews();
  }

  onGuestConnected(roomCode, hostName) {
    this.connectingStatus = '';
    this.errorCardState = null;
    this.statusAnnouncer.clear();
    sound.playQrLock();
    this.stage?.burst('fireworks');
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
        this.engine.replacePlayerId(this.hostState, from, { ...msg.profile, id: from });
        this.syncAllViews();
      } else if (msg.kind === 'ACTION' && msg.action) {
        this.engine.applyPlayerAction(this.hostState, from, msg.action);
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
            this.engine.startGame(this.hostState, {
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
            this.engine.startNextRound(this.hostState);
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
      this.engine.applyPlayerAction(this.hostState, this.net.localId, action);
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
    this.errorCardState = null;
    this.screen = 'lobby';
    this.view = null;
    this.connectingStatus = 'Obrint sala…';
    this.render();

    try {
      const [, { roomCode }] = await Promise.all([
        this.ensureEngine(),
        this.net.startPeerHost(this.getMyProfile(), { localId: this.tabId }),
        loadQrLib().catch(() => null)
      ]);
      this.connectingStatus = '';
      this.hostState = this.engine.createInitialState({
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
      if (err?.code === 'LAZY_LOAD_FAILED') {
        this.connectingStatus = '';
        sound.playWobble();
        this.showErrorCard({
          title: 'No s’ha pogut obrir la sala',
          message: formatUserError(err),
          onRetry: () => this.launchHostQr()
        });
        return;
      }
      this.showToast(err.message || 'Sense senyalitzador — canviant a Mode Sense Internet (QR doble).', 3800);
      this.launchOfflineHostQr();
    }
  }

  async launchOfflineHostQr() {
    sound.playTap();
    this.persistProfile();
    this.errorCardState = null;
    this.connectingStatus = 'Preparant sala offline…';
    this.screen = 'lobby';
    this.view = null;
    this.render();
    try {
      await this.ensureEngine();
    } catch (err) {
      this.connectingStatus = '';
      this.showErrorCard({
        title: 'No s’ha pogut obrir la sala offline',
        message: formatUserError(err),
        onRetry: () => this.launchOfflineHostQr()
      });
      return;
    }
    this.connectingStatus = '';
    const { roomCode } = this.net.startWebRtcHost(this.getMyProfile());
    this.hostState = this.engine.createInitialState({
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
    this.errorCardState = null;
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
      trackError('connect-timeout');
      this.connectingStatus = '';
      sound.playWobble();
      this.showErrorCard({
        title: `No s’ha pogut entrar a ${upperRoom}`,
        message: formatUserError(err, 'No s’ha pogut connectar a la sala. Comprova el codi i la connexió.'),
        onRetry: () => this.joinPeerRoomByCode(upperRoom, { localId, isResume: false }),
        onSecondary: () => {
          if (isResume) {
            clearStickySession();
            clearRoomHash();
          }
          this.returnHome();
        }
      });
    }
  }

  launchJoinQr() {
    sound.playTap();
    this.persistProfile();
    this.pendingScanPurpose = 'join_offer';
    this.openScannerModal('Escaneja el QR del Cap de Colla');
  }

  async launchSoloPlay() {
    sound.playGrallaFanfare();
    this.persistProfile();
    this.errorCardState = null;
    this.screen = 'game';
    this.view = null;
    this.renderGameSkeleton();
    try {
      await Promise.all([this.ensureEngine(), this.ensureGameRenderers()]);
    } catch (err) {
      this.showErrorCard({
        title: 'No s’ha pogut iniciar el Mode Demo',
        message: formatUserError(err),
        onRetry: () => this.launchSoloPlay()
      });
      return;
    }
    const { roomCode } = this.net.startSolo(this.getMyProfile());
    this.hostState = this.engine.createInitialState({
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
    this.engine.startGame(this.hostState, {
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
    this.qrDialogBody.querySelector('#btn-tab-host').addEventListener('click', async () => {
      try { await this.ensureEngine(); } catch (err) { this.showToast(formatUserError(err)); return; }
      const code = (input.value || 'FOC-42').trim().toUpperCase();
      this.tabRoomDraft = code;
      this.net.startBroadcastTab('host', code, this.getMyProfile());
      this.hostState = this.engine.createInitialState({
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
    this.qrDialogBody.innerHTML = this.renderModalQrSkeleton('Preparant enllaç QR compacte sense servidor…');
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
      await this.renderQrWithGhost(canvas, inviteUrl, { width: 224, dark: '#16121A', light: '#FFFFFF' });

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

    loadQrScannerMod().then(({ QrScanner }) => {
      if (!this.scanDialog.open) return;
      if (!this.scanner) this.scanner = new QrScanner();
      this.scanner.start(
        this.scanVideo,
        (code) => this.handleScannedCode(code),
        (err) => {
          this.scanStatus.textContent = formatUserError(err, 'Càmera no disponible en aquest dispositiu. Fes servir «Foto QR» o enganxa l’enllaç aquí sota.');
          this.scanPasteArea.hidden = false;
        }
      );
    }).catch((err) => {
      this.scanStatus.textContent = formatUserError(err, 'No s’ha pogut carregar l’escàner. Fes servir «Foto QR» o enganxa l’enllaç aquí sota.');
      this.scanPasteArea.hidden = false;
    });
  }

  async joinFromOfferCode(rawCode) {
    this.qrDialogTitle.textContent = 'Ensenya aquest QR al Cap de Colla';
    this.qrDialogBody.innerHTML = this.renderModalQrSkeleton('Generant resposta directa entre mòbils…');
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
      await this.renderQrWithGhost(this.qrDialogBody.querySelector('#guest-answer-qr'), answerCode, { width: 224, dark: '#16121A', light: '#FFFFFF' });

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
    this.scanner?.stop();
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
              <p>Voteu en secret qui encaixa millor amb la pregunta. Si coincidiu, la colla suma punt.</p>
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
    this.cancelIdlePrefetch?.();
    this.cancelIdlePrefetch = null;
    this.errorCardState = null;
    this.gameRenderError = '';
    this.statusAnnouncer.clear();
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
    this.stage?.setState({ castellTier: 1, escandol: 20 });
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
        this.ensureStageReady().then((st) => {
          st?.resize();
          requestAnimationFrame(() => st?.resize());
        });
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
    if (!r) return;
    if (r.subPhase === 'briefing') {
      const cdEl = document.getElementById('briefing-countdown');
      if (cdEl && r.briefingStartsAt) {
        const remSec = Math.max(0, Math.ceil((r.briefingStartsAt - Date.now()) / 1000));
        cdEl.hidden = false;
        cdEl.textContent = remSec > 0
          ? `Comencem en ${remSec}s… (100% salta l’espera!)`
          : 'Som-hi!';
      }
      return;
    }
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
    tickSoftDeadlines(this.root);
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

    const ackCount = r.briefingAckCount || 0;
    const neededCount = r.briefingNeededCount || Math.max(1, (v.players || []).filter((p) => !p.isBot && p.connected).length);
    const hasAcked = Boolean(r.hasAckedBriefing);
    const cdSec = r.briefingStartsAt ? Math.max(0, Math.ceil((r.briefingStartsAt - Date.now()) / 1000)) : null;

    const key = `${v.roundIndex}:${r.mode}`;
    if (this.activeBriefingKey === key && this.briefingDialog.open) {
      const ackBtn = this.briefingDialogBody.querySelector('#btn-briefing-ack');
      if (ackBtn) {
        ackBtn.disabled = hasAcked;
        ackBtn.classList.toggle('btn-primary', !hasAcked);
        ackBtn.classList.toggle('btn-gold', hasAcked);
        ackBtn.innerHTML = hasAcked
          ? `✓ Llest! (${ackCount}/${neededCount})`
          : `${getSpriteSvg('flame', { size: 19 })} Entesos! Som-hi (${ackCount}/${neededCount})`;
      }
      const cdEl = this.briefingDialogBody.querySelector('#briefing-countdown');
      if (cdEl) {
        if (cdSec !== null) {
          cdEl.hidden = false;
          cdEl.textContent = cdSec > 0
            ? `Comencem en ${cdSec}s… (100% salta l’espera!)`
            : 'Som-hi!';
        } else {
          cdEl.hidden = true;
          cdEl.textContent = '';
        }
      }
      return;
    }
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

    const cdText = cdSec !== null
      ? (cdSec > 0 ? `Comencem en ${cdSec}s… (100% salta l’espera!)` : 'Som-hi!')
      : '';

    this.briefingDialogBody.innerHTML = `
      <div class="briefing-header">
        <span class="card-medallion card-medallion--lg">${getSpriteSvg(meta.icon || r.mode, { size: 28 })}</span>
        <div>
          <div class="section-kicker">ABANS DEL TEMPS</div>
          <h1 id="briefing-dialog-title" class="briefing-title">${escapeHtml(t(meta.title, 'ca'))}</h1>
        </div>
        <span class="briefing-clock">${r.mode === 'bomba' ? `~${durationSec}s` : `${durationSec}s`}</span>
      </div>
      ${caseTeaser}
      <ol class="briefing-steps">${stepsHtml}</ol>
      <div class="briefing-wait" id="briefing-countdown" ${cdSec === null ? 'hidden' : ''}>${escapeHtml(cdText)}</div>
      <button type="button" class="btn ${hasAcked ? 'btn-gold' : 'btn-primary'} btn-full" id="btn-briefing-ack" ${hasAcked ? 'disabled' : 'autofocus'}>
        ${hasAcked
          ? `✓ Llest! (${ackCount}/${neededCount})`
          : `${getSpriteSvg('flame', { size: 19 })} Entesos! Som-hi (${ackCount}/${neededCount})`}
      </button>
    `;

    this.briefingDialogBody.querySelector('#btn-briefing-ack')?.addEventListener('click', () => {
      sound.playGrallaFanfare();
      this.sendAction({ type: 'BRIEFING_ACK' });
    });

    if (!this.briefingDialog.open) {
      this.briefingDialog.showModal();
    }
  }

  render() {
    try {
      this.updateHud();
      if (this.errorCardState) {
        this.renderErrorCard();
        return;
      }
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
    } catch (err) {
      trackError('runtime');
      this.showErrorCard({
        title: 'Error en mostrar la pantalla',
        message: formatUserError(err),
        onRetry: () => this.render()
      });
    }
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

    if (!this.homePrefetchScheduled && (typeof navigator === 'undefined' || navigator.onLine !== false)) {
      this.homePrefetchScheduled = true;
      scheduleIdle(() => {
        if (typeof navigator !== 'undefined' && navigator.onLine === false) return;
        loadQrLib().catch(() => {});
        if (!this.gameRenderers) {
          loadRenderGamesMod().then((m) => { this.gameRenderers = m; }).catch(() => {});
        }
        if (!this.pendingJoinInvite && !this.engine) {
          loadGameEngineMod().then((m) => { this.engine = m; }).catch(() => {});
        }
      }, 600);
    }
  }

  renderLobby() {
    const v = this.view;
    if (!v) {
      this.renderGhostLobbyCard(this.connectingStatus || 'Obrint sala…');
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
        this.renderQrWithGhost(lobbyQrCanvas, roomUrl, { width: 184, errorCorrectionLevel: 'M', dark: '#16121A', light: '#FFFFFF' });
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

    if (!this.cancelIdlePrefetch) {
      this.cancelIdlePrefetch = scheduleIdle(() => {
        this.cancelIdlePrefetch = null;
        this.prefetchGameAssets();
      }, 1200);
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
    if (!v) {
      this.renderGameSkeleton();
      return;
    }
    if (!this.gameRenderers) {
      if (this.gameRenderError) {
        this.showErrorCard({
          title: 'No s’ha pogut carregar el joc',
          message: this.gameRenderError,
          onRetry: () => {
            this.gameRenderError = '';
            this.render();
          }
        });
        return;
      }
      this.renderGameSkeleton();
      this.ensureGameRenderers().then((mod) => {
        if (this.screen !== 'game') return;
        if (mod) {
          this.statusAnnouncer.clear();
          this.render();
        } else if (this.gameRenderError) {
          this.render();
        }
      });
      return;
    }
    this.ensureStageReady();
    const gr = this.gameRenderers;
    if (v.phase === 'round_result') {
      gr.renderRoundResult(this, v);
      return;
    }
    if (v.phase === 'game_over') {
      gr.renderGameOver(this, v);
      return;
    }
    const r = v.round;
    if (!r) {
      this.renderGameSkeleton();
      return;
    }

    if (r.mode === 'caganer') gr.renderCaganer(this, v, r);
    else if (r.mode === 'coartada') gr.renderCoartada(this, v, r);
    else if (r.mode === 'tio') gr.renderTio(this, v, r);
    else if (r.mode === 'rauxa') gr.renderRauxa(this, v, r);
    else if (r.mode === 'dites') gr.renderDitesRound(this, v, r);
    else if (r.mode === 'bomba') gr.renderBombaRound(this, v, r);
    else if (r.mode === 'qui_colla') gr.renderQuiCollaRound(this, v, r);
    else if (r.mode === 'preu_just') gr.renderPreuJustRound(this, v, r);
  }
}

window.laCollaApp = new LaCollaApp();
