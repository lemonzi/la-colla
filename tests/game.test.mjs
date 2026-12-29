import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import {
  AVATARS,
  BOMBA_PROMPTS_DB,
  CAGANER_SPECTRUMS,
  COARTADA_CASES,
  DITES_DB,
  MODE_META,
  PACKS,
  PACK_IDS,
  PREU_JUST_DB,
  QUI_COLLA_DB,
  RAUXA_DILEMMAS,
  ROUND_HEADLINES,
  SPICE_LEVELS,
  TIO_CONTROLS,
  filterByPacks
} from '../public/js/content.js';
import {
  BOMBA_DURATION_MS,
  COARTADA_PREP_MS,
  DEFAULT_ALLOWED_MODES,
  MAX_PLAYERS,
  MODE_ORDER,
  SOFT_TIMER_MS,
  TIO_BLITZ_MS,
  addPlayer,
  applyPlayerAction,
  buildPlayerView,
  buildRoundQueue,
  buildTvView,
  createInitialState,
  getSkipVoteStatus,
  normalizeModeRounds,
  pickWeightedBySpice,
  removeOrMarkOffline,
  replacePlayerId,
  runBotStep,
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
  isSoloTestMatch,
  isTelemetryEnabled,
  resetTelemetrySession,
  trackError,
  trackFailover,
  trackMatchEnd,
  trackMatchStart,
  trackRoundStart
} from '../public/js/telemetry.js';
import {
  buildInviteUrl,
  buildRoomUrl,
  buildTvUrl,
  describeQrCompactness,
  extractRoomId,
  packSignal,
  unpackSignal
} from '../public/js/sdp-codec.js';
import {
  applyHostConfigPatch,
  escapeHtml,
  formatNumCa,
  renderPorroGaugeSvg
} from '../public/js/ui-shared.js';
import {
  clearLazyImportCache,
  createStatusAnnouncer,
  formatUserError,
  lazyImport
} from '../public/js/resilience.js';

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
    applyPlayerAction(st, 'p1', { type: 'CAGANER_CLUE', clue: 'A' }, () => seed);
    applyPlayerAction(st, 'p2', { type: 'CAGANER_CLUE', clue: 'B' }, () => seed);
    applyPlayerAction(st, 'p3', { type: 'CAGANER_CLUE', clue: 'C' }, () => seed);
    picked.add(st.round.clueGiverId);
  }
  assert.ok(picked.size >= 2, `Expected random Round 1 guessing order across seeds, got ${[...picked]}`);

  const state = createInitialState({
    roomCode: 'FOC-11',
    hostPlayer: { id: 'p1', name: 'Jordi', avatar: 'diable' },
    playStyle: 'p2p'
  });
  addPlayer(state, { id: 'p2', name: 'Laia', avatar: 'gegant' });
  addPlayer(state, { id: 'p3', name: 'Marc', avatar: 'graller' });

  startGame(state, { forceMode: 'caganer' }, () => 0.5);
  assert.equal(state.round.mode, 'caganer');
  assert.equal(state.round.cards.length, 3, 'All 3 humans get simultaneous clue cards');
  assert.equal(new Set(state.round.cards.map((c) => c.spectrum.id)).size, 3, 'Each card must have a unique spectrum');

  const p1View = buildPlayerView(state, 'p1');
  const p2View = buildPlayerView(state, 'p2');
  assert.equal(typeof p1View.round.secretTarget, 'number');
  assert.equal(typeof p2View.round.secretTarget, 'number');
  assert.notEqual(p1View.round.spectrum.id, p2View.round.spectrum.id);

  // Submit all 3 clues in parallel
  applyPlayerAction(state, 'p1', { type: 'CAGANER_CLUE', clue: 'Posar quètxup als calçots' });
  assert.equal(state.round.subPhase, 'clue');
  applyPlayerAction(state, 'p2', { type: 'CAGANER_CLUE', clue: 'Fer un pilar a la platja' });
  assert.equal(state.round.subPhase, 'clue');
  applyPlayerAction(state, 'p3', { type: 'CAGANER_CLUE', clue: 'Portar fuet al cine' });
  assert.equal(state.round.subPhase, 'guess');

  // Cycle through all 3 cards: guess -> card_reveal -> CAGANER_NEXT_CARD -> ... -> round_result
  for (let cardIdx = 0; cardIdx < 3; cardIdx++) {
    assert.equal(state.round.subPhase, 'guess');
    const giverId = state.round.clueGiverId;
    const otherId = state.players.find((p) => p.id !== giverId).id;
    assert.equal(typeof buildPlayerView(state, giverId).round.secretTarget, 'number');
    assert.equal(buildPlayerView(state, otherId).round.secretTarget, null, 'Secret target must never leak to guessers');
    assert.equal(buildTvView(state).round.secretTarget, undefined, 'TV must never leak secretTarget during guess');

    const target = state.round.secretTarget;
    for (const p of state.players) {
      if (p.id === giverId) continue;
      applyPlayerAction(state, p.id, { type: 'CAGANER_SLIDE', value: target + 2, lock: true });
    }

    if (cardIdx < 2) {
      assert.equal(state.round.subPhase, 'card_reveal');
      assert.equal(typeof buildTvView(state).round.secretTarget, 'number');
      applyPlayerAction(state, 'p1', { type: 'CAGANER_NEXT_CARD' });
    }
  }

  assert.equal(state.phase, 'round_result');
  assert.equal(state.lastResult.success, true);
  assert.equal(state.lastResult.revealData.cardSummaries.length, 3);
  assert.equal(state.castellTier, 3);
});

