import { sound } from './audio.js';
import { AVATARS, DEFAULT_ALLOWED_MODES, MODE_META, PACKS, PACK_IDS, t } from './content-meta.js';
import { CollaNetwork } from './p2p.js';
import {
  createStatusAnnouncer,
  formatUserError,
  installGlobalErrorBoundary,
  lazyImport,
  scheduleIdle,
  setLazyImportErrorHandler
} from './resilience.js';
import { buildRoomUrl, extractRoomId } from './sdp-codec.js';
import { getSpriteSvg } from './sprites.js';

const loadQrLib = () => lazyImport(
  () => import('../vendor/qrcode.js'),
  { key: 'vendor/qrcode', label: 'el generador de codis QR' }
);
const loadStageCanvasMod = () => lazyImport(
  () => import('./stage-canvas.js'),
  { key: 'js/stage-canvas', label: 'l’escenari animat' }
);
const loadGameEngineMod = () => lazyImport(
  () => import('./game-engine.js'),
  { key: 'js/game-engine', label: 'el motor de la partida' }
);
import { isSoloTestMatch, trackError, trackMatchEnd, trackMatchStart, trackRoundStart } from './telemetry.js';
import {
  FUSE_LABELS_CA,
  MODE_LABELS,
  MODE_NAMES_CA,
  applyHostConfigPatch,
  escapeHtml,
  formatNumCa,
  renderPorroGaugeSvg,
  tickSoftDeadlines
} from './ui-shared.js';

class LaCollaTvApp {
  constructor() {
    this.mode = 'boot'; // 'boot' | 'jackbox_host' | 'spectator'
    this.hostState = null; // Used in Jackbox TV-Host mode
    this.view = null;
    this.lastFxSeq = 0;
    this.lastRenderedQrRoom = '';
    this.statusMessage = 'Preparant Pantalla TV…';
    this.bc = null;

    this.root = document.getElementById('tv-root');
    this.hudRoom = document.getElementById('tv-hud-room');
    this.hudTier = document.getElementById('tv-hud-tier');
    this.hudLives = document.getElementById('tv-hud-lives');
    this.hudHeat = document.getElementById('tv-hud-heat');
    this.toastEl = document.getElementById('tv-toast');
    this.netBannerEl = document.getElementById('net-status-banner');
    this.statusAnnouncer = createStatusAnnouncer(document.getElementById('loading-status'));
    this.connectDialog = document.getElementById('tv-connect-dialog');
    this.roomInput = document.getElementById('tv-room-input');

    this.stage = null;
    this.stageCanvasEl = null;
    this.stagePromise = null;
    this.engine = null;
    this.isBooting = true;
    this.bootError = '';
    this.cancelIdlePrefetch = null;

    this.net = new CollaNetwork({
      onPeerConnected: ({ peerId, profile }) => this.onJackboxPeerConnected(peerId, profile),
      onPeerRenamed: ({ oldId, peerId, profile }) => this.onJackboxPeerRenamed(oldId, peerId, profile),
      onPeerDisconnected: ({ peerId, profile }) => this.onJackboxPeerDisconnected(peerId, profile),
      onGuestConnected: ({ roomCode }) => this.showToast(`Connectat a la sala ${roomCode}!`),
      onHostDisconnected: () => {
        if (this.mode === 'spectator') {
          this.statusMessage = 'Connexió perduda amb el Cap de Colla. Reconnectant o tria una sala nova.';
          this.showToast('S’ha desconnectat del Cap de Colla.');
        }
      },
      onMessage: ({ from, msg }) => this.onNetMessage(from, msg),
      onRoomBroadcast: ({ msg }) => this.onRoomBroadcast(msg)
    });

    this.hostLoopId = 0;
    this.botLoopId = 0;
    this.timerUiId = 0;
    this.toastTimer = 0;
    this.syncCoalesceTimer = 0;

    this.initChrome();
    this.initConnectivityAndErrors();
    this.initPresentationReceiver();
    this.bootFromHash();
    window.addEventListener('hashchange', () => this.bootFromHash());
    this.timerUiId = setInterval(() => this.updateLiveTimers(), 200);
  }

  initConnectivityAndErrors() {
    this.updateNetworkBanner();
    window.addEventListener('offline', () => {
      this.updateNetworkBanner();
      this.showToast('Sense connexió a internet.', 3200);
    });
    window.addEventListener('online', () => {
      this.updateNetworkBanner();
      this.showToast('Connexió recuperada!', 2200);
    });
    setLazyImportErrorHandler(() => trackError('chunk-load'));
    installGlobalErrorBoundary({
      onError: (msg) => {
        trackError('runtime');
        this.showToast(msg, 4000);
      }
    });
  }

  updateNetworkBanner() {
    if (!this.netBannerEl) return;
    const isOffline = typeof navigator !== 'undefined' && navigator.onLine === false;
    this.netBannerEl.hidden = !isOffline;
    this.netBannerEl.textContent = isOffline
      ? 'Sense connexió — la Pantalla TV necessita xarxa per sincronitzar els mòbils.'
      : '';
  }

  async ensureEngine() {
    if (this.engine) return this.engine;
    this.engine = await loadGameEngineMod();
    return this.engine;
  }

  initChrome() {
    console.info('[LA COLLA] v35 · Mode TV');
    document.getElementById('tv-brand-icon').innerHTML = getSpriteSvg('flame', { size: 22 });
    this.updateSoundButton();

    document.getElementById('btn-tv-sound').addEventListener('click', () => {
      sound.setMuted(!sound.muted);
      if (!sound.muted) sound.playTap();
      this.updateSoundButton();
    });

    document.getElementById('btn-tv-fullscreen').addEventListener('click', () => {
      sound.playTap();
      if (!document.fullscreenElement) {
        document.documentElement.requestFullscreen?.().catch(() => {});
      } else {
        document.exitFullscreen?.().catch(() => {});
      }
    });

    document.getElementById('btn-tv-join-code').addEventListener('click', () => {
      sound.playTap();
      this.roomInput.value = this.view?.roomCode || '';
      this.connectDialog.showModal();
      setTimeout(() => this.roomInput.focus(), 60);
    });

    document.getElementById('btn-tv-connect-submit').addEventListener('click', () => {
      const code = extractRoomId(this.roomInput.value);
      if (!code) {
        this.showToast('Escriu un codi de sala vàlid!');
        return;
      }
      this.connectDialog.close();
      this.connectAsSpectator(code);
    });

    document.getElementById('btn-tv-host-new').addEventListener('click', () => {
      this.connectDialog.close();
      try {
        history.replaceState(null, '', window.location.pathname + window.location.search);
      } catch {}
      this.startJackboxTvHost();
    });

    this.roomInput.addEventListener('keydown', (ev) => {
      if (ev.key === 'Enter') {
        document.getElementById('btn-tv-connect-submit').click();
      }
    });
  }

  updateSoundButton() {
    document.getElementById('btn-tv-sound').innerHTML = getSpriteSvg(
      sound.muted ? 'sound_off' : 'sound_on',
      { size: 18 }
    );
  }

  showToast(msg, ms = 2800) {
    this.toastEl.textContent = msg;
    this.toastEl.classList.add('visible');
    clearTimeout(this.toastTimer);
    this.toastTimer = setTimeout(() => this.toastEl.classList.remove('visible'), ms);
  }

  // W3C Presentation Receiver API (Chromecast / Google TV / secondary HDMI direct push!)
  initPresentationReceiver() {
    const receiver = navigator.presentation?.receiver;
    if (!receiver) return;
    receiver.connectionList.then((list) => {
      const wire = (conn) => {
        conn.addEventListener('message', (ev) => {
          try {
            const msg = typeof ev.data === 'string' ? JSON.parse(ev.data) : ev.data;
            if (msg?.kind === 'TV_VIEW' && msg.view) {
              this.mode = 'spectator';
              this.applyIncomingView(msg.view);
            }
          } catch {}
        });
      };
      list.connections.forEach(wire);
      list.addEventListener('connectionavailable', (ev) => wire(ev.connection));
    }).catch(() => {});
  }

  bootFromHash() {
    const hash = window.location.hash || '';
    const roomId = extractRoomId(hash);
    if (roomId) {
      this.connectAsSpectator(roomId);
    } else {
      this.startJackboxTvHost();
    }
  }

  closeBroadcastListener() {
    if (this.bc) {
      try { this.bc.close(); } catch {}
      this.bc = null;
    }
  }

