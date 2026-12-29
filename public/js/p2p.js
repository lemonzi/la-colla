import { MqttBrokerConn, PUBLIC_MQTT_BROKERS } from './mqtt-relay.js';
import { lazyImport } from './resilience.js';
import { packSignal, unpackSignal } from './sdp-codec.js';

const loadPeerClass = () => lazyImport(
  () => import('../vendor/peerjs.js'),
  { key: 'vendor/peerjs', label: 'el mòdul P2P directe', retries: 1 }
).then((m) => m.Peer);

const ICE_CONFIG = {
  iceServers: [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
    { urls: 'stun:stun.cloudflare.com:3478' }
  ],
  iceCandidatePoolSize: 2
};

const ROOM_WORDS = ['FOC', 'RAUXA', 'TIO', 'PORRO', 'DRAC', 'CASTELL', 'VERMUT', 'BRASA'];
const PEER_PREFIX = 'lacolla-';

export function generateRoomCode() {
  const word = ROOM_WORDS[Math.floor(Math.random() * ROOM_WORDS.length)];
  const num = 10 + Math.floor(Math.random() * 89);
  const tag = Math.random().toString(36).slice(2, 6).toUpperCase();
  return `${word}${num}-${tag}`;
}

export function randomId(prefix = 'p') {
  const bytes = new Uint8Array(4);
  if (globalThis.crypto?.getRandomValues) {
    globalThis.crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < 4; i++) bytes[i] = Math.floor(Math.random() * 256);
  }
  return `${prefix}_${Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('')}`;
}

function roomCodeToSlug(roomCode) {
  return String(roomCode || '').trim().toLowerCase().replace(/[^a-z0-9-]/g, '');
}

function roomCodeToPeerId(roomCode) {
  return `${PEER_PREFIX}${roomCodeToSlug(roomCode)}`;
}

/**
 * Wait for ICE gathering properly for real phones:
 * Don't cut off immediately after the 2ms local `.local` host candidate — wait until either
 * `iceGatheringState === 'complete'`, OR 450ms after a STUN `srflx` candidate arrives, OR hardMaxMs.
 */
function waitForIceGathering(pc, graceAfterSrflxMs = 450, hardMaxMs = 3200) {
  return new Promise((resolve) => {
    if (pc.iceGatheringState === 'complete') {
      resolve();
      return;
    }
    let done = false;
    let srflxTimer = null;
    const finish = () => {
      if (done) return;
      done = true;
      clearTimeout(hardTimer);
      clearTimeout(srflxTimer);
      pc.removeEventListener('icegatheringstatechange', onState);
      pc.removeEventListener('icecandidate', onCand);
      resolve();
    };
    const onState = () => {
      if (pc.iceGatheringState === 'complete') finish();
    };
    const onCand = (ev) => {
      if (!ev.candidate) {
        finish();
        return;
      }
      const candStr = ev.candidate.candidate || '';
      if (candStr.includes('typ srflx') && !srflxTimer) {
        srflxTimer = setTimeout(finish, graceAfterSrflxMs);
      }
    };
    const hardTimer = setTimeout(finish, hardMaxMs);
    pc.addEventListener('icegatheringstatechange', onState);
    pc.addEventListener('icecandidate', onCand);
  });
}

/**
 * Unified P2P transport supporting:
 *  - 'peerjs': Hybrid 1-SCAN Instant QR (Direct WebRTC via PeerJS + automatic NAT-proof MQTT-WSS relay!)
 *  - 'webrtc': 100% Offline 2-way QR WebRTC DataChannel (fixed STUN wait, IPv6 raddr, zero duplicate peers)
 *  - 'broadcast': Zero-camera BroadcastChannel sync between tabs on the same browser
 *  - 'solo': Local single-device play with Catalan bots
 */
export class CollaNetwork {
  constructor(callbacks = {}) {
    this.callbacks = callbacks;
    this.mode = 'solo'; // 'solo' | 'peerjs' | 'webrtc' | 'broadcast'
    this.role = 'host'; // 'host' | 'guest' | 'tv'
    this.localId = randomId('p');
    this.roomCode = generateRoomCode();
    this.profile = { id: this.localId, name: 'Jordi', avatar: 'diable' };

    // Hybrid PeerJS + MQTT-WSS state
    this.peer = null;
    this.guestDataConn = null;
    this.mqttConns = [];
    this.activeGuestBrokerIdx = 0;
    this.helloRetryTimer = 0;
    this.backupBrokerTimer = 0;
    this.msgSeq = 0;
    this.seenMids = new Set();
    this.onVisibilityBound = null;

    // Offline 2-way WebRTC host/guest state
    this.pendingSlots = new Map();
    this.peers = new Map(); // peerId -> { pc, dc, conn, brokerIdx, profile, connected }
    this.tvPeers = new Map(); // tvPeerId -> { conn, brokerIdx, connected }
    this.hostConn = null; // { pc, dc }

    // BroadcastChannel demo transport
    this.bc = null;
  }