test('Mode 2 (La Coartada) pauses in briefing with scenario shown, gives 65s prep, and passes on consensus', () => {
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
  const p1Brief = buildPlayerView(state, 'p1').round;
  const tvBrief = buildTvView(state).round;
  assert.ok(p1Brief.kase?.headline?.ca && p1Brief.kase?.brief?.ca, 'Player briefing must show scenario');
  assert.ok(tvBrief.kase?.headline?.ca && tvBrief.kase?.brief?.ca, 'TV briefing must show scenario');
  assert.equal(p1Brief.myClues.length, 0, 'Clues stay hidden during briefing');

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

const EXPECTED_PACK_IDS = [
  'barcelona', 'girona', 'banyoles', 'costa_brava',
  'tarragona', 'lleida', 'pirineu', 'valles',
  'sobretaula', 'festa', 'nadal', 'cap_dany'
];
const VALID_SPICES = new Set(['vermut', 'correfoc', 'raval']);

function countByPack(items) {
  const counts = Object.fromEntries(EXPECTED_PACK_IDS.map((p) => [p, 0]));
  for (const item of items) {
    if (item.pack in counts) counts[item.pack] += 1;
  }
  return counts;
}

function assertUniqueIds(list, label) {
  const ids = new Set();
  for (const item of list) {
    assert.ok(typeof item.id === 'string' && item.id.length > 0, `${label}: missing id`);
    assert.equal(ids.has(item.id), false, `${label}: duplicate id ${item.id}`);
    ids.add(item.id);
  }
}

test('PACKS, MODE_ORDER, DEFAULT_ALLOWED_MODES and MODE_META expose the full 8-mode / 12-pack contract', () => {
  assert.deepEqual(PACK_IDS, EXPECTED_PACK_IDS);
  assert.equal(PACKS.length, 12);
  for (const p of PACKS) {
    assert.ok(p.label?.ca && p.tagline?.ca, `Missing ca label/tagline on pack ${p.id}`);
  }

  assert.deepEqual(MODE_ORDER, [
    'caganer',
    'coartada',
    'tio',
    'rauxa',
    'dites',
    'bomba',
    'qui_colla',
    'preu_just'
  ]);
  assert.deepEqual(DEFAULT_ALLOWED_MODES, ['caganer', 'dites', 'bomba', 'qui_colla', 'preu_just']);

  for (const modeId of MODE_ORDER) {
    const meta = MODE_META[modeId];
    assert.ok(meta, `Missing MODE_META for ${modeId}`);
    assert.equal(meta.icon, modeId, `MODE_META.${modeId}.icon must equal mode id`);
    assert.ok(meta.title?.ca && meta.subtitle?.ca, `Missing ca title/subtitle on MODE_META.${modeId}`);
  }
  assert.ok(Array.isArray(MODE_META.bomba.briefingSteps) && MODE_META.bomba.briefingSteps.length >= 2);
  assert.ok(typeof MODE_META.bomba.durationSec === 'number' && MODE_META.bomba.durationSec > 0);
});

test('Strict content-db.js pack & spice schema validation covers all 7 packs', () => {
  const datasets = [
    ['CAGANER_SPECTRUMS', CAGANER_SPECTRUMS],
    ['COARTADA_CASES', COARTADA_CASES],
    ['TIO_CONTROLS', TIO_CONTROLS],
    ['RAUXA_DILEMMAS', RAUXA_DILEMMAS]
  ];

  for (const [label, list] of datasets) {
    assertUniqueIds(list, label);
    for (const item of list) {
      assert.ok(PACK_IDS.includes(item.pack), `${label}: invalid pack "${item.pack}" on ${item.id}`);
      if (label !== 'TIO_CONTROLS') {
        assert.ok(VALID_SPICES.has(item.spice), `${label}: invalid spice "${item.spice}" on ${item.id}`);
      }
    }
    const counts = countByPack(list);
    for (const packId of EXPECTED_PACK_IDS) {
      assert.ok(counts[packId] >= 1, `${label}: expected >= 1 item in pack "${packId}", got ${counts[packId]}`);
    }
  }

  // Ensure Girona, Banyoles, and Costa Brava have real coverage (not token singletons)
  const coreCombined = [...CAGANER_SPECTRUMS, ...COARTADA_CASES, ...TIO_CONTROLS, ...RAUXA_DILEMMAS];
  const combinedCounts = countByPack(coreCombined);
  for (const packId of EXPECTED_PACK_IDS) {
    assert.ok(
      combinedCounts[packId] >= 10,
      `content-db combined: expected >= 10 items in "${packId}", got ${combinedCounts[packId]}`
    );
  }

  const requiredNewHeadlineKeys = [
    'dites_win',
    'dites_tricked',
    'dites_fail',
    'bomba_win',
    'bomba_boom',
    'qui_colla_consensus',
    'qui_colla_split',
    'preu_just_bullseye',
    'preu_just_close',
    'preu_just_miss'
  ];
  for (const key of requiredNewHeadlineKeys) {
    assert.ok(Array.isArray(ROUND_HEADLINES[key]) && ROUND_HEADLINES[key].length >= 4, `Missing headlines for ${key}`);
  }
});

test('Strict new-modes-db.js schema validation (DITES, BOMBA, QUI_COLLA, PREU_JUST)', () => {
  // DITES_DB >= 32, 3 fakeHints
  assert.ok(DITES_DB.length >= 32, `Expected DITES_DB >= 32, got ${DITES_DB.length}`);
  assertUniqueIds(DITES_DB, 'DITES_DB');
  for (const item of DITES_DB) {
    assert.ok(VALID_SPICES.has(item.spice), `DITES_DB: invalid spice ${item.spice} on ${item.id}`);
    assert.ok(PACK_IDS.includes(item.pack), `DITES_DB: invalid pack ${item.pack} on ${item.id}`);
    assert.ok(['dita', 'mot'].includes(item.kind), `DITES_DB: invalid kind ${item.kind} on ${item.id}`);
    assert.ok(item.prompt?.ca && item.answer?.ca, `DITES_DB: missing prompt/answer on ${item.id}`);
    assert.equal(item.fakeHints?.length, 3, `DITES_DB: expected 3 fakeHints on ${item.id}`);
    for (const h of item.fakeHints) {
      assert.ok(typeof h?.ca === 'string' && h.ca.trim().length > 0, `DITES_DB: empty fakeHint on ${item.id}`);
    }
  }

  // BOMBA_PROMPTS_DB >= 32, 2 examples
  assert.ok(BOMBA_PROMPTS_DB.length >= 32, `Expected BOMBA_PROMPTS_DB >= 32, got ${BOMBA_PROMPTS_DB.length}`);
  assertUniqueIds(BOMBA_PROMPTS_DB, 'BOMBA_PROMPTS_DB');
  for (const item of BOMBA_PROMPTS_DB) {
    assert.ok(VALID_SPICES.has(item.spice), `BOMBA_PROMPTS_DB: invalid spice ${item.spice} on ${item.id}`);
    assert.ok(PACK_IDS.includes(item.pack), `BOMBA_PROMPTS_DB: invalid pack ${item.pack} on ${item.id}`);
    assert.ok(item.category?.ca, `BOMBA_PROMPTS_DB: missing category on ${item.id}`);
    assert.equal(item.examples?.length, 2, `BOMBA_PROMPTS_DB: expected 2 examples on ${item.id}`);
    for (const ex of item.examples) {
      assert.ok(typeof ex?.ca === 'string' && ex.ca.trim().length > 0, `BOMBA_PROMPTS_DB: empty example on ${item.id}`);
    }
  }

  // QUI_COLLA_DB >= 36
  assert.ok(QUI_COLLA_DB.length >= 36, `Expected QUI_COLLA_DB >= 36, got ${QUI_COLLA_DB.length}`);
  assertUniqueIds(QUI_COLLA_DB, 'QUI_COLLA_DB');
  for (const item of QUI_COLLA_DB) {
    assert.ok(VALID_SPICES.has(item.spice), `QUI_COLLA_DB: invalid spice ${item.spice} on ${item.id}`);
    assert.ok(PACK_IDS.includes(item.pack), `QUI_COLLA_DB: invalid pack ${item.pack} on ${item.id}`);
    assert.ok(item.prompt?.ca, `QUI_COLLA_DB: missing prompt on ${item.id}`);
  }

  // PREU_JUST_DB >= 28, answer within [min, max]
  assert.ok(PREU_JUST_DB.length >= 28, `Expected PREU_JUST_DB >= 28, got ${PREU_JUST_DB.length}`);
  assertUniqueIds(PREU_JUST_DB, 'PREU_JUST_DB');
  for (const item of PREU_JUST_DB) {
    assert.ok(VALID_SPICES.has(item.spice), `PREU_JUST_DB: invalid spice ${item.spice} on ${item.id}`);
    assert.ok(PACK_IDS.includes(item.pack), `PREU_JUST_DB: invalid pack ${item.pack} on ${item.id}`);
    assert.ok(item.question?.ca && item.note?.ca, `PREU_JUST_DB: missing question/note on ${item.id}`);
    assert.equal(typeof item.unit, 'string', `PREU_JUST_DB: missing unit on ${item.id}`);
    assert.ok(item.unit.trim().length > 0, `PREU_JUST_DB: empty unit on ${item.id}`);
    assert.ok(Number.isFinite(item.min) && Number.isFinite(item.max) && item.min < item.max, `PREU_JUST_DB: bad range on ${item.id}`);
    assert.ok(Number.isFinite(item.step) && item.step > 0, `PREU_JUST_DB: bad step on ${item.id}`);
    assert.ok(
      Number.isFinite(item.answer) && item.answer >= item.min && item.answer <= item.max,
      `PREU_JUST_DB: answer ${item.answer} out of [${item.min}, ${item.max}] on ${item.id}`
    );
  }

  // Full 7-pack coverage inside every new-mode dataset
  for (const [label, list] of [
    ['DITES_DB', DITES_DB],
    ['BOMBA_PROMPTS_DB', BOMBA_PROMPTS_DB],
    ['QUI_COLLA_DB', QUI_COLLA_DB],
    ['PREU_JUST_DB', PREU_JUST_DB]
  ]) {
    const counts = countByPack(list);
    for (const packId of EXPECTED_PACK_IDS) {
      assert.ok(counts[packId] >= 3, `${label}: expected >= 3 items in pack "${packId}", got ${counts[packId]}`);
    }
  }
});

test('filterByPacks filters strictly, falls back safely on empty/unmatched input, and wires through engine views', () => {
  const sample = [
    { id: '1', pack: 'girona' },
    { id: '2', pack: 'banyoles' },
    { id: '3', pack: 'costa_brava' }
  ];

  assert.deepEqual(filterByPacks(sample, ['girona']).map((x) => x.id), ['1']);
  assert.deepEqual(filterByPacks(sample, ['girona', 'banyoles']).map((x) => x.id), ['1', '2']);
  assert.deepEqual(filterByPacks(sample, []).map((x) => x.id), ['1', '2', '3']);
  assert.deepEqual(filterByPacks(sample, null).map((x) => x.id), ['1', '2', '3']);
  assert.deepEqual(filterByPacks(sample, ['nonexistent_pack']).map((x) => x.id), ['1', '2', '3']);

  const state = createInitialState({
    roomCode: 'GIR-1',
    hostPlayer: { id: 'p1', name: 'Núria', avatar: 'diable' },
    playStyle: 'p2p',
    allowedPacks: ['girona']
  });
  assert.deepEqual(state.allowedPacks, ['girona']);
  assert.deepEqual(state.allowedModes, ['caganer', 'dites', 'bomba', 'qui_colla', 'preu_just']);
  assert.deepEqual(buildPlayerView(state, 'p1').allowedPacks, ['girona']);
  assert.deepEqual(buildTvView(state).allowedPacks, ['girona']);

  startGame(state, { forceMode: 'dites', allowedPacks: ['banyoles'] }, () => 0.1);
  assert.deepEqual(state.allowedPacks, ['banyoles']);
  assert.equal(state.round.item.pack, 'banyoles');
});

test('Mode 5 (Dites i Mots) transitions write -> vote, blocks self-vote, hides secrets, and reveals fools', () => {
  const state = createInitialState({
    roomCode: 'DIT-1',
    hostPlayer: { id: 'p1', name: 'Laia', avatar: 'diable' },
    playStyle: 'p2p'
  });
  addPlayer(state, { id: 'p2', name: 'Oriol', avatar: 'gegant' });
  addPlayer(state, { id: 'p3', name: 'Marta', avatar: 'iaia' });

  startGame(state, { forceMode: 'dites', totalRounds: 2 }, () => 0.1);
  assert.equal(state.round.mode, 'dites');
  assert.equal(state.round.subPhase, 'write');

  const p1WriteView = buildPlayerView(state, 'p1');
  assert.equal('answer' in p1WriteView.round, false);
  assert.equal(p1WriteView.round.fakeHints.length, 3);

  applyPlayerAction(state, 'p1', { type: 'DITES_SUBMIT', text: 'Menjar calçots amb forquilla' });
  assert.equal(state.round.subPhase, 'write', 'Must wait for all players to submit');
  applyPlayerAction(state, 'p2', { type: 'DITES_SUBMIT', text: 'Dormir amb mitjons mullats' });
  applyPlayerAction(state, 'p3', { type: 'DITES_SUBMIT', text: 'Fer cua al Barri Vell' });
  assert.equal(state.round.subPhase, 'vote');

  const p1VoteView = buildPlayerView(state, 'p1');
  assert.equal(p1VoteView.round.options.length, 4);
  for (const opt of p1VoteView.round.options) {
    assert.equal('isReal' in opt, false);
    assert.equal('authorId' in opt, false);
  }
  const ownOption = state.round.options.find((o) => o.authorId === 'p1');
  const realOption = state.round.options.find((o) => o.isReal);
  const p2Option = state.round.options.find((o) => o.authorId === 'p2');
  assert.ok(ownOption && realOption && p2Option);

  // Self-vote must be ignored
  applyPlayerAction(state, 'p1', { type: 'DITES_VOTE', optionId: ownOption.id });
  assert.equal(state.round.votes.p1, undefined, 'Must not allow voting own submission');

  applyPlayerAction(state, 'p1', { type: 'DITES_VOTE', optionId: realOption.id });
  applyPlayerAction(state, 'p2', { type: 'DITES_VOTE', optionId: realOption.id });
  applyPlayerAction(state, 'p3', { type: 'DITES_VOTE', optionId: p2Option.id });

  assert.equal(state.phase, 'round_result');
  assert.equal(state.lastResult.success, true);
  assert.ok(state.lastResult.revealData.answer);
  assert.equal(state.lastResult.revealData.correctIds.length, 2);
  assert.equal(state.lastResult.revealData.options.length, 4);
  assert.ok(state.lastResult.revealData.options.some((o) => o.isReal));
  assert.equal(state.lastResult.revealData.fooledBy.p2, 1);
});

test('Mode 6 (La Bomba) pauses in briefing, guards holder passes, wins at targetPasses, and handles explosion/fuseState', () => {
  const state = createInitialState({
    roomCode: 'BOM-1',
    hostPlayer: { id: 'p1', name: 'Pol', avatar: 'graller' },
    playStyle: 'p2p'
  });
  addPlayer(state, { id: 'p2', name: 'Berta', avatar: 'porro' });
  addPlayer(state, { id: 'p3', name: 'Quim', avatar: 'drac' });

  startGame(state, { forceMode: 'bomba', totalRounds: 3 }, () => 0.2);
  assert.equal(state.round.subPhase, 'briefing');
  assert.equal(state.round.endsAt, null);
  assert.equal(state.round.targetPasses, Math.max(5, state.players.length * 2));
  assert.equal(tickHostTimers(state, Date.now() + 999999), false, 'Timer must stay paused in briefing');

  applyPlayerAction(state, 'p1', { type: 'ROUND_START_TIMER' });
  assert.equal(state.round.subPhase, 'active');
  assert.ok(typeof state.round.endsAt === 'number');
  assert.equal(buildPlayerView(state, 'p1').round.fuseState, 'calm');
  assert.equal('endsAt' in buildPlayerView(state, 'p1').round, false);

  // Non-holder pass must be ignored
  const initialHolder = state.round.holderId;
  const nonHolder = state.players.find((p) => p.id !== initialHolder).id;
  applyPlayerAction(state, nonHolder, { type: 'BOMBA_PASS' });
  assert.equal(state.round.passCount, 0);

  // Valid passes up to targetPasses win the round
  while (state.phase === 'playing') {
    const holder = state.round.holderId;
    const next = state.players.find((p) => p.id !== holder).id;
    applyPlayerAction(state, holder, { type: 'BOMBA_PASS', targetId: next });
  }
  assert.equal(state.phase, 'round_result');
  assert.equal(state.lastResult.success, true);
  assert.equal(state.lastResult.revealData.passCount, state.lastResult.revealData.targetPasses);

  // Test fuseState transitions + explosion losing 1 barretina (< half passes)
  startNextRound(state, 'bomba', () => 0.5);
  applyPlayerAction(state, 'p1', { type: 'ROUND_START_TIMER' });
  const barretinesBefore = state.barretines;
  const duration = state.round.durationMs || BOMBA_DURATION_MS;
  state.round.endsAt = Date.now() + Math.floor(duration * 0.45);
  tickHostTimers(state, Date.now());
  assert.equal(buildPlayerView(state, 'p1').round.fuseState, 'warm');

  state.round.endsAt = Date.now() + Math.floor(duration * 0.15);
  tickHostTimers(state, Date.now());
  assert.equal(buildPlayerView(state, 'p1').round.fuseState, 'panic');

  const boomHolder = state.round.holderId;
  tickHostTimers(state, state.round.endsAt + 10);
  assert.equal(state.phase, 'round_result');
  assert.equal(state.lastResult.success, false);
  assert.equal(state.lastResult.revealData.explodedOnId, boomHolder);
  assert.equal(state.barretines, barretinesBefore - 1);

  // Test explosion with >= half passes spares barretina
  startNextRound(state, 'bomba', () => 0.7);
  applyPlayerAction(state, 'p1', { type: 'ROUND_START_TIMER' });
  const barretinesMid = state.barretines;
  const half = Math.ceil(state.round.targetPasses / 2);
  for (let i = 0; i < half; i++) {
    applyPlayerAction(state, state.round.holderId, { type: 'BOMBA_PASS' });
  }
  tickHostTimers(state, state.round.endsAt + 10);
  assert.equal(state.phase, 'round_result');
  assert.equal(state.lastResult.success, true, 'Reaching half of targetPasses saves the round pels pèls');
  assert.equal(state.lastResult.deltaTier, 1);
  assert.equal(state.barretines, barretinesMid, 'Reaching half of targetPasses should spare the barretina');
});

test('Mode 7 (Qui de la Colla?) awards +1 Castell on >= 50% consensus and handles splits', () => {
  const state = createInitialState({
    roomCode: 'QUI-1',
    hostPlayer: { id: 'p1', name: 'Aina', avatar: 'diable' },
    playStyle: 'p2p'
  });
  addPlayer(state, { id: 'p2', name: 'Jordi', avatar: 'gegant' });
  addPlayer(state, { id: 'p3', name: 'Clàudia', avatar: 'iaia' });

  // Consensus case (2/3 >= 50%)
  startGame(state, { forceMode: 'qui_colla', totalRounds: 2 }, () => 0.3);
  const startTier = state.castellTier;
  applyPlayerAction(state, 'p1', { type: 'QUI_COLLA_VOTE', targetId: 'p2' });
  applyPlayerAction(state, 'p2', { type: 'QUI_COLLA_VOTE', targetId: 'p2' });
  assert.equal(state.phase, 'playing', 'Wait for all players');
  applyPlayerAction(state, 'p3', { type: 'QUI_COLLA_VOTE', targetId: 'p1' });

  assert.equal(state.phase, 'round_result');
  assert.equal(state.lastResult.success, true);
  assert.deepEqual(state.lastResult.revealData.winnerIds, ['p2']);
  assert.equal(state.castellTier, startTier + 1);
  assert.ok(state.lastResult.revealData.consensusRatio >= 0.5);

  // Split case (1/3 each < 50%)
  startNextRound(state, 'qui_colla', () => 0.6);
  const tierBeforeSplit = state.castellTier;
  applyPlayerAction(state, 'p1', { type: 'QUI_COLLA_VOTE', targetId: 'p2' });
  applyPlayerAction(state, 'p2', { type: 'QUI_COLLA_VOTE', targetId: 'p3' });
  applyPlayerAction(state, 'p3', { type: 'QUI_COLLA_VOTE', targetId: 'p1' });

  assert.equal(state.phase, 'round_result');
  assert.equal(state.lastResult.success, false);
  assert.equal(state.lastResult.revealData.winnerIds.length, 3);
  assert.equal(state.castellTier, tierBeforeSplit);
});

test('Mode 8 (El Preu Just) hides answer/note during play, clamps/snaps steps, and scores accuracy tiers', () => {
  const state = createInitialState({
    roomCode: 'PRE-1',
    hostPlayer: { id: 'p1', name: 'Marc', avatar: 'diable' },
    playStyle: 'p2p'
  });
  addPlayer(state, { id: 'p2', name: 'Sara', avatar: 'gegant' });

  // Bullseye (<= 12% of range => +2 Castell)
  startGame(state, { forceMode: 'preu_just', totalRounds: 3 }, () => 0.1);
  const { min, max, step, answer } = state.round.item;
  const range = max - min;
  const pView = buildPlayerView(state, 'p1');
  assert.equal('answer' in pView.round.item, false);
  assert.equal('note' in pView.round.item, false);

  // Clamp beyond max
  applyPlayerAction(state, 'p1', { type: 'PREU_JUST_SLIDE', value: max + 999999, lock: false });
  assert.equal(state.round.guesses.p1.value, max);
  // Clamp below min
  applyPlayerAction(state, 'p1', { type: 'PREU_JUST_SLIDE', value: min - 999999, lock: false });
  assert.equal(state.round.guesses.p1.value, min);
  // Snap to step
  if (step > 1) {
    applyPlayerAction(state, 'p1', { type: 'PREU_JUST_SLIDE', value: min + step * 0.6, lock: false });
    assert.equal((state.round.guesses.p1.value - min) % step, 0);
  }

  const tier0 = state.castellTier;
  applyPlayerAction(state, 'p1', { type: 'PREU_JUST_SLIDE', value: answer, lock: true });
  applyPlayerAction(state, 'p2', { type: 'PREU_JUST_SLIDE', value: answer, lock: true });
  assert.equal(state.phase, 'round_result');
  assert.equal(state.lastResult.success, true);
  assert.equal(state.lastResult.deltaTier, 2);
  assert.equal(state.castellTier, tier0 + 2);
  assert.equal(state.lastResult.revealData.answer, answer);
  assert.ok(state.lastResult.revealData.note);

  // Close (between 12% and 28% => +1 Castell)
  startNextRound(state, 'preu_just', () => 0.25);
  const it2 = state.round.item;
  const r2 = it2.max - it2.min;
  const dir2 = it2.answer + r2 * 0.2 <= it2.max ? 1 : -1;
  const closeVal = it2.answer + dir2 * r2 * 0.2;
  const tier1 = state.castellTier;
  applyPlayerAction(state, 'p1', { type: 'PREU_JUST_SLIDE', value: closeVal, lock: true });
  applyPlayerAction(state, 'p2', { type: 'PREU_JUST_SLIDE', value: closeVal, lock: true });
  assert.equal(state.lastResult.deltaTier, 1);
  assert.equal(state.castellTier, tier1 + 1);

  // Miss (> 28% => -1 barretina)
  startNextRound(state, 'preu_just', () => 0.5);
  const it3 = state.round.item;
  const farVal = Math.abs(it3.max - it3.answer) >= Math.abs(it3.min - it3.answer) ? it3.max : it3.min;
  const barretinesBefore = state.barretines;
  applyPlayerAction(state, 'p1', { type: 'PREU_JUST_SLIDE', value: farVal, lock: true });
  applyPlayerAction(state, 'p2', { type: 'PREU_JUST_SLIDE', value: farVal, lock: true });
  assert.equal(state.lastResult.success, false);
  assert.equal(state.barretines, barretinesBefore - 1);
  assert.ok(range > 0);
});

test('Zero-spoiler guarantee on buildTvView for all 4 new modes', () => {
  const state = createInitialState({
    roomCode: 'ZSP-1',
    hostPlayer: { id: 'p1', name: 'Pau', avatar: 'diable' },
    playStyle: 'p2p'
  });
  addPlayer(state, { id: 'p2', name: 'Gemma', avatar: 'gegant' });

  // dites (write & vote)
  startGame(state, { forceMode: 'dites', totalRounds: 4 }, () => 0.15);
  const tvDitesWrite = buildTvView(state).round;
  assert.equal('answer' in tvDitesWrite, false);
  assert.equal('fakeHints' in tvDitesWrite, false);
  assert.equal('isReal' in tvDitesWrite, false);
  assert.equal('authorId' in tvDitesWrite, false);

  applyPlayerAction(state, 'p1', { type: 'DITES_SUBMIT', text: 'Broma 1' });
  applyPlayerAction(state, 'p2', { type: 'DITES_SUBMIT', text: 'Broma 2' });
  const tvDitesVote = buildTvView(state).round;
  assert.equal(tvDitesVote.subPhase, 'vote');
  assert.equal('answer' in tvDitesVote, false);
  assert.equal(tvDitesVote.options.length, 3);
  for (const opt of tvDitesVote.options) {
    assert.deepEqual(Object.keys(opt).sort(), ['id', 'text']);
    assert.equal('isReal' in opt, false);
    assert.equal('authorId' in opt, false);
    assert.equal('isMine' in opt, false);
  }

  // bomba (briefing & active)
  startNextRound(state, 'bomba', () => 0.25);
  const tvBombaBrief = buildTvView(state).round;
  assert.equal('endsAt' in tvBombaBrief, false);
  assert.equal('durationMs' in tvBombaBrief, false);
  applyPlayerAction(state, 'p1', { type: 'ROUND_START_TIMER' });
  const tvBombaActive = buildTvView(state).round;
  assert.equal('endsAt' in tvBombaActive, false);
  assert.equal('durationMs' in tvBombaActive, false);
  assert.ok(['calm', 'warm', 'panic'].includes(tvBombaActive.fuseState));

  // qui_colla (during voting)
  startNextRound(state, 'qui_colla', () => 0.35);
  applyPlayerAction(state, 'p1', { type: 'QUI_COLLA_VOTE', targetId: 'p2' });
  const tvQui = buildTvView(state).round;
  assert.equal('votes' in tvQui, false);
  assert.deepEqual(tvQui.votedIds, ['p1']);
  assert.equal(tvQui.voteCount, 1);

  // preu_just (during guessing)
  startNextRound(state, 'preu_just', () => 0.45);
  applyPlayerAction(state, 'p1', { type: 'PREU_JUST_SLIDE', value: state.round.item.min, lock: true });
  const tvPreu = buildTvView(state).round;
  assert.equal('answer' in tvPreu, false);
  assert.equal('note' in tvPreu, false);
  assert.equal('answer' in tvPreu.item, false);
  assert.equal('note' in tvPreu.item, false);
  assert.equal('guesses' in tvPreu, false);
  assert.deepEqual(tvPreu.lockedIds, ['p1']);
});

test('Solo Bot Colla supports all 4 new modes cleanly', () => {
  for (const mode of ['dites', 'bomba', 'qui_colla', 'preu_just']) {
    const state = createInitialState({
      roomCode: `BOT-${mode}`,
      hostPlayer: { id: 'p1', name: 'Àlex', avatar: 'diable' },
      playStyle: 'solo'
    });
    startGame(state, { forceMode: mode, totalRounds: 1 }, () => 0.3);
    assert.ok(state.players.some((p) => p.isBot), `Expected bots in solo ${mode}`);
    if (mode === 'bomba') {
      applyPlayerAction(state, 'p1', { type: 'ROUND_START_TIMER' });
    }
    const acted = runBotStep(state, () => 0.4);
    if (mode === 'dites' || mode === 'qui_colla' || mode === 'preu_just') {
      assert.equal(acted, true, `Expected bot to act in solo ${mode}`);
    } else if (mode === 'bomba') {
      // Bot acts whenever it holds the bomb
      const holder = state.players.find((p) => p.id === state.round.holderId);
      assert.equal(acted, Boolean(holder?.isBot));
    }
  }
});

test('Static hygiene: zero v19-v27 leftovers, hidden visible UI version, and zero unexpected non-Latin chars', () => {
  const publicDir = path.resolve(process.cwd(), 'public');
  const walk = (dir) =>
    fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) return entry.name === 'vendor' ? [] : walk(full);
      return /\.(js|mjs|css|html|json)$/.test(entry.name) ? [full] : [];
    });

  const nonLatinScriptRe =
    /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}\p{Script=Cyrillic}\p{Script=Greek}\p{Script=Arabic}\p{Script=Hebrew}\p{Script=Devanagari}\p{Script=Thai}]/gu;

  const staleVersionHits = [];
  const scriptHits = [];
  for (const file of walk(publicDir)) {
    const rel = path.relative(process.cwd(), file);
    const content = fs.readFileSync(file, 'utf8');
    if (/\b(?:v19|v22|v23|v24|v25|v26|v27|v28|v29|v30|v31|v32)\b|\?v=(?:19|22|23|24|25|26|27|28|29|30|31|32)\b/.test(content)) {
      staleVersionHits.push(rel);
    }
    const bad = content.match(nonLatinScriptRe);
    if (bad) {
      scriptHits.push(`${rel}: ${[...new Set(bad)].join('')}`);
    }
  }

  for (const htmlRel of ['public/index.html', 'public/tv.html', 'public/tv/index.html']) {
    const html = fs.readFileSync(path.resolve(process.cwd(), htmlRel), 'utf8');
    const bodyText = html.replace(/<script[\s\S]*?<\/script>/g, '').replace(/<link[^>]*>/g, '');
    assert.equal(/\bv\d+\b/.test(bodyText), false, `Visible version number found in ${htmlRel}`);
  }
  const appJs = fs.readFileSync(path.resolve(process.cwd(), 'public/js/app.js'), 'utf8');
  assert.equal(/console\.info\('\[LA COLLA\] v35'\)/.test(appJs), true, 'app.js must console.info version');
  assert.equal(/>\s*v35\s*</.test(appJs), false, 'app.js must not render visible v35 badge');

  const tvJs = fs.readFileSync(path.resolve(process.cwd(), 'public/js/tv-app.js'), 'utf8');
  assert.equal(/console\.info\('\[LA COLLA\] v35 · Mode TV'\)/.test(tvJs), true, 'tv-app.js must console.info version');

  assert.deepEqual(staleVersionHits, [], `Found leftover v19-v32 references in: ${staleVersionHits.join(', ')}`);
  assert.deepEqual(scriptHits, [], `Found unexpected non-Latin characters in: ${scriptHits.join('; ')}`);
});

