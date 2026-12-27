/**
 * Compact WebRTC SDP packer/unpacker for fast-scanning serverless QR codes.
 * Shrinks a typical ~2KB DataChannel SDP down to ~170-260 bytes (QR Version 9-11).
 */

const PREFIX_COMPACT = 'LC1:';
const PREFIX_RAW = 'LC1R:';

function bytesToBase64Url(bytes) {
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  const b64 = typeof btoa === 'function'
    ? btoa(binary)
    : Buffer.from(bytes).toString('base64');
  return b64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function base64UrlToBytes(str) {
  const padded = str.replace(/-/g, '+').replace(/_/g, '/') +
    '==='.slice((str.length + 3) % 4);
  if (typeof atob === 'function') {
    const binary = atob(padded);
    const out = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) out[i] = binary.charCodeAt(i);
    return out;
  }
  return new Uint8Array(Buffer.from(padded, 'base64'));
}

function utf8ToBase64Url(text) {
  const bytes = new TextEncoder().encode(text);
  return bytesToBase64Url(bytes);
}

function base64UrlToUtf8(b64u) {
  return new TextDecoder().decode(base64UrlToBytes(b64u));
}

function hexFingerprintToB64Url(hexColon) {
  const parts = hexColon.trim().split(':');
  if (parts.length !== 32) return null;
  const bytes = new Uint8Array(32);
  for (let i = 0; i < 32; i++) {
    const v = parseInt(parts[i], 16);
    if (Number.isNaN(v)) return null;
    bytes[i] = v;
  }
  return bytesToBase64Url(bytes);
}

function b64UrlToHexFingerprint(b64u) {
  const bytes = base64UrlToBytes(b64u);
  if (bytes.length !== 32) {
    throw new Error('Invalid DTLS fingerprint length');
  }
  return Array.from(bytes, (b) => b.toString(16).toUpperCase().padStart(2, '0')).join(':');
}

function isIpv4(ip) {
  return /^(\d{1,3}\.){3}\d{1,3}$/.test(ip);
}

function parseCandidates(sdp) {
  const raw = [];
  const seen = new Set();
  const lines = sdp.split(/\r?\n/);

  for (const line of lines) {
    if (!line.startsWith('a=candidate:')) continue;
    const body = line.slice('a=candidate:'.length).trim();
    const tokens = body.split(/\s+/);
    if (tokens.length < 8) continue;
    const protocol = (tokens[2] || '').toLowerCase();
    if (protocol !== 'udp') continue;

    const ip = tokens[4];
    const port = Number(tokens[5]);
    const typIdx = tokens.indexOf('typ');
    const typ = typIdx >= 0 ? tokens[typIdx + 1] : '';
    if (!ip || !Number.isFinite(port) || port <= 0 || port > 65535) continue;
    if (typ !== 'host' && typ !== 'srflx' && typ !== 'prflx' && typ !== 'relay') continue;

    const key = `${ip}|${port}|${typ}`;
    if (seen.has(key)) continue;
    seen.add(key);

    raw.push({ ip, port, typ, ipv4: isIpv4(ip), mdns: ip.endsWith('.local') });
  }

  // Prioritize: srflx IPv4 (2), host IPv4 (2), relay (1), srflx IPv6 (1), mDNS/host IPv6 (1) — up to 6 total.
  const picked = [];
  const take = (pred, limit) => {
    let count = 0;
    for (const c of raw) {
      if (count >= limit || picked.length >= 6) break;
      if (pred(c) && !picked.includes(c)) {
        picked.push(c);
        count++;
      }
    }
  };

  take((c) => c.typ === 'srflx' && c.ipv4, 2);
  take((c) => c.typ === 'host' && c.ipv4, 2);
  take((c) => c.typ === 'relay', 1);
  take((c) => c.typ === 'srflx' && !c.ipv4, 1);
  take((c) => c.typ === 'host' && c.mdns, 1);
  take((c) => c.typ === 'host' && !c.ipv4 && !c.mdns, 1);

  const typMap = { host: 'h', srflx: 's', prflx: 'p', relay: 'r' };
  return picked.map((c) => `${c.ip}|${c.port}|${typMap[c.typ] || 'h'}`);
}

/**
 * Pack a WebRTC offer or answer + minimal player metadata into a short QR-safe string.
 */
