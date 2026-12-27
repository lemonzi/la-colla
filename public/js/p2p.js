import { packSignal, unpackSignal } from './sdp-codec.js';

const ICE_CONFIG = {
  iceServers: [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' }
  ],
  iceCandidatePoolSize: 2
};

const ROOM_WORDS = ['FOC', 'RAUXA', 'TIÓ', 'PORRÓ', 'DRAC', 'CASTELL', 'VERMUT', 'BRASA'];

export function generateRoomCode() {
  const word = ROOM_WORDS[Math.floor(Math.random() * ROOM_WORDS.length)];
  const num = 10 + Math.floor(Math.random() * 89);
  return `${word}-${num}`;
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

/**
 * Wait for ICE gathering to finish or hit a fast timeout so offline LAN / hotspot QR codes generate in < 1.6s.
 */
function waitForIceGathering(pc, softAfterFirstMs = 900, hardMaxMs = 2400) {
  return new Promise((resolve) => {
    if (pc.iceGatheringState === 'complete') {
      resolve();
      return;
    }
    let done = false;
    let softTimer = null;
    const finish = () => {
      if (done) return;
      done = true;
      clearTimeout(hardTimer);
      clearTimeout(softTimer);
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
      if (!softTimer) {
        softTimer = setTimeout(finish, softAfterFirstMs);
      }
    };
    const hardTimer = setTimeout(finish, hardMaxMs);
    pc.addEventListener('icegatheringstatechange', onState);
    pc.addEventListener('icecandidate', onCand);
  });
}

/**
 * Unified serverless P2P transport supporting:
 *  - 'webrtc': Star-topology WebRTC DataChannels connected via 2-step QR Offer/Answer
 *  - 'broadcast': Zero-camera BroadcastChannel sync between tabs on the same browser (great for quick testing)
 *  - 'solo': Local single-device / pass-and-play mode (zero network overhead)
 */
export class CollaNetwork {
  constructor(callbacks = {}) {
    this.callbacks = callbacks;
    this.mode = 'solo'; // 'solo' | 'webrtc' | 'broadcast'
    this.role = 'host'; // 'host' | 'guest'
    this.localId = randomId('p');
    this.roomCode = generateRoomCode();
    this.profile = { id: this.localId, name: 'Jordi', avatar: 'diable' };

    // WebRTC host state
    this.pendingSlots = new Map(); // slotId -> { pc, dc, offerCode, createdAt }
    this.peers = new Map(); // peerId -> { pc, dc, profile, connected }

    // WebRTC guest state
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
      try { peer.dc?.close(); } catch {}
      try { peer.pc?.close(); } catch {}
    }
    this.peers.clear();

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

  startWebRtcHost(profile) {
    this.reset();
    this.mode = 'webrtc';
    this.role = 'host';
    this.roomCode = generateRoomCode();
    this.profile = { ...profile, id: this.localId };
    return { roomCode: this.roomCode, localId: this.localId };
  }

  /**
   * Host creates a fresh WebRTC Offer slot and returns a compact QR payload string.
   */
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
      this.peers.set(tempId, {
        pc,
        dc,
        connected: true,
        profile: { id: tempId, name: slot.guestName || 'Convidat', avatar: slot.guestAvatar || 'caganer' }
      });
      this.emit('onPeerConnected', {
        peerId: tempId,
        profile: this.peers.get(tempId).profile,
        slotId
      });
    };

    dc.onmessage = (ev) => {
      this.handleHostMessage(slot.peerId, ev.data);
    };

    dc.onclose = () => {
      if (slot.peerId && this.peers.has(slot.peerId)) {
        const lost = this.peers.get(slot.peerId);
        this.peers.delete(slot.peerId);
        this.emit('onPeerDisconnected', { peerId: slot.peerId, profile: lost.profile });
      }
    };

    pc.onconnectionstatechange = () => {
      if (pc.connectionState === 'failed' || pc.connectionState === 'closed') {
        if (slot.peerId && this.peers.has(slot.peerId)) {
          const lost = this.peers.get(slot.peerId);
          this.peers.delete(slot.peerId);
          this.emit('onPeerDisconnected', { peerId: slot.peerId, profile: lost.profile });
        }
      }
    };

    return { slotId, offerCode };
  }

  /**
   * Host scans a Guest's Answer QR to complete the direct P2P handshake.
   */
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

  /**
   * Guest scans Host's Invite QR, creates a WebRTC Answer, and returns the Guest Accept QR string.
   */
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
        try {
          const msg = JSON.parse(msgEv.data);
          this.emit('onMessage', { from: 'host', msg });
        } catch {}
      };
      dc.onclose = () => {
        this.emit('onHostDisconnected', {});
      };
    };

    pc.onconnectionstatechange = () => {
      if (pc.connectionState === 'failed') {
        this.emit('onHostDisconnected', { reason: 'Connexió fallida' });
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

  /**
   * Instant Same-Browser Multi-Tab sync via BroadcastChannel (zero camera needed for testing).
   */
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

  handleHostMessage(peerId, rawData) {
    let msg;
    try {
      msg = JSON.parse(rawData);
    } catch {
      return;
    }
    if (msg.kind === 'HELLO' && msg.profile) {
      const existing = this.peers.get(peerId);
      if (existing) {
        const realId = msg.profile.id || peerId;
        existing.profile = { ...msg.profile, id: realId };
        if (realId !== peerId) {
          this.peers.delete(peerId);
          this.peers.set(realId, existing);
          existing.dc.onmessage = (ev) => this.handleHostMessage(realId, ev.data);
          existing.dc.onclose = () => {
            if (this.peers.has(realId)) {
              const lost = this.peers.get(realId);
              this.peers.delete(realId);
              this.emit('onPeerDisconnected', { peerId: realId, profile: lost.profile });
            }
          };
          peerId = realId;
        }
      }
    }
    this.emit('onMessage', { from: peerId, msg });
  }

  sendToPeer(peerId, msg) {
    if (this.mode === 'broadcast' && this.bc) {
      this.bc.postMessage({ senderId: this.localId, senderRole: this.role, to: peerId, msg });
      return;
    }
    const peer = this.peers.get(peerId);
    if (peer?.dc && peer.dc.readyState === 'open') {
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
      if (peer.dc && peer.dc.readyState === 'open') {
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
    if (this.hostConn?.dc && this.hostConn.dc.readyState === 'open') {
      this.hostConn.dc.send(JSON.stringify(msg));
    }
  }

  getConnectedPeerCount() {
    return this.peers.size;
  }
}
