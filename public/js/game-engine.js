import {
  AVATARS,
  BOMBA_PROMPTS_DB,
  BOT_ROSTER,
  CAGANER_SPECTRUMS,
  COARTADA_CASES,
  COLLA_RANKS,
  DITES_DB,
  MODE_META,
  PACK_IDS,
  PREU_JUST_DB,
  QUI_COLLA_DB,
  RAUXA_DILEMMAS,
  TIO_CONTROLS,
  filterByPacks,
  filterBySpice,
  pickHeadline,
  t
} from './content.js';

export const MODE_ORDER = [
  'caganer',
  'coartada',
  'tio',
  'rauxa',
  'dites',
  'bomba',
  'qui_colla',
  'preu_just'
];
export const DEFAULT_ALLOWED_MODES = ['caganer', 'dites', 'bomba', 'qui_colla', 'preu_just'];
export const COARTADA_PREP_MS = 65000;
export const TIO_BLITZ_MS = 42000;
export const BOMBA_MIN_MS = 28000;
export const BOMBA_MAX_MS = 44000;
export const BOMBA_DURATION_MS = 36000;

function filterByPacksAndSpice(items, allowedPacks, spice) {
  const byPack = filterByPacks(items, allowedPacks);
  return filterBySpice(byPack, spice);
}

function getStepDecimals(step) {
  const str = String(step ?? 1);
  const idx = str.indexOf('.');
  return idx >= 0 ? str.length - idx - 1 : 0;
}

function clampToItemRange(rawVal, item) {
  const min = Number.isFinite(Number(item?.min)) ? Number(item.min) : 0;
  const max = Number.isFinite(Number(item?.max)) ? Number(item.max) : 100;
  const step = Number(item?.step) > 0 ? Number(item.step) : 1;
  const midpoint = min + Math.round(((max - min) / 2) / step) * step;
  const num = Number(rawVal);
  const clamped = Number.isFinite(num) ? Math.max(min, Math.min(max, num)) : midpoint;
  const snapped = min + Math.round((clamped - min) / step) * step;
  const decimals = getStepDecimals(step);
  const rounded = decimals > 0 ? Number(snapped.toFixed(decimals)) : Math.round(snapped);
  return Math.max(min, Math.min(max, rounded));
}

function computeFuseState(round, now = Date.now()) {
  if (!round || round.subPhase !== 'active' || !round.endsAt || !round.durationMs) {
    return 'calm';
  }
  const ratio = (round.endsAt - now) / Math.max(1, round.durationMs);
  if (ratio > 0.55) return 'calm';
  if (ratio > 0.25) return 'warm';
  return 'panic';
}

function pickRandom(list, usedSet, rng = Math.random) {
  const fresh = list.filter((item) => !usedSet.has(item.id));
  let pool = fresh;
  if (pool.length === 0) {
    // Exhausted all items in this category: clear only this category's IDs and draw fresh
    for (const item of list) usedSet.delete(item.id);
    pool = list;
  }
  const chosen = pool[Math.floor(rng() * pool.length)];
  if (chosen?.id) usedSet.add(chosen.id);
  return chosen;
}

export function pickWeightedBySpice(list, usedSet, spice = 'correfoc', rng = Math.random) {
  if (!Array.isArray(list) || list.length === 0) return null;
  const fresh = list.filter((item) => !usedSet.has(item.id));
  let pool = fresh;
  if (pool.length === 0) {
    for (const item of list) usedSet.delete(item.id);
    pool = list;
  }

  const getWeight = (item) => {
    if (spice === 'raval') {
      if (item?.spice === 'raval') return 10;
      if (item?.spice === 'correfoc') return 3;
      return 1;
    }
    if (spice === 'correfoc') {
      if (item?.spice === 'correfoc') return 3;
      return 1;
    }
    return 1;
  };

  let totalWeight = 0;
  for (const item of pool) totalWeight += getWeight(item);
  let cursor = rng() * totalWeight;
  let chosen = pool[pool.length - 1];
  for (const item of pool) {
    cursor -= getWeight(item);
    if (cursor < 0) {
      chosen = item;
      break;
    }
  }
  if (chosen?.id) usedSet.add(chosen.id);
  return chosen;
}

function shuffle(arr, rng = Math.random) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function normalizeModeRounds(modeRounds, legacyCaganerRounds = 1) {
  const clamp = (v) => Math.max(1, Math.min(4, Math.round(Number(v) || 1)));
  const out = {};
  for (const m of MODE_ORDER) {
    out[m] = modeRounds && typeof modeRounds === 'object' && modeRounds[m] !== undefined
      ? clamp(modeRounds[m])
      : 1;
  }
  if (modeRounds && typeof modeRounds === 'object' && modeRounds.caganer !== undefined) {
    out.caganer = clamp(modeRounds.caganer);
  } else {
    out.caganer = clamp(legacyCaganerRounds);
  }
  return out;
}

export function buildRoundQueue(allowedModes, roundsConfig = 1) {
  const isObj = Boolean(roundsConfig && typeof roundsConfig === 'object');
  const seen = new Set();
  const ordered = [];
  if (Array.isArray(allowedModes)) {
    for (const m of allowedModes) {
      if (MODE_ORDER.includes(m) && !seen.has(m)) {
        seen.add(m);
        ordered.push(m);
      }
    }
  }
  const active = ordered.length > 0 ? ordered : [...DEFAULT_ALLOWED_MODES];
  const queue = [];

  if (isObj) {
    const map = normalizeModeRounds(roundsConfig);
    for (const m of active) {
      const count = map[m] || 1;
      for (let i = 0; i < count; i++) queue.push(m);
    }
    return queue;
  }

  // Compatibilitat enrere: si rep un número, repeteix Caganer primer
  const safeCount = Math.max(1, Math.min(4, Math.round(Number(roundsConfig) || 1)));
  if (active.includes('caganer')) {
    for (let i = 0; i < safeCount; i++) queue.push('caganer');
  }
  for (const m of active) {
    if (m !== 'caganer') queue.push(m);
  }
  return queue;
}

function pickNextActor(state, key, actorPool, rng = Math.random) {
  const validIds = new Set(actorPool.map((p) => p.id));
  let order = Array.isArray(state[key]) ? state[key].filter((id) => validIds.has(id)) : [];
  if (order.length === 0) {
    order = shuffle(actorPool.map((p) => p.id), rng);
  }
  const nextId = order.shift();
  state[key] = order;
  return actorPool.find((p) => p.id === nextId) || actorPool[0];
}

export function createInitialState({
  roomCode = 'FOC-42',
  hostPlayer = null,
  lang = 'ca',
  spice = 'correfoc',
  allowedPacks = null,
  allowedModes = null,
  caganerRounds = 1,
  modeRounds = null,
  totalRounds = null,
  playStyle = 'p2p' // 'p2p' | 'solo' | 'tv'
}) {
  const players = [];
  if (hostPlayer) {
    players.push({
      id: hostPlayer.id,
      name: hostPlayer.name || 'Jordi',
      avatar: hostPlayer.avatar || 'diable',
      isHost: true,
      isBot: false,
      connected: true,
      points: 0
    });
  }

  if (playStyle === 'solo') {
    const usedAvatars = new Set(players.map((p) => p.avatar));
    const altAvatars = ['gegant', 'graller', 'drac', 'porro', 'calcot', 'iaia', 'enxaneta', 'diable'];
    for (const bot of BOT_ROSTER) {
      let avatar = bot.avatar;
      if (usedAvatars.has(avatar)) {
        avatar = altAvatars.find((a) => !usedAvatars.has(a)) || avatar;
      }
      usedAvatars.add(avatar);
      players.push({ ...bot, avatar, isHost: false, connected: true, points: 0 });
    }
  }

  const validPacks = Array.isArray(allowedPacks)
    ? allowedPacks.filter((p) => PACK_IDS.includes(p))
    : [];
  const nextPacks = validPacks.length > 0 ? validPacks : [...PACK_IDS];

  const validModes = Array.isArray(allowedModes)
    ? allowedModes.filter((m) => MODE_ORDER.includes(m))
    : [];
  const nextModes = validModes.length > 0 ? validModes : [...DEFAULT_ALLOWED_MODES];

  const nextModeRounds = normalizeModeRounds(modeRounds, caganerRounds);
  const roundQueue = buildRoundQueue(nextModes, modeRounds ? nextModeRounds : nextModeRounds.caganer);

  return {
    roomCode,
    lang,
    spice,
    playStyle,
    caganerRounds: nextModeRounds.caganer,
    modeRounds: nextModeRounds,
    roundQueue,
    totalRounds: totalRounds || roundQueue.length,
    phase: 'lobby', // 'lobby' | 'playing' | 'round_result' | 'game_over'
    players,
    castellTier: 1, // 0..10
    barretines: 3, // 0..3
    escandol: 15, // 0..100
    roundIndex: 0,
    allowedModes: nextModes,
    allowedPacks: nextPacks,
    usedIds: [],
    caganerOrder: [],
    rauxaOrder: [],
    bombaOrder: [],
    round: null,
    lastResult: null,
    history: [],
    fxEvent: null // { type, seq, label }
  };
}