  emit(name, detail) {
    this.callbacks[name]?.(detail);
  }

  nextMid() {
    this.msgSeq += 1;
    return `${this.localId}_${this.msgSeq}`;
  }

  isDuplicateMid(mid) {
    if (!mid) return false;
    if (this.seenMids.has(mid)) return true;
    this.seenMids.add(mid);
    if (this.seenMids.size > 160) {
      const first = this.seenMids.values().next().value;
      this.seenMids.delete(first);
    }
    return false;
  }

  hasOpenMqtt() {
    return this.mqttConns.some((c) => c && c.connected);
  }

  getDebugStatus() {
    const mqttUp = this.mqttConns.filter((c) => c?.connected).length;
    const peerUp = Boolean(this.peer?.open);
    const dcUp = Boolean(this.guestDataConn?.open);
    return `v33 · relay:${mqttUp}/${this.mqttConns.length} · p2p:${dcUp ? 'dc' : (peerUp ? 'sig' : 'no')}`;
  }

  reset() {
    clearInterval(this.helloRetryTimer);
    clearTimeout(this.backupBrokerTimer);
    this.helloRetryTimer = 0;
    this.backupBrokerTimer = 0;

    if (this.onVisibilityBound && typeof document !== 'undefined') {
      document.removeEventListener('visibilitychange', this.onVisibilityBound);
      this.onVisibilityBound = null;
    }

    for (const c of this.mqttConns) {
      try { c?.close(); } catch {}
    }
    this.mqttConns = [];
    this.seenMids.clear();

    for (const slot of this.pendingSlots.values()) {
      try { slot.dc?.close(); } catch {}
      try { slot.pc?.close(); } catch {}
    }
    this.pendingSlots.clear();

    for (const peer of this.peers.values()) {
      try { peer.conn?.close(); } catch {}
      try { peer.dc?.close(); } catch {}
      try { peer.pc?.close(); } catch {}
    }
    this.peers.clear();

    for (const tv of this.tvPeers.values()) {
      try { tv.conn?.close(); } catch {}
    }
    this.tvPeers.clear();

    if (this.guestDataConn) {
      try { this.guestDataConn.close(); } catch {}
      this.guestDataConn = null;
    }

    if (this.peer) {
      try { this.peer.destroy(); } catch {}
      this.peer = null;
    }

    if (this.hostConn) {
      try { this.hostConn.dc?.close(); } catch {}
      try { this.hostConn.pc?.close(); } catch {}
      this.hostConn = null;
    }

    if (this.bc) {
      try { this.bc.close(); } catch {}
      this.bc = null;
    }
  }

  startSolo(profile) {
    this.reset();
    this.mode = 'solo';
    this.role = 'host';
    this.roomCode = generateRoomCode();
    this.profile = { ...profile, id: this.localId };
    return { roomCode: this.roomCode, localId: this.localId };
  }

  // =========================================================================
  // 1-SCAN INSTANT QR HYBRID (Direct WebRTC PeerJS + NAT-proof MQTT-WSS Relay)
  // =========================================================================