test('v23: normalizeModeRounds, per-mode buildRoundQueue, view propagation, and enriched Nadal pack', () => {
  const norm = normalizeModeRounds({ caganer: 0, coartada: 9, dites: 2, bomba: '3', tio: NaN }, 2);
  assert.equal(norm.caganer, 1);
  assert.equal(norm.coartada, 4);
  assert.equal(norm.dites, 2);
  assert.equal(norm.bomba, 3);
  assert.equal(norm.tio, 1);
  assert.equal(norm.rauxa, 1);
  assert.equal(norm.qui_colla, 1);
  assert.equal(norm.preu_just, 1);
  assert.equal(normalizeModeRounds(null, 3).caganer, 3);
  assert.equal(normalizeModeRounds({ dites: 2 }, 4).caganer, 4);

  const qObj = buildRoundQueue(['caganer', 'coartada', 'dites'], { caganer: 2, coartada: 3, dites: 1 });
  assert.deepEqual(qObj, ['caganer', 'caganer', 'coartada', 'coartada', 'coartada', 'dites']);

  const qLegacy = buildRoundQueue(['caganer', 'coartada'], 3);
  assert.deepEqual(qLegacy, ['caganer', 'caganer', 'caganer', 'coartada']);

  const state = createInitialState({
    roomCode: 'NAD-23',
    hostPlayer: { id: 'p1', name: 'Laia', avatar: 'diable' },
    playStyle: 'p2p',
    allowedModes: ['coartada', 'preu_just'],
    allowedPacks: ['nadal'],
    modeRounds: { coartada: 2, preu_just: 3 }
  });
  assert.equal(state.modeRounds.coartada, 2);
  assert.equal(state.modeRounds.preu_just, 3);
  assert.deepEqual(buildPlayerView(state, 'p1').modeRounds, state.modeRounds);
  assert.deepEqual(buildTvView(state).modeRounds, state.modeRounds);

  startGame(state, { modeRounds: { coartada: 2, preu_just: 2 } }, () => 0.15);
  assert.deepEqual(state.roundQueue, ['coartada', 'coartada', 'preu_just', 'preu_just']);
  assert.equal(state.totalRounds, 4);

  // Verify Coartada title is no longer restricted to Festa Major
  assert.equal(MODE_META.coartada.title.ca, 'La Coartada');
  assert.equal(/pistes secretes/i.test(MODE_META.coartada.subtitle.ca), false);

  // Verify enriched Nadal pack coverage across all 8 datasets
  const nadalCount = (arr) => arr.filter((x) => x.pack === 'nadal').length;
  assert.ok(nadalCount(CAGANER_SPECTRUMS) >= 10);
  assert.ok(nadalCount(COARTADA_CASES) >= 4);
  assert.ok(nadalCount(TIO_CONTROLS) >= 8);
  assert.ok(nadalCount(RAUXA_DILEMMAS) >= 8);
  assert.ok(nadalCount(DITES_DB) >= 8);
  assert.ok(nadalCount(BOMBA_PROMPTS_DB) >= 8);
  assert.ok(nadalCount(QUI_COLLA_DB) >= 10);
  assert.ok(nadalCount(PREU_JUST_DB) >= 8);
});

