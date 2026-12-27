import { Peer } from '../vendor/qr-lib.js';
import { packSignal, unpackSignal } from './sdp-codec.js';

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

function roomCodeToPeerId(roomCode) {
  return `${PEER_PREFIX}${String(roomCode || '').trim().toLowerCase().replace(/[^a-z0-9-]/g, '')}`;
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
 *  - 'peerjs': 1-SCAN Instant QR WebRTC P2P (all friends scan ONE tiny 48-char QR URL!)
 *  - 'webrtc': 100% Offline 2-way QR WebRTC DataChannel (fixed STUN wait, IPv6 raddr, zero duplicate peers)
 *  - 'broadcast': Zero-camera BroadcastChannel sync between tabs on the same browser
 *  - 'solo': Local single-device play with Catalan bots
 */
export class CollaNetwork {
  constructor(callbacks = {}) {
    this.callbacks = callbacks;
    this.mode = 'solo'; // 'solo' | 'peerjs' | 'webrtc' | 'broadcast'
    this.role = 'host'; // 'host' | 'guest'
    this.localId = randomId('p');
    this.roomCode = generateRoomCode();
    this.profile = { id: this.localId, name: 'Jordi', avatar: 'diable' };

    // PeerJS 1-scan P2P state
    this.peer = null;
    this.guestDataConn = null;

    // Offline 2-way WebRTC host/guest state
    this.pendingSlots = new Map();
    this.peers = new Map(); // peerId -> { pc, dc, conn, profile, connected }
    this.tvPeers = new Map(); // tvPeerId -> { conn, connected }
    this.hostConn = null; // { pc, dc }

    // BroadcastChannel demo transport
    this.bc = null;
  }

  emit(name, detail) {
    this.callbacks[name]?.(detail);
  }

  reset() {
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
  // 1-SCAN INSTANT QR P2P (PeerJS EU signaling -> Direct WebRTC DataChannel!)
  // =========================================================================

  startPeerHost(profile, { roomCode = null } = {}) {
    this.reset();
    this.mode = 'peerjs';
    this.role = 'host';
    this.roomCode = roomCode ? String(roomCode).trim().toUpperCase() : generateRoomCode();
    this.profile = { ...(profile || { name: 'TV', avatar: 'diable' }), id: this.localId };
    const peerId = roomCodeToPeerId(this.roomCode);

    return new Promise((resolve, reject) => {
      let settled = false;
      const timeout = setTimeout(() => {
        if (!settled) {
          settled = true;
          reject(new Error('No s’ha pogut contactar el senyalitzador ràpid. Prova el Mode Sense Internet (QR doble).'));
        }
      }, 6500);

      const peer = new Peer(peerId, {
        debug: 0,
        config: ICE_CONFIG
      });
      this.peer = peer;

      peer.on('open', () => {
        if (!settled) {
          settled = true;
          clearTimeout(timeout);
          resolve({ roomCode: this.roomCode, localId: this.localId });
        }
      });

      peer.on('connection', (conn) => {
        const isTv = Boolean(conn.metadata?.isTv);
        let currentPeerId = conn.peer || randomId(isTv ? 'tv' : 'peer');

        if (isTv) {
          const tvEntry = { conn, connected: false };
          conn.on('open', () => {
            tvEntry.connected = true;
            this.tvPeers.set(currentPeerId, tvEntry);
            this.emit('onTvConnected', { peerId: currentPeerId });
          });
          conn.on('data', (data) => {
            const msg = typeof data === 'string' ? safeJsonParse(data) : data;
            if (msg) this.emit('onMessage', { from: currentPeerId, msg });
          });
          conn.on('close', () => {
            this.tvPeers.delete(currentPeerId);
            this.emit('onTvDisconnected', { peerId: currentPeerId });
          });
          return;
        }

        const entry = {
          conn,
          pc: null,
          dc: null,
          connected: false,
          profile: { id: currentPeerId, name: 'Amic', avatar: 'gegant' }
        };

        conn.on('open', () => {
          entry.connected = true;
          this.peers.set(currentPeerId, entry);
          this.emit('onPeerConnected', { peerId: currentPeerId, profile: entry.profile });
        });

        conn.on('data', (data) => {
          const msg = typeof data === 'string' ? safeJsonParse(data) : data;
          if (!msg) return;
          if (msg.kind === 'HELLO' && msg.profile) {
            const oldId = currentPeerId;
            const realId = msg.profile.id || oldId;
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
          if (this.peers.has(currentPeerId)) {
            const lost = this.peers.get(currentPeerId);
            this.peers.delete(currentPeerId);
            this.emit('onPeerDisconnected', { peerId: currentPeerId, profile: lost.profile });
          }
        });
      });

      peer.on('error', (err) => {
        if (!settled) {
          settled = true;
          clearTimeout(timeout);
          reject(new Error(`Error de connexió ràpida (${err?.type || 'xarxa'}). Prova el Mode Sense Internet.`));
        } else {
          this.emit('onIceStatus', { state: 'error', message: err?.message || 'Error de senyalització' });
        }
      });
    });
  }

  joinPeerRoom(roomCode, profile, { isTv = false } = {}) {
    this.reset();
    this.mode = 'peerjs';
    this.role = isTv ? 'tv' : 'guest';
    this.roomCode = String(roomCode || '').trim().toUpperCase();
    this.profile = { ...(profile || { name: 'TV', avatar: 'diable' }), id: this.localId };
    const hostPeerId = roomCodeToPeerId(this.roomCode);

    return new Promise((resolve, reject) => {
      let settled = false;
      const timeout = setTimeout(() => {
        if (!settled) {
          settled = true;
          reject(new Error('Temps esgotat connectant a la sala. Assegura’t que el Cap de Colla té la sala oberta!'));
        }
      }, 9500);

      const peer = new Peer(undefined, {
        debug: 0,
        config: ICE_CONFIG
      });
      this.peer = peer;

      peer.on('open', () => {
        const conn = peer.connect(hostPeerId, {
          reliable: true,
          serialization: 'json',
          metadata: isTv ? { isTv: true } : {}
        });
        this.guestDataConn = conn;

        conn.on('open', () => {
          if (!settled) {
            settled = true;
            clearTimeout(timeout);
            resolve({ roomCode: this.roomCode });
          }
          if (isTv) {
            this.sendToHost({ kind: 'TV_HELLO' });
          } else {
            this.sendToHost({ kind: 'HELLO', profile: this.profile });
          }
          this.emit('onGuestConnected', { roomCode: this.roomCode, hostName: this.roomCode });
        });

        conn.on('data', (data) => {
          const msg = typeof data === 'string' ? safeJsonParse(data) : data;
          if (msg) this.emit('onMessage', { from: 'host', msg });
        });

        conn.on('close', () => {
          this.emit('onHostDisconnected', {});
        });

        conn.on('error', (err) => {
          if (!settled) {
            settled = true;
            clearTimeout(timeout);
            reject(new Error(`No s’ha pogut enllaçar amb la sala (${err?.type || 'xarxa'}).`));
          }
        });
      });

      peer.on('error', (err) => {
        if (!settled) {
          settled = true;
          clearTimeout(timeout);
          const msg = err?.type === 'peer-unavailable'
            ? `No s’ha trobat la sala ${this.roomCode}. Demana al Cap de Colla que creï una sala nova!`
            : `No s’ha pogut connectar (${err?.type || 'xarxa'}).`;
          reject(new Error(msg));
        }
      });
    });
  }

  broadcastToTvs(msg) {
    for (const tv of this.tvPeers.values()) {
      if (tv.conn?.open) {
        try { tv.conn.send(msg); } catch {}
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
  // UNIFIED SEND HELPERS
  // =========================================================================

  sendToPeer(peerId, msg) {
    if (this.mode === 'broadcast' && this.bc) {
      this.bc.postMessage({ senderId: this.localId, senderRole: this.role, to: peerId, msg });
      return;
    }
    const peer = this.peers.get(peerId);
    if (!peer) return;
    if (peer.conn && peer.conn.open) {
      peer.conn.send(msg);
      return;
    }
    if (peer.dc && peer.dc.readyState === 'open') {
      peer.dc.send(JSON.stringify(msg));
    }
  }

  broadcastFromHost(msg) {
    if (this.mode === 'broadcast' && this.bc) {
      this.bc.postMessage({ senderId: this.localId, senderRole: 'host', to: 'all', msg });
      return;
    }
    const wire = JSON.stringify(msg);
    for (const peer of this.peers.values()) {
      if (peer.conn && peer.conn.open) {
        peer.conn.send(msg);
      } else if (peer.dc && peer.dc.readyState === 'open') {
        peer.dc.send(wire);
      }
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
    if (this.guestDataConn && this.guestDataConn.open) {
      this.guestDataConn.send(msg);
      return;
    }
    if (this.hostConn?.dc && this.hostConn.dc.readyState === 'open') {
      this.hostConn.dc.send(JSON.stringify(msg));
    }
  }

  updateProfile(profile) {
    this.profile = { ...this.profile, ...profile, id: this.localId };
    if (this.role === 'guest') {
      const open = (this.guestDataConn && this.guestDataConn.open) ||
        (this.hostConn?.dc && this.hostConn.dc.readyState === 'open');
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