  startPeerHost(profile, { roomCode = null, localId = null } = {}) {
    this.reset();
    this.mode = 'peerjs';
    this.role = 'host';
    if (localId) this.localId = String(localId);
    this.roomCode = roomCode ? String(roomCode).trim().toUpperCase() : generateRoomCode();
    this.profile = { ...(profile || { name: 'TV', avatar: 'diable' }), id: this.localId };
    const slug = roomCodeToSlug(this.roomCode);
    const peerId = roomCodeToPeerId(this.roomCode);
    const toHostTopic = `lacolla/v1/${slug}/to-host`;
    const allTopic = `lacolla/v1/${slug}/all`;

    return new Promise((resolve, reject) => {
      let settled = false;
      const succeed = () => {
        if (!settled) {
          settled = true;
          clearTimeout(timeout);
          resolve({ roomCode: this.roomCode, localId: this.localId });
        }
      };

      const timeout = setTimeout(() => {
        if (!settled) {
          settled = true;
          reject(new Error('No s’ha pogut obrir la sala ràpida (sense internet?). Prova el Mode QR offline.'));
        }
      }, 8000);

      // 1) NAT-proof Serverless MQTT-WSS brokers (primary + failover simultaneously on Host!)
      PUBLIC_MQTT_BROKERS.forEach((brokerUrl, brokerIdx) => {
        const mc = new MqttBrokerConn(brokerUrl, {
          topics: [toHostTopic, allTopic],
          onOpen: () => succeed(),
          onMessage: (topic, payload) => {
            const env = safeJsonParse(payload);
            if (!env || !env.msg) return;
            if (this.isDuplicateMid(env._mid)) return;
            if (topic === allTopic) {
              if (String(env.from || '') === this.localId) return;
              this.emit('onRoomBroadcast', { from: String(env.from || ''), msg: env.msg });
              return;
            }
            if (!env.from) return;

            const senderId = String(env.from);
            const msg = env.msg;
            if (env.isTv || msg.kind === 'TV_HELLO') {
              const isNew = !this.tvPeers.has(senderId);
              const existingTv = this.tvPeers.get(senderId) || { conn: null, connected: true, brokerIdx };
              existingTv.brokerIdx = brokerIdx;
              existingTv.connected = true;
              this.tvPeers.set(senderId, existingTv);
              if (isNew) {
                this.emit('onTvConnected', { peerId: senderId });
              }
              this.emit('onMessage', { from: senderId, msg });
              return;
            }

            let entry = this.peers.get(senderId);
            if (!entry) {
              entry = {
                conn: null,
                pc: null,
                dc: null,
                brokerIdx,
                connected: true,
                profile: msg.profile ? { ...msg.profile, id: senderId } : { id: senderId, name: 'Amic', avatar: 'gegant' }
              };
              this.peers.set(senderId, entry);
              this.emit('onPeerConnected', { peerId: senderId, profile: entry.profile });
            } else {
              entry.brokerIdx = brokerIdx;
              entry.connected = true;
              if (msg.kind === 'HELLO' && msg.profile) {
                entry.profile = { ...msg.profile, id: senderId };
                this.emit('onPeerRenamed', { oldId: senderId, peerId: senderId, profile: entry.profile });
              }
            }
            this.emit('onMessage', { from: senderId, msg });
          }
        });
        this.mqttConns[brokerIdx] = mc;
        mc.connect();
      });

      // 2) Direct WebRTC DataChannel via lazy-loaded PeerJS (non-blocking — MQTT carries traffic immediately!)
      const activeRoom = this.roomCode;
      loadPeerClass().then((Peer) => {
        if (this.roomCode !== activeRoom || this.role !== 'host' || this.mode !== 'peerjs') return;
        try {
        const peer = new Peer(peerId, {
          debug: 0,
          config: ICE_CONFIG
        });
        this.peer = peer;

        peer.on('open', () => succeed());

        peer.on('disconnected', () => {
          if (this.peer === peer && !peer.destroyed) {
            setTimeout(() => {
              if (this.peer === peer && !peer.destroyed) {
                try { peer.reconnect(); } catch {}
              }
            }, 1200);
          }
        });

        peer.on('connection', (conn) => {
          const isTv = Boolean(conn.metadata?.isTv);
          let currentPeerId = conn.metadata?.clientId || conn.peer || randomId(isTv ? 'tv' : 'peer');

          if (isTv) {
            const isNew = !this.tvPeers.has(currentPeerId);
            const tvEntry = this.tvPeers.get(currentPeerId) || { conn, brokerIdx: null, connected: false };
            tvEntry.conn = conn;
            conn.on('open', () => {
              tvEntry.connected = true;
              this.tvPeers.set(currentPeerId, tvEntry);
              if (isNew) this.emit('onTvConnected', { peerId: currentPeerId });
            });
            conn.on('data', (data) => {
              const raw = typeof data === 'string' ? safeJsonParse(data) : data;
              if (!raw) return;
              if (this.isDuplicateMid(raw._mid)) return;
              const msg = raw.msg || raw;
              this.emit('onMessage', { from: currentPeerId, msg });
            });
            conn.on('close', () => {
              const cur = this.tvPeers.get(currentPeerId);
              if (cur && cur.brokerIdx == null) {
                this.tvPeers.delete(currentPeerId);
                this.emit('onTvDisconnected', { peerId: currentPeerId });
              } else if (cur) {
                cur.conn = null;
              }
            });
            return;
          }

          const existingPeer = this.peers.get(currentPeerId);
          const entry = existingPeer || {
            conn,
            pc: null,
            dc: null,
            brokerIdx: null,
            connected: false,
            profile: conn.metadata?.profile
              ? { ...conn.metadata.profile, id: currentPeerId }
              : { id: currentPeerId, name: 'Amic', avatar: 'gegant' }
          };
          entry.conn = conn;

          conn.on('open', () => {
            const wasConnected = Boolean(existingPeer?.connected);
            entry.connected = true;
            this.peers.set(currentPeerId, entry);
            if (!wasConnected) {
              this.emit('onPeerConnected', { peerId: currentPeerId, profile: entry.profile });
            }
          });

          conn.on('data', (data) => {
            const raw = typeof data === 'string' ? safeJsonParse(data) : data;
            if (!raw) return;
            if (this.isDuplicateMid(raw._mid)) return;
            const msg = raw.msg || raw;
            if (msg.kind === 'HELLO' && msg.profile) {
              const oldId = currentPeerId;
              const realId = msg.profile.id || oldId;
              const existingReal = this.peers.get(realId);
              if (existingReal && realId !== oldId) {
                existingReal.conn = conn;
                existingReal.connected = true;
                existingReal.profile = { ...msg.profile, id: realId };
                this.peers.delete(oldId);
                currentPeerId = realId;
                this.emit('onPeerRenamed', { oldId, peerId: realId, profile: existingReal.profile });
                this.emit('onMessage', { from: realId, msg });
                return;
              }
              entry.profile = { ...msg.profile, id: realId };
              if (realId !== oldId) {
                this.peers.delete(oldId);
                this.peers.set(realId, entry);
                currentPeerId = realId;
              }
              this.emit('onPeerRenamed', { oldId, peerId: realId, profile: entry.profile });
            }
            this.emit('onMessage', { from: currentPeerId, msg });
          });

          conn.on('close', () => {
            const lost = this.peers.get(currentPeerId);
            if (lost && lost.brokerIdx == null) {
              this.peers.delete(currentPeerId);
              this.emit('onPeerDisconnected', { peerId: currentPeerId, profile: lost.profile });
            } else if (lost) {
              lost.conn = null;
            }
          });
        });

        peer.on('error', () => {
          // Silent — MQTT-WSS relay keeps the room alive even if 0.peerjs.com hiccups!
        });
        } catch {}
      }).catch(() => {});
    });
  }