test('v24: pickWeightedBySpice heavily favors Raval items, addPlayer auto-assigns unique avatars, and sobretaula is renamed', () => {
  // Deterministic sweep across 100 uniform quantiles in [0, 1)
  const ravalCounts = { vermut: 0, correfoc: 0, raval: 0 };
  for (let i = 0; i < 100; i++) {
    const picked = pickWeightedBySpice(RAUXA_DILEMMAS, new Set(), 'raval', () => (i + 0.5) / 100);
    ravalCounts[picked.spice] = (ravalCounts[picked.spice] || 0) + 1;
  }
  assert.ok(
    ravalCounts.raval > ravalCounts.correfoc && ravalCounts.correfoc > ravalCounts.vermut,
    `Expected raval > correfoc > vermut weights, got ${JSON.stringify(ravalCounts)}`
  );
  assert.ok(ravalCounts.raval >= 65, `Expected raval share >= 65%, got ${ravalCounts.raval}%`);

  // In vermut mode, pool is filtered to vermut only
  const vermutOnly = RAUXA_DILEMMAS.filter((x) => x.spice === 'vermut');
  for (let i = 0; i < 20; i++) {
    const picked = pickWeightedBySpice(vermutOnly, new Set(), 'vermut', () => (i + 0.25) / 20);
    assert.equal(picked.spice, 'vermut');
  }

  // Auto-distinct avatars in addPlayer when omitted or colliding
  const st = createInitialState({
    roomCode: 'AVT-24',
    hostPlayer: { id: 'p1', name: 'Aina', avatar: '' },
    playStyle: 'p2p'
  });
  addPlayer(st, { id: 'p2', name: 'Biel', avatar: '' });
  addPlayer(st, { id: 'p3', name: 'Cesc', avatar: st.players[0].avatar });
  const avs = st.players.map((p) => p.avatar);
  assert.equal(avs.every(Boolean), true, 'Every player should receive a non-empty avatar');
  assert.equal(new Set(avs).size, 3, `Expected 3 distinct avatars, got ${avs.join(', ')}`);

  // Renamed pack label
  const sobre = PACKS.find((p) => p.id === 'sobretaula');
  assert.equal(sobre?.label?.ca, 'Bar i sobretaula');
});