export function addPlayer(state, profile) {
  const existing = state.players.find((p) => p.id === profile.id);
  if (existing) {
    existing.name = profile.name || existing.name;
    existing.avatar = profile.avatar || existing.avatar;
    existing.connected = true;
    return existing;
  }
  if (state.players.length >= 6) return null;
  const hasHost = state.players.some((p) => p.isHost);
  const usedAvatars = new Set(state.players.map((p) => p.avatar));
  let chosenAvatar = profile.avatar;
  if (!chosenAvatar || usedAvatars.has(chosenAvatar)) {
    const free = AVATARS.find((a) => !usedAvatars.has(a.id));
    chosenAvatar = free ? free.id : AVATARS[state.players.length % AVATARS.length].id;
  }
  const player = {
    id: profile.id,
    name: String(profile.name || `Amic ${state.players.length + 1}`).slice(0, 18),
    avatar: chosenAvatar,
    isHost: !hasHost && !profile.isBot,
    isBot: Boolean(profile.isBot),
    connected: true,
    points: 0
  };
  state.players.push(player);
  return player;
}

export function replacePlayerId(state, oldId, profile) {
  if (!oldId || oldId === profile.id) return addPlayer(state, profile);
  const existingOld = state.players.find((p) => p.id === oldId);
  const existingNew = state.players.find((p) => p.id === profile.id);
  if (existingOld && existingNew) {
    const inheritHost = existingOld.isHost || existingNew.isHost;
    state.players = state.players.filter((p) => p.id !== oldId);
    existingNew.name = profile.name || existingNew.name;
    existingNew.avatar = profile.avatar || existingNew.avatar;
    existingNew.isHost = inheritHost;
    existingNew.connected = true;
    return existingNew;
  }
  if (existingOld) {
    existingOld.id = profile.id;
    existingOld.name = profile.name || existingOld.name;
    existingOld.avatar = profile.avatar || existingOld.avatar;
    existingOld.connected = true;
    return existingOld;
  }
  return addPlayer(state, profile);
}

export function removeOrMarkOffline(state, playerId) {
  if (state.phase === 'lobby') {
    const keepHost = state.playStyle !== 'tv';
    state.players = state.players.filter((p) => p.id !== playerId || (keepHost && p.isHost));
    if (!state.players.some((p) => p.isHost)) {
      const nextHost = state.players.find((p) => !p.isBot && p.connected);
      if (nextHost) nextHost.isHost = true;
    }
  } else {
    const p = state.players.find((pl) => pl.id === playerId);
    if (p) p.connected = false;
  }
}

export function startGame(state, options = {}, rng = Math.random) {
  if (options.spice) state.spice = options.spice;
  if (options.lang) state.lang = options.lang;
  if (options.modeRounds && typeof options.modeRounds === 'object') {
    state.modeRounds = normalizeModeRounds(options.modeRounds, state.caganerRounds);
    state.caganerRounds = state.modeRounds.caganer;
  } else if (options.caganerRounds !== undefined) {
    state.caganerRounds = Math.max(1, Math.min(4, Math.round(Number(options.caganerRounds) || 1)));
    state.modeRounds = normalizeModeRounds(state.modeRounds, state.caganerRounds);
    state.modeRounds.caganer = state.caganerRounds;
  } else if (!state.modeRounds) {
    state.modeRounds = normalizeModeRounds(null, state.caganerRounds);
  }

  if (Array.isArray(options.allowedPacks)) {
    const validPacks = options.allowedPacks.filter((p) => PACK_IDS.includes(p));
    state.allowedPacks = validPacks.length > 0 ? validPacks : [...PACK_IDS];
  } else if (!Array.isArray(state.allowedPacks) || state.allowedPacks.length === 0) {
    state.allowedPacks = [...PACK_IDS];
  }

  if (Array.isArray(options.allowedModes) && options.allowedModes.length > 0) {
    const valid = options.allowedModes.filter((m) => MODE_ORDER.includes(m));
    state.allowedModes = valid.length > 0 ? valid : [...DEFAULT_ALLOWED_MODES];
  } else if (options.forceMode && MODE_ORDER.includes(options.forceMode)) {
    state.allowedModes = [options.forceMode];
  } else if (!Array.isArray(state.allowedModes) || state.allowedModes.length === 0) {
    state.allowedModes = [...DEFAULT_ALLOWED_MODES];
  }

  // Ensure at least 2 players (auto-add witty bots if host launches solo!)
  if (state.players.length < 2) {
    const usedAvatars = new Set(state.players.map((p) => p.avatar));
    const altAvatars = ['gegant', 'graller', 'drac', 'porro', 'calcot', 'iaia', 'enxaneta', 'diable'];
    for (const bot of BOT_ROSTER) {
      if (state.players.length >= 4) break;
      let avatar = bot.avatar;
      if (usedAvatars.has(avatar)) {
        avatar = altAvatars.find((a) => !usedAvatars.has(a)) || avatar;
      }
      usedAvatars.add(avatar);
      state.players.push({ ...bot, avatar, isHost: false, connected: true, points: 0 });
    }
  }

  state.roundQueue = buildRoundQueue(state.allowedModes, state.modeRounds || state.caganerRounds);
  state.totalRounds = options.totalRounds || state.roundQueue.length;

  // Shuffle actor turn orders so Round 1 clue-giver, hot-seat & bomb holder are always random!
  const humanPlayers = state.players.filter((p) => !p.isBot && p.connected);
  const actorPool = humanPlayers.length > 0 ? humanPlayers : state.players;
  state.caganerOrder = shuffle(actorPool.map((p) => p.id), rng);
  state.rauxaOrder = shuffle(actorPool.map((p) => p.id), rng);
  state.bombaOrder = shuffle(state.players.filter((p) => p.connected).map((p) => p.id), rng);

  state.castellTier = 1;
  state.barretines = 3;
  state.escandol = state.spice === 'raval' ? 35 : state.spice === 'correfoc' ? 20 : 10;
  state.roundIndex = 0;
  state.history = [];
  state.lastResult = null;

  return startNextRound(state, options.forceMode || null, rng);
}

