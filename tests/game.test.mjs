import assert from 'node:assert/strict';
import test from 'node:test';
import {
  CAGANER_SPECTRUMS,
  COARTADA_CASES,
  RAUXA_DILEMMAS,
  ROUND_HEADLINES,
  TIO_CONTROLS
} from '../public/js/content.js';
import {
  COARTADA_PREP_MS,
  TIO_BLITZ_MS,
  addPlayer,
  applyPlayerAction,
  buildPlayerView,
  buildRoundQueue,
  buildTvView,
  createInitialState,
  removeOrMarkOffline,
  replacePlayerId,
  startGame,
  startNextRound,
  tickHostTimers
} from '../public/js/game-engine.js';
import {
  MqttPacketParser,
  encodeMqttConnect,
  encodeMqttPublish,
  encodeMqttSubscribe
} from '../public/js/mqtt-relay.js';
import {
  buildInviteUrl,
  buildRoomUrl,
  buildTvUrl,
  describeQrCompactness,
  extractRoomId,
  packSignal,
  unpackSignal
} from '../public/js/sdp-codec.js';

const SAMPLE_OFFER_SDP = [
  'v=0',
  'o=- 52498234234 2 IN IP4 127.0.0.1',
  's=-',
  't=0 0',
  'a=group:BUNDLE 0',
  'a=extmap-allow-mixed',
  'a=msid-semantic: WMS',
  'm=application 9 UDP/DTLS/SCTP webrtc-datachannel',
  'c=IN IP4 0.0.0.0',
  'a=ice-ufrag:Ab9z',
  'a=ice-pwd:superSecretIcePassword12345',
  'a=ice-options:trickle',
  'a=fingerprint:sha-256 01:23:45:67:89:AB:CD:EF:01:23:45:67:89:AB:CD:EF:01:23:45:67:89:AB:CD:EF:01:23:45:67:89:AB:CD:EF',
  'a=setup:actpass',
  'a=mid:0',
  'a=sctp-port:5000',
  'a=max-message-size:262144',
  'a=candidate:1 1 udp 2122260223 192.168.1.42 54321 typ host generation 0',
  'a=candidate:2 1 tcp 1518280447 192.168.1.42 9 typ host tcptype active generation 0',
  'a=candidate:3 1 udp 1686052607 203.0.113.55 61001 typ srflx raddr 192.168.1.42 rport 54321 generation 0',
  'a=candidate:4 1 udp 1686052600 2001:db8::42 61002 typ srflx raddr :: rport 0 generation 0',
  ''
].join('\r\n');

test('sdp-codec builds short 1-scan room URLs and extracts room IDs cleanly', () => {
  const url = buildRoomUrl('FOC42-A7K2', 'https://lemonzi.github.io/la-colla/');
  assert.equal(url, 'https://lemonzi.github.io/la-colla/#r=FOC42-A7K2');
  assert.equal(extractRoomId(url), 'FOC42-A7K2');
  assert.equal(extractRoomId('foc42-a7k2'), 'FOC42-A7K2');
  assert.equal(extractRoomId('LC1:abc123'), '');
});