test('v26: matches play all configured rounds even if internal barretines hits 0', () => {
  const st = createInitialState({
    roomCode: 'FUN-26',
    hostPlayer: { id: 'p1', name: 'Marc', avatar: '' },
    playStyle: 'p2p',
    allowedModes: ['preu_just']
  });
  addPlayer(st, { id: 'p2', name: 'Núria', avatar: '' });
  startGame(st, { allowedModes: ['preu_just'], modeRounds: { preu_just: 4 } }, () => 0.1);
  assert.equal(st.totalRounds, 4);

  // Force barretines down to 1 and miss the round so barretines hits 0
  st.barretines = 1;
  const it = st.round.item;
  const farVal = Math.abs(it.max - it.answer) >= Math.abs(it.min - it.answer) ? it.max : it.min;
  applyPlayerAction(st, 'p1', { type: 'PREU_JUST_SLIDE', value: farVal, lock: true });
  applyPlayerAction(st, 'p2', { type: 'PREU_JUST_SLIDE', value: farVal, lock: true });
  assert.equal(st.barretines, 0);
  assert.equal(st.phase, 'round_result', 'Round result must show instead of ending party early');

  startNextRound(st, null, () => 0.2);
  assert.equal(st.phase, 'playing', 'Match must continue playing remaining rounds even with 0 barretines');
  assert.equal(st.roundIndex, 2);

  // Reaching final round ends cleanly
  st.roundIndex = st.totalRounds;
  startNextRound(st, null, () => 0.3);
  assert.equal(st.phase, 'game_over');
});

test('v28: anonymous GoatCounter telemetry disables on localhost/file: and emits only non-PII events', () => {
  assert.equal(isTelemetryEnabled({ protocol: 'http:', hostname: 'localhost' }), false);
  assert.equal(isTelemetryEnabled({ protocol: 'http:', hostname: '127.0.0.1' }), false);
  assert.equal(isTelemetryEnabled({ protocol: 'file:', hostname: '' }), false);
  assert.equal(isTelemetryEnabled({ protocol: 'https:', hostname: 'lemonzi.github.io' }), true);

  const calls = [];
  const fakeGc = { count: (evt) => calls.push(evt) };
  const prodLoc = { protocol: 'https:', hostname: 'lemonzi.github.io' };

  // Localhost must emit nothing
  trackMatchStart({ hostType: 'phone', spice: 'raval', playerCount: 4, packs: ['nadal'] }, { location: { protocol: 'http:', hostname: 'localhost' }, gc: fakeGc });
  assert.equal(calls.length, 0);

  // Production must emit anonymous paths only — never name or roomCode
  trackMatchStart(
    { hostType: 'tv', spice: 'raval', playerCount: 5, packs: ['girona', 'nadal', 'girona'], name: 'SECRET_NAME', roomCode: 'FOC-99' },
    { location: prodLoc, gc: fakeGc }
  );
  trackRoundStart('coartada', { location: prodLoc, gc: fakeGc });
  trackMatchEnd({ location: prodLoc, gc: fakeGc });

  const paths = calls.map((c) => c.path);
  assert.deepEqual(paths, [
    'event/match-start',
    'event/host/tv',
    'event/spice/raval',
    'event/players/5',
    'event/pack/girona',
    'event/pack/nadal',
    'event/mode/coartada',
    'event/match-end'
  ]);
  const serialized = JSON.stringify(calls);
  assert.equal(serialized.includes('SECRET_NAME'), false);
  assert.equal(serialized.includes('FOC-99'), false);
});

test('v29: Porró gauge SVG drops coreWedge/+1/+2/rainbow rim and game-engine detail.ca drops pisos/Barretina', () => {
  const src = fs.readFileSync(path.resolve(process.cwd(), 'public/js/ui-shared.js'), 'utf8');
  const start = src.indexOf('renderPorroGaugeSvg(');
  assert.ok(start >= 0, 'ui-shared.js missing renderPorroGaugeSvg');
  const slice = src.slice(start, start + 4800);
  assert.equal(slice.includes('coreWedge'), false, 'ui-shared.js should not render coreWedge');
  assert.equal(slice.includes('gradRimId'), false, 'ui-shared.js should not render rainbow outer rim');
  assert.equal(/>\+1</.test(slice), false, 'ui-shared.js should not render +1 wedge label');
  assert.equal(/>\+2</.test(slice), false, 'ui-shared.js should not render +2 wedge label');
  assert.equal(slice.includes('stroke-dasharray="4 3"'), true, 'ui-shared.js should render dashed center target line');

  for (const rel of ['public/js/app.js', 'public/js/tv-app.js']) {
    const consumer = fs.readFileSync(path.resolve(process.cwd(), rel), 'utf8');
    assert.equal(/\n\s*renderPorroGaugeSvg\([^)]*\)\s*\{/.test(consumer), false, `${rel} should delegate Porró gauge to ui-shared.js`);
  }

  const engine = fs.readFileSync(path.resolve(process.cwd(), 'public/js/game-engine.js'), 'utf8');
  const detailBlocks = [...engine.matchAll(/detail:\s*\{[\s\S]*?\}/g)].map((m) => m[0]);
  assert.ok(detailBlocks.length >= 10, 'Expected detail.ca result blocks in game-engine.js');
  for (const blk of detailBlocks) {
    assert.equal(/\bpisos?\b|\bBarretina\b|\bCastell\b/i.test(blk), false, `Leftover Castell/Barretina copy in: ${blk}`);
  }
});

test('v30: solo/bot test matches emit only event/solo/... paths and never pollute multiplayer metrics', () => {
  const soloExplicit = createInitialState({ roomCode: 'S-1', playStyle: 'solo' });
  addPlayer(soloExplicit, { id: 'p1', name: 'Laia' });
  startGame(soloExplicit, { forceMode: 'caganer' });
  assert.equal(isSoloTestMatch(soloExplicit), true);

  // Even in a normal p2p/TV lobby, 1 human paired with explicit bots is a test match
  const p2pSoloWithBots = createInitialState({ roomCode: 'P-1', playStyle: 'p2p' });
  addPlayer(p2pSoloWithBots, { id: 'p1', name: 'Marc' });
  addPlayer(p2pSoloWithBots, { id: 'bot-1', name: 'Bot 1', isBot: true });
  startGame(p2pSoloWithBots, { forceMode: 'dites' });
  assert.equal(isSoloTestMatch(p2pSoloWithBots), true);

  // 2+ humans is a real multiplayer match
  const multi = createInitialState({ roomCode: 'M-1', playStyle: 'p2p' });
  addPlayer(multi, { id: 'p1', name: 'Laia' });
  addPlayer(multi, { id: 'p2', name: 'Marc' });
  startGame(multi, { forceMode: 'caganer' });
  assert.equal(isSoloTestMatch(multi), false);

  const calls = [];
  const fakeGc = { count: (evt) => calls.push(evt) };
  const prodLoc = { protocol: 'https:', hostname: 'lemonzi.github.io' };

  trackMatchStart(
    { hostType: 'tv', spice: 'raval', playerCount: 1, packs: ['girona', 'nadal'], isSolo: true },
    { location: prodLoc, gc: fakeGc }
  );
  trackRoundStart('caganer', { isSolo: true }, { location: prodLoc, gc: fakeGc });
  trackMatchEnd({ isSolo: true }, { location: prodLoc, gc: fakeGc });

  const paths = calls.map((c) => c.path);
  assert.deepEqual(paths, ['event/solo/match-start']);
  assert.equal(paths.some((p) => p.includes('/players/')), false, 'Solo test matches must not emit event/players/*');
});