  joinPeerRoom(roomCode, profile, { isTv = false, localId = null } = {}) {
    this.reset();
    this.mode = 'peerjs';
    this.role = isTv ? 'tv' : 'guest';
    if (localId) this.localId = String(localId);
    this.roomCode = String(roomCode || '').trim().toUpperCase();
    this.profile = { ...(profile || { name: 'TV', avatar: 'diable' }), id: this.localId };
    const slug = roomCodeToSlug(this.roomCode);
    const hostPeerId = roomCodeToPeerId(this.roomCode);
    const toHostTopic = `lacolla/v1/${slug}/to-host`;
    const inboxTopic = isTv ? `lacolla/v1/${slug}/tv` : `lacolla/v1/${slug}/to/${this.localId}`;
    const allTopic = `lacolla/v1/${slug}/all`;

    return new Promise((resolve, reject) => {
      let settled = false;
      let hostReplied = false;

      const markConnected = () => {
        hostReplied = true;
        clearInterval(this.helloRetryTimer);
        clearTimeout(this.backupBrokerTimer);
        this.helloRetryTimer = 0;
        this.backupBrokerTimer = 0;
        if (!settled) {
          settled = true;
          clearTimeout(timeout);
          resolve({ roomCode: this.roomCode });
          this.emit('onGuestConnected', { roomCode: this.roomCode, hostName: this.roomCode });
        }
      };

      const sendMqttHello = (brokerIdx) => {
        const mc = this.mqttConns[brokerIdx];
        if (!mc || !mc.connected) return;
        const msg = isTv ? { kind: 'TV_HELLO' } : { kind: 'HELLO', profile: this.profile };
        mc.publish(toHostTopic, {
          from: this.localId,
          isTv,
          _mid: this.nextMid(),
          msg
        });
      };

      const timeout = setTimeout(() => {
        if (!settled) {
          settled = true;
          clearInterval(this.helloRetryTimer);
          clearTimeout(this.backupBrokerTimer);
          this.helloRetryTimer = 0;
          this.backupBrokerTimer = 0;
          reject(new Error(`Temps esgotat connectant a ${this.roomCode} (${this.getDebugStatus()}). Comprova que els dos dispositius tinguin la v33 i la sala oberta!`));
        }
      }, 14000);

      const startBroker = (brokerIdx) => {
        if (this.mqttConns[brokerIdx]) return;
        const mc = new MqttBrokerConn(PUBLIC_MQTT_BROKERS[brokerIdx], {
          topics: [inboxTopic, allTopic],
          onOpen: () => {
            sendMqttHello(brokerIdx);
          },
          onMessage: (topic, payload) => {
            const env = safeJsonParse(payload);
            if (!env || !env.msg) return;
            if (this.isDuplicateMid(env._mid)) return;
            this.activeGuestBrokerIdx = brokerIdx;
            if (topic === allTopic) {
              if (String(env.from || '') === this.localId) return;
              this.emit('onRoomBroadcast', { from: String(env.from || ''), msg: env.msg });
              return;
            }
            markConnected();
            this.emit('onMessage', { from: 'host', msg: env.msg });
          }
        });
        this.mqttConns[brokerIdx] = mc;
        mc.connect();
      };

      // 1) Start primary MQTT-WSS broker immediately (bypasses 4G/5G CGNAT & router NAT!)
      startBroker(0);

      // Retry HELLO every 1.4s until Host answers with STATE_VIEW / TV_VIEW
      this.helloRetryTimer = setInterval(() => {
        if (hostReplied) {
          clearInterval(this.helloRetryTimer);
          this.helloRetryTimer = 0;
          return;
        }
        this.mqttConns.forEach((mc, idx) => {
          if (mc?.connected) sendMqttHello(idx);
        });
      }, 1400);

      // If primary broker hasn't received a reply in 2.4s, also open backup broker!
      this.backupBrokerTimer = setTimeout(() => {
        if (!hostReplied && PUBLIC_MQTT_BROKERS.length > 1) {
          startBroker(1);
        }
      }, 2400);

      // Auto-resync if mobile phone wakes up from sleep
      if (typeof document !== 'undefined') {
        this.onVisibilityBound = () => {
          if (document.visibilityState === 'visible') {
            this.mqttConns.forEach((mc, idx) => {
              if (mc?.connected) sendMqttHello(idx);
            });
          }
        };
        document.addEventListener('visibilitychange', this.onVisibilityBound);
      }

      // 2) Try direct WebRTC DataChannel via lazy-loaded PeerJS in parallel (silent upgrade when NAT allows!)
      const activeRoom = this.roomCode;
      loadPeerClass().then((Peer) => {
        if (this.roomCode !== activeRoom || this.role !== 'guest' || this.mode !== 'peerjs') return;
        try {
        const peer = new Peer(undefined, {
          debug: 0,
          config: ICE_CONFIG
        });
        this.peer = peer;

        peer.on('open', () => {
          const conn = peer.connect(hostPeerId, {
            reliable: true,
            serialization: 'json',
            metadata: { isTv, clientId: this.localId, profile: isTv ? null : this.profile }
          });
          this.guestDataConn = conn;

          conn.on('open', () => {
            markConnected();
            const msg = isTv ? { kind: 'TV_HELLO' } : { kind: 'HELLO', profile: this.profile };
            try { conn.send({ _mid: this.nextMid(), msg }); } catch {}
          });

          conn.on('data', (data) => {
            const raw = typeof data === 'string' ? safeJsonParse(data) : data;
            if (!raw) return;
            if (this.isDuplicateMid(raw._mid)) return;
            const msg = raw.msg || raw;
            markConnected();
            this.emit('onMessage', { from: 'host', msg });
          });

          conn.on('close', () => {
            this.guestDataConn = null;
            if (!this.hasOpenMqtt()) {
              this.emit('onHostDisconnected', {});
            }
          });
        });

        peer.on('error', () => {
          // Silent — MQTT-WSS handles NAT/CGNAT transparently!
        });
        } catch {}
      }).catch(() => {});
    });
  }