test('sdp-codec shrinks WebRTC SDP including IPv6 srflx raddr :: and round-trips cleanly', () => {
  const packed = packSignal({
    type: 'offer',
    sdp: SAMPLE_OFFER_SDP,
    roomCode: 'FOC-42',
    name: 'Jordi',
    avatar: 'diable'
  });

  assert.ok(packed.startsWith('LC1:'));
  assert.ok(packed.length < 320, `Expected compact QR < 320 chars, got ${packed.length}`);

  const inviteUrl = buildInviteUrl(packed, 'https://lemonzi.github.io/la-colla/');
  assert.ok(inviteUrl.startsWith('https://lemonzi.github.io/la-colla/#j=LC1:'));
  assert.equal(describeQrCompactness(inviteUrl).tier, 'ultra');

  const unpacked = unpackSignal(inviteUrl);
  assert.equal(unpacked.type, 'offer');
  assert.equal(unpacked.roomCode, 'FOC-42');
  assert.equal(unpacked.name, 'Jordi');
  assert.equal(unpacked.avatar, 'diable');
  assert.ok(unpacked.sdp.includes('a=ice-ufrag:Ab9z'));
  assert.ok(unpacked.sdp.includes('a=ice-pwd:superSecretIcePassword12345'));
  assert.ok(unpacked.sdp.includes('01:23:45:67:89:AB:CD:EF'));
  assert.ok(unpacked.sdp.includes('203.0.113.55 61001 typ srflx raddr 0.0.0.0 rport 0'));
  assert.ok(unpacked.sdp.includes('2001:db8::42 61002 typ srflx raddr :: rport 0'));
  assert.ok(unpacked.sdp.includes('192.168.1.42 54321 typ host'));
  assert.ok(!unpacked.sdp.includes('tcptype'), 'TCP candidates should be stripped for compact UDP QR');
});

test('replacePlayerId re-keys provisional peers without creating ghost duplicates', () => {
  const state = createInitialState({
    roomCode: 'FOC-1',
    hostPlayer: { id: 'host1', name: 'Jordi', avatar: 'diable' },
    playStyle: 'p2p'
  });
  addPlayer(state, { id: 'peer_tmp', name: 'Amic', avatar: 'gegant' });
  assert.equal(state.players.length, 2);

  replacePlayerId(state, 'peer_tmp', { id: 'p_real', name: 'Mireia', avatar: 'iaia' });
  assert.equal(state.players.length, 2);
  assert.equal(state.players[1].id, 'p_real');
  assert.equal(state.players[1].name, 'Mireia');
});

test('sdp-codec rejects invalid QR payloads cleanly', () => {
  assert.throws(() => unpackSignal('https://example.com'), /no és de La Colla/);
  assert.throws(() => unpackSignal(''), /està buit/);
});

test('Mode 1 (El Caganer Amagat) randomizes Round 1 clue-giver, enforces secrecy, and awards bullseye tiers', () => {
  const picked = new Set();
  for (const seed of [0.05, 0.45, 0.92]) {
    const st = createInitialState({
      roomCode: 'RND-1',
      hostPlayer: { id: 'p1', name: 'Jordi', avatar: 'diable' },
      playStyle: 'p2p'
    });
    addPlayer(st, { id: 'p2', name: 'Laia', avatar: 'gegant' });
    addPlayer(st, { id: 'p3', name: 'Marc', avatar: 'graller' });
    startGame(st, { forceMode: 'caganer' }, () => seed);
    picked.add(st.round.clueGiverId);
  }
  assert.ok(picked.size >= 2, `Expected random Round 1 clue-givers across seeds, got ${[...picked]}`);

  const state = createInitialState({
    roomCode: 'FOC-11',
    hostPlayer: { id: 'p1', name: 'Jordi', avatar: 'diable' },
    playStyle: 'p2p'
  });
  addPlayer(state, { id: 'p2', name: 'Laia', avatar: 'gegant' });
  addPlayer(state, { id: 'p3', name: 'Marc', avatar: 'graller' });

  startGame(state, { forceMode: 'caganer' }, () => 0.5);
  assert.equal(state.round.mode, 'caganer');

  const giverId = state.round.clueGiverId;
  const otherId = state.players.find((p) => p.id !== giverId).id;

  const giverView = buildPlayerView(state, giverId);
  const otherView = buildPlayerView(state, otherId);
  assert.equal(typeof giverView.round.secretTarget, 'number');
  assert.equal(otherView.round.secretTarget, null, 'Secret target must never leak to guessers');

  const target = giverView.round.secretTarget;
  applyPlayerAction(state, giverId, { type: 'CAGANER_CLUE', clue: 'Posar quètxup als calçots' });
  assert.equal(state.round.subPhase, 'guess');

  for (const p of state.players) {
    if (p.id === giverId) continue;
    applyPlayerAction(state, p.id, { type: 'CAGANER_SLIDE', value: target + 2, lock: true });
  }

  assert.equal(state.phase, 'round_result');
  assert.equal(state.lastResult.success, true);
  assert.equal(state.lastResult.deltaTier, 2);
  assert.equal(state.castellTier, 3);
});