export function startNextRound(state, forceMode = null, rng = Math.random) {
  if (state.barretines <= 0 || state.roundIndex >= state.totalRounds || state.castellTier >= 10) {
    state.phase = 'game_over';
    state.round = null;
    return state;
  }

  const queue = Array.isArray(state.roundQueue) && state.roundQueue.length > 0
    ? state.roundQueue
    : buildRoundQueue(state.allowedModes, state.modeRounds || state.caganerRounds);
  const mode = forceMode || queue[state.roundIndex % queue.length];
  state.roundIndex += 1;
  state.phase = 'playing';
  state.lastResult = null;

  const used = new Set(state.usedIds || []);
  const humanPlayers = state.players.filter((p) => !p.isBot && p.connected);
  const actorPool = humanPlayers.length > 0 ? humanPlayers : state.players;
  const connectedPlayers = state.players.filter((p) => p.connected);
  const bombaPool = connectedPlayers.length > 0 ? connectedPlayers : state.players;

  if (mode === 'caganer') {
    const pool = filterByPacksAndSpice(CAGANER_SPECTRUMS, state.allowedPacks, state.spice);
    const spectrum = pickWeightedBySpice(pool, used, state.spice, rng);
    const clueGiver = pickNextActor(state, 'caganerOrder', actorPool, rng);
    const target = Math.floor(12 + rng() * 76); // 12..87

    const guesses = {};
    for (const p of state.players) {
      if (p.id !== clueGiver.id) guesses[p.id] = { value: 50, locked: false };
    }

    state.round = {
      mode: 'caganer',
      subPhase: 'clue', // 'clue' | 'guess'
      spectrum,
      clueGiverId: clueGiver.id,
      secretTarget: target,
      clueText: '',
      guesses
    };
  } else if (mode === 'coartada') {
    const pool = filterByPacksAndSpice(COARTADA_CASES, state.allowedPacks, state.spice);
    const kase = pickWeightedBySpice(pool, used, state.spice, rng);
    const shuffledClues = shuffle(kase.clues, rng);
    const secretClues = {};
    state.players.forEach((p, idx) => {
      const c1 = shuffledClues[(idx * 2) % shuffledClues.length];
      const c2 = shuffledClues[(idx * 2 + 1) % shuffledClues.length];
      secretClues[p.id] = c1 === c2 ? [c1] : [c1, c2];
    });

    // Timed mode: ALWAYS begins in 'briefing' with timer paused until Cap de Colla starts!
    state.round = {
      mode: 'coartada',
      subPhase: 'briefing', // 'briefing' | 'prep' | 'interrogate'
      kase,
      secretClues,
      prepEndsAt: null,
      prepDurationMs: COARTADA_PREP_MS,
      qIndex: 0,
      answers: {},
      qResults: []
    };
  } else if (mode === 'tio') {
    const shuffledControls = shuffle(TIO_CONTROLS, rng);
    const boards = {};
    const controlValues = {};
    const allControlIds = [];
    const controlsPerPlayer = 3;

    state.players.forEach((p, pIdx) => {
      const slice = [];
      for (let k = 0; k < controlsPerPlayer; k++) {
        const ctrl = shuffledControls[(pIdx * controlsPerPlayer + k) % shuffledControls.length];
        const uniqueId = `${ctrl.id}_${pIdx}_${k}`;
        const initVal = ctrl.type === 'slider' ? 1 : ctrl.type === 'toggle' ? false : 0;
        slice.push({ ...ctrl, instanceId: uniqueId, ownerId: p.id });
        controlValues[uniqueId] = initVal;
        allControlIds.push({ ...ctrl, instanceId: uniqueId, ownerId: p.id });
      }
      boards[p.id] = slice;
    });

    const targetScore = Math.min(12, 4 + state.players.length * 2);
    // Timed mode: ALWAYS begins in 'briefing' with timer paused until Cap de Colla starts!
    const round = {
      mode: 'tio',
      subPhase: 'briefing', // 'briefing' | 'blitz'
      boards,
      controlValues,
      allControls: allControlIds,
      orders: {},
      completed: 0,
      targetScore,
      endsAt: null,
      blitzDurationMs: TIO_BLITZ_MS,
      pinyaEvent: null,
      pinyaDone: 0
    };

    for (const p of state.players) {
      round.orders[p.id] = createTioOrderForViewer(round, p.id, rng);
    }
    state.round = round;
  } else if (mode === 'dites') {
    const pool = filterByPacksAndSpice(DITES_DB, state.allowedPacks, state.spice);
    const item = pickWeightedBySpice(pool, used, state.spice, rng);
    state.round = {
      mode: 'dites',
      subPhase: 'write', // 'write' | 'vote'
      item,
      submissions: {},
      options: [],
      votes: {}
    };
  } else if (mode === 'bomba') {
    const pool = filterByPacksAndSpice(BOMBA_PROMPTS_DB, state.allowedPacks, state.spice);
    const promptItem = pickWeightedBySpice(pool, used, state.spice, rng);
    const holder = pickNextActor(state, 'bombaOrder', bombaPool, rng);
    const targetPasses = Math.max(5, state.players.length * 2);
    const durationMs = Math.round(BOMBA_MIN_MS + rng() * (BOMBA_MAX_MS - BOMBA_MIN_MS));
    // Timed mode: ALWAYS begins in 'briefing' with timer paused until Cap de Colla starts!
    state.round = {
      mode: 'bomba',
      subPhase: 'briefing', // 'briefing' | 'active'
      prompt: {
        id: promptItem.id,
        pack: promptItem.pack,
        category: promptItem.category,
        examples: promptItem.examples || []
      },
      holderId: holder.id,
      lastHolderId: null,
      passCount: 0,
      targetPasses,
      endsAt: null,
      startedAt: null,
      durationMs,
      lastFuseState: 'calm',
      passHistory: []
    };
  } else if (mode === 'qui_colla') {
    const pool = filterByPacksAndSpice(QUI_COLLA_DB, state.allowedPacks, state.spice);
    const promptItem = pickWeightedBySpice(pool, used, state.spice, rng);
    state.round = {
      mode: 'qui_colla',
      subPhase: 'vote',
      prompt: {
        id: promptItem.id,
        pack: promptItem.pack,
        spice: promptItem.spice,
        prompt: promptItem.prompt
      },
      votes: {}
    };
  } else if (mode === 'preu_just') {
    const pool = filterByPacksAndSpice(PREU_JUST_DB, state.allowedPacks, state.spice);
    const item = pickWeightedBySpice(pool, used, state.spice, rng);
    const mid = clampToItemRange((Number(item.min) + Number(item.max)) / 2, item);
    const guesses = {};
    for (const p of state.players) {
      guesses[p.id] = { value: mid, locked: false };
    }
    state.round = {
      mode: 'preu_just',
      subPhase: 'guess',
      item,
      guesses
    };
  } else {
    // 'rauxa'
    const pool = filterByPacksAndSpice(RAUXA_DILEMMAS, state.allowedPacks, state.spice);
    const dilemma = pickWeightedBySpice(pool, used, state.spice, rng);
    const hotSeat = pickNextActor(state, 'rauxaOrder', actorPool, rng);
    state.round = {
      mode: 'rauxa',
      subPhase: 'hotseat', // 'hotseat' | 'predict'
      dilemma,
      hotSeatId: hotSeat.id,
      hotSeatChoice: null,
      predictions: {}
    };
  }

  state.usedIds = Array.from(used);
  return state;
}

function createTioOrderForViewer(round, viewerId, rng = Math.random) {
  const otherControls = round.allControls.filter((c) => c.ownerId !== viewerId);
  const pool = otherControls.length > 0 ? otherControls : round.allControls;
  const ctrl = pool[Math.floor(rng() * pool.length)];
  const current = round.controlValues[ctrl.instanceId];

  let targetValue;
  if (ctrl.type === 'slider') {
    const choices = [1, 2, 3, 4, 5].filter((n) => n !== current);
    targetValue = choices[Math.floor(rng() * choices.length)];
  } else if (ctrl.type === 'toggle') {
    targetValue = !current;
  } else {
    targetValue = (Number(current) || 0) + 1;
  }

  return {
    id: `ord_${Math.floor(rng() * 1e6)}`,
    controlInstanceId: ctrl.instanceId,
    targetOwnerId: ctrl.ownerId,
    control: ctrl,
    targetValue
  };
}

function triggerFx(state, type, label = '') {
  state.fxEvent = { type, seq: (state.fxEvent?.seq || 0) + 1, label };
}

function finishRound(state, { success, deltaTier, deltaHeat, headline, detail, revealData }) {
  state.castellTier = Math.max(0, Math.min(10, state.castellTier + deltaTier));
  state.escandol = Math.max(0, Math.min(100, state.escandol + deltaHeat));
  if (!success) {
    state.barretines = Math.max(0, state.barretines - 1);
    triggerFx(state, 'wobble', headline?.ca || '');
  } else {
    triggerFx(state, deltaTier >= 2 ? 'fireworks' : 'sparks', headline?.ca || '');
  }

  state.lastResult = {
    mode: state.round?.mode,
    success,
    deltaTier,
    deltaHeat,
    headline,
    detail,
    revealData
  };
  state.history.push({
    round: state.roundIndex,
    mode: state.round?.mode,
    success,
    deltaTier
  });
  state.phase = state.barretines <= 0 ? 'game_over' : 'round_result';
  return state;
}

/**
 * Apply any player action on the authoritative host state machine.
 */