export function packSignal({ type, sdp, roomCode = '', name = '', avatar = 'diable' }) {
  if (type !== 'offer' && type !== 'answer') {
    throw new Error(`Unsupported signal type: ${type}`);
  }
  if (typeof sdp !== 'string' || !sdp.includes('m=application')) {
    throw new Error('Invalid WebRTC DataChannel SDP');
  }

  const ufragMatch = sdp.match(/^a=ice-ufrag:([^\r\n]+)/m);
  const pwdMatch = sdp.match(/^a=ice-pwd:([^\r\n]+)/m);
  const fpMatch = sdp.match(/^a=fingerprint:sha-256\s+([0-9A-Fa-f:]+)/m);
  const setupMatch = sdp.match(/^a=setup:(actpass|active|passive)/m);
  const sctpPortMatch = sdp.match(/^a=sctp-port:(\d+)/m);

  const safeName = String(name || 'Convidat').slice(0, 18);
  const safeRoom = String(roomCode || '').slice(0, 14);
  const safeAvatar = String(avatar || 'diable').slice(0, 16);

  const fpB64 = fpMatch ? hexFingerprintToB64Url(fpMatch[1]) : null;
  if (!ufragMatch || !pwdMatch || !fpB64) {
    const rawPayload = JSON.stringify({
      t: type === 'offer' ? 'O' : 'A',
      s: sdp,
      r: safeRoom,
      n: safeName,
      v: safeAvatar
    });
    return PREFIX_RAW + utf8ToBase64Url(rawPayload);
  }

  const setupMap = { actpass: 'a', active: 'c', passive: 'p' };
  const setupCode = setupMap[setupMatch ? setupMatch[1] : (type === 'offer' ? 'actpass' : 'active')];
  const cands = parseCandidates(sdp);
  const sctpPort = sctpPortMatch ? Number(sctpPortMatch[1]) : 5000;

  // Compact tuple array to avoid JSON key overhead.
  const tuple = [
    type === 'offer' ? 'O' : 'A',
    ufragMatch[1].trim(),
    pwdMatch[1].trim(),
    fpB64,
    setupCode,
    cands,
    safeRoom,
    safeName,
    safeAvatar,
    sctpPort === 5000 ? 0 : sctpPort
  ];

  return PREFIX_COMPACT + utf8ToBase64Url(JSON.stringify(tuple));
}

function resolveAppBaseUrl(baseUrl = 'https://lemonzi.github.io/la-colla/') {
  const stripTail = (p) => p.replace(/(?:\/?tv(?:\/index\.html|\/|\.html)?|\/?index\.html)$/i, '');
  if (typeof location !== 'undefined' && (location.protocol === 'https:' || location.protocol === 'http:')) {
    const cleanPath = stripTail(location.pathname);
    const withSlash = cleanPath.endsWith('/') ? cleanPath : `${cleanPath}/`;
    return `${location.origin}${withSlash}`.split('#')[0];
  }
  const clean = stripTail(baseUrl.split('#')[0]);
  return clean.endsWith('/') ? clean : `${clean}/`;
}

/**
 * Build a super-short 1-scan room invite URL (`https://.../#r=FOC42-A7K2`) (~48 chars!).
 */
export function buildRoomUrl(roomId, baseUrl = 'https://lemonzi.github.io/la-colla/') {
  return `${resolveAppBaseUrl(baseUrl)}#r=${encodeURIComponent(String(roomId || '').trim().toUpperCase())}`;
}

/**
 * Build the clean 16:9 Living-Room TV Spectator URL (`https://.../tv/#r=FOC42-A7K2`).
 */
export function buildTvUrl(roomId, baseUrl = 'https://lemonzi.github.io/la-colla/') {
  const code = String(roomId || '').trim().toUpperCase();
  return `${resolveAppBaseUrl(baseUrl)}tv${code ? `/#r=${encodeURIComponent(code)}` : ''}`;
}

/**
 * Extract a 1-scan room ID from a URL (`#r=FOC42-A7K2`) or raw short code (`FOC42-A7K2`).
 */