test('v31: MAX_PLAYERS=10, unique avatars, and min-2 guard (bots only in solo mode)', () => {
  assert.equal(MAX_PLAYERS, 10);
  assert.equal(AVATARS.length, 10);
  assert.equal(new Set(AVATARS.map((a) => a.id)).size, 10);

  const st = createInitialState({ roomCode: 'TEN-1', playStyle: 'p2p' });
  for (let i = 1; i <= 10; i++) {
    addPlayer(st, { id: `p${i}`, name: `Amic ${i}`, avatar: '' });
  }
  assert.equal(st.players.length, 10);
  assert.equal(new Set(st.players.map((p) => p.avatar)).size, 10, '10 players should get 10 distinct avatars');
  // 11th player must be rejected
  addPlayer(st, { id: 'p11', name: 'Amic 11', avatar: '' });
  assert.equal(st.players.length, 10);

  // p2p & tv must NOT auto-add bots when started with < 2 players
  const p2pOne = createInitialState({ roomCode: 'ONE-P', playStyle: 'p2p' });
  addPlayer(p2pOne, { id: 'h1', name: 'Sola' });
  startGame(p2pOne, { forceMode: 'caganer' });
  assert.equal(p2pOne.players.some((p) => p.isBot), false, 'p2p must not auto-add bots');

  const tvOne = createInitialState({ roomCode: 'ONE-T', playStyle: 'tv' });
  addPlayer(tvOne, { id: 'h1', name: 'Sola' });
  startGame(tvOne, { forceMode: 'caganer' });
  assert.equal(tvOne.players.some((p) => p.isBot), false, 'tv must not auto-add bots');

  // solo mode MUST auto-add bots
  const soloOne = createInitialState({ roomCode: 'ONE-S', playStyle: 'solo' });
  addPlayer(soloOne, { id: 'h1', name: 'Demo' });
  startGame(soloOne, { forceMode: 'caganer' });
  assert.equal(soloOne.players.some((p) => p.isBot), true, 'solo mode must auto-add bots');
  assert.ok(soloOne.players.length >= 2);
});

test('v31: SKIP_VOTE >50% majority and SOFT_TIMER_MS auto-advance at >=75%', () => {
  const st = createInitialState({ roomCode: 'SKP-1', playStyle: 'p2p' });
  for (let i = 1; i <= 4; i++) addPlayer(st, { id: `p${i}`, name: `P${i}` });
  startGame(st, { allowedModes: ['qui_colla'], modeRounds: { qui_colla: 2 } }, () => 0.1);
  assert.equal(st.round.subPhase, 'vote');

  // At 3/4 (75%) votes, softDeadlineAt must arm
  applyPlayerAction(st, 'p1', { type: 'QUI_COLLA_VOTE', targetId: 'p2' });
  applyPlayerAction(st, 'p2', { type: 'QUI_COLLA_VOTE', targetId: 'p2' });
  assert.equal(st.round.softDeadlineAt, null);
  applyPlayerAction(st, 'p3', { type: 'QUI_COLLA_VOTE', targetId: 'p2' });
  assert.ok(Number.isFinite(st.round.softDeadlineAt), 'Expected softDeadlineAt to arm at 75%');
  const armedDeadline = st.round.softDeadlineAt;
  assert.equal(tickHostTimers(st, armedDeadline - 50), false);
  assert.equal(tickHostTimers(st, armedDeadline + 10), true);
  assert.equal(st.phase, 'round_result', 'Soft timer must resolve the waiting phase');

  // SKIP_VOTE majority (>50% of 4 = 3) advances round_result to next round
  const sv0 = getSkipVoteStatus(st);
  assert.equal(sv0.needed, 3);
  applyPlayerAction(st, 'p1', { type: 'SKIP_VOTE' });
  applyPlayerAction(st, 'p2', { type: 'SKIP_VOTE' });
  assert.equal(st.phase, 'round_result');
  applyPlayerAction(st, 'p3', { type: 'SKIP_VOTE' });
  assert.equal(st.phase, 'playing');
  assert.equal(st.roundIndex, 2);
  assert.equal(st.round.mode, 'qui_colla');

  // Also test SKIP_VOTE on waiting playing subPhase (p4 absent)
  assert.ok(SOFT_TIMER_MS >= 10000);
  applyPlayerAction(st, 'p1', { type: 'SKIP_VOTE' });
  applyPlayerAction(st, 'p2', { type: 'SKIP_VOTE' });
  assert.equal(st.phase, 'playing');
  applyPlayerAction(st, 'p3', { type: 'SKIP_VOTE' });
  assert.equal(st.phase, 'round_result');
});

test('v31: large-group scaling (bomba cap <=14, tio Pinya 75%, dites 2-batch, dual-clue Caganer)', () => {
  // Bomba cap with 10 players
  const bState = createInitialState({ roomCode: 'BMB-10', playStyle: 'p2p' });
  for (let i = 1; i <= 10; i++) addPlayer(bState, { id: `p${i}`, name: `P${i}` });
  startGame(bState, { forceMode: 'bomba' }, () => 0.2);
  assert.ok(bState.round.targetPasses <= 14, `Expected targetPasses <= 14, got ${bState.round.targetPasses}`);

  // Tió Pinya 75% threshold with 8 players (ceil(8 * 0.75) = 6)
  const tState = createInitialState({ roomCode: 'TIO-8', playStyle: 'p2p' });
  for (let i = 1; i <= 8; i++) addPlayer(tState, { id: `p${i}`, name: `P${i}` });
  startGame(tState, { forceMode: 'tio' }, () => 0.1);
  applyPlayerAction(tState, 'p1', { type: 'ROUND_START_TIMER' });
  tState.round.pinyaEvent = { active: true, holders: {}, expiresAt: Date.now() + 8000 };
  const startCompleted = tState.round.completed;
  for (let i = 1; i <= 5; i++) {
    applyPlayerAction(tState, `p${i}`, { type: 'TIO_PINYA_HOLD', holding: true });
  }
  assert.equal(tState.round.pinyaEvent.active, true, '5/8 holders should not complete Pinya (need 6)');
  applyPlayerAction(tState, 'p6', { type: 'TIO_PINYA_HOLD', holding: true });
  assert.equal(tState.round.pinyaEvent.active, false, '6/8 holders (75%) must complete Pinya');
  assert.ok(tState.round.completed > startCompleted);

  // Dites 2-batch parallel split with 8 players
  const dState = createInitialState({ roomCode: 'DIT-8', playStyle: 'p2p' });
  for (let i = 1; i <= 8; i++) addPlayer(dState, { id: `p${i}`, name: `P${i}` });
  startGame(dState, { forceMode: 'dites' }, () => 0.1);
  assert.equal(dState.round.batches.length, 2, 'Expected 2 batches for 8 players');
  const pGroupA = dState.round.batches[0].authorIds[0];
  const pGroupB = dState.round.batches[1].authorIds[0];
  const vA = buildPlayerView(dState, pGroupA);
  const vB = buildPlayerView(dState, pGroupB);
  assert.equal(vA.round.batchCount, 2);
  assert.notEqual(vA.round.prompt.ca, vB.round.prompt.ca, 'Parallel Dites groups should see different prompts');
  for (let i = 1; i <= 8; i++) {
    applyPlayerAction(dState, `p${i}`, { type: 'DITES_SUBMIT', text: `Definició inventada ${i}` });
  }
  assert.equal(dState.round.subPhase, 'vote');
  assert.equal(dState.round.activeBatch, 0);
  // Vote batch 0 (all players vote first non-self option)
  for (let i = 1; i <= 8; i++) {
    const pv = buildPlayerView(dState, `p${i}`);
    const opt = pv.round.options.find((o) => !o.isMine);
    applyPlayerAction(dState, `p${i}`, { type: 'DITES_VOTE', optionId: opt.id });
  }
  assert.equal(dState.round.subPhase, 'vote', 'Should advance to batch 1 before resolving');
  assert.equal(dState.round.activeBatch, 1);
  // Vote batch 1
  for (let i = 1; i <= 8; i++) {
    const pv = buildPlayerView(dState, `p${i}`);
    const opt = pv.round.options.find((o) => !o.isMine);
    applyPlayerAction(dState, `p${i}`, { type: 'DITES_VOTE', optionId: opt.id });
  }
  assert.equal(dState.phase, 'round_result');

  // Simultaneous-clue Caganer with 6 humans (each gets a unique spectrum & secretTarget)
  const cState = createInitialState({ roomCode: 'CAG-6', playStyle: 'p2p' });
  for (let i = 1; i <= 6; i++) addPlayer(cState, { id: `p${i}`, name: `P${i}` });
  startGame(cState, { forceMode: 'caganer' }, () => 0.1);
  assert.equal(cState.round.clueGiverIds.length, 6);
  assert.equal(cState.round.cards.length, 6);
  assert.equal(new Set(cState.round.cards.map((c) => c.spectrum.id)).size, 6, 'All 6 cards must have unique spectrums');

  const tvBefore = buildTvView(cState);
  assert.equal(tvBefore.round.secretTarget, undefined, 'TV must never leak secretTarget');
  assert.equal(tvBefore.round.spectrum, undefined, 'TV must not show spectrum during parallel clue phase');
  assert.equal(tvBefore.round.clueText, undefined, 'TV must not leak clueText during clue phase');

  // Players submit clues in parallel; other players cannot see submitted clues until guess phase
  for (let i = 1; i <= 5; i++) {
    applyPlayerAction(cState, `p${i}`, { type: 'CAGANER_CLUE', clue: `Pista ${i}` });
    assert.equal(cState.round.subPhase, 'clue');
    assert.equal(buildPlayerView(cState, 'p6').round.clueText, '');
  }
  applyPlayerAction(cState, 'p6', { type: 'CAGANER_CLUE', clue: 'Pista 6' });
  assert.equal(cState.round.subPhase, 'guess');

  const tvAfter = buildTvView(cState);
  assert.equal(tvAfter.round.secretTarget, undefined, 'TV must still never leak secretTarget during guess');
  assert.equal(tvAfter.round.totalCards, 6);
  assert.ok(tvAfter.round.clueText.length > 0);
});