export function applyPlayerAction(state, playerId, action, rng = Math.random) {
  if (!state || state.phase !== 'playing' || !state.round) return state;
  const r = state.round;

  // --- PRE-TIMER BRIEFING START (Coartada, Caga Tió! & Passa la Bomba!) ---
  if (action.type === 'ROUND_START_TIMER' && r.subPhase === 'briefing') {
    const now = Date.now();
    if (r.mode === 'coartada') {
      r.subPhase = 'prep';
      r.prepEndsAt = now + (r.prepDurationMs || COARTADA_PREP_MS);
    } else if (r.mode === 'tio') {
      r.subPhase = 'blitz';
      r.endsAt = now + (r.blitzDurationMs || TIO_BLITZ_MS);
    } else if (r.mode === 'bomba') {
      r.subPhase = 'active';
      r.startedAt = now;
      r.endsAt = now + (r.durationMs || BOMBA_DURATION_MS);
      r.lastFuseState = 'calm';
    }
    triggerFx(state, 'sparks', 'SOM-HI!');
    return state;
  }

  // --- MODE 1: EL CAGANER AMAGAT ---
  if (r.mode === 'caganer') {
    if (action.type === 'CAGANER_CLUE' && r.subPhase === 'clue' && playerId === r.clueGiverId) {
      const cleaned = String(action.clue || '').trim().slice(0, 90);
      if (!cleaned) return state;
      r.clueText = cleaned;
      r.subPhase = 'guess';
      return state;
    }
    if (action.type === 'CAGANER_SLIDE' && r.subPhase === 'guess' && playerId !== r.clueGiverId) {
      if (!r.guesses[playerId]) r.guesses[playerId] = { value: 50, locked: false };
      const rawVal = Number(action.value);
      r.guesses[playerId].value = Math.max(0, Math.min(100, Number.isFinite(rawVal) ? Math.round(rawVal) : 50));
      if (action.lock) r.guesses[playerId].locked = true;
      checkCaganerResolve(state, rng);
      return state;
    }
    if (action.type === 'CAGANER_FORCE_LOCK' && r.subPhase === 'guess') {
      for (const g of Object.values(r.guesses)) g.locked = true;
      checkCaganerResolve(state, rng);
      return state;
    }
  }

  // --- MODE 2: COARTADA DE FESTA MAJOR ---
  if (r.mode === 'coartada') {
    if (action.type === 'COARTADA_START_EXAM' && (r.subPhase === 'prep' || r.subPhase === 'briefing')) {
      r.subPhase = 'interrogate';
      r.qIndex = 0;
      return state;
    }
    if (action.type === 'COARTADA_ANSWER' && r.subPhase === 'interrogate') {
      const qi = r.qIndex;
      if (!r.answers[qi]) r.answers[qi] = {};
      const optIdx = Number(action.optionIndex);
      if (optIdx >= 0 && optIdx <= 3) {
        r.answers[qi][playerId] = optIdx;
      }
      checkCoartadaQuestion(state, rng);
      return state;
    }
  }

  // --- MODE 3: CAGA TIÓ! BLITZ ---
  if (r.mode === 'tio' && r.subPhase === 'blitz') {
    if (action.type === 'TIO_CONTROL') {
      const instId = action.instanceId;
      if (!(instId in r.controlValues)) return state;
      r.controlValues[instId] = action.value;

      let matched = false;
      for (const [viewerId, order] of Object.entries(r.orders)) {
        if (!order || order.controlInstanceId !== instId) continue;
        const ok = order.control.type === 'tap'
          ? Number(action.value) >= Number(order.targetValue)
          : action.value === order.targetValue;
        if (ok) {
          matched = true;
          r.completed += 1;
          triggerFx(state, 'tio_hit', '');
          r.orders[viewerId] = createTioOrderForViewer(r, viewerId, rng);
        }
      }

      if (matched && r.completed >= r.targetScore) {
        finishRound(state, {
          success: true,
          deltaTier: 2,
          deltaHeat: 12,
          headline: pickHeadline('tio_win', rng),
          detail: {
            ca: `La colla ha clavat ${r.completed} ordres caòtiques! +2 pisos al Castell!`
          },
          revealData: { completed: r.completed, targetScore: r.targetScore, pinyaDone: r.pinyaDone }
        });
      }
      return state;
    }

    if (action.type === 'TIO_YELL_BOT') {
      const ord = r.orders[playerId];
      if (ord && state.players.some((p) => p.id === ord.targetOwnerId && p.isBot)) {
        return applyPlayerAction(state, ord.targetOwnerId, {
          type: 'TIO_CONTROL',
          instanceId: ord.controlInstanceId,
          value: ord.targetValue
        }, rng);
      }
      return state;
    }

    if (action.type === 'TIO_PINYA_HOLD' && r.pinyaEvent?.active) {
      if (action.holding) {
        r.pinyaEvent.holders[playerId] = true;
      } else {
        delete r.pinyaEvent.holders[playerId];
      }
      const activeHumans = state.players.filter((p) => p.connected);
      const needed = Math.max(1, activeHumans.length);
      if (Object.keys(r.pinyaEvent.holders).length >= needed) {
        r.pinyaEvent.active = false;
        r.pinyaDone += 1;
        r.completed += 2;
        triggerFx(state, 'fireworks', 'PINYA!');
        if (r.completed >= r.targetScore) {
          finishRound(state, {
            success: true,
            deltaTier: 2,
            deltaHeat: 15,
            headline: pickHeadline('tio_pinya_win', rng),
            detail: {
              ca: 'La Pinya sincronitzada ha encès Barcelona! +2 pisos al Castell!'
            },
            revealData: { completed: r.completed, targetScore: r.targetScore, pinyaDone: r.pinyaDone }
          });
        }
      }
      return state;
    }

    if (action.type === 'TIO_TIMEOUT') {
      const ratio = r.completed / Math.max(1, r.targetScore);
      const ok = ratio >= 0.7;
      finishRound(state, {
        success: ok,
        deltaTier: ok ? 1 : -1,
        deltaHeat: ok ? 10 : 18,
        headline: pickHeadline(ok ? 'tio_survive' : 'tio_fail', rng),
        detail: {
          ca: `Heu completat ${r.completed} / ${r.targetScore} ordres abans del temps.`
        },
        revealData: { completed: r.completed, targetScore: r.targetScore, pinyaDone: r.pinyaDone }
      });
      return state;
    }
  }

  // --- MODE 4: VERITAT O RAUXA ---
  if (r.mode === 'rauxa') {
    if (action.type === 'RAUXA_HOTSEAT' && r.subPhase === 'hotseat' && playerId === r.hotSeatId) {
      const idx = Number(action.optionIndex);
      if (idx >= 0 && idx <= 3) {
        r.hotSeatChoice = idx;
        r.subPhase = 'predict';
      }
      return state;
    }
    if (action.type === 'RAUXA_PREDICT' && r.subPhase === 'predict' && playerId !== r.hotSeatId) {
      const idx = Number(action.optionIndex);
      if (idx >= 0 && idx <= 3) {
        r.predictions[playerId] = idx;
        checkRauxaResolve(state, rng);
      }
      return state;
    }
  }

  // --- MODE 5: DITES I MOTS ---
  if (r.mode === 'dites') {
    if (action.type === 'DITES_SUBMIT' && r.subPhase === 'write') {
      const cleaned = String(action.text || '').trim().slice(0, 140);
      if (!cleaned) return state;
      r.submissions[playerId] = cleaned;
      checkDitesReadyToVote(state, rng);
      return state;
    }
    if (action.type === 'DITES_VOTE' && r.subPhase === 'vote') {
      const opt = r.options.find((o) => o.id === action.optionId);
      if (!opt) return state;
      // Never allow voting for your own invented answer
      if (opt.authorId === playerId) return state;
      r.votes[playerId] = opt.id;
      checkDitesResolve(state, rng);
      return state;
    }
  }

  // --- MODE 6: PASSA LA BOMBA! ---
  if (r.mode === 'bomba' && r.subPhase === 'active') {
    if (action.type === 'BOMBA_PASS' && playerId === r.holderId) {
      const candidates = state.players.filter((p) => p.connected && p.id !== r.holderId);
      let nextHolder = null;
      if (action.targetId) {
        nextHolder = candidates.find((p) => p.id === action.targetId) || null;
      }
      if (!nextHolder && candidates.length > 0) {
        const preferred = candidates.length > 1
          ? candidates.filter((p) => p.id !== r.lastHolderId)
          : candidates;
        const pool = preferred.length > 0 ? preferred : candidates;
        nextHolder = pool[Math.floor(rng() * pool.length)];
      }
      r.passCount += 1;
      r.passHistory.push(playerId);
      r.lastHolderId = playerId;
      if (nextHolder) r.holderId = nextHolder.id;
      triggerFx(state, 'tio_hit', 'PASSADA!');

      if (r.passCount >= r.targetPasses) {
        finishRound(state, {
          success: true,
          deltaTier: 2,
          deltaHeat: 14,
          headline: pickHeadline('bomba_win', rng),
          detail: {
            ca: `Heu fet ${r.passCount} / ${r.targetPasses} passades sense que peti! +2 pisos al Castell!`
          },
          revealData: {
            passCount: r.passCount,
            targetPasses: r.targetPasses,
            explodedOnId: null,
            explodedOnName: null,
            prompt: r.prompt,
            passHistory: [...r.passHistory]
          }
        });
      }
      return state;
    }
    if (action.type === 'BOMBA_BOOM') {
      resolveBombaBoom(state, rng);
      return state;
    }
  }

  // --- MODE 7: QUI DE LA COLLA…? ---
  if (r.mode === 'qui_colla' && r.subPhase === 'vote') {
    if (action.type === 'QUI_COLLA_VOTE') {
      const targetExists = state.players.some((p) => p.id === action.targetId);
      if (!targetExists) return state;
      r.votes[playerId] = action.targetId;
      checkQuiCollaResolve(state, rng);
      return state;
    }
  }

  // --- MODE 8: EL PREU JUST ---
  if (r.mode === 'preu_just' && r.subPhase === 'guess') {
    if (action.type === 'PREU_JUST_SLIDE') {
      const prev = r.guesses[playerId];
      if (prev?.locked) return state;
      const val = clampToItemRange(action.value, r.item);
      r.guesses[playerId] = {
        value: val,
        locked: Boolean(action.lock)
      };
      if (action.lock) {
        checkPreuJustResolve(state, rng);
      }
      return state;
    }
  }

  return state;
}