  broadcastToTvs(msg) {
    const mid = this.nextMid();
    const slug = roomCodeToSlug(this.roomCode);
    const tvTopic = `lacolla/v1/${slug}/tv`;
    const mqttBrokersUsed = new Set();

    for (const tv of this.tvPeers.values()) {
      if (tv.conn?.open) {
        try { tv.conn.send({ _mid: mid, msg }); } catch {}
      }
      if (tv.brokerIdx != null) {
        mqttBrokersUsed.add(tv.brokerIdx);
      }
    }

    // Publish to every broker where a TV connected
    for (const bIdx of mqttBrokersUsed) {
      const mc = this.mqttConns[bIdx];
      if (mc?.connected) {
        mc.publish(tvTopic, { from: 'host', _mid: mid, msg });
      }
    }
  }

  // =========================================================================
  // 100% OFFLINE 2-WAY QR WEBRTC (Fixed STUN wait, IPv6, ICE status & dedup!)
  // =========================================================================

  startWebRtcHost(profile) {
    this.reset();
    this.mode = 'webrtc';
    this.role = 'host';
    this.roomCode = generateRoomCode();
    this.profile = { ...profile, id: this.localId };
    return { roomCode: this.roomCode, localId: this.localId };
  }

  async createInviteSlot() {
    if (this.mode !== 'webrtc' || this.role !== 'host') {
      throw new Error('Només el Cap de Colla pot generar invitacions QR.');
    }
    const slotId = randomId('slot');
    const pc = new RTCPeerConnection(ICE_CONFIG);
    const dc = pc.createDataChannel('la-colla', { ordered: true });

    const offer = await pc.createOffer();
    await pc.setLocalDescription(offer);
    await waitForIceGathering(pc);

    const offerCode = packSignal({
      type: 'offer',
      sdp: pc.localDescription.sdp,
      roomCode: this.roomCode,
      name: this.profile.name,
      avatar: this.profile.avatar
    });

    const slot = { slotId, pc, dc, offerCode, peerId: null, resolved: false };
    this.pendingSlots.set(slotId, slot);

    dc.onopen = () => {
      slot.resolved = true;
      this.pendingSlots.delete(slotId);
      const tempId = slot.peerId || randomId('peer');
      slot.peerId = tempId;
      const entry = {
        pc,
        dc,
        conn: null,
        connected: true,
        profile: { id: tempId, name: slot.guestName || 'Convidat', avatar: slot.guestAvatar || 'caganer' }
      };
      this.peers.set(tempId, entry);
      this.emit('onPeerConnected', { peerId: tempId, profile: entry.profile, slotId });
    };

    dc.onmessage = (ev) => {
      this.handleHostWebRtcMessage(slot, ev.data);
    };

    dc.onclose = () => {
      if (slot.peerId && this.peers.has(slot.peerId)) {
        const lost = this.peers.get(slot.peerId);
        this.peers.delete(slot.peerId);
        this.emit('onPeerDisconnected', { peerId: slot.peerId, profile: lost.profile });
      }
    };

    pc.oniceconnectionstatechange = () => {
      const st = pc.iceConnectionState;
      this.emit('onIceStatus', { state: st, guestName: slot.guestName || '' });
      if (st === 'failed' || st === 'closed') {
        if (slot.peerId && this.peers.has(slot.peerId)) {
          const lost = this.peers.get(slot.peerId);
          this.peers.delete(slot.peerId);
          this.emit('onPeerDisconnected', { peerId: slot.peerId, profile: lost.profile });
        }
      }
    };

    return { slotId, offerCode };
  }