test('v31: Raval 4 AM marked 18+ and 5 new Catalan packs pass full schema validation', () => {
  const raval = SPICE_LEVELS.find((s) => s.id === 'raval');
  assert.equal(raval?.adult, true);
  assert.equal(raval?.label?.ca?.includes('18+'), true);

  const newPacks = ['tarragona', 'lleida', 'pirineu', 'valles', 'cap_dany'];
  for (const pid of newPacks) {
    assert.ok(PACK_IDS.includes(pid), `PACK_IDS missing ${pid}`);
    assert.ok(PACKS.some((p) => p.id === pid), `PACKS missing ${pid}`);
  }
  assert.equal(PACKS.length, 12);

  const validSpices = new Set(['vermut', 'correfoc', 'raval']);
  const datasets = [
    ['caganer', CAGANER_SPECTRUMS, true],
    ['coartada', COARTADA_CASES, true],
    ['tio', TIO_CONTROLS, false],
    ['rauxa', RAUXA_DILEMMAS, true],
    ['dites', DITES_DB, true],
    ['bomba', BOMBA_PROMPTS_DB, true],
    ['qui_colla', QUI_COLLA_DB, true],
    ['preu_just', PREU_JUST_DB, true]
  ];

  for (const [name, list, requiresSpice] of datasets) {
    const ids = list.map((x) => x.id);
    assert.equal(new Set(ids).size, ids.length, `Duplicate IDs in ${name}`);
    for (const item of list) {
      assert.ok(PACK_IDS.includes(item.pack), `Invalid pack "${item.pack}" in ${name}:${item.id}`);
      if (requiresSpice || item.spice !== undefined) {
        assert.ok(validSpices.has(item.spice), `Invalid spice "${item.spice}" in ${name}:${item.id}`);
      }
    }
    for (const pid of newPacks) {
      assert.ok(list.some((x) => x.pack === pid), `Dataset ${name} missing items for pack ${pid}`);
    }
  }

  for (const ctrl of TIO_CONTROLS) {
    assert.ok(ctrl.label.ca.length <= 14, `Tió label too long (${ctrl.label.ca}): ${ctrl.id}`);
    if (ctrl.type === 'toggle' || ctrl.type === 'slider') {
      assert.ok(ctrl.verb.ca.includes('{v}'), `Tió ${ctrl.id} verb missing {v}`);
    }
  }

  for (const item of PREU_JUST_DB) {
    assert.ok(item.min < item.answer && item.answer < item.max, `PreuJust bounds invalid: ${item.id}`);
    const rem = Math.abs(((item.answer - item.min) / item.step) - Math.round((item.answer - item.min) / item.step));
    assert.ok(rem < 1e-6, `PreuJust answer not aligned to step: ${item.id}`);
  }
});

test('v32: ui-shared.js helpers work cleanly and sw.js ASSETS covers every public/js/*.js module', () => {
  assert.equal(escapeHtml('<a href="x">\'&'), '&lt;a href=&quot;x&quot;&gt;&#39;&amp;');
  assert.equal(formatNumCa(12.5, 0.5), '12,5');
  assert.equal(formatNumCa(1200, 1).replace(/[\s.]/g, ''), '1200');

  const gauge = renderPorroGaugeSvg({ target: 50, needle: 40, pins: [{ name: 'Aina', value: 40 }], uid: 't32' });
  assert.ok(gauge.includes('porro-clip-t32'));
  assert.ok(gauge.includes('porro-pins-layer'));
  assert.ok(gauge.includes('porro-needle-group'));

  const st = createInitialState({ roomCode: 'CFG-32', playStyle: 'p2p' });
  applyHostConfigPatch(st, {
    allowedModes: ['caganer', 'dites'],
    allowedPacks: ['nadal', 'invalid_pack'],
    modeRounds: { caganer: 2, dites: 3 },
    spice: 'raval'
  }, { packIds: PACK_IDS });
  assert.deepEqual(st.allowedModes, ['caganer', 'dites']);
  assert.deepEqual(st.allowedPacks, ['nadal']);
  assert.equal(st.spice, 'raval');
  assert.equal(st.caganerRounds, 2);
  assert.equal(st.totalRounds, 5);

  const swSrc = fs.readFileSync(path.resolve(process.cwd(), 'public/sw.js'), 'utf8');
  const jsFiles = fs.readdirSync(path.resolve(process.cwd(), 'public/js')).filter((f) => f.endsWith('.js')).sort();
  for (const file of jsFiles) {
    assert.ok(swSrc.includes(`'./js/${file}'`), `public/sw.js ASSETS missing ./js/${file}`);
  }
});

test('v33: resilience.js lazyImport retry/cache, formatUserError Catalan translations, and createStatusAnnouncer', async () => {
  clearLazyImportCache();
  let calls = 0;
  const loader = async () => {
    calls += 1;
    if (calls < 2) throw new Error('Failed to fetch');
    return { ok: true, n: calls };
  };
  const first = await lazyImport(loader, { key: 'test-retry', label: 'el test', retries: 2, baseDelayMs: 5 });
  assert.deepEqual(first, { ok: true, n: 2 });
  // Second call returns memoized module without re-invoking loader
  const second = await lazyImport(loader, { key: 'test-retry', label: 'el test', retries: 2, baseDelayMs: 5 });
  assert.equal(second, first);
  assert.equal(calls, 2);

  // Exhausting retries clears cache so a subsequent retry can succeed
  let flakyCalls = 0;
  const flaky = async () => {
    flakyCalls += 1;
    if (flakyCalls <= 2) throw new Error('NetworkError');
    return { recovered: true };
  };
  await assert.rejects(
    () => lazyImport(flaky, { key: 'test-fail', label: 'el mòdul prova', retries: 1, baseDelayMs: 5 }),
    /No s’ha pogut carregar el mòdul prova/
  );
  const recovered = await lazyImport(flaky, { key: 'test-fail', label: 'el mòdul prova', retries: 0, baseDelayMs: 5 });
  assert.deepEqual(recovered, { recovered: true });
  clearLazyImportCache();

  // Catalan error translations
  const makeNamedErr = (name, msg = '') => Object.assign(new Error(msg), { name });
  assert.match(formatUserError(makeNamedErr('NotAllowedError')), /Permís de càmera denegat/);
  assert.match(formatUserError(makeNamedErr('NotFoundError')), /No s’ha trobat cap càmera/);
  assert.match(formatUserError(makeNamedErr('NotReadableError')), /càmera està ocupada/);
  assert.match(formatUserError(makeNamedErr('QuotaExceededError')), /memòria del navegador/);
  assert.match(formatUserError(new Error('Failed to fetch')), /Sense connexió/);
  assert.equal(formatUserError(new Error('Temps esgotat connectant a la sala')), 'Temps esgotat connectant a la sala');
  assert.equal(formatUserError(new Error('TypeError: Cannot read properties of undefined')), 'Hi ha hagut un error inesperat. Torna-ho a provar.');

  // Accessible status announcer repeats with NBSP for VoiceOver
  const fakeEl = { textContent: '' };
  const announcer = createStatusAnnouncer(fakeEl);
  announcer.announce('Connectant…', 0);
  await new Promise((r) => setTimeout(r, 15));
  assert.equal(fakeEl.textContent, 'Connectant…');
  announcer.clear();
  assert.equal(fakeEl.textContent, '');
  announcer.announce('Connectant…', 0);
  await new Promise((r) => setTimeout(r, 15));
  assert.equal(fakeEl.textContent, 'Connectant…\u00A0');
});

test('v33: split vendor chunks, lazy import invariants, SW coverage, and accessible boot skeletons', () => {
  const vendorDir = path.resolve(process.cwd(), 'public/vendor');
  for (const name of ['qrcode.js', 'jsqr.js', 'peerjs.js']) {
    assert.ok(fs.existsSync(path.join(vendorDir, name)), `Missing split vendor chunk: ${name}`);
  }
  assert.equal(fs.existsSync(path.join(vendorDir, 'qr-lib.js')), false, 'Obsolete monolithic qr-lib.js should be removed');

  // Inspect only static import statements (lines starting with import / multi-line static imports)
  const extractStaticImports = (src) =>
    [...src.matchAll(/^import\s[\s\S]*?from\s+['"]([^'"]+)['"];/gm)].map((m) => m[1]);

  const appImports = extractStaticImports(fs.readFileSync(path.resolve(process.cwd(), 'public/js/app.js'), 'utf8'));
  for (const heavy of ['content-db.js', 'content.js', 'game-engine.js', 'render-games.js', 'qr-scanner.js', 'stage-canvas.js', 'vendor/']) {
    assert.equal(appImports.some((s) => s.includes(heavy)), false, `app.js must NOT statically import ${heavy}`);
  }

  const tvImports = extractStaticImports(fs.readFileSync(path.resolve(process.cwd(), 'public/js/tv-app.js'), 'utf8'));
  for (const heavy of ['content.js', 'game-engine.js', 'stage-canvas.js', 'vendor/']) {
    assert.equal(tvImports.some((s) => s.includes(heavy)), false, `tv-app.js must NOT statically import ${heavy}`);
  }

  // sw.js covers every JS file in public/js/ and public/vendor/
  const swSrc = fs.readFileSync(path.resolve(process.cwd(), 'public/sw.js'), 'utf8');
  for (const f of fs.readdirSync(path.resolve(process.cwd(), 'public/js')).filter((x) => x.endsWith('.js'))) {
    assert.ok(swSrc.includes(`'./js/${f}'`), `sw.js missing ./js/${f}`);
  }
  for (const f of fs.readdirSync(vendorDir).filter((x) => x.endsWith('.js'))) {
    assert.ok(swSrc.includes(`'./vendor/${f}'`), `sw.js missing ./vendor/${f}`);
  }

  // Boot skeleton + live status + offline banner in HTML entrypoints
  for (const htmlRel of ['public/index.html', 'public/tv.html', 'public/tv/index.html']) {
    const html = fs.readFileSync(path.resolve(process.cwd(), htmlRel), 'utf8');
    assert.ok(html.includes('id="loading-status"'), `${htmlRel} missing #loading-status`);
    assert.ok(html.includes('id="net-status-banner"'), `${htmlRel} missing #net-status-banner`);
    assert.ok(html.includes('aria-busy="true"') && html.includes('inert') && html.includes('skeleton'), `${htmlRel} missing boot skeleton`);
  }

  // Skeleton CSS adheres to Modern Web Guidance (color-mix oklab, reduced motion, forced-colors)
  const css = fs.readFileSync(path.resolve(process.cwd(), 'public/styles.css'), 'utf8');
  assert.ok(css.includes('color-mix(in oklab,'), 'styles.css should derive skeleton tones in oklab');
  assert.ok(css.includes('prefers-reduced-motion: no-preference'), 'styles.css should guard shimmer with prefers-reduced-motion');
  assert.ok(css.includes('forced-colors: active') && css.includes('forced-color-adjust: none'), 'styles.css should handle forced-colors');
});