function checkCaganerResolve(state, rng = Math.random) {
  const r = state.round;
  const guessers = state.players.filter((p) => p.id !== r.clueGiverId && p.connected);
  const allLocked = guessers.every((p) => r.guesses[p.id]?.locked);
  if (!allLocked || guessers.length === 0) return;

  const avg = Math.round(
    guessers.reduce((sum, p) => sum + (r.guesses[p.id]?.value ?? 50), 0) / guessers.length
  );
  const diff = Math.abs(avg - r.secretTarget);

  if (diff <= 10) {
    finishRound(state, {
      success: true,
      deltaTier: 2,
      deltaHeat: 10,
      headline: pickHeadline('caganer_bullseye', rng),
      detail: {
        ca: `Objectiu: ${r.secretTarget}, la colla ha marcat ${avg} (només ${diff} de marge!). +2 pisos!`
      },
      revealData: { target: r.secretTarget, average: avg, diff, guesses: r.guesses }
    });
  } else if (diff <= 22) {
    finishRound(state, {
      success: true,
      deltaTier: 1,
      deltaHeat: 6,
      headline: pickHeadline('caganer_close', rng),
      detail: {
        ca: `Objectiu: ${r.secretTarget}, la colla ha marcat ${avg} (a ${diff} punts). +1 pis!`
      },
      revealData: { target: r.secretTarget, average: avg, diff, guesses: r.guesses }
    });
  } else {
    finishRound(state, {
      success: false,
      deltaTier: -1,
      deltaHeat: 15,
      headline: pickHeadline('caganer_miss', rng),
      detail: {
        ca: `Objectiu: ${r.secretTarget}, la colla ha marcat ${avg} (${diff} de diferència!). Perdeu 1 Barretina.`
      },
      revealData: { target: r.secretTarget, average: avg, diff, guesses: r.guesses }
    });
  }
}

function checkCoartadaQuestion(state, rng = Math.random) {
  const r = state.round;
  const active = state.players.filter((p) => p.connected);
  const qi = r.qIndex;
  const ans = r.answers[qi] || {};
  if (active.some((p) => ans[p.id] === undefined)) return;

  const counts = {};
  for (const p of active) {
    const choice = ans[p.id];
    counts[choice] = (counts[choice] || 0) + 1;
  }
  const topCount = Math.max(...Object.values(counts));
  const consensusRatio = topCount / active.length;
  const passed = consensusRatio >= 0.6;
  r.qResults.push({ qIndex: qi, passed, topCount, total: active.length, answers: { ...ans } });

  if (qi + 1 < r.kase.questions.length) {
    r.qIndex += 1;
    return;
  }

  const wins = r.qResults.filter((x) => x.passed).length;
  if (wins >= 2) {
    finishRound(state, {
      success: true,
      deltaTier: wins === 3 ? 2 : 1,
      deltaHeat: 14,
      headline: pickHeadline(wins === 3 ? 'coartada_perfect' : 'coartada_pass', rng),
      detail: {
        ca: `La colla ha coincidit en ${wins} de ${r.qResults.length} preguntes!`
      },
      revealData: { wins, total: r.qResults.length, qResults: r.qResults, kase: r.kase }
    });
  } else {
    finishRound(state, {
      success: false,
      deltaTier: -1,
      deltaHeat: 22,
      headline: pickHeadline('coartada_fail', rng),
      detail: {
        ca: `Només heu coincidit en ${wins} de ${r.qResults.length} preguntes. Escàndol pels núvols!`
      },
      revealData: { wins, total: r.qResults.length, qResults: r.qResults, kase: r.kase }
    });
  }
}

function checkRauxaResolve(state, rng = Math.random) {
  const r = state.round;
  const predictors = state.players.filter((p) => p.id !== r.hotSeatId && p.connected);
  if (predictors.some((p) => r.predictions[p.id] === undefined)) return;

  const matches = predictors.filter((p) => r.predictions[p.id] === r.hotSeatChoice).length;
  const ratio = predictors.length > 0 ? matches / predictors.length : 1;
  const hotPlayer = state.players.find((p) => p.id === r.hotSeatId);

  if (ratio >= 0.5) {
    finishRound(state, {
      success: true,
      deltaTier: ratio === 1 ? 2 : 1,
      deltaHeat: 10,
      headline: pickHeadline(ratio === 1 ? 'rauxa_perfect' : 'rauxa_pass', rng),
      detail: {
        ca: `${matches} de ${predictors.length} amics han encertat la jugada de ${hotPlayer?.name || 'la víctima'}!`
      },
      revealData: {
        hotSeatId: r.hotSeatId,
        hotSeatName: hotPlayer?.name,
        hotSeatChoice: r.hotSeatChoice,
        dilemma: r.dilemma,
        predictions: r.predictions,
        matches,
        total: predictors.length
      }
    });
  } else {
    finishRound(state, {
      success: false,
      deltaTier: -1,
      deltaHeat: 16,
      headline: pickHeadline('rauxa_fail', rng),
      detail: {
        ca: `Només ${matches} de ${predictors.length} han endevinat què faria ${hotPlayer?.name}!`
      },
      revealData: {
        hotSeatId: r.hotSeatId,
        hotSeatName: hotPlayer?.name,
        hotSeatChoice: r.hotSeatChoice,
        dilemma: r.dilemma,
        predictions: r.predictions,
        matches,
        total: predictors.length
      }
    });
  }
}

function checkDitesReadyToVote(state, rng = Math.random) {
  const r = state.round;
  const active = state.players.filter((p) => p.connected);
  if (active.length === 0) return;
  if (active.some((p) => !r.submissions[p.id])) return;

  const rawOptions = [
    {
      id: 'opt_real',
      text: t(r.item.answer, state.lang),
      isReal: true,
      authorId: null
    }
  ];
  for (const p of active) {
    const text = r.submissions[p.id];
    if (!text) continue;
    rawOptions.push({
      id: `opt_${p.id}`,
      text,
      isReal: false,
      authorId: p.id
    });
  }
  r.options = shuffle(rawOptions, rng);
  r.subPhase = 'vote';
  r.votes = {};
}

function checkDitesResolve(state, rng = Math.random) {
  const r = state.round;
  const active = state.players.filter((p) => p.connected);
  if (active.length === 0) return;
  if (active.some((p) => !r.votes[p.id])) return;

  const votersByOption = {};
  for (const opt of r.options) votersByOption[opt.id] = [];
  for (const p of active) {
    const chosenId = r.votes[p.id];
    if (chosenId && votersByOption[chosenId]) votersByOption[chosenId].push(p.id);
  }

  const realOpt = r.options.find((o) => o.isReal);
  const correctIds = realOpt ? (votersByOption[realOpt.id] || []) : [];
  const fooledBy = {};

  const revealedOptions = r.options.map((opt) => {
    const voters = votersByOption[opt.id] || [];
    if (!opt.isReal && opt.authorId && voters.length > 0) {
      fooledBy[opt.authorId] = (fooledBy[opt.authorId] || 0) + voters.length;
      const author = state.players.find((p) => p.id === opt.authorId);
      if (author) author.points = (author.points || 0) + voters.length;
    }
    return {
      id: opt.id,
      text: opt.text,
      isReal: opt.isReal,
      authorId: opt.authorId,
      votes: voters
    };
  });

  for (const pid of correctIds) {
    const p = state.players.find((pl) => pl.id === pid);
    if (p) p.points = (p.points || 0) + 2;
  }

  const needed = Math.ceil(active.length / 2);
  const revealData = {
    item: {
      id: r.item.id,
      kind: r.item.kind,
      pack: r.item.pack,
      prompt: r.item.prompt,
      answer: r.item.answer
    },
    answer: r.item.answer,
    options: revealedOptions,
    votes: { ...r.votes },
    correctIds,
    fooledBy
  };

  if (correctIds.length === active.length) {
    finishRound(state, {
      success: true,
      deltaTier: 2,
      deltaHeat: 8,
      headline: pickHeadline('dites_win', rng),
      detail: {
        ca: `Ple total! Tots ${correctIds.length} heu reconegut la resposta real: «${t(r.item.answer, state.lang)}». +2 pisos!`
      },
      revealData
    });
  } else if (correctIds.length >= needed) {
    finishRound(state, {
      success: true,
      deltaTier: 1,
      deltaHeat: 12,
      headline: pickHeadline('dites_partial', rng),
      detail: {
        ca: `${correctIds.length} de ${active.length} heu trobat la bona («${t(r.item.answer, state.lang)}»). +1 pis!`
      },
      revealData
    });
  } else {
    finishRound(state, {
      success: false,
      deltaTier: -1,
      deltaHeat: 16,
      headline: pickHeadline('dites_fail', rng),
      detail: {
        ca: `Només ${correctIds.length} de ${active.length} han encertat la real: «${t(r.item.answer, state.lang)}». Perdeu 1 Barretina.`
      },
      revealData
    });
  }
}