  async acceptGuestAnswer(slotId, answerCode) {
    const slot = this.pendingSlots.get(slotId);
    if (!slot) throw new Error('La invitació ha caducat — genera un nou QR d’invitació.');
    const unpacked = unpackSignal(answerCode);
    if (unpacked.type !== 'answer') {
      throw new Error('Això és un QR d’invitació, no el QR de resposta del teu amic!');
    }
    slot.guestName = unpacked.name;
    slot.guestAvatar = unpacked.avatar;
    await slot.pc.setRemoteDescription({ type: 'answer', sdp: unpacked.sdp });
    return { guestName: unpacked.name, guestAvatar: unpacked.avatar };
  }

  async joinWithOfferCode(offerCode, profile) {
    this.reset();
    const unpacked = unpackSignal(offerCode);
    if (unpacked.type !== 'offer') {
      throw new Error('Això és un QR de resposta — escaneja primer el QR d’invitació del Cap de Colla!');
    }

    this.mode = 'webrtc';
    this.role = 'guest';
    this.roomCode = unpacked.roomCode || 'COLLA';
    this.profile = { ...profile, id: this.localId };

    const pc = new RTCPeerConnection(ICE_CONFIG);
    this.hostConn = { pc, dc: null };

    pc.ondatachannel = (ev) => {
      const dc = ev.channel;
      this.hostConn.dc = dc;
      dc.onopen = () => {
        this.sendToHost({
          kind: 'HELLO',
          profile: this.profile
        });
        this.emit('onGuestConnected', {
          roomCode: this.roomCode,
          hostName: unpacked.name,
          hostAvatar: unpacked.avatar
        });
      };
      dc.onmessage = (msgEv) => {
        const msg = safeJsonParse(msgEv.data);
        if (msg) this.emit('onMessage', { from: 'host', msg });
      };
      dc.onclose = () => {
        this.emit('onHostDisconnected', {});
      };
    };

    pc.oniceconnectionstatechange = () => {
      if (pc.iceConnectionState === 'failed') {
        this.emit('onHostDisconnected', { reason: 'Connexió ICE fallida' });
      }
    };

    await pc.setRemoteDescription({ type: 'offer', sdp: unpacked.sdp });
    const answer = await pc.createAnswer();
    await pc.setLocalDescription(answer);
    await waitForIceGathering(pc);

    const answerCode = packSignal({
      type: 'answer',
      sdp: pc.localDescription.sdp,
      roomCode: this.roomCode,
      name: this.profile.name,
      avatar: this.profile.avatar
    });

    return {
      answerCode,
      roomCode: this.roomCode,
      hostName: unpacked.name,
      hostAvatar: unpacked.avatar
    };
  }

  handleHostWebRtcMessage(slot, rawData) {
    const msg = safeJsonParse(rawData);
    if (!msg) return;
    let peerId = slot.peerId;
    if (msg.kind === 'HELLO' && msg.profile) {
      const existing = this.peers.get(peerId);
      if (existing) {
        const oldId = peerId;
        const realId = msg.profile.id || peerId;
        existing.profile = { ...msg.profile, id: realId };
        if (realId !== oldId) {
          this.peers.delete(oldId);
          this.peers.set(realId, existing);
          slot.peerId = realId;
          peerId = realId;
        }
        this.emit('onPeerRenamed', { oldId, peerId: realId, profile: existing.profile });
      }
    }
    this.emit('onMessage', { from: peerId, msg });
  }

  // =========================================================================
  // 2-TAB SAME-BROWSER DEMO (BroadcastChannel)
  // =========================================================================

  startBroadcastTab(role, roomCode, profile) {
    this.reset();
    this.mode = 'broadcast';
    this.role = role;
    this.roomCode = (roomCode || generateRoomCode()).toUpperCase();
    this.profile = { ...profile, id: this.localId };

    const channelName = `la-colla-room:${this.roomCode}`;
    this.bc = new BroadcastChannel(channelName);
    this.bc.onmessage = (ev) => {
      const packet = ev.data;
      if (!packet || packet.senderId === this.localId) return;
      if (this.role === 'host') {
        if (packet.msg?.kind === 'HELLO') {
          const peerId = packet.senderId;
          this.peers.set(peerId, {
            pc: null,
            dc: null,
            conn: null,
            connected: true,
            profile: packet.msg.profile
          });
          this.emit('onPeerConnected', { peerId, profile: packet.msg.profile });
          this.emit('onMessage', { from: peerId, msg: packet.msg });
          return;
        }
        if (packet.to && packet.to !== 'host') return;
        this.emit('onMessage', { from: packet.senderId, msg: packet.msg });
      } else {
        if (packet.to && packet.to !== this.localId && packet.to !== 'all') return;
        if (packet.senderRole === 'host') {
          this.emit('onMessage', { from: 'host', msg: packet.msg });
        }
      }
    };

    if (role === 'guest') {
      this.bc.postMessage({
        senderId: this.localId,
        senderRole: 'guest',
        to: 'host',
        msg: { kind: 'HELLO', profile: this.profile }
      });
      this.emit('onGuestConnected', { roomCode: this.roomCode, hostName: 'Cap de Colla' });
    }
    return { roomCode: this.roomCode, localId: this.localId };
  }

