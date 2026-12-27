/**
 * Lightweight, zero-dependency MQTT 3.1.1 over WebSocket (WSS) client for LA COLLA.
 * Provides instant, NAT-proof, 100% serverless room messaging across 4G/5G CGNAT,
 * home routers without NAT hairpinning, iOS Safari, Android Chrome, and Smart TVs.
 */

const textEncoder = new TextEncoder();
const textDecoder = new TextDecoder();

export const PUBLIC_MQTT_BROKERS = [
  'wss://broker.hivemq.com:8884/mqtt',
  'wss://broker.emqx.io:8084/mqtt'
];

function concatBytes(arrays) {
  let total = 0;
  for (const a of arrays) total += a.length;
  const out = new Uint8Array(total);
  let offset = 0;
  for (const a of arrays) {
    out.set(a, offset);
    offset += a.length;
  }
  return out;
}

function encodeUtf8String(str) {
  const bytes = textEncoder.encode(String(str));
  const out = new Uint8Array(2 + bytes.length);
  out[0] = (bytes.length >> 8) & 0xff;
  out[1] = bytes.length & 0xff;
  out.set(bytes, 2);
  return out;
}

export function encodeRemainingLength(len) {
  const out = [];
  let n = len;
  do {
    let digit = n % 128;
    n = Math.floor(n / 128);
    if (n > 0) digit |= 128;
    out.push(digit);
  } while (n > 0);
  return new Uint8Array(out);
}

export function encodeMqttConnect(clientId, keepAliveSec = 25) {
  const proto = encodeUtf8String('MQTT');
  const flags = new Uint8Array([
    0x04, // Protocol level 4 (MQTT 3.1.1)
    0x02, // Clean session
    (keepAliveSec >> 8) & 0xff,
    keepAliveSec & 0xff
  ]);
  const payload = encodeUtf8String(clientId);
  const remLen = encodeRemainingLength(proto.length + flags.length + payload.length);
  return concatBytes([new Uint8Array([0x10]), remLen, proto, flags, payload]);
}

export function encodeMqttSubscribe(packetId, topics) {
  const list = Array.isArray(topics) ? topics : [topics];
  const parts = [new Uint8Array([(packetId >> 8) & 0xff, packetId & 0xff])];
  for (const t of list) {
    parts.push(encodeUtf8String(t));
    parts.push(new Uint8Array([0x00])); // QoS 0
  }
  const body = concatBytes(parts);
  return concatBytes([new Uint8Array([0x82]), encodeRemainingLength(body.length), body]);
}

export function encodeMqttPublish(topic, textPayload) {
  const topicBytes = encodeUtf8String(topic);
  const msgBytes = textEncoder.encode(String(textPayload));
  const body = concatBytes([topicBytes, msgBytes]);
  return concatBytes([new Uint8Array([0x30]), encodeRemainingLength(body.length), body]);
}

export function encodeMqttPingReq() {
  return new Uint8Array([0xc0, 0x00]);
}

/**
 * Streaming MQTT 3.1.1 frame parser — safely handles coalesced or fragmented WS frames
 * and multi-byte remaining lengths (for large JSON STATE_VIEW payloads > 127 bytes).
 */
export class MqttPacketParser {
  constructor() {
    this.buf = new Uint8Array(0);
  }

  push(chunk) {
    const incoming = chunk instanceof Uint8Array ? chunk : new Uint8Array(chunk);
    this.buf = this.buf.length === 0 ? incoming : concatBytes([this.buf, incoming]);
    const packets = [];

    while (this.buf.length >= 2) {
      let multiplier = 1;
      let remLen = 0;
      let pos = 1;
      let completeHeader = false;

      while (pos < this.buf.length) {
        const encodedByte = this.buf[pos++];
        remLen += (encodedByte & 127) * multiplier;
        if ((encodedByte & 128) === 0) {
          completeHeader = true;
          break;
        }
        multiplier *= 128;
        if (multiplier > 128 * 128 * 128) {
          // Malformed length — reset buffer
          this.buf = new Uint8Array(0);
          return packets;
        }
      }

      if (!completeHeader || this.buf.length < pos + remLen) {
        break;
      }

      const headerByte = this.buf[0];
      const type = headerByte >> 4;
      const flags = headerByte & 0x0f;
      const body = this.buf.subarray(pos, pos + remLen);
      this.buf = this.buf.subarray(pos + remLen);

      if (type === 3) {
        // PUBLISH
        if (body.length >= 2) {
          const topicLen = (body[0] << 8) | body[1];
          let idx = 2 + topicLen;
          const topic = textDecoder.decode(body.subarray(2, idx));
          const qos = (flags >> 1) & 0x03;
          if (qos > 0) idx += 2; // Skip packet identifier if QoS > 0
          const payload = textDecoder.decode(body.subarray(idx));
          packets.push({ type: 'publish', topic, payload });
        }
      } else if (type === 2) {
        packets.push({ type: 'connack', returnCode: body[1] ?? 0 });
      } else if (type === 9) {
        packets.push({ type: 'suback' });
      } else if (type === 13) {
        packets.push({ type: 'pingresp' });
      }
    }

    return packets;
  }
}