function resolveBombaBoom(state, rng = Math.random) {
  const r = state.round;
  const holder = state.players.find((p) => p.id === r.holderId);
  const half = Math.ceil(r.targetPasses / 2);
  const survived = r.passCount >= half;
  const holderName = holder?.name || 'la colla';

  finishRound(state, {
    success: survived,
    deltaTier: survived ? 1 : -1,
    deltaHeat: survived ? 16 : 22,
    headline: pickHeadline(survived ? 'bomba_survive' : 'bomba_boom', rng),
    detail: {
      ca: survived
        ? `Ha petat a les mans de ${holderName}, però havíeu fet ${r.passCount} / ${r.targetPasses} passades!`
        : `BUM a les mans de ${holderName}! Només ${r.passCount} / ${r.targetPasses} passades. Perdeu 1 Barretina.`
    },
    revealData: {
      passCount: r.passCount,
      targetPasses: r.targetPasses,
      explodedOnId: r.holderId,
      explodedOnName: holderName,
      prompt: r.prompt,
      passHistory: [...(r.passHistory || [])]
    }
  });
}

function checkQuiCollaResolve(state, rng = Math.random) {
  const r = state.round;
  const active = state.players.filter((p) => p.connected);
  if (active.length === 0) return;
  if (active.some((p) => !r.votes[p.id])) return;

  const tally = {};
  for (const p of active) {
    const targetId = r.votes[p.id];
    if (!targetId) continue;
    tally[targetId] = (tally[targetId] || 0) + 1;
  }
  const topCount = Math.max(...Object.values(tally));
  const winnerIds = Object.keys(tally).filter((id) => tally[id] === topCount);
  const consensusRatio = topCount / active.length;
  const hasConsensus = consensusRatio >= 0.5;

  const winnerNames = winnerIds
    .map((id) => state.players.find((p) => p.id === id)?.name || id)
    .join(' i ');

  if (hasConsensus) {
    for (const p of active) {
      if (winnerIds.includes(r.votes[p.id])) p.points = (p.points || 0) + 1;
    }
  }

  finishRound(state, {
    success: hasConsensus,
    deltaTier: hasConsensus ? 1 : 0,
    deltaHeat: hasConsensus ? 12 : 15,
    headline: pickHeadline(hasConsensus ? 'qui_colla_consensus' : 'qui_colla_split', rng),
    detail: {
      ca: hasConsensus
        ? `Consens! ${topCount} de ${active.length} vots apunten a ${winnerNames}. +1 pis al Castell!`
        : `Divisió total (${topCount} / ${active.length} vots màxims per ${winnerNames}). No arribeu al 50%.`
    },
    revealData: {
      prompt: r.prompt,
      winnerIds,
      tally,
      votes: { ...r.votes },
      topCount,
      total: active.length,
      consensusRatio
    }
  });
}

function checkPreuJustResolve(state, rng = Math.random) {
  const r = state.round;
  const active = state.players.filter((p) => p.connected);
  if (active.length === 0) return;
  if (active.some((p) => !r.guesses[p.id]?.locked)) return;

  const min = Number(r.item.min);
  const max = Number(r.item.max);
  const range = Math.max(1e-6, max - min);
  const answer = Number(r.item.answer);
  const stepDecimals = getStepDecimals(r.item.step);

  let minErr = Infinity;
  let sumVal = 0;
  for (const p of active) {
    const val = Number(r.guesses[p.id]?.value ?? min);
    sumVal += val;
    const err = Math.abs(val - answer);
    if (err < minErr) minErr = err;
  }

  const closestIds = active
    .filter((p) => Math.abs(Math.abs(Number(r.guesses[p.id]?.value ?? min) - answer) - minErr) < 1e-9)
    .map((p) => p.id);

  for (const pid of closestIds) {
    const p = state.players.find((pl) => pl.id === pid);
    if (p) p.points = (p.points || 0) + 2;
  }

  const errorPct = Math.round((minErr / range) * 1000) / 10;
  const avgRaw = sumVal / active.length;
  const avgValue = stepDecimals > 0 ? Number(avgRaw.toFixed(stepDecimals)) : Math.round(avgRaw);
  const avgErrorPct = Math.round((Math.abs(avgRaw - answer) / range) * 1000) / 10;
  const unit = r.item.unit ? ` ${r.item.unit}` : '';
  const closestNames = closestIds
    .map((id) => state.players.find((p) => p.id === id)?.name || id)
    .join(' i ');

  const revealData = {
    item: {
      id: r.item.id,
      pack: r.item.pack,
      question: r.item.question,
      min: r.item.min,
      max: r.item.max,
      step: r.item.step,
      unit: r.item.unit,
      answer: r.item.answer,
      note: r.item.note
    },
    answer: r.item.answer,
    note: r.item.note,
    unit: r.item.unit || '',
    closestIds,
    errorPct,
    avgValue,
    avgErrorPct,
    guesses: Object.fromEntries(
      Object.entries(r.guesses).map(([id, g]) => [id, { value: g.value, locked: g.locked }])
    )
  };

  if (errorPct <= 12) {
    finishRound(state, {
      success: true,
      deltaTier: 2,
      deltaHeat: 10,
      headline: pickHeadline('preu_just_bullseye', rng),
      detail: {
        ca: errorPct === 0
          ? `Xifra real: ${answer}${unit}. ${closestNames} l’ha clavat EXACTAMENT! +2 pisos!`
          : `Xifra real: ${answer}${unit}. ${closestNames} s’ha quedat a només un ${errorPct}% del rang! +2 pisos!`
      },
      revealData
    });
  } else if (errorPct <= 28) {
    finishRound(state, {
      success: true,
      deltaTier: 1,
      deltaHeat: 8,
      headline: pickHeadline('preu_just_close', rng),
      detail: {
        ca: `Xifra real: ${answer}${unit}. ${closestNames} ha clavat un marge del ${errorPct}%. +1 pis!`
      },
      revealData
    });
  } else {
    finishRound(state, {
      success: false,
      deltaTier: -1,
      deltaHeat: 16,
      headline: pickHeadline('preu_just_miss', rng),
      detail: {
        ca: `Xifra real: ${answer}${unit}. El més proper (${closestNames}) s’ha desviat un ${errorPct}%. Perdeu 1 Barretina.`
      },
      revealData
    });
  }
}

/**
 * Trigger periodic Caga Tió Pinya sync event, bomba fuse escalation, or auto-advance timers on host tick.
 * Never ticks while in pre-timer 'briefing'!
 */
export function tickHostTimers(state, now = Date.now(), rng = Math.random) {
  if (state.phase !== 'playing' || !state.round) return false;
  const r = state.round;
  if (r.subPhase === 'briefing') return false;
  let changed = false;

  if (r.mode === 'coartada' && r.subPhase === 'prep' && r.prepEndsAt && now >= r.prepEndsAt) {
    r.subPhase = 'interrogate';
    r.qIndex = 0;
    changed = true;
  }

  if (r.mode === 'tio' && r.subPhase === 'blitz' && r.endsAt) {
    if (now >= r.endsAt) {
      applyPlayerAction(state, 'host', { type: 'TIO_TIMEOUT' }, rng);
      return true;
    }
    const remaining = r.endsAt - now;
    if (!r.pinyaEvent && r.pinyaDone === 0 && remaining < 24000 && remaining > 12000) {
      r.pinyaEvent = { active: true, expiresAt: now + 7000, holders: {} };
      triggerFx(state, 'pinya_alert', 'PINYA!');
      changed = true;
    } else if (r.pinyaEvent?.active && now >= r.pinyaEvent.expiresAt) {
      r.pinyaEvent.active = false;
      state.escandol = Math.min(100, state.escandol + 8);
      triggerFx(state, 'wobble', 'PINYA PERDUDA!');
      changed = true;
    }
  }

  if (r.mode === 'bomba' && r.subPhase === 'active' && r.endsAt) {
    if (now >= r.endsAt) {
      resolveBombaBoom(state, rng);
      return true;
    }
    const nextFuse = computeFuseState(r, now);
    if (nextFuse !== r.lastFuseState) {
      r.lastFuseState = nextFuse;
      if (nextFuse === 'panic') {
        triggerFx(state, 'wobble', 'METXA CURTA!');
      }
      changed = true;
    }
  }

  return changed;
}

/**
 * Automated witty Bot Colla actions for Solo / Instant Play mode.
 */