  // =========================================================================
  // UNIFIED SEND HELPERS (Direct WebRTC first -> seamless MQTT-WSS fallback!)
  // =========================================================================

  publishToRoomAll(msg) {
    if (this.mode !== 'peerjs' || !this.roomCode) return;
    const mid = this.nextMid();
    const slug = roomCodeToSlug(this.roomCode);
    const topic = `lacolla/v1/${slug}/all`;
    for (const mc of this.mqttConns) {
      if (mc?.connected) {
        try {
          mc.publish(topic, { from: this.localId, _mid: mid, msg });
        } catch {}
      }
    }
  }

  promoteGuestToHost(roomCode, localId, profile) {
    this.reset();
    this.mode = 'peerjs';
    this.role = 'host';
    if (localId) this.localId = String(localId);
    this.roomCode = String(roomCode || '').trim().toUpperCase();
    this.profile = { ...(profile || { name: 'Amic', avatar: 'gegant' }), id: this.localId };
    const slug = roomCodeToSlug(this.roomCode);
    const peerId = roomCodeToPeerId(this.roomCode);
    const toHostTopic = `lacolla/v1/${slug}/to-host`;
    const allTopic = `lacolla/v1/${slug}/all`;

    return new Promise((resolve) => {
      let settled = false;
      const done = () => {
        if (!settled) {
          settled = true;
          resolve({ roomCode: this.roomCode, localId: this.localId });
        }
      };
      setTimeout(done, 1800);

      PUBLIC_MQTT_BROKERS.forEach((brokerUrl, brokerIdx) => {
        const mc = new MqttBrokerConn(brokerUrl, {
          topics: [toHostTopic, allTopic],
          onOpen: () => done(),
          onMessage: (topic, payload) => {
            const env = safeJsonParse(payload);
            if (!env || !env.msg) return;
            if (this.isDuplicateMid(env._mid)) return;
            if (topic === allTopic) {
              if (String(env.from || '') === this.localId) return;
              this.emit('onRoomBroadcast', { from: String(env.from || ''), msg: env.msg });
              return;
            }
            if (!env.from) return;
            const senderId = String(env.from);
            const msg = env.msg;
            if (env.isTv || msg.kind === 'TV_HELLO') {
              const isNew = !this.tvPeers.has(senderId);
              const existingTv = this.tvPeers.get(senderId) || { conn: null, connected: true, brokerIdx };
              existingTv.brokerIdx = brokerIdx;
              existingTv.connected = true;
              this.tvPeers.set(senderId, existingTv);
              if (isNew) this.emit('onTvConnected', { peerId: senderId });
              this.emit('onMessage', { from: senderId, msg });
              return;
            }
            let entry = this.peers.get(senderId);
            if (!entry) {
              entry = {
                conn: null, pc: null, dc: null, brokerIdx, connected: true,
                profile: msg.profile ? { ...msg.profile, id: senderId } : { id: senderId, name: 'Amic', avatar: 'gegant' }
              };
              this.peers.set(senderId, entry);
              this.emit('onPeerConnected', { peerId: senderId, profile: entry.profile });
            } else {
              entry.brokerIdx = brokerIdx;
              entry.connected = true;
              if (msg.kind === 'HELLO' && msg.profile) {
                entry.profile = { ...msg.profile, id: senderId };
                this.emit('onPeerRenamed', { oldId: senderId, peerId: senderId, profile: entry.profile });
              }
            }
            this.emit('onMessage', { from: senderId, msg });
          }
        });
        this.mqttConns[brokerIdx] = mc;
        mc.connect();
      });

      // Best-effort lazy-loaded PeerJS host ID takeover (non-blocking — MQTT carries failover instantly)
      const activeRoom = this.roomCode;
      loadPeerClass().then((Peer) => {
        if (this.roomCode !== activeRoom || this.role !== 'host' || this.mode !== 'peerjs') return;
        try {
        const peer = new Peer(peerId, { debug: 0, config: ICE_CONFIG });
        this.peer = peer;
        peer.on('error', () => {});
        peer.on('connection', (conn) => {
          const isTv = Boolean(conn.metadata?.isTv);
          let currentPeerId = conn.metadata?.clientId || conn.peer || randomId(isTv ? 'tv' : 'peer');
          if (isTv) {
            const tvEntry = this.tvPeers.get(currentPeerId) || { conn, brokerIdx: null, connected: true };
            tvEntry.conn = conn;
            conn.on('open', () => {
              tvEntry.connected = true;
              this.tvPeers.set(currentPeerId, tvEntry);
              this.emit('onTvConnected', { peerId: currentPeerId });
            });
            conn.on('data', (data) => {
              const raw = typeof data === 'string' ? safeJsonParse(data) : data;
              if (!raw || this.isDuplicateMid(raw._mid)) return;
              this.emit('onMessage', { from: currentPeerId, msg: raw.msg || raw });
            });
            return;
          }
          const entry = this.peers.get(currentPeerId) || {
            conn, pc: null, dc: null, brokerIdx: null, connected: false,
            profile: conn.metadata?.profile ? { ...conn.metadata.profile, id: currentPeerId } : { id: currentPeerId, name: 'Amic', avatar: 'gegant' }
          };
          entry.conn = conn;
          conn.on('open', () => {
            entry.connected = true;
            this.peers.set(currentPeerId, entry);
            this.emit('onPeerConnected', { peerId: currentPeerId, profile: entry.profile });
          });
          conn.on('data', (data) => {
            const raw = typeof data === 'string' ? safeJsonParse(data) : data;
            if (!raw || this.isDuplicateMid(raw._mid)) return;
            const msg = raw.msg || raw;
            if (msg.kind === 'HELLO' && msg.profile) {
              const oldId = currentPeerId;
              const realId = msg.profile.id || oldId;
              entry.profile = { ...msg.profile, id: realId };
              if (realId !== oldId) this.peers.delete(oldId);
              this.peers.set(realId, entry);
              currentPeerId = realId;
              this.emit('onPeerRenamed', { oldId, peerId: realId, profile: entry.profile });
            }
            this.emit('onMessage', { from: currentPeerId, msg });
          });
        });
        } catch {}
      }).catch(() => {});
    });
  }