  // =========================================================================
  // MODE A: SPECTATOR TV (Attached to an existing Phone Host via #r=ROOM)
  // =========================================================================

  async connectAsSpectator(roomCode) {
    this.stopHostLoops();
    this.closeBroadcastListener();
    this.hostState = null;
    this.mode = 'spectator';
    this.view = null;
    this.isBooting = true;
    this.bootError = '';
    this.statusMessage = `Connectant a la sala ${roomCode}…`;
    this.statusAnnouncer.announce(this.statusMessage);
    this.render();

    // Same-browser BroadcastChannel fallback (works even 100% offline when casting a tab!)
    if (typeof BroadcastChannel !== 'undefined') {
      this.bc = new BroadcastChannel(`la-colla-tv-${roomCode}`);
      this.bc.onmessage = (ev) => {
        if (ev.data?.kind === 'TV_VIEW' && ev.data.view) {
          this.applyIncomingView(ev.data.view);
        }
      };
      this.bc.postMessage({ kind: 'TV_HELLO' });
    }

    try {
      await this.net.joinPeerRoom(roomCode, { name: 'TV', avatar: 'diable' }, { isTv: true });
    } catch (err) {
      this.isBooting = false;
      // If BroadcastChannel already delivered a view locally, stay happy!
      if (!this.view) {
        trackError('connect-timeout');
        this.bootError = formatUserError(err, `No s’ha pogut connectar a ${roomCode}.`);
        this.statusMessage = this.bootError;
        this.statusAnnouncer.announce(this.bootError);
        this.render();
      }
    }
  }

  // =========================================================================
  // MODE B: JACKBOX DIRECT TV HOST (Open tv.html on TV -> Giant QR for family!)
  // =========================================================================

  async startJackboxTvHost() {
    this.stopHostLoops();
    this.closeBroadcastListener();
    this.mode = 'jackbox_host';
    this.view = null;
    this.isBooting = true;
    this.bootError = '';
    this.statusMessage = 'Obrint sala de menjador…';
    this.statusAnnouncer.announce(this.statusMessage);
    this.render();

    try {
      const [, { roomCode }] = await Promise.all([
        this.ensureEngine(),
        this.net.startPeerHost({ name: 'TV', avatar: 'diable' }),
        loadQrLib().catch(() => null)
      ]);
      this.hostState = this.engine.createInitialState({
        roomCode,
        hostPlayer: null,
        lang: 'ca',
        spice: 'correfoc',
        caganerRounds: 1,
        allowedModes: [...DEFAULT_ALLOWED_MODES],
        allowedPacks: [...PACK_IDS],
        playStyle: 'tv'
      });
      this.startHostLoops();
      this.syncJackboxViews();
    } catch (err) {
      this.isBooting = false;
      this.bootError = formatUserError(err, 'No s’ha pogut obrir la sala TV. Comprova el Wi-Fi o connecta’t a una sala existent.');
      this.statusMessage = this.bootError;
      this.statusAnnouncer.announce(this.bootError);
      this.render();
    }
  }

  startHostLoops() {
    this.stopHostLoops();
    this.hostLoopId = setInterval(() => {
      if (!this.hostState || !this.engine) return;
      if (this.engine.tickHostTimers(this.hostState, Date.now())) {
        this.syncJackboxViews();
      }
    }, 350);

    this.botLoopId = setInterval(() => {
      if (!this.hostState || !this.engine) return;
      if (this.engine.runBotStep(this.hostState)) {
        this.syncJackboxViews();
      }
    }, 1500);
  }

  stopHostLoops() {
    clearInterval(this.hostLoopId);
    clearInterval(this.botLoopId);
    this.hostLoopId = 0;
    this.botLoopId = 0;
  }

  scheduleSyncJackboxViews(delayMs = 120) {
    if (this.syncCoalesceTimer) return;
    this.syncCoalesceTimer = setTimeout(() => {
      this.syncCoalesceTimer = 0;
      this.syncJackboxViews();
    }, delayMs);
  }

  syncJackboxViews() {
    if (this.syncCoalesceTimer) {
      clearTimeout(this.syncCoalesceTimer);
      this.syncCoalesceTimer = 0;
    }
    if (!this.hostState || !this.engine) return;
    const tvView = this.engine.buildTvView(this.hostState);
    this.applyIncomingView(tvView);
    for (const p of this.hostState.players) {
      if (p.isBot) continue;
      const pv = this.engine.buildPlayerView(this.hostState, p.id);
      this.net.sendToPeer(p.id, { kind: 'STATE_VIEW', view: pv });
    }
  }

  onJackboxPeerConnected(peerId, profile) {
    if (!this.hostState) return;
    this.engine.addPlayer(this.hostState, { ...profile, id: peerId });
    sound.playQrLock();
    this.stage?.burst('fireworks');
    this.showToast(`${profile.name || 'Nou jugador'} s’ha unit a La Colla!`);
    this.syncJackboxViews();
  }

  onJackboxPeerRenamed(oldId, peerId, profile) {
    if (!this.hostState) return;
    this.engine.replacePlayerId(this.hostState, oldId, { ...profile, id: peerId });
    this.syncJackboxViews();
  }

  onJackboxPeerDisconnected(peerId, profile) {
    if (!this.hostState) return;
    this.engine.removeOrMarkOffline(this.hostState, peerId);
    this.showToast(`${profile?.name || 'Un amic'} ha sortit.`);
    this.syncJackboxViews();
  }

  onRoomBroadcast(msg) {
    if (!msg) return;
    if (this.mode === 'spectator' && msg.kind === 'HOST_MIGRATED') {
      this.showToast(`${msg.newHostName || 'Un amic'} ha agafat el relleu com a amfitrió!`, 3500);
      this.net.sendToHost?.({ kind: 'TV_HELLO' });
    }
  }

  onNetMessage(from, msg) {
    if (!msg) return;
    if (this.mode === 'spectator') {
      if (msg.kind === 'TV_VIEW' && msg.view) {
        this.applyIncomingView(msg.view);
      }
      return;
    }

    if (this.mode === 'jackbox_host' && this.hostState) {
      if (msg.kind === 'HELLO' && msg.profile) {
        this.engine.replacePlayerId(this.hostState, from, { ...msg.profile, id: from });
        this.syncJackboxViews();
      } else if (msg.kind === 'ACTION' && msg.action) {
        this.engine.applyPlayerAction(this.hostState, from, msg.action);
        const isLiveSlide =
          (msg.action.type === 'CAGANER_SLIDE' || msg.action.type === 'PREU_JUST_SLIDE') && !msg.action.lock;
        if (isLiveSlide) {
          this.scheduleSyncJackboxViews(120);
        } else {
          this.syncJackboxViews();
        }
      } else if (msg.kind === 'HOST_CMD' && msg.cmd) {
        const sender = this.hostState.players.find((p) => p.id === from);
        if (!sender?.isHost) return;
        const cmd = msg.cmd;
        if (cmd.type === 'SET_MODES' || cmd.type === 'SET_CONFIG') {
          applyHostConfigPatch(this.hostState, cmd, { packIds: PACK_IDS });
          this.syncJackboxViews();
        } else if (cmd.type === 'START_GAME') {
          const humanCount = this.hostState.players.filter((p) => p.connected && !p.isBot).length;
          if (this.hostState.playStyle !== 'solo' && humanCount < 2) {
            this.showToast('Calen com a mínim 2 jugadors per començar!');
            return;
          }
          sound.playGrallaFanfare();
          const requestedPacks = Array.isArray(cmd.allowedPacks) && cmd.allowedPacks.length > 0
            ? cmd.allowedPacks.filter((id) => PACK_IDS.includes(id))
            : [];
          this.engine.startGame(this.hostState, {
            spice: cmd.spice || this.hostState.spice,
            lang: 'ca',
            caganerRounds: cmd.caganerRounds ?? this.hostState.caganerRounds,
            modeRounds: cmd.modeRounds || this.hostState.modeRounds,
            allowedModes: cmd.allowedModes || this.hostState.allowedModes,
            allowedPacks: requestedPacks.length > 0 ? requestedPacks : (this.hostState.allowedPacks || [...PACK_IDS])
          });
          const solo = isSoloTestMatch(this.hostState);
          trackMatchStart({
            hostType: 'tv',
            spice: this.hostState.spice,
            playerCount: humanCount || this.hostState.players.length,
            packs: this.hostState.allowedPacks,
            isSolo: solo
          });
          if (this.hostState.round?.mode) trackRoundStart(this.hostState.round.mode, { isSolo: solo });
          this.syncJackboxViews();
        } else if (cmd.type === 'NEXT_ROUND') {
          sound.playTap();
          this.engine.startNextRound(this.hostState);
          const solo = isSoloTestMatch(this.hostState);
          if (this.hostState.phase === 'playing' && this.hostState.round?.mode) {
            trackRoundStart(this.hostState.round.mode, { isSolo: solo });
          } else if (this.hostState.phase === 'game_over') {
            trackMatchEnd({ isSolo: solo });
          }
          this.syncJackboxViews();
        }
      }
    }
  }