export function runBotStep(state, rng = Math.random) {
  if (state.phase !== 'playing' || !state.round) return false;
  const bots = state.players.filter((p) => p.isBot);
  if (bots.length === 0) return false;
  const r = state.round;
  if (r.subPhase === 'briefing') return false;
  let changed = false;

  if (r.mode === 'caganer') {
    if (r.subPhase === 'clue' && bots.some((b) => b.id === r.clueGiverId)) {
      const hints = r.spectrum.hints.ca || [];
      const clue = hints[Math.floor(rng() * hints.length)] || 'Festa Major a tope';
      applyPlayerAction(state, r.clueGiverId, { type: 'CAGANER_CLUE', clue }, rng);
      return true;
    }
    if (r.subPhase === 'guess') {
      const unlockedBot = bots.find((b) => b.id !== r.clueGiverId && !r.guesses[b.id]?.locked);
      if (unlockedBot) {
        const jitter = Math.round((rng() - 0.5) * 28);
        const val = Math.max(4, Math.min(96, r.secretTarget + jitter));
        applyPlayerAction(state, unlockedBot.id, { type: 'CAGANER_SLIDE', value: val, lock: true }, rng);
        return true;
      }
    }
  }

  if (r.mode === 'coartada' && r.subPhase === 'interrogate') {
    const ans = r.answers[r.qIndex] || {};
    const humanAns = state.players.find((p) => !p.isBot && ans[p.id] !== undefined);
    const waitingBot = bots.find((b) => ans[b.id] === undefined);
    if (waitingBot && humanAns) {
      const chosen = rng() < 0.78 ? ans[humanAns.id] : Math.floor(rng() * 4);
      applyPlayerAction(state, waitingBot.id, { type: 'COARTADA_ANSWER', optionIndex: chosen }, rng);
      return true;
    }
  }

  if (r.mode === 'tio' && r.subPhase === 'blitz') {
    if (r.pinyaEvent?.active) {
      const notHolding = bots.find((b) => !r.pinyaEvent.holders[b.id]);
      if (notHolding) {
        applyPlayerAction(state, notHolding.id, { type: 'TIO_PINYA_HOLD', holding: true }, rng);
        return true;
      }
    }
    const botOrders = Object.values(r.orders).filter((o) =>
      o && bots.some((b) => b.id === o.targetOwnerId)
    );
    if (botOrders.length > 0 && rng() < 0.45) {
      const ord = botOrders[Math.floor(rng() * botOrders.length)];
      applyPlayerAction(state, ord.targetOwnerId, {
        type: 'TIO_CONTROL',
        instanceId: ord.controlInstanceId,
        value: ord.targetValue
      }, rng);
      changed = true;
    }
  }

  if (r.mode === 'rauxa') {
    if (r.subPhase === 'hotseat' && bots.some((b) => b.id === r.hotSeatId)) {
      applyPlayerAction(state, r.hotSeatId, {
        type: 'RAUXA_HOTSEAT',
        optionIndex: Math.floor(rng() * 4)
      }, rng);
      return true;
    }
    if (r.subPhase === 'predict') {
      const waitingBot = bots.find((b) => b.id !== r.hotSeatId && r.predictions[b.id] === undefined);
      if (waitingBot) {
        const pick = rng() < 0.65 ? r.hotSeatChoice : Math.floor(rng() * 4);
        applyPlayerAction(state, waitingBot.id, { type: 'RAUXA_PREDICT', optionIndex: pick }, rng);
        return true;
      }
    }
  }

  if (r.mode === 'dites') {
    if (r.subPhase === 'write') {
      const waitingBot = bots.find((b) => !r.submissions[b.id]);
      if (waitingBot) {
        const norm = (s) => String(s || '').trim().toLowerCase();
        const usedTexts = new Set(Object.values(r.submissions).map(norm));
        const fallbackDecoys = [
          'Un costum antic que només recorden les iaies del barri',
          'Expressió que es crida quan s’acaba el vermut massa d’hora',
          'Excusa oficial per fer una migdiada llarga després de dinar',
          'Objecte misteriós que sempre acaba perdut al fons del calaix'
        ];
        const fakeList = (r.item.fakeHints || []).map((h) => t(h, state.lang)).filter(Boolean);
        const fresh = fakeList.filter((txt) => !usedTexts.has(norm(txt)));
        const freshFallback = fallbackDecoys.filter((txt) => !usedTexts.has(norm(txt)));
        const pool = fresh.length > 0 ? fresh : (freshFallback.length > 0 ? freshFallback : fallbackDecoys);
        const pick = pool[Math.floor(rng() * pool.length)];
        applyPlayerAction(state, waitingBot.id, { type: 'DITES_SUBMIT', text: pick }, rng);
        return true;
      }
    }
    if (r.subPhase === 'vote') {
      const waitingBot = bots.find((b) => !r.votes[b.id]);
      if (waitingBot) {
        const eligible = r.options.filter((o) => o.authorId !== waitingBot.id);
        const realOpt = eligible.find((o) => o.isReal);
        const chosen = (realOpt && rng() < 0.45)
          ? realOpt
          : eligible[Math.floor(rng() * eligible.length)];
        if (chosen) {
          applyPlayerAction(state, waitingBot.id, { type: 'DITES_VOTE', optionId: chosen.id }, rng);
          return true;
        }
      }
    }
  }

  if (r.mode === 'bomba' && r.subPhase === 'active') {
    const botHolder = bots.find((b) => b.id === r.holderId);
    if (botHolder) {
      const candidates = state.players.filter((p) => p.connected && p.id !== botHolder.id);
      const preferred = candidates.length > 1
        ? candidates.filter((p) => p.id !== r.lastHolderId)
        : candidates;
      const pool = preferred.length > 0 ? preferred : candidates;
      const target = pool.length > 0 ? pool[Math.floor(rng() * pool.length)] : null;
      applyPlayerAction(state, botHolder.id, {
        type: 'BOMBA_PASS',
        targetId: target?.id
      }, rng);
      return true;
    }
  }

  if (r.mode === 'qui_colla' && r.subPhase === 'vote') {
    const waitingBot = bots.find((b) => !r.votes[b.id]);
    if (waitingBot) {
      const humanVote = state.players.find((p) => !p.isBot && r.votes[p.id]);
      const targetId = (humanVote && rng() < 0.55)
        ? r.votes[humanVote.id]
        : state.players[Math.floor(rng() * state.players.length)].id;
      applyPlayerAction(state, waitingBot.id, { type: 'QUI_COLLA_VOTE', targetId }, rng);
      return true;
    }
  }

  if (r.mode === 'preu_just' && r.subPhase === 'guess') {
    const unlockedBot = bots.find((b) => !r.guesses[b.id]?.locked);
    if (unlockedBot) {
      const range = Math.max(1, Number(r.item.max) - Number(r.item.min));
      const jitter = (rng() - 0.5) * range * 0.52;
      const val = clampToItemRange(Number(r.item.answer) + jitter, r.item);
      applyPlayerAction(state, unlockedBot.id, { type: 'PREU_JUST_SLIDE', value: val, lock: true }, rng);
      return true;
    }
  }

  return changed;
}

/**
 * Build a privacy-preserving per-player view so secret targets/clues/answers never leak over P2P.
 */