test('Mode 2 (Coartada de Festa Major) pauses in briefing until started, gives 65s prep, and passes on consensus', () => {
  const state = createInitialState({
    roomCode: 'DRAC-22',
    hostPlayer: { id: 'p1', name: 'Jordi', avatar: 'diable' },
    playStyle: 'p2p'
  });
  addPlayer(state, { id: 'p2', name: 'Clara', avatar: 'iaia' });
  startGame(state, { forceMode: 'coartada' }, () => 0.1);

  assert.equal(state.round.subPhase, 'briefing');
  assert.equal(state.round.prepEndsAt, null);
  assert.equal(tickHostTimers(state, Date.now() + 999999), false, 'Timer must stay paused during briefing');
  assert.equal(buildPlayerView(state, 'p1').round.myClues.length, 0, 'Clues stay hidden during briefing');

  applyPlayerAction(state, 'p1', { type: 'ROUND_START_TIMER' });
  assert.equal(state.round.subPhase, 'prep');
  assert.ok(state.round.prepEndsAt >= Date.now() + COARTADA_PREP_MS - 1000);

  const v1 = buildPlayerView(state, 'p1');
  const v2 = buildPlayerView(state, 'p2');
  assert.equal(v1.round.myClues.length, 2);
  assert.equal(v2.round.myClues.length, 2);

  applyPlayerAction(state, 'p1', { type: 'COARTADA_START_EXAM' });
  assert.equal(state.round.subPhase, 'interrogate');

  for (let q = 0; q < 3; q++) {
    applyPlayerAction(state, 'p1', { type: 'COARTADA_ANSWER', optionIndex: 1 });
    applyPlayerAction(state, 'p2', { type: 'COARTADA_ANSWER', optionIndex: 1 });
  }

  assert.equal(state.phase, 'round_result');
  assert.equal(state.lastResult.success, true);
  assert.equal(state.lastResult.deltaTier, 2);
});

test('Mode 3 (Caga Tió! Blitz) pauses in briefing until started, then completes cross-phone orders & Pinya holds', () => {
  const state = createInitialState({
    roomCode: 'TIO-77',
    hostPlayer: { id: 'p1', name: 'Pol', avatar: 'graller' },
    playStyle: 'p2p'
  });
  addPlayer(state, { id: 'p2', name: 'Berta', avatar: 'porro' });
  startGame(state, { forceMode: 'tio' }, () => 0.25);

  const r = state.round;
  assert.equal(r.mode, 'tio');
  assert.equal(r.subPhase, 'briefing');
  assert.equal(r.endsAt, null);
  assert.equal(tickHostTimers(state, Date.now() + 999999), false, 'Blitz timer must stay paused during briefing');

  applyPlayerAction(state, 'p1', { type: 'ROUND_START_TIMER' });
  assert.equal(r.subPhase, 'blitz');
  assert.ok(r.endsAt >= Date.now() + TIO_BLITZ_MS - 1000);

  const ord1 = r.orders.p1;
  assert.equal(ord1.targetOwnerId, 'p2');
  applyPlayerAction(state, 'p2', {
    type: 'TIO_CONTROL',
    instanceId: ord1.controlInstanceId,
    value: ord1.targetValue
  });
  assert.equal(r.completed, 1);

  r.pinyaEvent = { active: true, expiresAt: Date.now() + 5000, holders: {} };
  applyPlayerAction(state, 'p1', { type: 'TIO_PINYA_HOLD', holding: true });
  assert.equal(r.pinyaEvent.active, true);
  applyPlayerAction(state, 'p2', { type: 'TIO_PINYA_HOLD', holding: true });
  assert.equal(r.pinyaEvent.active, false);
  assert.equal(r.completed, 3);
});