test('v34: collective BRIEFING_ACK countdown/skip, mobile scroll CSS, swapped 0-100 spectrums, and article-free Catalan templates', () => {
  // 1) Concise 2-step briefing copy without backwards "Llegiu l'escenari de dalt"
  for (const modeId of ['coartada', 'tio', 'bomba']) {
    const steps = MODE_META[modeId]?.briefingSteps || [];
    assert.equal(steps.length, 2, `${modeId} should have exactly 2 briefingSteps`);
    assert.equal(steps.some((s) => /Llegiu l’escenari de dalt/i.test(s)), false, `${modeId} must not include backwards scenario instruction`);
  }

  // 2) Collective BRIEFING_ACK: >=50% starts countdown, expiry starts round, 100% skips countdown
  const bState = createInitialState({ roomCode: 'BRF-1', playStyle: 'p2p' });
  addPlayer(bState, { id: 'p1', name: 'Laia', isHost: true });
  addPlayer(bState, { id: 'p2', name: 'Quim' });
  addPlayer(bState, { id: 'p3', name: 'Núria' });
  addPlayer(bState, { id: 'p4', name: 'Pol' });
  startGame(bState, { forceMode: 'coartada' }, () => 0.1);
  assert.equal(bState.round.subPhase, 'briefing');
  assert.equal(bState.round.briefingStartsAt, null);

  // 1/4 acks (<50%) does NOT start countdown
  applyPlayerAction(bState, 'p1', { type: 'BRIEFING_ACK' });
  assert.equal(bState.round.briefingStartsAt, null);
  assert.equal(buildPlayerView(bState, 'p1').round.hasAckedBriefing, true);
  assert.equal(buildPlayerView(bState, 'p2').round.briefingAckCount, 1);

  // 2/4 acks (>=50%) starts 5s countdown
  applyPlayerAction(bState, 'p2', { type: 'BRIEFING_ACK' });
  assert.equal(typeof bState.round.briefingStartsAt, 'number');
  assert.equal(buildTvView(bState).round.briefingAckCount, 2);
  assert.equal(tickHostTimers(bState, bState.round.briefingStartsAt - 100), false, 'Countdown must not fire early');
  assert.equal(tickHostTimers(bState, bState.round.briefingStartsAt + 10), true, 'Countdown expiry must start round');
  assert.equal(bState.round.subPhase, 'prep');

  // 100% acks immediately skips countdown
  const bState2 = createInitialState({ roomCode: 'BRF-2', playStyle: 'p2p' });
  addPlayer(bState2, { id: 'p1', name: 'Laia', isHost: true });
  addPlayer(bState2, { id: 'p2', name: 'Quim' });
  startGame(bState2, { forceMode: 'bomba' }, () => 0.2);
  applyPlayerAction(bState2, 'p1', { type: 'BRIEFING_ACK' });
  assert.equal(bState2.round.subPhase, 'briefing');
  assert.equal(typeof bState2.round.briefingStartsAt, 'number');
  applyPlayerAction(bState2, 'p2', { type: 'BRIEFING_ACK' });
  assert.equal(bState2.round.subPhase, 'active', '100% acks must skip countdown immediately');

  // 3) Mobile scroll CSS invariant: body uses overflow-x: clip, no overflow-x: hidden on html, body
  const css = fs.readFileSync(path.resolve(process.cwd(), 'public/styles.css'), 'utf8');
  assert.equal(/html,\s*body\s*\{[^}]*overflow-x:\s*hidden/s.test(css), false, 'html, body must not set overflow-x: hidden');
  assert.equal(/body\s*\{[^}]*overflow-x:\s*clip/s.test(css), true, 'body must use overflow-x: clip');

  // 4) Spot-check swapped 0-100 spectrums (0 = worst/chaos, 100 = best/flawless)
  const spById = Object.fromEntries(CAGANER_SPECTRUMS.map((s) => [s.id, s]));
  assert.ok(/Caos/i.test(spById.x_sp18.left.ca) && /impecables/i.test(spById.x_sp18.right.ca));
  assert.ok(/Mentida/i.test(spById.sp14.left.ca) && /100% creïble/i.test(spById.sp14.right.ca));
  assert.ok(/Estranger/i.test(spById.sp32.left.ca) && /soca-rel/i.test(spById.sp32.right.ca));
  assert.ok(/galet tristot/i.test(spById.sp62.left.ca) && /matrícula/i.test(spById.sp62.right.ca));
  assert.ok(/Exili/i.test(spById.sp1.left.ca) && /iaia/i.test(spById.sp1.right.ca));
  assert.ok(/5 AM/i.test(spById.sp12.left.ca) && /déus/i.test(spById.sp12.right.ca));

  // 5) Zero personal-article template slips in render-games.js & game-engine.js
  const renderGamesSrc = fs.readFileSync(path.resolve(process.cwd(), 'public/js/render-games.js'), 'utf8');
  const engineSrc = fs.readFileSync(path.resolve(process.cwd(), 'public/js/game-engine.js'), 'utf8');
  for (const [label, src] of [['render-games.js', renderGamesSrc], ['game-engine.js', engineSrc]]) {
    assert.equal(src.includes('Pista de '), false, `${label} must not contain 'Pista de '`);
    assert.equal(/Crida a /i.test(src), false, `${label} must not contain 'Crida a '`);
    assert.equal(src.includes('a les mans de '), false, `${label} must not contain 'a les mans de '`);
  }
});

test('v35: lightweight error/failover telemetry (once per session), event/pack/all collapsing, offline Caganer guard, dead CSS removal, and parallel boot', () => {
  resetTelemetrySession();
  const calls = [];
  const fakeGc = { count: (evt) => calls.push(evt) };
  const prodLoc = { protocol: 'https:', hostname: 'lemonzi.github.io' };
  const deps = { location: prodLoc, gc: fakeGc };

  // All 12 packs collapse to a single event/pack/all hit
  trackMatchStart({ hostType: 'phone', spice: 'correfoc', playerCount: 4, packs: PACK_IDS, totalPacks: PACK_IDS.length }, deps);
  assert.ok(calls.some((c) => c.path === 'event/pack/all'));
  assert.equal(calls.some((c) => c.path === 'event/pack/barcelona'), false);

  // Filtered packs still report individually
  calls.length = 0;
  trackMatchStart({ hostType: 'phone', spice: 'vermut', playerCount: 3, packs: ['girona', 'nadal'], totalPacks: PACK_IDS.length }, deps);
  assert.equal(calls.some((c) => c.path === 'event/pack/all'), false);
  assert.ok(calls.some((c) => c.path === 'event/pack/girona'));
  assert.ok(calls.some((c) => c.path === 'event/pack/nadal'));

  // Session-deduped error & failover counters (whitelist only, never raw text)
  calls.length = 0;
  assert.equal(trackError('connect-timeout', deps), true);
  assert.equal(trackError('connect-timeout', deps), false, 'Duplicate error in same session must be suppressed');
  assert.equal(trackError('chunk-load', deps), true);
  assert.equal(trackError('runtime', deps), true);
  assert.equal(trackError('TypeError: secret stack', deps), false, 'Unknown error kind must be rejected');
  assert.equal(trackFailover(deps), true);
  assert.equal(trackFailover(deps), false, 'Duplicate failover in same session must be suppressed');
  assert.deepEqual(calls.map((c) => c.path), [
    'event/err/connect-timeout',
    'event/err/chunk-load',
    'event/err/runtime',
    'event/net/failover'
  ]);

  // Disconnected player during simultaneous El Caganer clue phase must not deadlock the round
  const st = createInitialState({ roomCode: 'OFF-1', playStyle: 'p2p' });
  addPlayer(st, { id: 'p1', name: 'Laia', isHost: true });
  addPlayer(st, { id: 'p2', name: 'Quim' });
  addPlayer(st, { id: 'p3', name: 'Núria' });
  startGame(st, { forceMode: 'caganer' }, () => 0.3);
  removeOrMarkOffline(st, 'p3');
  applyPlayerAction(st, 'p1', { type: 'CAGANER_CLUE', clue: 'Pista 1' });
  assert.equal(st.round.subPhase, 'clue');
  applyPlayerAction(st, 'p2', { type: 'CAGANER_CLUE', clue: 'Pista 2' });
  assert.equal(st.round.subPhase, 'guess', 'Must advance once all connected authors submit');

  // Dead .caganer-dual-clues CSS removed
  const css = fs.readFileSync(path.resolve(process.cwd(), 'public/styles.css'), 'utf8');
  assert.equal(css.includes('.caganer-dual-clues'), false, 'Dead .caganer-dual-clues CSS should be removed');

  // Parallel host boot in app.js & tv-app.js
  const appJs = fs.readFileSync(path.resolve(process.cwd(), 'public/js/app.js'), 'utf8');
  const tvJs = fs.readFileSync(path.resolve(process.cwd(), 'public/js/tv-app.js'), 'utf8');
  assert.ok(/async launchHostQr\([\s\S]*?Promise\.all\(\[[\s\S]*?this\.ensureEngine\(\)[\s\S]*?this\.net\.startPeerHost/.test(appJs), 'app.js launchHostQr must parallelize engine + startPeerHost');
  assert.ok(/async startJackboxTvHost\([\s\S]*?Promise\.all\(\[[\s\S]*?this\.ensureEngine\(\)[\s\S]*?this\.net\.startPeerHost/.test(tvJs), 'tv-app.js startJackboxTvHost must parallelize engine + startPeerHost');
});