export function buildPlayerView(state, viewerId) {
  const viewer = state.players.find((p) => p.id === viewerId);
  const base = {
    roomCode: state.roomCode,
    lang: state.lang,
    spice: state.spice,
    playStyle: state.playStyle,
    caganerRounds: state.caganerRounds || 1,
    modeRounds: state.modeRounds || normalizeModeRounds(null, state.caganerRounds),
    totalRounds: state.totalRounds,
    phase: state.phase,
    players: state.players,
    allowedModes: state.allowedModes,
    allowedPacks: state.allowedPacks || [...PACK_IDS],
    castellTier: state.castellTier,
    barretines: state.barretines,
    escandol: state.escandol,
    roundIndex: state.roundIndex,
    lastResult: state.lastResult,
    history: state.history,
    fxEvent: state.fxEvent,
    viewerId,
    isController: Boolean(viewer?.isHost),
    rank: getCollaRank(state.castellTier),
    round: null
  };

  if (!state.round) return base;
  const r = state.round;

  if (r.mode === 'caganer') {
    base.round = {
      mode: 'caganer',
      meta: MODE_META.caganer,
      subPhase: r.subPhase,
      spectrum: r.spectrum,
      clueGiverId: r.clueGiverId,
      isClueGiver: viewerId === r.clueGiverId,
      secretTarget: viewerId === r.clueGiverId ? r.secretTarget : null,
      clueText: r.clueText,
      guesses: r.guesses
    };
  } else if (r.mode === 'coartada') {
    base.round = {
      mode: 'coartada',
      meta: MODE_META.coartada,
      subPhase: r.subPhase,
      kase: {
        id: r.kase.id,
        headline: r.kase.headline,
        brief: r.kase.brief,
        questionCount: r.kase.questions.length,
        currentQuestion: r.kase.questions[r.qIndex]
      },
      myClues: r.subPhase === 'briefing' ? [] : (r.secretClues[viewerId] || []),
      prepEndsAt: r.prepEndsAt,
      prepDurationMs: r.prepDurationMs || COARTADA_PREP_MS,
      qIndex: r.qIndex,
      myAnswer: r.answers[r.qIndex]?.[viewerId] ?? null,
      answeredIds: Object.keys(r.answers[r.qIndex] || {}),
      qResults: r.qResults
    };
  } else if (r.mode === 'tio') {
    const botShouts = [];
    for (const [ordViewerId, ord] of Object.entries(r.orders)) {
      if (!ord || ord.targetOwnerId !== viewerId) continue;
      const shouter = state.players.find((p) => p.id === ordViewerId && p.isBot);
      if (shouter) {
        botShouts.push({ fromName: shouter.name, order: ord });
      }
    }
    base.round = {
      mode: 'tio',
      meta: MODE_META.tio,
      subPhase: r.subPhase,
      myBoard: r.boards[viewerId] || [],
      controlValues: r.controlValues,
      myOrder: r.orders[viewerId] || null,
      botShouts,
      completed: r.completed,
      targetScore: r.targetScore,
      endsAt: r.endsAt,
      blitzDurationMs: r.blitzDurationMs || TIO_BLITZ_MS,
      pinyaEvent: r.pinyaEvent
    };
  } else if (r.mode === 'dites') {
    base.round = {
      mode: 'dites',
      meta: MODE_META.dites,
      subPhase: r.subPhase,
      kind: r.item.kind,
      pack: r.item.pack,
      prompt: r.item.prompt,
      fakeHints: r.subPhase === 'write' ? (r.item.fakeHints || []) : [],
      mySubmission: r.submissions[viewerId] ?? null,
      submittedIds: Object.keys(r.submissions),
      options: r.subPhase === 'vote'
        ? r.options.map((o) => ({ id: o.id, text: o.text, isMine: o.authorId === viewerId }))
        : [],
      myVote: r.votes[viewerId] ?? null,
      votedIds: Object.keys(r.votes)
    };
  } else if (r.mode === 'bomba') {
    base.round = {
      mode: 'bomba',
      meta: MODE_META.bomba,
      subPhase: r.subPhase,
      prompt: {
        id: r.prompt.id,
        pack: r.prompt.pack,
        category: r.prompt.category,
        examples: r.prompt.examples
      },
      holderId: r.holderId,
      isHolder: viewerId === r.holderId,
      passCount: r.passCount,
      targetPasses: r.targetPasses,
      fuseState: computeFuseState(r)
    };
  } else if (r.mode === 'qui_colla') {
    base.round = {
      mode: 'qui_colla',
      meta: MODE_META.qui_colla,
      subPhase: r.subPhase,
      pack: r.prompt.pack,
      prompt: r.prompt.prompt,
      myVote: r.votes[viewerId] ?? null,
      votedIds: Object.keys(r.votes)
    };
  } else if (r.mode === 'preu_just') {
    const mid = clampToItemRange((Number(r.item.min) + Number(r.item.max)) / 2, r.item);
    base.round = {
      mode: 'preu_just',
      meta: MODE_META.preu_just,
      subPhase: r.subPhase,
      pack: r.item.pack,
      item: {
        id: r.item.id,
        pack: r.item.pack,
        question: r.item.question,
        min: r.item.min,
        max: r.item.max,
        step: r.item.step,
        unit: r.item.unit
      },
      myGuess: r.guesses[viewerId] || { value: mid, locked: false },
      lockedIds: Object.keys(r.guesses).filter((id) => r.guesses[id]?.locked),
      guesses: Object.fromEntries(
        Object.entries(r.guesses).map(([id, g]) => [id, { locked: Boolean(g?.locked) }])
      )
    };
  } else if (r.mode === 'rauxa') {
    base.round = {
      mode: 'rauxa',
      meta: MODE_META.rauxa,
      subPhase: r.subPhase,
      dilemma: r.dilemma,
      hotSeatId: r.hotSeatId,
      isHotSeat: viewerId === r.hotSeatId,
      myChoice: viewerId === r.hotSeatId ? r.hotSeatChoice : (r.predictions[viewerId] ?? null),
      predictedIds: Object.keys(r.predictions)
    };
  }

  return base;
}

/**
 * Build a zero-spoiler public spectator view for the living-room TV screen.
 */
export function buildTvView(state) {
  const base = {
    isTv: true,
    roomCode: state.roomCode,
    lang: state.lang,
    spice: state.spice,
    playStyle: state.playStyle,
    caganerRounds: state.caganerRounds || 1,
    modeRounds: state.modeRounds || normalizeModeRounds(null, state.caganerRounds),
    totalRounds: state.totalRounds,
    phase: state.phase,
    players: state.players,
    allowedModes: state.allowedModes,
    allowedPacks: state.allowedPacks || [...PACK_IDS],
    castellTier: state.castellTier,
    barretines: state.barretines,
    escandol: state.escandol,
    roundIndex: state.roundIndex,
    lastResult: state.lastResult,
    history: state.history,
    fxEvent: state.fxEvent,
    rank: getCollaRank(state.castellTier),
    round: null
  };

  if (!state.round) return base;
  const r = state.round;

  if (r.mode === 'caganer') {
    base.round = {
      mode: 'caganer',
      meta: MODE_META.caganer,
      subPhase: r.subPhase,
      spectrum: r.spectrum,
      clueGiverId: r.clueGiverId,
      clueText: r.clueText,
      guesses: r.guesses
    };
  } else if (r.mode === 'coartada') {
    base.round = {
      mode: 'coartada',
      meta: MODE_META.coartada,
      subPhase: r.subPhase,
      kase: {
        id: r.kase.id,
        headline: r.kase.headline,
        brief: r.kase.brief,
        questionCount: r.kase.questions.length,
        currentQuestion: r.kase.questions[r.qIndex]
      },
      prepEndsAt: r.prepEndsAt,
      prepDurationMs: r.prepDurationMs || COARTADA_PREP_MS,
      qIndex: r.qIndex,
      answeredIds: Object.keys(r.answers[r.qIndex] || {}),
      qResults: r.qResults
    };
  } else if (r.mode === 'tio') {
    base.round = {
      mode: 'tio',
      meta: MODE_META.tio,
      subPhase: r.subPhase,
      completed: r.completed,
      targetScore: r.targetScore,
      endsAt: r.endsAt,
      blitzDurationMs: r.blitzDurationMs || TIO_BLITZ_MS,
      pinyaEvent: r.pinyaEvent
    };
  } else if (r.mode === 'dites') {
    base.round = {
      mode: 'dites',
      meta: MODE_META.dites,
      subPhase: r.subPhase,
      kind: r.item.kind,
      pack: r.item.pack,
      prompt: r.item.prompt,
      submittedIds: Object.keys(r.submissions),
      options: r.subPhase === 'vote'
        ? r.options.map((o) => ({ id: o.id, text: o.text }))
        : [],
      votedIds: Object.keys(r.votes)
    };
  } else if (r.mode === 'bomba') {
    base.round = {
      mode: 'bomba',
      meta: MODE_META.bomba,
      subPhase: r.subPhase,
      prompt: {
        id: r.prompt.id,
        pack: r.prompt.pack,
        category: r.prompt.category,
        examples: r.prompt.examples
      },
      holderId: r.holderId,
      passCount: r.passCount,
      targetPasses: r.targetPasses,
      fuseState: computeFuseState(r)
    };
  } else if (r.mode === 'qui_colla') {
    base.round = {
      mode: 'qui_colla',
      meta: MODE_META.qui_colla,
      subPhase: r.subPhase,
      pack: r.prompt.pack,
      prompt: r.prompt.prompt,
      votedIds: Object.keys(r.votes),
      voteCount: Object.keys(r.votes).length
    };
  } else if (r.mode === 'preu_just') {
    const lockedIds = Object.keys(r.guesses).filter((id) => r.guesses[id]?.locked);
    base.round = {
      mode: 'preu_just',
      meta: MODE_META.preu_just,
      subPhase: r.subPhase,
      pack: r.item.pack,
      item: {
        id: r.item.id,
        pack: r.item.pack,
        question: r.item.question,
        min: r.item.min,
        max: r.item.max,
        step: r.item.step,
        unit: r.item.unit
      },
      lockedIds,
      lockedCount: lockedIds.length
    };
  } else if (r.mode === 'rauxa') {
    base.round = {
      mode: 'rauxa',
      meta: MODE_META.rauxa,
      subPhase: r.subPhase,
      dilemma: r.dilemma,
      hotSeatId: r.hotSeatId,
      predictedIds: Object.keys(r.predictions)
    };
  }

  return base;
}

export function getCollaRank(castellTier) {
  for (const r of COLLA_RANKS) {
    if (castellTier >= r.minTier) return r;
  }
  return COLLA_RANKS[COLLA_RANKS.length - 1];
}