test('Mode 4 (Veritat o Rauxa) resolves cleanly without Pacte del Diable', () => {
  const state = createInitialState({
    roomCode: 'RAUXA-99',
    hostPlayer: { id: 'p1', name: 'Arnau', avatar: 'drac' },
    playStyle: 'p2p'
  });
  addPlayer(state, { id: 'p2', name: 'Mireia', avatar: 'calcot' });
  startGame(state, { forceMode: 'rauxa', totalRounds: 2 }, () => 0.4);

  const hotId = state.round.hotSeatId;
  const guesserId = state.players.find((p) => p.id !== hotId).id;

  applyPlayerAction(state, hotId, { type: 'RAUXA_HOTSEAT', optionIndex: 2 });
  applyPlayerAction(state, guesserId, { type: 'RAUXA_PREDICT', optionIndex: 0 });

  assert.equal(state.phase, 'round_result');
  assert.equal(state.lastResult.success, false);
  assert.equal(state.barretines, 2);
  assert.equal(state.lastResult.pact, undefined, 'Pacte del Diable should be removed');

  startNextRound(state);
  assert.equal(state.phase, 'playing');
  assert.equal(state.roundIndex, 2);
});

test('Default match has 4 unique rounds and configurable caganerRounds repeats Caganer first', () => {
  assert.deepEqual(buildRoundQueue(['caganer', 'tio', 'coartada', 'rauxa'], 1), ['caganer', 'tio', 'coartada', 'rauxa']);
  assert.deepEqual(buildRoundQueue(['caganer', 'tio', 'coartada', 'rauxa'], 3), ['caganer', 'caganer', 'caganer', 'tio', 'coartada', 'rauxa']);

  const state = createInitialState({
    roomCode: 'MIX-42',
    hostPlayer: { id: 'p1', name: 'Quim', avatar: 'gegant' },
    playStyle: 'solo'
  });
  startGame(state, { allowedModes: ['caganer', 'rauxa'], caganerRounds: 2 });
  assert.equal(state.totalRounds, 3);
  assert.equal(state.round.mode, 'caganer');
  startNextRound(state);
  assert.equal(state.round.mode, 'caganer');
  startNextRound(state);
  assert.equal(state.round.mode, 'rauxa');
  startNextRound(state);
  assert.equal(state.phase, 'game_over');
});