export function extractRoomId(rawInput) {
  const str = String(rawInput || '').trim();
  if (!str) return '';
  const idx = str.indexOf('#r=');
  if (idx >= 0) {
    return decodeURIComponent(str.slice(idx + 3)).split(/[&#\s]/)[0].toUpperCase();
  }
  if (/^[A-Za-zÀ-ÿ0-9_-]{4,20}$/.test(str) && !str.startsWith('LC1')) {
    return str.toUpperCase();
  }
  return '';
}

/**
 * Build a clickable offline 2-way invite URL carrying the compact WebRTC offer in `#j=LC1:...`.
 */
export function buildInviteUrl(signalCode, baseUrl = 'https://lemonzi.github.io/la-colla/') {
  return `${resolveAppBaseUrl(baseUrl)}#j=${signalCode}`;
}

/**
 * Extract an LC1 signal code from a raw string, a full URL, or a hash fragment (`#j=LC1:...`).
 */
export function extractSignalCode(rawInput) {
  const str = String(rawInput || '').trim();
  if (!str) return '';
  const hashIdx = str.indexOf('#j=');
  if (hashIdx >= 0) {
    return decodeURIComponent(str.slice(hashIdx + 3)).replace(/\s+/g, '');
  }
  const lcIdx = str.indexOf(PREFIX_COMPACT);
  if (lcIdx >= 0) {
    return str.slice(lcIdx).replace(/\s+/g, '');
  }
  const rawIdx = str.indexOf(PREFIX_RAW);
  if (rawIdx >= 0) {
    return str.slice(rawIdx).replace(/\s+/g, '');
  }
  return str.replace(/\s+/g, '');
}

/**
 * Unpack a QR payload (either raw LC1:... or full URL with #j=LC1:...) back into `{ type, sdp, roomCode, name, avatar }`.
 */
export function unpackSignal(rawInput) {
  const cleaned = extractSignalCode(rawInput);
  if (!cleaned) {
    throw new Error('El codi QR està buit.');
  }

  if (cleaned.startsWith(PREFIX_RAW)) {
    const obj = JSON.parse(base64UrlToUtf8(cleaned.slice(PREFIX_RAW.length)));
    return {
      type: obj.t === 'O' ? 'offer' : 'answer',
      sdp: obj.s,
      r: obj.r || '',
      roomCode: obj.r || '',
      name: obj.n || 'Jugador',
      avatar: obj.v || 'diable'
    };
  }

  if (!cleaned.startsWith(PREFIX_COMPACT)) {
    throw new Error('Aquest QR no és de La Colla (ha de començar per LC1:).');
  }

  const tuple = JSON.parse(base64UrlToUtf8(cleaned.slice(PREFIX_COMPACT.length)));
  if (!Array.isArray(tuple) || tuple.length < 9) {
    throw new Error('Codi QR de La Colla malmès.');
  }

  const [tCode, ufrag, pwd, fpB64, setupCode, cands, roomCode, name, avatar, customPort] = tuple;
  const type = tCode === 'O' ? 'offer' : tCode === 'A' ? 'answer' : null;
  if (!type) throw new Error('Tipus de senyal QR no vàlid.');

  const setupReverse = { a: 'actpass', c: 'active', p: 'passive' };
  const setup = setupReverse[setupCode] || (type === 'offer' ? 'actpass' : 'active');
  const fingerprint = b64UrlToHexFingerprint(fpB64);
  const sctpPort = customPort || 5000;

  const typReverse = { h: 'host', s: 'srflx', p: 'prflx', r: 'relay' };
  const prioMap = { host: 2122260223, srflx: 1686052607, prflx: 1853824767, relay: 41885439 };

  const candLines = (Array.isArray(cands) ? cands : []).map((entry, idx) => {
    const [ip, portStr, typChar] = String(entry).split('|');
    const typ = typReverse[typChar] || 'host';
    const prio = (prioMap[typ] || 2122260223) - idx * 256;
    const isV6 = String(ip).includes(':');
    const suffix = typ === 'host' ? '' : (isV6 ? ' raddr :: rport 0' : ' raddr 0.0.0.0 rport 0');
    return `a=candidate:${idx + 1} 1 udp ${prio} ${ip} ${portStr} typ ${typ}${suffix}`;
  });

  const lines = [
    'v=0',
    'o=- 424242424242424242 2 IN IP4 127.0.0.1',
    's=-',
    't=0 0',
    'a=group:BUNDLE 0',
    'a=extmap-allow-mixed',
    'a=msid-semantic: WMS',
    'm=application 9 UDP/DTLS/SCTP webrtc-datachannel',
    'c=IN IP4 0.0.0.0',
    `a=ice-ufrag:${ufrag}`,
    `a=ice-pwd:${pwd}`,
    `a=fingerprint:sha-256 ${fingerprint}`,
    `a=setup:${setup}`,
    'a=mid:0',
    `a=sctp-port:${sctpPort}`,
    'a=max-message-size:262144',
    ...candLines,
    'a=end-of-candidates',
    ''
  ];

  return {
    type,
    sdp: lines.join('\r\n'),
    roomCode: roomCode || '',
    name: name || 'Jugador',
    avatar: avatar || 'diable'
  };
}

export function describeQrCompactness(code) {
  const len = String(code || '').length;
  if (len <= 340) return { bytes: len, tier: 'ultra', label: 'Escaneig ultraràpid' };
  if (len <= 520) return { bytes: len, tier: 'fast', label: 'Escaneig ràpid' };
  return { bytes: len, tier: 'dense', label: 'Aguanta quiet per escanejar' };
}