/**
 * Single WSS MQTT broker connection with auto-keepalive & auto-reconnect.
 */
export class MqttBrokerConn {
  constructor(url, { topics = [], onMessage, onOpen, onClose }) {
    this.url = url;
    this.topics = [...topics];
    this.onMessage = onMessage;
    this.onOpen = onOpen;
    this.onClose = onClose;

    this.ws = null;
    this.connected = false;
    this.closed = false;
    this.packetId = 1;
    this.parser = new MqttPacketParser();
    this.pingTimer = 0;
    this.reconnectTimer = 0;
    this.outbox = [];
  }

  connect() {
    if (this.closed || typeof WebSocket === 'undefined') return;
    this.cleanupSocket();

    try {
      const ws = new WebSocket(this.url, 'mqtt');
      ws.binaryType = 'arraybuffer';
      this.ws = ws;
      this.parser = new MqttPacketParser();

      ws.onopen = () => {
        if (this.closed || this.ws !== ws) return;
        const cid = `lc_${Math.random().toString(36).slice(2, 10)}_${Date.now().toString(36).slice(-4)}`;
        try {
          ws.send(encodeMqttConnect(cid, 25));
        } catch {}
      };

      ws.onmessage = (ev) => {
        if (this.closed || this.ws !== ws) return;
        const packets = this.parser.push(ev.data);
        for (const pkt of packets) {
          if (pkt.type === 'connack' && pkt.returnCode === 0) {
            this.connected = true;
            this.startKeepAlive();
            if (this.topics.length > 0) {
              try {
                ws.send(encodeMqttSubscribe(this.packetId++, this.topics));
              } catch {}
            } else {
              this.flushOutbox();
              this.onOpen?.(this);
            }
          } else if (pkt.type === 'suback') {
            this.flushOutbox();
            this.onOpen?.(this);
          } else if (pkt.type === 'publish') {
            this.onMessage?.(pkt.topic, pkt.payload, this);
          }
        }
      };

      ws.onerror = () => {};

      ws.onclose = () => {
        const wasConnected = this.connected;
        this.connected = false;
        clearInterval(this.pingTimer);
        this.pingTimer = 0;
        if (wasConnected) this.onClose?.(this);
        if (!this.closed) {
          clearTimeout(this.reconnectTimer);
          this.reconnectTimer = setTimeout(() => this.connect(), 2200);
        }
      };
    } catch {
      if (!this.closed) {
        clearTimeout(this.reconnectTimer);
        this.reconnectTimer = setTimeout(() => this.connect(), 2600);
      }
    }
  }

  startKeepAlive() {
    clearInterval(this.pingTimer);
    this.pingTimer = setInterval(() => {
      if (this.connected && this.ws?.readyState === WebSocket.OPEN) {
        try { this.ws.send(encodeMqttPingReq()); } catch {}
      }
    }, 18000);
  }

  flushOutbox() {
    if (!this.connected || this.ws?.readyState !== WebSocket.OPEN) return;
    while (this.outbox.length > 0) {
      const { topic, text } = this.outbox.shift();
      try {
        this.ws.send(encodeMqttPublish(topic, text));
      } catch {
        break;
      }
    }
  }

  publish(topic, payloadObj) {
    const text = typeof payloadObj === 'string' ? payloadObj : JSON.stringify(payloadObj);
    if (this.connected && this.ws?.readyState === WebSocket.OPEN) {
      try {
        this.ws.send(encodeMqttPublish(topic, text));
        return true;
      } catch {}
    }
    if (this.outbox.length < 24) {
      this.outbox.push({ topic, text });
    }
    return false;
  }

  cleanupSocket() {
    clearInterval(this.pingTimer);
    this.pingTimer = 0;
    this.connected = false;
    if (this.ws) {
      try {
        this.ws.onopen = null;
        this.ws.onmessage = null;
        this.ws.onerror = null;
        this.ws.onclose = null;
        this.ws.close();
      } catch {}
      this.ws = null;
    }
  }

  close() {
    this.closed = true;
    clearTimeout(this.reconnectTimer);
    this.reconnectTimer = 0;
    this.outbox = [];
    this.cleanupSocket();
  }
}