  sendToPeer(peerId, msg) {
    if (this.mode === 'broadcast' && this.bc) {
      this.bc.postMessage({ senderId: this.localId, senderRole: this.role, to: peerId, msg });
      return;
    }
    const mid = this.nextMid();
    const peer = this.peers.get(peerId);
    if (peer?.conn && peer.conn.open) {
      try { peer.conn.send({ _mid: mid, msg }); return; } catch {}
    }
    if (peer?.dc && peer.dc.readyState === 'open') {
      peer.dc.send(JSON.stringify(msg));
      return;
    }
    if (this.mode === 'peerjs' && this.roomCode) {
      const mc = (peer?.brokerIdx != null ? this.mqttConns[peer.brokerIdx] : null)
        || this.mqttConns.find((c) => c?.connected);
      if (mc?.connected) {
        const slug = roomCodeToSlug(this.roomCode);
        mc.publish(`lacolla/v1/${slug}/to/${peerId}`, { from: 'host', _mid: mid, msg });
      }
    }
  }

  broadcastFromHost(msg) {
    if (this.mode === 'broadcast' && this.bc) {
      this.bc.postMessage({ senderId: this.localId, senderRole: 'host', to: 'all', msg });
      return;
    }
    for (const peerId of this.peers.keys()) {
      this.sendToPeer(peerId, msg);
    }
  }

  sendToHost(msg) {
    if (this.role === 'host') {
      this.emit('onMessage', { from: this.localId, msg });
      return;
    }
    if (this.mode === 'broadcast' && this.bc) {
      this.bc.postMessage({ senderId: this.localId, senderRole: 'guest', to: 'host', msg });
      return;
    }
    const mid = this.nextMid();
    if (this.guestDataConn && this.guestDataConn.open) {
      try { this.guestDataConn.send({ _mid: mid, msg }); return; } catch {}
    }
    if (this.hostConn?.dc && this.hostConn.dc.readyState === 'open') {
      this.hostConn.dc.send(JSON.stringify(msg));
      return;
    }
    const mc = this.mqttConns[this.activeGuestBrokerIdx] || this.mqttConns.find((c) => c?.connected);
    if (mc) {
      const slug = roomCodeToSlug(this.roomCode);
      mc.publish(`lacolla/v1/${slug}/to-host`, {
        from: this.localId,
        isTv: this.role === 'tv',
        _mid: mid,
        msg
      });
    }
  }

  updateProfile(profile) {
    this.profile = { ...this.profile, ...profile, id: this.localId };
    if (this.role === 'guest') {
      const open = (this.guestDataConn && this.guestDataConn.open) ||
        (this.hostConn?.dc && this.hostConn.dc.readyState === 'open') ||
        this.hasOpenMqtt();
      if (open) {
        this.sendToHost({ kind: 'HELLO', profile: this.profile });
      }
    }
  }

  getConnectedPeerCount() {
    return this.peers.size;
  }
}

function safeJsonParse(raw) {
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}