test('Expanded Catalan content database contains rich randomized prompts', () => {
  const validSpices = new Set(['vermut', 'correfoc', 'raval']);
  const checkUniqueIds = (list, label) => {
    const ids = new Set();
    for (const item of list) {
      assert.ok(item.id, `${label}: missing id`);
      assert.equal(ids.has(item.id), false, `${label}: duplicate id ${item.id}`);
      ids.add(item.id);
    }
  };

  assert.ok(CAGANER_SPECTRUMS.length >= 44, `Expected >=44 spectrums, got ${CAGANER_SPECTRUMS.length}`);
  checkUniqueIds(CAGANER_SPECTRUMS, 'CAGANER_SPECTRUMS');
  for (const sp of CAGANER_SPECTRUMS) {
    assert.ok(validSpices.has(sp.spice), `Invalid spice ${sp.spice} on ${sp.id}`);
    assert.ok(sp.left?.ca && sp.right?.ca, `Missing left/right on ${sp.id}`);
    assert.equal(sp.hints?.ca?.length, 3, `Expected 3 hints on ${sp.id}`);
  }

  assert.ok(COARTADA_CASES.length >= 16, `Expected >=16 Coartada cases, got ${COARTADA_CASES.length}`);
  checkUniqueIds(COARTADA_CASES, 'COARTADA_CASES');
  for (const k of COARTADA_CASES) {
    assert.ok(validSpices.has(k.spice), `Invalid spice ${k.spice} on ${k.id}`);
    assert.ok(k.headline?.ca && k.brief?.ca, `Missing headline/brief on ${k.id}`);
    assert.equal(k.clues?.length, 6, `Expected 6 clues on ${k.id}`);
    assert.equal(k.questions?.length, 3, `Expected 3 questions on ${k.id}`);
    for (const q of k.questions) {
      assert.ok(q.q?.ca, `Missing question text on ${k.id}`);
      assert.equal(q.options?.length, 4, `Expected 4 options on ${k.id}`);
    }
  }

  assert.ok(TIO_CONTROLS.length >= 40, `Expected >=40 Tió controls, got ${TIO_CONTROLS.length}`);
  checkUniqueIds(TIO_CONTROLS, 'TIO_CONTROLS');
  for (const ctrl of TIO_CONTROLS) {
    assert.ok(['tap', 'toggle', 'slider'].includes(ctrl.type), `Invalid type ${ctrl.type} on ${ctrl.id}`);
    assert.ok(ctrl.label?.ca && ctrl.verb?.ca, `Missing label/verb on ${ctrl.id}`);
    assert.match(ctrl.color, /^#[0-9A-Fa-f]{6}$/, `Invalid color on ${ctrl.id}`);
    if (ctrl.type === 'toggle' || ctrl.type === 'slider') {
      assert.ok(ctrl.verb.ca.includes('{v}'), `Missing {v} placeholder on ${ctrl.id}`);
    }
  }

  assert.ok(RAUXA_DILEMMAS.length >= 36, `Expected >=36 Rauxa dilemmas, got ${RAUXA_DILEMMAS.length}`);
  checkUniqueIds(RAUXA_DILEMMAS, 'RAUXA_DILEMMAS');
  for (const d of RAUXA_DILEMMAS) {
    assert.ok(validSpices.has(d.spice), `Invalid spice ${d.spice} on ${d.id}`);
    assert.ok(d.prompt?.ca, `Missing prompt on ${d.id}`);
    assert.equal(d.options?.length, 4, `Expected 4 options on ${d.id}`);
  }

  for (const [key, list] of Object.entries(ROUND_HEADLINES)) {
    assert.ok(Array.isArray(list) && list.length >= 4, `Expected >=4 headlines for ${key}`);
  }
});

test('Mode TV buildTvView never leaks secret targets, private clues, phone boards, or hot-seat choices', () => {
  assert.equal(
    buildTvUrl('', 'https://lemonzi.github.io/la-colla/'),
    'https://lemonzi.github.io/la-colla/tv'
  );
  assert.equal(
    buildTvUrl('PORRO42-A7K2', 'https://lemonzi.github.io/la-colla/'),
    'https://lemonzi.github.io/la-colla/tv/#r=PORRO42-A7K2'
  );
  assert.equal(
    buildRoomUrl('PORRO42-A7K2', 'https://lemonzi.github.io/la-colla/tv'),
    'https://lemonzi.github.io/la-colla/#r=PORRO42-A7K2'
  );
  assert.equal(
    buildRoomUrl('PORRO42-A7K2', 'https://lemonzi.github.io/la-colla/tv/'),
    'https://lemonzi.github.io/la-colla/#r=PORRO42-A7K2'
  );
  assert.equal(
    buildRoomUrl('PORRO42-A7K2', 'https://lemonzi.github.io/la-colla/tv/index.html'),
    'https://lemonzi.github.io/la-colla/#r=PORRO42-A7K2'
  );
  assert.equal(
    buildRoomUrl('PORRO42-A7K2', 'https://lemonzi.github.io/la-colla/tv.html'),
    'https://lemonzi.github.io/la-colla/#r=PORRO42-A7K2'
  );

  const state = createInitialState({
    roomCode: 'TV-10',
    hostPlayer: { id: 'p1', name: 'Laia', avatar: 'diable' },
    playStyle: 'p2p'
  });
  addPlayer(state, { id: 'p2', name: 'Marc', avatar: 'gegant' });

  // Caganer: secretTarget must NEVER appear on TV!
  startGame(state, { forceMode: 'caganer', totalRounds: 4 }, () => 0.3);
  const tvCag = buildTvView(state);
  assert.equal(tvCag.isTv, true);
  assert.equal('secretTarget' in tvCag.round, false);

  // Coartada: myClues / secretClues must NEVER appear on TV!
  startNextRound(state, 'coartada', () => 0.3);
  const tvCoa = buildTvView(state);
  assert.equal('myClues' in tvCoa.round, false);
  assert.equal('secretClues' in tvCoa.round, false);

  // Tió: individual phone boards/orders must NEVER appear on TV!
  startNextRound(state, 'tio', () => 0.3);
  const tvTio = buildTvView(state);
  assert.equal('myBoard' in tvTio.round, false);
  assert.equal('myOrder' in tvTio.round, false);

  // Rauxa: hotSeatChoice must NEVER appear on TV during play!
  startNextRound(state, 'rauxa', () => 0.3);
  applyPlayerAction(state, state.round.hotSeatId, { type: 'RAUXA_HOTSEAT', optionIndex: 2 });
  const tvRauxa = buildTvView(state);
  assert.equal('hotSeatChoice' in tvRauxa.round, false);
  assert.equal('myChoice' in tvRauxa.round, false);
});

test('Jackbox TV-Host mode starts with 0 players and promotes first phone to Cap de Colla controller', () => {
  const state = createInitialState({
    roomCode: 'SOFA-99',
    hostPlayer: null,
    playStyle: 'tv'
  });
  assert.equal(state.players.length, 0);

  addPlayer(state, { id: 'p1', name: 'Berta', avatar: 'graller' });
  addPlayer(state, { id: 'p2', name: 'Pol', avatar: 'drac' });
  assert.equal(buildPlayerView(state, 'p1').isController, true);
  assert.equal(buildPlayerView(state, 'p2').isController, false);

  // If Cap de Colla leaves in lobby, second player automatically takes over
  removeOrMarkOffline(state, 'p1');
  assert.equal(state.players.length, 1);
  assert.equal(buildPlayerView(state, 'p2').isController, true);
});

test('MQTT 3.1.1 packet encoder & streaming parser handle large fragmented Catalan UTF-8 JSON payloads', () => {
  const conn = encodeMqttConnect('lc_test_01', 25);
  assert.equal(conn[0], 0x10);
  const sub = encodeMqttSubscribe(1, ['lacolla/v1/foc42/to-host']);
  assert.equal(sub[0], 0x82);

  // Build a realistic >2 KB Catalan STATE_VIEW JSON with accents and special punctuation
  const bigPayload = JSON.stringify({
    kind: 'STATE_VIEW',
    view: {
      roomCode: 'PORRO42-A7K2',
      clue: 'Demanar quètxup pels calçots a la plaça de Gràcia — l·l, à, è, é, í, ò, ó, ú, ç!',
      pad: 'Festa Major de Barcelona! '.repeat(90)
    }
  });
  const pub1 = encodeMqttPublish('lacolla/v1/porro42-a7k2/to/p_1234', bigPayload);
  const pub2 = encodeMqttPublish('lacolla/v1/porro42-a7k2/tv', JSON.stringify({ ok: true }));

  // Coalesce both packets and slice into arbitrary tiny chunks to simulate fragmented WS frames
  const combined = new Uint8Array(pub1.length + pub2.length);
  combined.set(pub1, 0);
  combined.set(pub2, pub1.length);

  const parser = new MqttPacketParser();
  const decoded = [];
  for (let i = 0; i < combined.length; i += 37) {
    decoded.push(...parser.push(combined.subarray(i, Math.min(combined.length, i + 37))));
  }

  assert.equal(decoded.length, 2);
  assert.equal(decoded[0].topic, 'lacolla/v1/porro42-a7k2/to/p_1234');
  assert.deepEqual(JSON.parse(decoded[0].payload), JSON.parse(bigPayload));
  assert.equal(decoded[1].topic, 'lacolla/v1/porro42-a7k2/tv');
  assert.deepEqual(JSON.parse(decoded[1].payload), { ok: true });
});