  applyIncomingView(view) {
    this.isBooting = false;
    this.bootError = '';
    this.statusAnnouncer.clear();
    this.view = view;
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

  // =========================================================================
  // RENDERING 16:9 LIVING-ROOM BOARD
  // =========================================================================

  updateHud() {
    const v = this.view;
    const wins = (v?.history || []).filter((h) => h.success).length;
    const inGame = v && (v.phase === 'playing' || v.phase === 'round_result' || v.phase === 'game_over');
    this.hudRoom.innerHTML = `SALA <strong>${escapeHtml(v?.roomCode || '—')}</strong>`;
    this.hudTier.innerHTML = inGame && v.totalRounds
      ? `RONDA <strong>${v.roundIndex}/${v.totalRounds}</strong>`
      : 'ESTAT <strong>SALA</strong>';
    this.hudLives.innerHTML = `SUPERADES <strong>${wins}</strong>`;
    this.hudHeat.innerHTML = `JUGADORS <strong>${v ? v.players.length : 0}/10</strong>`;
  }

  updateLiveTimers() {
    const r = this.view?.round;
    if (!r) return;
    if (r.subPhase === 'briefing') {
      const cdEl = document.getElementById('tv-briefing-countdown');
      if (cdEl && r.briefingStartsAt) {
        const remSec = Math.max(0, Math.ceil((r.briefingStartsAt - Date.now()) / 1000));
        cdEl.textContent = remSec > 0
          ? `Comencem en ${remSec}s… (100% salta l’espera!)`
          : 'Som-hi!';
      }
      return;
    }
    if (r.mode === 'coartada' && r.subPhase === 'prep' && r.prepEndsAt) {
      const total = r.prepDurationMs || 65000;
      const rem = Math.max(0, r.prepEndsAt - Date.now());
      const fill = document.getElementById('tv-prep-fill');
      const sec = document.getElementById('tv-prep-sec');
      if (fill) fill.style.width = `${Math.min(100, (rem / total) * 100)}%`;
      if (sec) sec.textContent = `${Math.ceil(rem / 1000)}s`;
    }
    if (r.mode === 'tio' && r.subPhase === 'blitz' && r.endsAt) {
      const total = r.blitzDurationMs || 42000;
      const rem = Math.max(0, r.endsAt - Date.now());
      const fill = document.getElementById('tv-tio-fill');
      const sec = document.getElementById('tv-tio-sec');
      if (fill) fill.style.width = `${Math.min(100, (rem / total) * 100)}%`;
      if (sec) sec.textContent = `${Math.ceil(rem / 1000)}s`;
    }
    tickSoftDeadlines(this.root);
  }

  ensureStageMounted() {
    const canvas = document.getElementById('tv-festa-canvas');
    if (!canvas) return;
    if (this.stageCanvasEl === canvas && this.stage) {
      if (this.view) {
        this.stage.setState({ castellTier: this.view.castellTier, escandol: this.view.escandol });
      }
      return;
    }
    if (this.stagePromise) return;
    this.stagePromise = loadStageCanvasMod()
      .then(({ FestaStage }) => {
        const liveCanvas = document.getElementById('tv-festa-canvas');
        if (!liveCanvas) return;
        if (this.stage) this.stage.stop();
        this.stageCanvasEl = liveCanvas;
        this.stage = new FestaStage(liveCanvas);
        if (this.view) {
          this.stage.setState({ castellTier: this.view.castellTier, escandol: this.view.escandol });
        }
        requestAnimationFrame(() => this.stage?.resize());
      })
      .catch(() => {})
      .finally(() => {
        this.stagePromise = null;
      });
  }

  render() {
    try {
      this.updateHud();
      const v = this.view;

      if (!v) {
        if (this.isBooting && !this.bootError) {
          this.root.innerHTML = `
            <div class="tv-col">
              <section class="tv-ticket skeleton" aria-busy="true" inert aria-hidden="true">
                <div class="tv-ticket-top">
                  <span class="skeleton-pill" style="width:190px;height:40px;"></span>
                  <div class="skeleton-qr" style="width:268px;height:268px;"></div>
                </div>
                <div class="ticket-tear"><span class="ticket-notch-l"></span><span class="ticket-notch-r"></span></div>
                <div class="tv-ticket-bottom">
                  <div class="skeleton-line skeleton-line--sm" style="width:55%;margin:0 auto;"></div>
                  <div class="skeleton-line skeleton-line--sm" style="width:72%;margin:0 auto;"></div>
                </div>
              </section>
            </div>
            <div class="tv-col">
              <section class="tv-board skeleton" aria-busy="true" inert aria-hidden="true">
                <div style="display:flex;flex-direction:column;gap:12px;">
                  <div class="skeleton-line skeleton-line--sm" style="width:36%;"></div>
                  <div class="skeleton-line skeleton-line--lg" style="width:78%;"></div>
                  <div class="skeleton-line" style="width:66%;"></div>
                </div>
                <div class="tv-players-grid">
                  <div class="skeleton-block" style="height:64px;"></div>
                  <div class="skeleton-block" style="height:64px;"></div>
                  <div class="skeleton-block" style="height:64px;"></div>
                  <div class="skeleton-block" style="height:64px;"></div>
                </div>
                <div class="skeleton-block" style="height:76px;"></div>
              </section>
            </div>
          `;
          return;
        }
        this.root.innerHTML = `
          <section class="tv-board error-card" role="alert" style="grid-column:1 / -1;align-items:center;justify-content:center;text-align:center;">
            <div class="tv-kicker">${getSpriteSvg('diable', { size: 24 })} ERROR DE CONNEXIÓ • PANTALLA TV</div>
            <h2 class="tv-title">${escapeHtml(this.bootError || this.statusMessage)}</h2>
            <div class="btn-stack" style="max-width:420px;width:100%;">
              <button type="button" class="btn btn-cobalt" id="btn-tv-boot-code">Entrar codi de sala</button>
              <button type="button" class="btn btn-primary" id="btn-tv-boot-retry">Tornar a intentar</button>
            </div>
          </section>
        `;
        this.root.querySelector('#btn-tv-boot-code')?.addEventListener('click', () => {
          document.getElementById('btn-tv-join-code').click();
        });
        this.root.querySelector('#btn-tv-boot-retry')?.addEventListener('click', () => this.bootFromHash());
        return;
      }

      if (v.phase === 'lobby') {
        this.renderLobby(v);
        return;
      }

      this.renderActiveStageAndBoard(v);
    } catch (err) {
      trackError('runtime');
      this.bootError = formatUserError(err);
      this.showToast(this.bootError, 4000);
    }
  }

  renderLobby(v) {
    const roomUrl = buildRoomUrl(v.roomCode);
    const activeModes = Array.isArray(v.allowedModes) && v.allowedModes.length > 0
      ? v.allowedModes
      : DEFAULT_ALLOWED_MODES;
    const activePacks = Array.isArray(v.allowedPacks) && v.allowedPacks.length > 0
      ? v.allowedPacks
      : PACK_IDS;

    const playersHtml = v.players.length > 0
      ? v.players.map((p) => `
          <div class="tv-player-card ${p.isHost ? 'is-cap' : ''}">
            <div class="tv-player-avatar">${getSpriteSvg(p.avatar, { size: 30 })}</div>
            <div style="min-width:0;">
              <div class="tv-player-name">${escapeHtml(p.name)}</div>
              <div class="tv-player-role">${p.isHost ? 'CAP DE COLLA' : (p.isBot ? 'BOT' : 'LLEST ✓')}</div>
            </div>
          </div>
        `).join('')
      : `<div class="clue-card" style="font-size:1.15rem;padding:18px;text-align:center;">
           Encara no hi ha ningú! Escanegeu el codi QR amb els mòbils per entrar a La Colla.
         </div>`;

    const modesHtml = MODE_LABELS
      .filter((m) => activeModes.includes(m.id))
      .map((m) => `<span class="tv-mode-badge">${getSpriteSvg(m.icon, { size: 20 })} ${escapeHtml(m.label)}</span>`)
      .join('');

    const packsHtml = PACKS
      .filter((p) => activePacks.includes(p.id))
      .map((p) => `<span class="tv-pack-badge" data-pack="${escapeHtml(p.id)}">${getSpriteSvg(`pack_${p.id}`, { size: 16 })} ${escapeHtml(t(p.label, 'ca'))}</span>`)
      .join('');

    this.root.innerHTML = `
      <div class="tv-col">
        <section class="tv-ticket">
          <div class="tv-ticket-top">
            <span class="tv-room-code-big">${escapeHtml(v.roomCode)}</span>
            <div class="tv-qr-wrap"><canvas id="tv-lobby-qr"></canvas></div>
          </div>
          <div class="ticket-tear" aria-hidden="true">
            <span class="ticket-notch-l"></span>
            <span class="ticket-notch-r"></span>
          </div>
          <div class="tv-ticket-bottom">
            <span class="field-label">UNIU-VOS DES DEL SOFÀ</span>
            <span class="tv-url-hint">${escapeHtml(roomUrl.replace(/^https?:\/\//, ''))}</span>
          </div>
        </section>
      </div>

      <div class="tv-col">
        <section class="tv-board">
          <div style="display:flex;flex-direction:column;gap:12px;">
            <div class="tv-kicker">${getSpriteSvg('senyera', { size: 22 })} LA COLLA (${v.players.length}/10)</div>
            <h2 class="tv-title">Prepareu els mòbils per a la Festa Major!</h2>
            <p class="tv-subtitle">
              ${v.players.length === 0
                ? 'El primer mòbil que entri serà el Cap de Colla i podrà engegar la partida.'
                : v.players.length === 1
                  ? 'Cal com a mínim 1 amic més (mín. 2 jugadors) per engegar la partida!'
                  : 'Quan hi sigueu tots, el Cap de Colla prem «Encén el Correfoc!» al seu mòbil.'}
            </p>
          </div>

          <div class="tv-players-grid">${playersHtml}</div>

          <div style="display:flex;flex-direction:column;gap:10px;">
            <div style="display:flex;flex-direction:column;gap:6px;">
              <span class="field-label">PROVES ACTIVES (${activeModes.length})</span>
              <div class="tv-modes-row">${modesHtml}</div>
            </div>
            <div style="display:flex;flex-direction:column;gap:6px;">
              <span class="field-label">BARALLES ACTIVES (${activePacks.length}/${PACKS.length})</span>
              <div class="tv-packs-row">${packsHtml}</div>
            </div>
          </div>
        </section>
      </div>
    `;

    const qrCanvas = document.getElementById('tv-lobby-qr');
    if (qrCanvas) {
      const wrap = qrCanvas.closest('.tv-qr-wrap');
      if (wrap) wrap.setAttribute('data-qr-loading', 'true');
      loadQrLib().then(({ renderQrToCanvas }) => renderQrToCanvas(qrCanvas, roomUrl, {
        width: 268,
        errorCorrectionLevel: 'M',
        dark: '#16121A',
        light: '#FFFFFF'
      })).then(() => {
        if (wrap) wrap.removeAttribute('data-qr-loading');
      }).catch((err) => {
        if (wrap) {
          wrap.setAttribute('data-qr-loading', 'error');
          let fb = wrap.querySelector('.qr-error-fallback');
          if (!fb) {
            fb = document.createElement('p');
            fb.className = 'qr-error-fallback';
            wrap.appendChild(fb);
          }
          fb.textContent = formatUserError(err, 'No s’ha pogut generar el codi QR.');
        }
      });
    }
    if (!this.cancelIdlePrefetch) {
      this.cancelIdlePrefetch = scheduleIdle(() => {
        this.cancelIdlePrefetch = null;
        if (typeof navigator !== 'undefined' && navigator.onLine === false) return;
        loadStageCanvasMod().catch(() => {});
      }, 1500);
    }
  }

  renderActiveStageAndBoard(v) {
    // Determine ready players for visual indicators on the roster strip
    const readySet = new Set();
    if (v.phase === 'playing' && v.round) {
      const r = v.round;
      if (r.subPhase === 'briefing') {
        (r.briefingAckIds || []).forEach((pid) => readySet.add(pid));
      } else if (r.mode === 'caganer' && r.subPhase === 'clue') {
        (r.submittedAuthorIds || []).forEach((pid) => readySet.add(pid));
      } else if (r.mode === 'caganer' && r.subPhase === 'guess') {
        Object.entries(r.guesses || {}).forEach(([pid, g]) => { if (g.locked) readySet.add(pid); });
      } else if (r.mode === 'coartada' && r.subPhase === 'interrogate') {
        (r.answeredIds || []).forEach((pid) => readySet.add(pid));
      } else if (r.mode === 'rauxa' && r.subPhase === 'predict') {
        (r.predictedIds || []).forEach((pid) => readySet.add(pid));
      } else if (r.mode === 'tio' && r.pinyaEvent?.active) {
        Object.keys(r.pinyaEvent.holders || {}).forEach((pid) => readySet.add(pid));
      } else if (r.mode === 'dites' && r.subPhase === 'write') {
        (r.submittedIds || []).forEach((pid) => readySet.add(pid));
      } else if (r.mode === 'dites' && r.subPhase === 'vote') {
        (r.votedIds || []).forEach((pid) => readySet.add(pid));
      } else if (r.mode === 'qui_colla' && r.subPhase === 'vote') {
        (r.votedIds || []).forEach((pid) => readySet.add(pid));
      } else if (r.mode === 'preu_just' && r.subPhase === 'guess') {
        (r.lockedIds || []).forEach((pid) => readySet.add(pid));
      }
    }

    const rosterStripHtml = v.players.map((p) => `
      <div class="player-chip ${readySet.has(p.id) ? 'is-ready' : ''}">
        <span class="status-dot ${p.connected ? '' : 'warn'}"></span>
        ${getSpriteSvg(p.avatar, { size: 20 })}
        <span>${escapeHtml(p.name)}</span>
        ${readySet.has(p.id) ? '<span class="tag">✓</span>' : ''}
      </div>
    `).join('');

    const boardHtml = this.buildBoardHtml(v);

    // Preserve the live Castell <canvas> element so animations never reset between updates!
    let leftCol = this.root.querySelector('#tv-left-stage-col');
    let rightCol = this.root.querySelector('#tv-right-board-col');

    if (!leftCol || !rightCol) {
      this.root.innerHTML = `
        <div class="tv-col" id="tv-left-stage-col">
          <div class="tv-stage-panel">
            <canvas id="tv-festa-canvas" width="520" height="420"></canvas>
            <div class="tv-stage-badge">
              <span class="tv-round-pill" id="tv-round-pill">RONDA ${v.roundIndex}/${v.totalRounds}</span>
              <span class="tv-round-pill" style="background:var(--card);">${v.players.length} JUG.</span>
            </div>
          </div>
          <div class="tv-roster-strip" id="tv-roster-strip">${rosterStripHtml}</div>
        </div>
        <div class="tv-col" id="tv-right-board-col">${boardHtml}</div>
      `;
    } else {
      const rp = leftCol.querySelector('#tv-round-pill');
      if (rp) rp.textContent = v.phase === 'game_over' ? 'FINAL' : `RONDA ${v.roundIndex}/${v.totalRounds}`;
      const rs = leftCol.querySelector('#tv-roster-strip');
      if (rs) rs.innerHTML = rosterStripHtml;
      rightCol.innerHTML = boardHtml;
    }

    this.ensureStageMounted();
  }

  buildBoardHtml(v) {
    if (v.phase === 'round_result' && v.lastResult) {
      const res = v.lastResult;
      const boardTint = ['dites', 'bomba', 'qui_colla', 'preu_just'].includes(res.mode) ? ` tv-board-${res.mode}` : '';
      const playerById = (id) => v.players.find((p) => p.id === id);
      let extra = '';

      if (res.mode === 'caganer' && res.revealData) {
        extra = `
          ${renderPorroGaugeSvg({
            target: res.revealData.target,
            needle: res.revealData.average,
            uid: 'tvres',
            wrapClass: 'tv-gauge-wrap',
            svgId: '',
            pinsLayerId: '',
            needleGroupId: '',
            pinRadius: 7,
            pinStrokeWidth: 2.2
          })}
          <div class="gauge-readout-wrap">
            <span class="gauge-readout-pill" style="font-size:1.3rem;padding:8px 20px;">OBJ <strong>${res.revealData.target}</strong> · COLLA <strong>${res.revealData.average}</strong></span>
          </div>
        `;
      } else if (res.mode === 'rauxa' && res.revealData) {
        const chosenOpt = res.revealData.dilemma.options[res.revealData.hotSeatChoice];
        extra = `<div class="tv-clue-banner">${escapeHtml(res.revealData.hotSeatName)}: «${escapeHtml(t(chosenOpt, 'ca'))}»</div>`;
      } else if (res.mode === 'dites' && res.revealData) {
        const letters = ['A', 'B', 'C', 'D', 'E', 'F', 'G'];
        const rd = res.revealData;
        const optsHtml = (rd.options || []).map((opt, idx) => {
          const author = opt.isReal ? 'DEFINICIÓ REAL' : (playerById(opt.authorId)?.name || 'INVENTADA');
          const voterNames = (opt.votes || []).map((vid) => playerById(vid)?.name || vid);
          const votesTxt = voterNames.length > 0 ? `Vots: ${voterNames.join(', ')}` : 'Cap vot';
          return `
            <div class="tv-dites-option ${opt.isReal ? 'is-real' : ''}" style="align-items:flex-start;padding:10px 14px;">
              <span class="opt-letter">${opt.isReal ? '✓' : (letters[idx] || '·')}</span>
              <div style="min-width:0;display:flex;flex-direction:column;gap:3px;">
                <span style="font-size:clamp(0.9rem,1.2vw,1.08rem);">${escapeHtml(opt.text)}</span>
                <span style="font-family:var(--font-mono);font-size:0.74rem;color:var(--ink-soft);">
                  ${escapeHtml(author)} · ${escapeHtml(votesTxt)}
                </span>
              </div>
            </div>
          `;
        }).join('');
        extra = `
          <div class="tv-dites-card" style="padding:12px 18px;gap:4px;">
            <span class="tv-dites-kind" style="background:var(--pine);font-size:0.72rem;padding:2px 10px;">
              ${rd.item?.kind === 'dita' ? 'DITA REAL' : 'SIGNIFICAT REAL'}
            </span>
            <div style="font-family:var(--font-display);font-size:clamp(1.05rem,1.65vw,1.4rem);font-weight:800;color:var(--ink);">
              ${escapeHtml(t(rd.item?.prompt, 'ca'))} → ${escapeHtml(t(rd.answer, 'ca'))}
            </div>
          </div>
          <div class="tv-dites-options" style="gap:9px;">${optsHtml}</div>
        `;
      } else if (res.mode === 'bomba' && res.revealData) {
        const rd = res.revealData;
        const exploded = Boolean(rd.explodedOnId);
        const holderPlayer = exploded ? playerById(rd.explodedOnId) : null;
        const holderAvatar = AVATARS.find((a) => a.id === holderPlayer?.avatar) || AVATARS[0];
        const examplesHtml = (rd.prompt?.examples || [])
          .map((ex) => `<span class="tv-bomba-example">${escapeHtml(t(ex, 'ca'))}</span>`)
          .join('');
        extra = `
          <div class="tv-bomba-holder ${exploded ? 'is-panic' : ''}">
            <div class="tv-bomba-holder-left">
              <div class="tv-hotseat-avatar">${getSpriteSvg(exploded ? holderAvatar.id : 'bomba', { size: 42 })}</div>
              <div style="min-width:0;">
                <div class="tv-kicker" style="color:${exploded ? 'var(--vermilion)' : 'var(--pine)'};">
                  ${exploded ? `HA PETAT A ${escapeHtml((rd.explodedOnName || 'LA COLLA').toUpperCase())}!` : 'BOMBA DESACTIVADA!'}
                </div>
                <div style="font-family:var(--font-display);font-size:clamp(1.2rem,1.9vw,1.65rem);font-weight:800;color:var(--ink);">
                  ${escapeHtml(t(rd.prompt?.category, 'ca'))}
                </div>
                <div class="tv-bomba-examples" style="justify-content:flex-start;margin-top:6px;">${examplesHtml}</div>
              </div>
            </div>
            <div class="tv-bomba-counter">${rd.passCount} / ${rd.targetPasses}</div>
          </div>
        `;
      } else if (res.mode === 'qui_colla' && res.revealData) {
        const rd = res.revealData;
        const winners = new Set(rd.winnerIds || []);
        const total = Math.max(1, Number(rd.total) || v.players.length || 1);
        const cardsHtml = v.players.map((p) => {
          const count = Number(rd.tally?.[p.id] || 0);
          const pct = Math.round((count / total) * 100);
          const isWin = winners.has(p.id) && count > 0;
          return `
            <div class="tv-qui-card ${isWin ? 'is-winner' : ''}" style="padding:10px 14px;">
              <div class="tv-qui-card-head">
                <div class="tv-player-avatar" style="width:38px;height:38px;">${getSpriteSvg(p.avatar, { size: 24 })}</div>
                <div style="min-width:0;flex:1;">
                  <div class="tv-player-name" style="font-size:1.05rem;">${escapeHtml(p.name)}</div>
                  <div class="tv-player-role">${count} ${count === 1 ? 'VOT' : 'VOTS'}${isWin ? ' · GUANYADOR' : ''}</div>
                </div>
              </div>
              <div class="tv-qui-tally-bar"><div class="tv-qui-tally-fill" style="width:${pct}%;"></div></div>
            </div>
          `;
        }).join('');
        extra = `
          <div class="tv-qui-prompt" style="padding:12px 18px;font-size:clamp(1.1rem,1.7vw,1.45rem);">${escapeHtml(t(rd.prompt, 'ca'))}</div>
          <div class="tv-qui-grid">${cardsHtml}</div>
        `;
      } else if (res.mode === 'preu_just' && res.revealData) {
        const rd = res.revealData;
        const closestSet = new Set(rd.closestIds || []);
        const step = rd.item?.step ?? 1;
        const unit = rd.unit ? ` ${escapeHtml(rd.unit)}` : '';
        const answerFmt = formatNumCa(rd.answer, step);
        const cardsHtml = v.players.map((p) => {
          const g = rd.guesses?.[p.id];
          const valFmt = g ? formatNumCa(g.value, step) : '—';
          const isClosest = closestSet.has(p.id);
          return `
            <div class="tv-preu-result-card ${isClosest ? 'is-closest' : ''}">
              <div style="display:flex;align-items:center;gap:8px;">
                ${getSpriteSvg(p.avatar, { size: 22 })}
                <strong style="font-family:var(--font-display);font-size:1rem;">${escapeHtml(p.name)}</strong>
              </div>
              <div style="font-family:var(--font-mono);font-size:1.15rem;font-weight:700;">${escapeHtml(valFmt)}${unit}</div>
              <span class="tv-player-role">${isClosest ? 'MÉS PROPER ✓' : `A ${formatNumCa(Math.abs((g?.value ?? rd.answer) - rd.answer), step)}${unit}`}</span>
            </div>
          `;
        }).join('');
        const noteTxt = rd.note ? t(rd.note, 'ca') : '';
        extra = `
          <div class="tv-preu-answer-box" style="padding:10px 20px;">
            ${escapeHtml(answerFmt)}${unit}
          </div>
          ${noteTxt ? `<div class="tv-clue-banner" style="background:var(--card-warm);font-size:clamp(0.95rem,1.35vw,1.15rem);padding:10px 16px;">${escapeHtml(noteTxt)}</div>` : ''}
          <div class="tv-preu-results">${cardsHtml}</div>
        `;
      }

      return `
        <section class="tv-board${boardTint}">
          <div style="display:flex;flex-direction:column;gap:8px;">
            <span class="result-badge ${res.success ? 'win' : 'fail'}" style="font-size:0.95rem;padding:6px 16px;">
              ${res.success ? 'RONDA SUPERADA! ✓' : 'QUIN QUADRE! A LA PRÒXIMA'}
            </span>
            <h2 class="tv-title">${escapeHtml(t(res.headline, 'ca'))}</h2>
            <p class="tv-subtitle">${escapeHtml(t(res.detail, 'ca'))}</p>
          </div>
          ${extra}
        </section>
      `;
    }

    if (v.phase === 'game_over') {
      const rank = v.rank;
      const wins = (v.history || []).filter((h) => h.success).length;
      const histHtml = v.history.map((h) => `
        <span class="player-chip" style="border-color:${h.success ? 'var(--pine)' : 'var(--vermilion)'};font-size:1rem;">
          R${h.round} ${escapeHtml(MODE_NAMES_CA[h.mode] || h.mode.toUpperCase())} ${h.success ? '✓' : '✕'}
        </span>
      `).join('');
      return `
        <section class="tv-board tv-board-accent">
          <div style="display:flex;flex-direction:column;gap:10px;">
            <div class="tv-kicker">${getSpriteSvg('senyera', { size: 24 })} FINAL DE LA PARTIDA</div>
            <h2 class="tv-title">${escapeHtml(t(rank.title, 'ca'))}</h2>
            <p class="tv-subtitle">${escapeHtml(t(rank.blurb, 'ca'))}</p>
          </div>
          <div class="tv-stats-row">
            <div class="tv-stat-box">
              <span class="field-label">RONDES SUPERADES</span>
              <strong style="color:var(--vermilion);">${wins} / ${v.history.length}</strong>
            </div>
            <div class="tv-stat-box">
              <span class="field-label">PROVES JUGADES</span>
              <strong style="color:var(--cobalt);">${v.history.length}</strong>
            </div>
          </div>
          <div class="roster-list">${histHtml}</div>
        </section>
      `;
    }

    const r = v.round;
    if (!r) return `<section class="tv-board"><h2 class="tv-title">Preparant ronda…</h2></section>`;

    // ---- PRE-TIMER BRIEFING SCREEN FOR TIMED GAMES (Coartada, Caga Tió & Passa la Bomba!) ----
    if (r.subPhase === 'briefing') {
      const meta = MODE_META[r.mode] || {};
      const steps = meta.briefingSteps || [];
      const boardTint = ['dites', 'bomba', 'qui_colla', 'preu_just'].includes(r.mode) ? ` tv-board-${r.mode}` : '';
      const durationSec = r.mode === 'coartada'
        ? Math.round((r.prepDurationMs || 65000) / 1000)
        : (r.mode === 'tio'
          ? Math.round((r.blitzDurationMs || 42000) / 1000)
          : (meta.durationSec || 36));
      const stepsHtml = steps.map((s, idx) => `
        <li class="briefing-step" style="font-size:clamp(1rem,1.45vw,1.25rem);padding:12px 16px;">
          <span class="briefing-num">${idx + 1}</span>
          <span>${escapeHtml(s)}</span>
        </li>
      `).join('');
      const coartadaCaseBox = r.mode === 'coartada' && r.kase ? `
        <div class="briefing-case-box" style="padding:14px 18px;">
          <span class="briefing-case-kicker" style="font-size:0.78rem;">QUÈ HA PASSAT?</span>
          <div class="briefing-case-headline" style="font-size:clamp(1.08rem,1.6vw,1.38rem);">${escapeHtml(t(r.kase.headline, 'ca'))}</div>
          <p class="briefing-case-brief" style="font-size:clamp(0.92rem,1.25vw,1.1rem);">${escapeHtml(t(r.kase.brief, 'ca'))}</p>
        </div>
      ` : '';
      const ackCount = r.briefingAckCount || 0;
      const neededCount = r.briefingNeededCount || Math.max(1, v.players.filter((p) => !p.isBot && p.connected).length);
      const cdSec = r.briefingStartsAt ? Math.max(0, Math.ceil((r.briefingStartsAt - Date.now()) / 1000)) : null;
      const briefingBannerText = cdSec !== null
        ? (cdSec > 0 ? `Comencem en ${cdSec}s… (100% salta l’espera!)` : 'Som-hi!')
        : `${ackCount}/${neededCount} llestos · 100% salta el compte enrere`;
      return `
        <section class="tv-board${boardTint}">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;">
            <div class="tv-kicker">${getSpriteSvg(meta.icon || r.mode, { size: 26 })} INSTRUCCIONS • ${escapeHtml(t(meta.title, 'ca')).toUpperCase()}</div>
            <span class="briefing-clock" style="font-size:1.3rem;padding:6px 14px;">${durationSec}s</span>
          </div>
          ${coartadaCaseBox}
          <ol class="briefing-steps">${stepsHtml}</ol>
          <div class="tv-clue-banner" id="tv-briefing-countdown" style="font-size:clamp(1.05rem,1.5vw,1.35rem);padding:14px 18px;">
            ${escapeHtml(briefingBannerText)}
          </div>
        </section>
      `;
    }

    const softTimerPill = r.softDeadlineAt
      ? `<span class="soft-timer-pill" data-soft-deadline="${r.softDeadlineAt}">⏱ ${Math.max(0, Math.ceil((r.softDeadlineAt - Date.now()) / 1000))}s</span>`
      : '';

    // ---- MODE 1: EL CAGANER AMAGAT (zero spoilers abans de card_reveal!) ----
    if (r.mode === 'caganer') {
      if (r.subPhase === 'clue') {
        const cgIds = Array.isArray(r.clueGiverIds) && r.clueGiverIds.length > 0 ? r.clueGiverIds : [r.clueGiverId];
        const submittedSet = new Set(r.submittedAuthorIds || []);
        const submitted = r.cluesSubmittedCount ?? submittedSet.size;
        const needed = r.cluesNeededCount ?? cgIds.length;
        const chipsHtml = cgIds.map((id) => {
          const p = v.players.find((pl) => pl.id === id);
          const done = submittedSet.has(id);
          return `<span class="player-chip ${done ? 'ready' : ''}" style="font-size:clamp(0.95rem,1.3vw,1.15rem);padding:8px 14px;">${getSpriteSvg(p?.avatar || 'gegant', { size: 20 })} ${escapeHtml(p?.name || 'Amic')} ${done ? '✓' : '…'}</span>`;
        }).join('');
        return `
          <section class="tv-board">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;">
              <div class="tv-kicker">${getSpriteSvg('caganer', { size: 24 })} EL CAGANER AMAGAT</div>
              <span class="briefing-clock" style="font-size:1.15rem;padding:5px 12px;">${submitted}/${needed}</span>
            </div>
            <h2 class="tv-title">Tothom escriu pista en paral·lel!</h2>
            <p class="tv-lead" style="margin:0;text-align:center;">Cada mòbil veu una diana secreta diferent. Quan acabin, les endevinarem una a una!</p>
            <div class="player-grid" style="justify-content:center;gap:10px;">${chipsHtml}</div>
          </section>
        `;
      }

      const clueGiver = v.players.find((p) => p.id === r.clueGiverId)?.name || 'El Caganer';
      const leftTxt = t(r.spectrum.left, 'ca');
      const rightTxt = t(r.spectrum.right, 'ca');
      const pins = Object.entries(r.guesses || {}).map(([pid, g]) => {
        const p = v.players.find((pl) => pl.id === pid);
        const av = AVATARS.find((a) => a.id === p?.avatar);
        return { name: p?.name || '?', value: g.value, color: av?.color || '#1957A6' };
      });
      const totalCards = r.totalCards || 1;
      const cardTag = totalCards > 1 ? ` · ${(r.cardIndex || 0) + 1}/${totalCards}` : '';
      const isReveal = r.subPhase === 'card_reveal';
      const cr = r.cardResult || {};
      const revealBadge = isReveal
        ? `<div class="gauge-readout-wrap"><span class="gauge-readout-pill">OBJ <strong>${r.secretTarget}</strong> · COLLA <strong>${cr.avg ?? 50}</strong> · ${cr.bullseye ? 'CLAVAT!' : (cr.success ? 'MOLT A PROP!' : `A ${cr.diff ?? 0} PUNTS`)}</span></div>`
        : '';
      return `
        <section class="tv-board">
          <div style="display:flex;flex-direction:column;gap:10px;">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;">
              <div class="tv-kicker">${getSpriteSvg('caganer', { size: 24 })} Pista: ${escapeHtml(clueGiver)}${cardTag}</div>
              ${isReveal ? `<span class="briefing-clock" style="font-size:1.1rem;padding:4px 12px;">${cr.bullseye ? 'CLAVAT!' : (cr.success ? 'MOLT A PROP!' : `A ${cr.diff ?? 0}`)}</span>` : softTimerPill}
            </div>
            <div class="tv-clue-banner">«${escapeHtml(r.clueText)}»</div>
          </div>
          ${renderPorroGaugeSvg({
            target: isReveal ? r.secretTarget : null,
            needle: isReveal ? (cr.avg ?? 50) : null,
            pins,
            uid: 'tvcag',
            wrapClass: 'tv-gauge-wrap',
            svgId: '',
            pinsLayerId: '',
            needleGroupId: '',
            pinRadius: 7,
            pinStrokeWidth: 2.2
          })}
          ${revealBadge}
          <div class="spectrum-plates tv-spectrum-plates">
            <div class="spectrum-plate spectrum-plate--left">
              <span class="spectrum-num">0</span>
              <span>${escapeHtml(leftTxt)}</span>
            </div>
            <div class="spectrum-plate spectrum-plate--right">
              <span>${escapeHtml(rightTxt)}</span>
              <span class="spectrum-num">100</span>
            </div>
          </div>
        </section>
      `;
    }

    // ---- MODE 2: LA COARTADA (zero detalls individuals!) ----
    if (r.mode === 'coartada') {
      if (r.subPhase === 'prep') {
        const totalMs = r.prepDurationMs || 65000;
        const remMs = Math.max(0, (r.prepEndsAt || Date.now()) - Date.now());
        const rem = Math.max(0, Math.ceil(remMs / 1000));
        return `
          <section class="tv-board tv-board-noir">
            <div style="display:flex;justify-content:space-between;align-items:center;">
              <div class="tv-kicker">${getSpriteSvg('coartada', { size: 24 })} LA COARTADA</div>
              <span class="tv-timer-big" id="tv-prep-sec">${rem}s</span>
            </div>
            <div class="timer-bar-bg" style="height:14px;"><div id="tv-prep-fill" class="timer-bar-fill" style="width:${Math.min(100, (remMs / totalMs) * 100)}%;"></div></div>
            <div class="tv-newspaper">
              <div class="newspaper-masthead" style="font-size:0.82rem;">
                <span>EL DIARI DEL CAOS • CATALUNYA</span>
                <span class="noir-stamp" style="font-size:0.74rem;">ÚLTIMA HORA</span>
              </div>
              <h2>${escapeHtml(t(r.kase.headline, 'ca'))}</h2>
              <p class="tv-subtitle">${escapeHtml(t(r.kase.brief, 'ca'))}</p>
            </div>
            <p class="tv-subtitle" style="text-align:center;color:var(--ink);">
              Cada mòbil rep 2 detalls diferents del cas: expliqueu-los en veu alta i quadreu UNA sola història!
            </p>
          </section>
        `;
      }
      const qObj = r.kase.currentQuestion;
      const letters = ['A', 'B', 'C', 'D'];
      const optsHtml = qObj.options.map((opt, idx) => `
        <div class="tv-option-card">
          <span class="opt-letter">${letters[idx]}</span>
          <span>${escapeHtml(t(opt, 'ca'))}</span>
        </div>
      `).join('');
      return `
        <section class="tv-board">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;">
            <div class="tv-kicker">${getSpriteSvg('coartada', { size: 24 })} INTERROGATORI ${r.qIndex + 1}/${r.kase.questionCount}</div>
            <div style="display:flex;align-items:center;gap:8px;">
              ${softTimerPill}
              <span class="tv-round-pill">${(r.answeredIds || []).length}/${v.players.length} HAN RESPOST</span>
            </div>
          </div>
          <h2 class="tv-title">${escapeHtml(t(qObj.q, 'ca'))}</h2>
          <div class="tv-options-grid">${optsHtml}</div>
        </section>
      `;
    }

    // ---- MODE 3: CAGA TIÓ! BLITZ ----
    if (r.mode === 'tio') {
      const totalMs = r.blitzDurationMs || 42000;
      const remMs = Math.max(0, (r.endsAt || Date.now()) - Date.now());
      const rem = Math.max(0, Math.ceil(remMs / 1000));
      const pipsHtml = Array.from({ length: r.targetScore }, (_, i) =>
        `<span class="tv-tio-pip ${i < r.completed ? 'filled' : ''}"></span>`
      ).join('');
      const pinyaActive = Boolean(r.pinyaEvent?.active);
      const pinyaCount = pinyaActive ? Object.keys(r.pinyaEvent.holders || {}).length : 0;
      return `
        <section class="tv-board">
          <div style="display:flex;justify-content:space-between;align-items:center;">
            <div class="tv-kicker">${getSpriteSvg('tio', { size: 26 })} CAGA TIÓ! BLITZ (${r.completed}/${r.targetScore})</div>
            <span class="tv-timer-big" id="tv-tio-sec">${rem}s</span>
          </div>
          <div class="tv-tio-pips" aria-hidden="true">${pipsHtml}</div>
          <div class="timer-bar-bg" style="height:14px;"><div id="tv-tio-fill" class="timer-bar-fill" style="width:${Math.min(100, (remMs / totalMs) * 100)}%;"></div></div>
          ${pinyaActive ? `
            <div class="tv-pinya-alert">
              <h2>AGUANTEU LA PINYA TOTS ALHORA!!</h2>
              <div style="font-size:1.3rem;font-weight:800;">${pinyaCount} / ${v.players.length} AGUANTANT</div>
            </div>
          ` : `
            <div class="tv-clue-banner" style="padding:24px;">
              Crideu les ordres dels mòbils ben fort i feu cagar el Tió!
            </div>
          `}
        </section>
      `;
    }

    // ---- MODE 4: VERITAT O RAUXA (zero hotSeatChoice!) ----
    if (r.mode === 'rauxa') {
      const hotPlayer = v.players.find((p) => p.id === r.hotSeatId);
      const hotAvatar = AVATARS.find((a) => a.id === hotPlayer?.avatar) || AVATARS[0];
      const letters = ['A', 'B', 'C', 'D'];
      const optsHtml = r.dilemma.options.map((opt, idx) => `
        <div class="tv-option-card">
          <span class="opt-letter">${letters[idx]}</span>
          <span>${escapeHtml(t(opt, 'ca'))}</span>
        </div>
      `).join('');
      const neededVotes = Math.max(0, v.players.length - 1);
      return `
        <section class="tv-board">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;">
            <div class="tv-hotseat-hero">
              <div class="tv-hotseat-avatar">${getSpriteSvg(hotAvatar.id, { size: 44 })}</div>
              <div>
                <div class="tv-kicker">${getSpriteSvg('rauxa', { size: 22 })} AL FOC: ${escapeHtml((hotPlayer?.name || 'AMIC').toUpperCase())}</div>
                <div class="tv-subtitle">
                  ${r.subPhase === 'hotseat'
                    ? 'Està triant en secret què faria DE VERITAT…'
                    : `Votació en marxa (${(r.predictedIds || []).length}/${neededVotes})!`}
                </div>
              </div>
            </div>
            ${softTimerPill}
          </div>
          <h2 class="tv-title">${escapeHtml(t(r.dilemma.prompt, 'ca'))}</h2>
          <div class="tv-options-grid">${optsHtml}</div>
        </section>
      `;
    }

    // ---- MODE 5: DITES I MOTS (zero answer, isReal, authorId!) ----
    if (r.mode === 'dites') {
      const kindLabel = r.kind === 'dita' ? 'DITA POPULAR' : 'MOT CURIÓS';
      const activeTotal = v.players.filter((p) => p.connected !== false).length || v.players.length;
      if (r.subPhase === 'write') {
        const submittedSet = new Set(r.submittedIds || []);
        const statusGrid = v.players.map((p) => {
          const done = submittedSet.has(p.id);
          return `
            <div class="tv-player-card ${done ? 'is-ready' : ''}">
              <div class="tv-player-avatar">${getSpriteSvg(p.avatar, { size: 28 })}</div>
              <div style="min-width:0;">
                <div class="tv-player-name">${escapeHtml(p.name)}</div>
                <div class="tv-player-role">${done ? 'ENVIADA ✓' : 'ESCRIVINT…'}</div>
              </div>
            </div>
          `;
        }).join('');
        return `
          <section class="tv-board tv-board-dites">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;">
              <div class="tv-kicker">${getSpriteSvg('dites', { size: 24 })} DITES I MOTS</div>
              <div style="display:flex;align-items:center;gap:8px;">
                ${softTimerPill}
                <span class="tv-round-pill">${submittedSet.size}/${activeTotal} ENVIADES</span>
              </div>
            </div>
            <div class="tv-dites-card">
              <span class="tv-dites-kind">${kindLabel}</span>
              ${(r.batchCount || 1) > 1 ? `<span class="batch-pill">${r.batchCount} grups en paral·lel</span>` : ''}
              <h2 class="tv-dites-prompt">${escapeHtml(t(r.prompt, 'ca'))}</h2>
            </div>
            <div style="display:flex;flex-direction:column;gap:10px;">
              <p class="tv-subtitle" style="text-align:center;color:var(--ink);">
                ${(r.batchCount || 1) > 1
                  ? 'Sou colla gran! Escriviu en paral·lel en 2 grups i després votareu una dita rere l’altra.'
                  : 'Inventeu una definició o final creïble al mòbil per despistar la colla!'}
              </p>
              <div class="tv-players-grid">${statusGrid}</div>
            </div>
          </section>
        `;
      }

      const votedCount = (r.votedIds || []).length;
      const letters = ['A', 'B', 'C', 'D', 'E', 'F', 'G'];
      const optsHtml = (r.options || []).map((opt, idx) => `
        <div class="tv-dites-option">
          <span class="opt-letter">${letters[idx] || '·'}</span>
          <span>${escapeHtml(opt.text)}</span>
        </div>
      `).join('');
      return `
        <section class="tv-board tv-board-dites">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;">
            <div class="tv-kicker">${getSpriteSvg('dites', { size: 24 })} TROBEU LA REAL!</div>
            <div style="display:flex;align-items:center;gap:8px;">
              ${(r.batchCount || 1) > 1 ? `<span class="batch-pill">Votació ${(r.batchIndex ?? 0) + 1}/${r.batchCount}</span>` : ''}
              ${softTimerPill}
              <span class="tv-round-pill">${votedCount}/${activeTotal} HAN VOTAT</span>
            </div>
          </div>
          <div class="tv-dites-card" style="padding:14px 20px;">
            <span class="tv-dites-kind">${kindLabel}</span>
            <h2 class="tv-dites-prompt" style="font-size:clamp(1.35rem,2.3vw,2rem);">${escapeHtml(t(r.prompt, 'ca'))}</h2>
          </div>
          <div class="tv-dites-options">${optsHtml}</div>
        </section>
      `;
    }

    // ---- MODE 6: PASSA LA BOMBA! (zero endsAt / exact countdown!) ----
    if (r.mode === 'bomba') {
      const fuseState = ['calm', 'warm', 'panic'].includes(r.fuseState) ? r.fuseState : 'calm';
      const fuseLabel = FUSE_LABELS_CA[fuseState] || 'Metxa encesa';
      const fusePillBg = fuseState === 'panic'
        ? 'var(--vermilion)'
        : (fuseState === 'warm' ? 'var(--saffron)' : 'var(--pine)');
      const fusePillFg = fuseState === 'warm' ? 'var(--ink)' : '#FFFFFF';
      const holder = v.players.find((p) => p.id === r.holderId);
      const holderAvatar = AVATARS.find((a) => a.id === holder?.avatar) || AVATARS[0];
      const examplesHtml = (r.prompt?.examples || [])
        .map((ex) => `<span class="tv-bomba-example">${escapeHtml(t(ex, 'ca'))}</span>`)
        .join('');
      return `
        <section class="tv-board tv-board-bomba">
          <div class="tv-bomba-arena">
            <div style="display:flex;flex-direction:column;gap:10px;">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;">
                <div class="tv-kicker">${getSpriteSvg('bomba', { size: 26 })} PASSA LA BOMBA!</div>
                <span class="tv-round-pill" style="background:${fusePillBg};color:${fusePillFg};">${escapeHtml(fuseLabel)}</span>
              </div>
              <div class="tv-bomba-fuse-track" role="status" aria-label="${escapeHtml(fuseLabel)}">
                <div class="tv-bomba-fuse-fill tv-bomba-fuse-${fuseState}"></div>
              </div>
            </div>

            <div class="tv-bomba-category">
              <span class="field-label">CATEGORIA</span>
              <h2>${escapeHtml(t(r.prompt?.category, 'ca'))}</h2>
              ${examplesHtml ? `<div class="tv-bomba-examples">${examplesHtml}</div>` : ''}
            </div>

            <div class="tv-bomba-holder ${fuseState === 'panic' ? 'is-panic' : ''}">
              <div class="tv-bomba-holder-left">
                <div class="tv-hotseat-avatar" style="width:78px;height:78px;">${getSpriteSvg(holderAvatar.id, { size: 50 })}</div>
                <div style="min-width:0;">
                  <div class="field-label" style="color:var(--vermilion);">SOSTÉ LA BOMBA</div>
                  <h2 class="tv-title" style="font-size:clamp(1.8rem,3.2vw,2.8rem);">${escapeHtml(holder?.name || 'La Colla')}</h2>
                  <div class="tv-subtitle">Digues una resposta en veu alta i passa-la!</div>
                </div>
              </div>
              <div class="tv-bomba-counter" aria-label="Passades fetes">${r.passCount ?? 0} / ${r.targetPasses ?? 0}</div>
            </div>
          </div>
        </section>
      `;
    }

    // ---- MODE 7: QUI DE LA COLLA…? (zero individual votes!) ----
    if (r.mode === 'qui_colla') {
      const votedSet = new Set(r.votedIds || []);
      const activeTotal = v.players.filter((p) => p.connected !== false).length || v.players.length;
      const cardsHtml = v.players.map((p) => {
        const done = votedSet.has(p.id);
        return `
          <div class="tv-qui-card" style="${done ? 'background:#C7F2DA;border-color:var(--pine);' : ''}">
            <div class="tv-qui-card-head">
              <div class="tv-player-avatar">${getSpriteSvg(p.avatar, { size: 28 })}</div>
              <div style="min-width:0;">
                <div class="tv-player-name">${escapeHtml(p.name)}</div>
                <div class="tv-player-role">${done ? 'HA VOTAT ✓' : 'PENSANT…'}</div>
              </div>
            </div>
          </div>
        `;
      }).join('');
      return `
        <section class="tv-board tv-board-qui_colla">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;">
            <div class="tv-kicker">${getSpriteSvg('qui_colla', { size: 24 })} QUI DE LA COLLA…?</div>
            <div style="display:flex;align-items:center;gap:8px;">
              ${softTimerPill}
              <span class="tv-round-pill">${votedSet.size}/${activeTotal} HAN VOTAT</span>
            </div>
          </div>
          <div class="tv-qui-prompt">${escapeHtml(t(r.prompt, 'ca'))}</div>
          <div class="tv-qui-grid">${cardsHtml}</div>
        </section>
      `;
    }

    // ---- MODE 8: EL PREU JUST (zero answer, note, or player guesses!) ----
    if (r.mode === 'preu_just') {
      const lockedSet = new Set(r.lockedIds || []);
      const activeTotal = v.players.filter((p) => p.connected !== false).length || v.players.length;
      const item = r.item || {};
      const unitTxt = item.unit ? ` ${escapeHtml(item.unit)}` : '';
      const minFmt = formatNumCa(item.min, item.step);
      const maxFmt = formatNumCa(item.max, item.step);
      const cardsHtml = v.players.map((p) => {
        const done = lockedSet.has(p.id);
        return `
          <div class="tv-qui-card" style="${done ? 'background:#C7F2DA;border-color:var(--pine);' : ''}">
            <div class="tv-qui-card-head">
              <div class="tv-player-avatar">${getSpriteSvg(p.avatar, { size: 28 })}</div>
              <div style="min-width:0;">
                <div class="tv-player-name">${escapeHtml(p.name)}</div>
                <div class="tv-player-role">${done ? 'BLOQUEJAT ✓' : 'AJUSTANT…'}</div>
              </div>
            </div>
          </div>
        `;
      }).join('');
      return `
        <section class="tv-board tv-board-preu_just">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;">
            <div class="tv-kicker">${getSpriteSvg('preu_just', { size: 24 })} EL PREU JUST</div>
            <div style="display:flex;align-items:center;gap:8px;">
              ${softTimerPill}
              <span class="tv-round-pill">${lockedSet.size}/${activeTotal} BLOQUEJATS</span>
            </div>
          </div>
          <div class="tv-preu-card">
            <h2 class="tv-preu-question">${escapeHtml(t(item.question, 'ca'))}</h2>
            <span class="tv-preu-range">${escapeHtml(minFmt)} – ${escapeHtml(maxFmt)}${unitTxt}</span>
          </div>
          <div class="tv-qui-grid">${cardsHtml}</div>
        </section>
      `;
    }

    return `<section class="tv-board"><h2 class="tv-title">En joc!</h2></section>`;
  }
}

window.laCollaTvApp = new LaCollaTvApp();
