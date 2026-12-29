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

import {
  BOMBA_DURATION_MS,
  BOMBA_MAX_MS,
  BOMBA_MIN_MS,
  BRIEFING_COUNTDOWN_MS,
  COARTADA_PREP_MS,
  DEFAULT_ALLOWED_MODES,
  MAX_PLAYERS,
  MODE_ORDER,
  SOFT_TIMER_MS,
  TIO_BLITZ_MS,
  buildRoundQueue,
  normalizeModeRounds
} from './content-meta.js';

export {
  BOMBA_DURATION_MS,
  BOMBA_MAX_MS,
  BOMBA_MIN_MS,
  BRIEFING_COUNTDOWN_MS,
  COARTADA_PREP_MS,
  DEFAULT_ALLOWED_MODES,
  MAX_PLAYERS,
  MODE_ORDER,
  SOFT_TIMER_MS,
  TIO_BLITZ_MS,
  buildRoundQueue,
  normalizeModeRounds
};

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
    nextRoundVotes: {},
    hostTerm: 1,
    hostId: hostPlayer?.id || null,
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
  if (state.players.length >= MAX_PLAYERS) return null;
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

  // Only auto-add witty bots when launched explicitly via Mode Demo (playStyle === 'solo')
  if (state.playStyle === 'solo' && state.players.length < 2) {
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
  if (state.roundIndex >= state.totalRounds) {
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
    let clueGivers = humanPlayers.length > 0 ? [...humanPlayers] : [...connectedPlayers];
    if (clueGivers.length === 0) clueGivers = [...state.players];
    if (state.playStyle === 'solo' && humanPlayers.length === 1) {
      const botPartner = connectedPlayers.find((p) => p.isBot);
      if (botPartner) clueGivers.push(botPartner);
    }

    const drawnSpectrums = [];
    const drawnTargets = [];
    for (let i = 0; i < clueGivers.length; i++) {
      const sp = pickWeightedBySpice(pool, used, state.spice, rng);
      if (sp) {
        used.add(sp.id);
        if (!Array.isArray(state.usedIds)) state.usedIds = [];
        if (!state.usedIds.includes(sp.id)) state.usedIds.push(sp.id);
      }
      drawnSpectrums.push(sp);
      drawnTargets.push(Math.floor(12 + rng() * 76)); // 12..87
    }

    const cards = clueGivers.map((p, idx) => ({
      authorId: p.id,
      spectrum: drawnSpectrums[idx],
      secretTarget: drawnTargets[idx],
      clueText: '',
      guesses: {},
      result: null
    }));

    state.round = {
      mode: 'caganer',
      subPhase: 'clue', // 'clue' | 'guess' | 'card_reveal'
      clueGiverIds: clueGivers.map((p) => p.id),
      clueGiverId: clueGivers[0].id,
      cards,
      cardIndex: 0,
      spectrum: drawnSpectrums[0],
      secretTarget: drawnTargets[0],
      clues: {},
      clueEntries: [],
      clueText: '',
      guesses: {}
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

    // Timed mode: ALWAYS begins in 'briefing' with timer paused until started!
    state.round = {
      mode: 'coartada',
      subPhase: 'briefing', // 'briefing' | 'prep' | 'interrogate'
      briefingAcks: {},
      briefingStartsAt: null,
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
    // Timed mode: ALWAYS begins in 'briefing' with timer paused until started!
    const round = {
      mode: 'tio',
      subPhase: 'briefing', // 'briefing' | 'blitz'
      briefingAcks: {},
      briefingStartsAt: null,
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
    if (connectedPlayers.length >= 7 && pool.length >= 2) {
      const itemB = pickWeightedBySpice(pool, used, state.spice, rng);
      const shuffledPlayers = shuffle(connectedPlayers, rng);
      const half = Math.ceil(shuffledPlayers.length / 2);
      const groupA = shuffledPlayers.slice(0, half).map((p) => p.id);
      const groupB = shuffledPlayers.slice(half).map((p) => p.id);
      state.round = {
        mode: 'dites',
        subPhase: 'write', // 'write' | 'vote'
        item,
        submissions: {},
        options: [],
        votes: {},
        activeBatch: 0,
        batches: [
          { item, authorIds: groupA, submissions: {}, options: [], votes: {}, revealed: null },
          { item: itemB, authorIds: groupB, submissions: {}, options: [], votes: {}, revealed: null }
        ]
      };
    } else {
      state.round = {
        mode: 'dites',
        subPhase: 'write', // 'write' | 'vote'
        item,
        submissions: {},
        options: [],
        votes: {},
        activeBatch: 0,
        batches: null
      };
    }
  } else if (mode === 'bomba') {
    const pool = filterByPacksAndSpice(BOMBA_PROMPTS_DB, state.allowedPacks, state.spice);
    const promptItem = pickWeightedBySpice(pool, used, state.spice, rng);
    const holder = pickNextActor(state, 'bombaOrder', bombaPool, rng);
    const targetPasses = Math.min(14, Math.max(5, state.players.length * 2));
    const durationMs = Math.round(BOMBA_MIN_MS + rng() * (BOMBA_MAX_MS - BOMBA_MIN_MS));
    // Timed mode: ALWAYS begins in 'briefing' with timer paused until started!
    state.round = {
      mode: 'bomba',
      subPhase: 'briefing', // 'briefing' | 'active'
      briefingAcks: {},
      briefingStartsAt: null,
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

  state.round.skipVotes = {};
  state.round.softDeadlineAt = null;
  state.nextRoundVotes = {};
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
  state.nextRoundVotes = {};
  state.phase = 'round_result';
  return state;
}

export function getSkipVoteStatus(state, viewerId = null) {
  if (!state) return { count: 0, needed: 1, myVoted: false };
  const activeHumans = state.players.filter((p) => !p.isBot && p.connected);
  const pool = activeHumans.length > 0 ? activeHumans : state.players.filter((p) => p.connected);
  const needed = Math.max(1, Math.floor(pool.length / 2) + 1);
  const map = state.phase === 'round_result' ? (state.nextRoundVotes || {}) : (state.round?.skipVotes || {});
  const validIds = new Set(pool.map((p) => p.id));
  let count = 0;
  for (const id of Object.keys(map)) {
    if (map[id] && validIds.has(id)) count += 1;
  }
  return { count, needed, myVoted: Boolean(viewerId && map[viewerId]) };
}

function resetSkipAndSoftTimer(r) {
  if (!r) return;
  r.skipVotes = {};
  r.softDeadlineAt = null;
}

function getBriefingAckStatus(state, viewerId = null) {
  const r = state.round;
  if (!r || r.subPhase !== 'briefing') {
    return { ackIds: [], ackCount: 0, neededCount: 0, startsAt: null, hasAcked: false };
  }
  const activeHumans = state.players.filter((p) => !p.isBot && p.connected);
  const eligible = activeHumans.length > 0 ? activeHumans : state.players.filter((p) => p.connected);
  const acks = r.briefingAcks || {};
  const ackIds = eligible.filter((p) => Boolean(acks[p.id])).map((p) => p.id);
  return {
    ackIds,
    ackCount: ackIds.length,
    neededCount: eligible.length,
    startsAt: r.briefingStartsAt || null,
    hasAcked: Boolean(viewerId && acks[viewerId])
  };
}

function startBriefingRound(state, now = Date.now()) {
  const r = state.round;
  if (!r || r.subPhase !== 'briefing') return false;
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
  r.briefingStartsAt = null;
  resetSkipAndSoftTimer(r);
  triggerFx(state, 'sparks', 'SOM-HI!');
  return true;
}

function isConnectedPlayer(state, playerId) {
  return Boolean(state.players.find((p) => p.id === playerId)?.connected);
}

function getWaitingProgress(state) {
  const r = state.round;
  if (!r || state.phase !== 'playing') return null;
  const activeHumans = state.players.filter((p) => !p.isBot && p.connected);
  if (activeHumans.length === 0) return null;

  if (r.mode === 'caganer') {
    if (r.subPhase === 'clue') {
      const cards = Array.isArray(r.cards) ? r.cards : [];
      if (cards.length > 0) {
        const connectedCards = cards.filter((c) => isConnectedPlayer(state, c.authorId));
        const responded = connectedCards.filter((c) => Boolean(c.clueText)).length;
        return { responded, total: connectedCards.length };
      }
      const ids = Array.isArray(r.clueGiverIds) && r.clueGiverIds.length > 0 ? r.clueGiverIds : [r.clueGiverId];
      const responded = ids.filter((id) => Boolean(r.clues?.[id] || (ids.length === 1 && r.clueText))).length;
      return { responded, total: ids.length };
    }
    if (r.subPhase === 'guess') {
      const guessers = activeHumans.filter((p) => p.id !== r.clueGiverId);
      const responded = guessers.filter((p) => Boolean(r.guesses?.[p.id]?.locked)).length;
      return { responded, total: guessers.length };
    }
  } else if (r.mode === 'coartada' && r.subPhase === 'interrogate') {
    const ans = r.answers[r.qIndex] || {};
    const responded = activeHumans.filter((p) => ans[p.id] !== undefined).length;
    return { responded, total: activeHumans.length };
  } else if (r.mode === 'rauxa' && r.subPhase === 'predict') {
    const predictors = activeHumans.filter((p) => p.id !== r.hotSeatId);
    const responded = predictors.filter((p) => r.predictions[p.id] !== undefined).length;
    return { responded, total: predictors.length };
  } else if (r.mode === 'dites') {
    if (r.subPhase === 'write') {
      const responded = activeHumans.filter((p) => Boolean(r.submissions[p.id])).length;
      return { responded, total: activeHumans.length };
    }
    if (r.subPhase === 'vote') {
      const responded = activeHumans.filter((p) => Boolean(r.votes[p.id])).length;
      return { responded, total: activeHumans.length };
    }
  } else if (r.mode === 'qui_colla' && r.subPhase === 'vote') {
    const responded = activeHumans.filter((p) => Boolean(r.votes[p.id])).length;
    return { responded, total: activeHumans.length };
  } else if (r.mode === 'preu_just' && r.subPhase === 'guess') {
    const responded = activeHumans.filter((p) => Boolean(r.guesses[p.id]?.locked)).length;
    return { responded, total: activeHumans.length };
  }
  return null;
}

function maybeArmSoftTimer(state, now = Date.now()) {
  const r = state.round;
  if (!r || state.phase !== 'playing') return false;
  const activeHumans = state.players.filter((p) => !p.isBot && p.connected);
  if (activeHumans.length < 3) return false;
  const prog = getWaitingProgress(state);
  if (!prog || prog.total < 3) return false;
  if (prog.responded < prog.total && prog.responded / prog.total >= 0.75) {
    if (!r.softDeadlineAt) {
      r.softDeadlineAt = now + SOFT_TIMER_MS;
      return true;
    }
  }
  return false;
}

function getCaganerClueGiverIds(r) {
  if (Array.isArray(r.clueGiverIds) && r.clueGiverIds.length > 0) return r.clueGiverIds;
  return r.clueGiverId ? [r.clueGiverId] : [];
}

function syncActiveCaganerCard(state) {
  const r = state.round;
  if (!r || !Array.isArray(r.cards) || r.cards.length === 0) return;
  const idx = Math.max(0, Math.min(r.cards.length - 1, r.cardIndex || 0));
  r.cardIndex = idx;
  const card = r.cards[idx];
  if (!card.guesses) card.guesses = {};
  for (const p of state.players) {
    if (p.id !== card.authorId && !card.guesses[p.id]) {
      card.guesses[p.id] = { value: 50, locked: false };
    }
  }
  r.clueGiverId = card.authorId;
  r.spectrum = card.spectrum;
  r.secretTarget = card.secretTarget;
  r.clueText = card.clueText || '';
  r.guesses = card.guesses;
  const author = state.players.find((pl) => pl.id === card.authorId);
  r.clueEntries = [{ playerId: card.authorId, name: author?.name || 'Amic', text: r.clueText }];
}

function advanceCaganerCard(state) {
  const r = state.round;
  if (!r || r.mode !== 'caganer' || r.subPhase !== 'card_reveal') return state;
  if (!Array.isArray(r.cards) || r.cardIndex >= r.cards.length - 1) return state;
  r.cardIndex += 1;
  r.subPhase = 'guess';
  syncActiveCaganerCard(state);
  resetSkipAndSoftTimer(r);
  return state;
}

function finalizeCaganerClues(state, rng = Math.random) {
  const r = state.round;
  if (Array.isArray(r.cards) && r.cards.length > 0) {
    let submitted = r.cards.filter((c) => Boolean(c.clueText));
    if (submitted.length === 0) {
      const first = r.cards[0];
      const fallback = (first.spectrum?.hints?.ca || [])[0] || 'Festa Major';
      first.clueText = fallback;
      r.clues = { ...(r.clues || {}), [first.authorId]: fallback };
      submitted = [first];
    }
    r.cards = shuffle(submitted, rng);
    r.cardIndex = 0;
    r.subPhase = 'guess';
    syncActiveCaganerCard(state);
    resetSkipAndSoftTimer(r);
    return;
  }

  const ids = getCaganerClueGiverIds(r);
  const entries = [];
  for (const id of ids) {
    const text = r.clues?.[id];
    if (text) {
      const p = state.players.find((pl) => pl.id === id);
      entries.push({ playerId: id, name: p?.name || 'Amic', text });
    }
  }
  if (entries.length === 0 && r.clueText) {
    const p = state.players.find((pl) => pl.id === r.clueGiverId);
    entries.push({ playerId: r.clueGiverId, name: p?.name || 'Amic', text: r.clueText });
  }
  r.clueEntries = entries;
  r.clueText = entries.map((e) => e.text).join(' · ') || 'Sense pista (saltada!)';
  r.subPhase = 'guess';
  resetSkipAndSoftTimer(r);
}

export function forceAdvanceSubPhase(state, rng = Math.random) {
  if (!state) return state;
  if (state.phase === 'round_result') {
    return startNextRound(state, null, rng);
  }
  if (state.phase !== 'playing' || !state.round) return state;
  const r = state.round;

  if (r.subPhase === 'briefing') {
    return applyPlayerAction(state, 'system', { type: 'ROUND_START_TIMER' }, rng);
  }

  if (r.mode === 'caganer') {
    if (r.subPhase === 'clue') {
      finalizeCaganerClues(state, rng);
      return state;
    }
    if (r.subPhase === 'guess') {
      checkCaganerResolve(state, rng, { force: true });
      return state;
    }
    if (r.subPhase === 'card_reveal') {
      advanceCaganerCard(state);
      return state;
    }
  } else if (r.mode === 'coartada') {
    if (r.subPhase === 'prep') {
      r.subPhase = 'interrogate';
      r.qIndex = 0;
      resetSkipAndSoftTimer(r);
      return state;
    }
    if (r.subPhase === 'interrogate') {
      checkCoartadaQuestion(state, rng, { force: true });
      return state;
    }
  } else if (r.mode === 'tio' && r.subPhase === 'blitz') {
    return applyPlayerAction(state, 'system', { type: 'TIO_TIMEOUT' }, rng);
  } else if (r.mode === 'bomba' && r.subPhase === 'active') {
    resolveBombaBoom(state, rng);
    return state;
  } else if (r.mode === 'rauxa') {
    if (r.subPhase === 'hotseat') {
      r.hotSeatChoice = Math.floor(rng() * 4);
      r.subPhase = 'predict';
      resetSkipAndSoftTimer(r);
      return state;
    }
    if (r.subPhase === 'predict') {
      checkRauxaResolve(state, rng, { force: true });
      return state;
    }
  } else if (r.mode === 'dites') {
    if (r.subPhase === 'write') {
      checkDitesReadyToVote(state, rng, { force: true });
      return state;
    }
    if (r.subPhase === 'vote') {
      checkDitesResolve(state, rng, { force: true });
      return state;
    }
  } else if (r.mode === 'qui_colla' && r.subPhase === 'vote') {
    checkQuiCollaResolve(state, rng, { force: true });
    return state;
  } else if (r.mode === 'preu_just' && r.subPhase === 'guess') {
    checkPreuJustResolve(state, rng, { force: true });
    return state;
  }
  return state;
}

/**
 * Apply any player action on the authoritative host state machine.
 */
export function applyPlayerAction(state, playerId, action, rng = Math.random) {
  if (!state || !action) return state;

  // --- COLLECTIVE SKIP / ADVANCE VOTE (>50% connected humans) ---
  if (action.type === 'SKIP_VOTE') {
    if (state.phase === 'round_result') {
      if (!state.nextRoundVotes) state.nextRoundVotes = {};
      if (state.nextRoundVotes[playerId]) {
        delete state.nextRoundVotes[playerId];
      } else {
        state.nextRoundVotes[playerId] = true;
      }
      const st = getSkipVoteStatus(state, playerId);
      if (st.count >= st.needed) {
        startNextRound(state, null, rng);
      }
      return state;
    }
    if (state.phase === 'playing' && state.round) {
      if (!state.round.skipVotes) state.round.skipVotes = {};
      if (state.round.skipVotes[playerId]) {
        delete state.round.skipVotes[playerId];
      } else {
        state.round.skipVotes[playerId] = true;
      }
      const st = getSkipVoteStatus(state, playerId);
      if (st.count >= st.needed) {
        forceAdvanceSubPhase(state, rng);
      }
      return state;
    }
    return state;
  }

  if (state.phase !== 'playing' || !state.round) return state;
  const r = state.round;

  // --- PRE-TIMER BRIEFING START (Coartada, Caga Tió! & Passa la Bomba!) ---
  if (action.type === 'ROUND_START_TIMER' && r.subPhase === 'briefing') {
    startBriefingRound(state, Date.now());
    return state;
  }

  if (action.type === 'BRIEFING_ACK' && r.subPhase === 'briefing') {
    if (!r.briefingAcks) r.briefingAcks = {};
    r.briefingAcks[playerId] = true;
    const status = getBriefingAckStatus(state, playerId);
    const now = Date.now();
    if (status.neededCount > 0 && status.ackCount >= status.neededCount) {
      startBriefingRound(state, now);
    } else if (
      status.neededCount > 0 &&
      status.ackCount >= Math.ceil(status.neededCount * 0.5) &&
      !r.briefingStartsAt
    ) {
      r.briefingStartsAt = now + BRIEFING_COUNTDOWN_MS;
    }
    return state;
  }

  // --- MODE 1: EL CAGANER AMAGAT ---
  if (r.mode === 'caganer') {
    const cgIds = getCaganerClueGiverIds(r);
    if (action.type === 'CAGANER_CLUE' && r.subPhase === 'clue' && cgIds.includes(playerId)) {
      const cleaned = String(action.clue || '').trim().slice(0, 90);
      if (!cleaned) return state;
      if (!r.clues) r.clues = {};
      r.clues[playerId] = cleaned;
      if (Array.isArray(r.cards) && r.cards.length > 0) {
        const card = r.cards.find((c) => c.authorId === playerId);
        if (!card) return state;
        card.clueText = cleaned;
        if (r.cards.every((c) => Boolean(c.clueText) || !isConnectedPlayer(state, c.authorId))) {
          finalizeCaganerClues(state, rng);
        } else {
          maybeArmSoftTimer(state);
        }
        return state;
      }
      if (cgIds.length === 1 || cgIds.every((id) => Boolean(r.clues[id]))) {
        finalizeCaganerClues(state, rng);
      } else {
        maybeArmSoftTimer(state);
      }
      return state;
    }
    if (action.type === 'CAGANER_SLIDE' && r.subPhase === 'guess' && playerId !== r.clueGiverId) {
      if (!r.guesses[playerId]) r.guesses[playerId] = { value: 50, locked: false };
      const rawVal = Number(action.value);
      r.guesses[playerId].value = Math.max(0, Math.min(100, Number.isFinite(rawVal) ? Math.round(rawVal) : 50));
      if (action.lock) r.guesses[playerId].locked = true;
      checkCaganerResolve(state, rng);
      if (state.phase === 'playing' && r.subPhase === 'guess') maybeArmSoftTimer(state);
      return state;
    }
    if (action.type === 'CAGANER_FORCE_LOCK' && r.subPhase === 'guess') {
      checkCaganerResolve(state, rng, { force: true });
      return state;
    }
    if (action.type === 'CAGANER_NEXT_CARD' && r.subPhase === 'card_reveal') {
      advanceCaganerCard(state);
      return state;
    }
  }

  // --- MODE 2: COARTADA DE FESTA MAJOR ---
  if (r.mode === 'coartada') {
    if (action.type === 'COARTADA_START_EXAM' && (r.subPhase === 'prep' || r.subPhase === 'briefing')) {
      r.subPhase = 'interrogate';
      r.qIndex = 0;
      resetSkipAndSoftTimer(r);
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
      if (state.phase === 'playing') maybeArmSoftTimer(state);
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
            ca: `La colla ha clavat ${r.completed} ordres caòtiques! Prova superada!`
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
      const needed = activeHumans.length >= 6
        ? Math.ceil(activeHumans.length * 0.75)
        : Math.max(1, activeHumans.length);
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
              ca: 'La Pinya sincronitzada ha encès Barcelona! Clavat!'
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
        resetSkipAndSoftTimer(r);
      }
      return state;
    }
    if (action.type === 'RAUXA_PREDICT' && r.subPhase === 'predict' && playerId !== r.hotSeatId) {
      const idx = Number(action.optionIndex);
      if (idx >= 0 && idx <= 3) {
        r.predictions[playerId] = idx;
        checkRauxaResolve(state, rng);
        if (state.phase === 'playing') maybeArmSoftTimer(state);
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
      if (Array.isArray(r.batches) && r.batches.length === 2) {
        const b = r.batches.find((bt) => bt.authorIds.includes(playerId)) || r.batches[0];
        b.submissions[playerId] = cleaned;
      }
      checkDitesReadyToVote(state, rng);
      if (state.phase === 'playing' && r.subPhase === 'write') maybeArmSoftTimer(state);
      return state;
    }
    if (action.type === 'DITES_VOTE' && r.subPhase === 'vote') {
      const opt = r.options.find((o) => o.id === action.optionId);
      if (!opt) return state;
      // Never allow voting for your own invented answer
      if (opt.authorId === playerId) return state;
      r.votes[playerId] = opt.id;
      if (Array.isArray(r.batches) && r.batches[r.activeBatch]) {
        r.batches[r.activeBatch].votes[playerId] = opt.id;
      }
      checkDitesResolve(state, rng);
      if (state.phase === 'playing' && r.subPhase === 'vote') maybeArmSoftTimer(state);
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
            ca: `Heu fet ${r.passCount} / ${r.targetPasses} passades sense que peti! Prova superada!`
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
      if (state.phase === 'playing') maybeArmSoftTimer(state);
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
        if (state.phase === 'playing') maybeArmSoftTimer(state);
      }
      return state;
    }
  }

  return state;
}

function checkCaganerResolve(state, rng = Math.random, { force = false } = {}) {
  const r = state.round;
  const guessers = state.players.filter((p) => p.id !== r.clueGiverId && p.connected);
  const lockedGuessers = guessers.filter((p) => r.guesses[p.id]?.locked);
  if (!force && (lockedGuessers.length < guessers.length || guessers.length === 0)) return;
  const scoredGuessers = lockedGuessers.length > 0 ? lockedGuessers : guessers;
  if (scoredGuessers.length === 0) return;

  const avg = Math.round(
    scoredGuessers.reduce((sum, p) => sum + (r.guesses[p.id]?.value ?? 50), 0) / scoredGuessers.length
  );
  const diff = Math.abs(avg - r.secretTarget);
  const bullseye = diff <= 10;
  const success = diff <= 22;

  const hasCards = Array.isArray(r.cards) && r.cards.length > 0;
  if (hasCards) {
    const activeCard = r.cards[r.cardIndex];
    if (activeCard) {
      activeCard.result = { avg, diff, success, bullseye };
    }
    if (r.cardIndex < r.cards.length - 1) {
      r.subPhase = 'card_reveal';
      resetSkipAndSoftTimer(r);
      triggerFx(state, bullseye ? 'fireworks' : (success ? 'sparks' : 'wobble'), bullseye ? 'CLAVAT!' : (success ? 'MOLT A PROP!' : 'AI, PER POC!'));
      return;
    }

    const total = r.cards.length;
    const hits = r.cards.filter((c) => c.result?.success).length;
    const roundSuccess = total === 1 ? success : hits >= Math.ceil(total / 2);
    const cardSummaries = r.cards.map((c) => {
      const author = state.players.find((pl) => pl.id === c.authorId);
      return {
        authorId: c.authorId,
        authorName: author?.name || 'Amic',
        clueText: c.clueText || '',
        target: c.secretTarget,
        avg: c.result?.avg ?? avg,
        diff: c.result?.diff ?? diff,
        success: Boolean(c.result?.success),
        bullseye: Boolean(c.result?.bullseye)
      };
    });

    const headlineKey = total === 1
      ? (bullseye ? 'caganer_bullseye' : (success ? 'caganer_close' : 'caganer_miss'))
      : (hits === total ? 'caganer_bullseye' : (roundSuccess ? 'caganer_close' : 'caganer_miss'));
    const detailCa = total === 1
      ? (bullseye
        ? `Objectiu: ${r.secretTarget}, la colla ha marcat ${avg} (només ${diff} de marge!). Clavat!`
        : (success
          ? `Objectiu: ${r.secretTarget}, la colla ha marcat ${avg} (a ${diff} punts). Molt a prop!`
          : `Objectiu: ${r.secretTarget}, la colla ha marcat ${avg} (${diff} de diferència!). Cap problema, a la propera cau!`))
      : (roundSuccess
        ? `Heu encertat ${hits} de ${total} pistes! Prova superada!`
        : `Heu encertat ${hits} de ${total} pistes. Cap problema, a la propera cau!`);

    finishRound(state, {
      success: roundSuccess,
      deltaTier: hits === total ? 2 : (roundSuccess ? 1 : -1),
      deltaHeat: roundSuccess ? 8 : 15,
      headline: pickHeadline(headlineKey, rng),
      detail: { ca: detailCa },
      revealData: {
        target: r.secretTarget,
        average: avg,
        diff,
        guesses: r.guesses,
        spectrum: r.spectrum,
        clueText: r.clueText,
        cardSummaries
      }
    });
    return;
  }

  if (bullseye) {
    finishRound(state, {
      success: true,
      deltaTier: 2,
      deltaHeat: 10,
      headline: pickHeadline('caganer_bullseye', rng),
      detail: {
        ca: `Objectiu: ${r.secretTarget}, la colla ha marcat ${avg} (només ${diff} de marge!). Clavat!`
      },
      revealData: { target: r.secretTarget, average: avg, diff, guesses: r.guesses }
    });
  } else if (success) {
    finishRound(state, {
      success: true,
      deltaTier: 1,
      deltaHeat: 6,
      headline: pickHeadline('caganer_close', rng),
      detail: {
        ca: `Objectiu: ${r.secretTarget}, la colla ha marcat ${avg} (a ${diff} punts). Molt a prop!`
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
        ca: `Objectiu: ${r.secretTarget}, la colla ha marcat ${avg} (${diff} de diferència!). Cap problema, a la propera cau!`
      },
      revealData: { target: r.secretTarget, average: avg, diff, guesses: r.guesses }
    });
  }
}

function checkCoartadaQuestion(state, rng = Math.random, { force = false } = {}) {
  const r = state.round;
  const active = state.players.filter((p) => p.connected);
  const qi = r.qIndex;
  const ans = r.answers[qi] || {};
  const respondents = active.filter((p) => ans[p.id] !== undefined);
  if (!force && respondents.length < active.length) return;
  if (respondents.length === 0 && !force) return;

  const counts = {};
  for (const p of respondents) {
    const choice = ans[p.id];
    counts[choice] = (counts[choice] || 0) + 1;
  }
  const topCount = Object.values(counts).length > 0 ? Math.max(...Object.values(counts)) : 0;
  const denom = Math.max(1, respondents.length);
  const consensusRatio = topCount / denom;
  const passed = consensusRatio >= 0.6 && respondents.length > 0;
  r.qResults.push({ qIndex: qi, passed, topCount, total: denom, answers: { ...ans } });

  if (qi + 1 < r.kase.questions.length) {
    r.qIndex += 1;
    resetSkipAndSoftTimer(r);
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

function checkRauxaResolve(state, rng = Math.random, { force = false } = {}) {
  const r = state.round;
  const predictors = state.players.filter((p) => p.id !== r.hotSeatId && p.connected);
  const answered = predictors.filter((p) => r.predictions[p.id] !== undefined);
  if (!force && answered.length < predictors.length) return;
  const scored = answered.length > 0 ? answered : predictors;

  const matches = scored.filter((p) => r.predictions[p.id] === r.hotSeatChoice).length;
  const ratio = scored.length > 0 ? matches / scored.length : 1;
  const hotPlayer = state.players.find((p) => p.id === r.hotSeatId);

  if (ratio >= 0.5) {
    finishRound(state, {
      success: true,
      deltaTier: ratio === 1 ? 2 : 1,
      deltaHeat: 10,
      headline: pickHeadline(ratio === 1 ? 'rauxa_perfect' : 'rauxa_pass', rng),
      detail: {
        ca: `${matches} de ${scored.length} amics han encertat què triaria (${hotPlayer?.name || 'la víctima'})!`
      },
      revealData: {
        hotSeatId: r.hotSeatId,
        hotSeatName: hotPlayer?.name,
        hotSeatChoice: r.hotSeatChoice,
        dilemma: r.dilemma,
        predictions: r.predictions,
        matches,
        total: scored.length
      }
    });
  } else {
    finishRound(state, {
      success: false,
      deltaTier: -1,
      deltaHeat: 16,
      headline: pickHeadline('rauxa_fail', rng),
      detail: {
        ca: `Només ${matches} de ${scored.length} han endevinat què triaria (${hotPlayer?.name || 'la víctima'})!`
      },
      revealData: {
        hotSeatId: r.hotSeatId,
        hotSeatName: hotPlayer?.name,
        hotSeatChoice: r.hotSeatChoice,
        dilemma: r.dilemma,
        predictions: r.predictions,
        matches,
        total: scored.length
      }
    });
  }
}

function buildDitesBatchOptions(item, submissions, playerIds, lang, rng) {
  const rawOptions = [
    {
      id: 'opt_real',
      text: t(item.answer, lang),
      isReal: true,
      authorId: null
    }
  ];
  for (const pid of playerIds) {
    const text = submissions[pid];
    if (!text) continue;
    rawOptions.push({
      id: `opt_${pid}`,
      text,
      isReal: false,
      authorId: pid
    });
  }
  return shuffle(rawOptions, rng);
}

function checkDitesReadyToVote(state, rng = Math.random, { force = false } = {}) {
  const r = state.round;
  const active = state.players.filter((p) => p.connected);
  if (active.length === 0) return;
  if (!force && active.some((p) => !r.submissions[p.id])) return;

  if (Array.isArray(r.batches) && r.batches.length === 2) {
    r.activeBatch = 0;
    const b0 = r.batches[0];
    b0.options = buildDitesBatchOptions(b0.item, b0.submissions, b0.authorIds, state.lang, rng);
    b0.votes = {};
    r.item = b0.item;
    r.options = b0.options;
    r.votes = {};
  } else {
    r.options = buildDitesBatchOptions(r.item, r.submissions, active.map((p) => p.id), state.lang, rng);
    r.votes = {};
  }
  r.subPhase = 'vote';
  resetSkipAndSoftTimer(r);
}

function checkDitesResolve(state, rng = Math.random, { force = false } = {}) {
  const r = state.round;
  const active = state.players.filter((p) => p.connected);
  if (active.length === 0) return;
  const voters = active.filter((p) => Boolean(r.votes[p.id]));
  if (!force && voters.length < active.length) return;

  const votersByOption = {};
  for (const opt of r.options) votersByOption[opt.id] = [];
  for (const p of voters) {
    const chosenId = r.votes[p.id];
    if (chosenId && votersByOption[chosenId]) votersByOption[chosenId].push(p.id);
  }

  const realOpt = r.options.find((o) => o.isReal);
  const correctIds = realOpt ? (votersByOption[realOpt.id] || []) : [];
  const fooledBy = {};

  const revealedOptions = r.options.map((opt) => {
    const optVoters = votersByOption[opt.id] || [];
    if (!opt.isReal && opt.authorId && optVoters.length > 0) {
      fooledBy[opt.authorId] = (fooledBy[opt.authorId] || 0) + optVoters.length;
      const author = state.players.find((p) => p.id === opt.authorId);
      if (author) author.points = (author.points || 0) + optVoters.length;
    }
    return {
      id: opt.id,
      text: opt.text,
      isReal: opt.isReal,
      authorId: opt.authorId,
      votes: optVoters
    };
  });

  for (const pid of correctIds) {
    const p = state.players.find((pl) => pl.id === pid);
    if (p) p.points = (p.points || 0) + 2;
  }

  const batchReveal = {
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

  if (Array.isArray(r.batches) && r.batches.length === 2) {
    r.batches[r.activeBatch].revealed = batchReveal;
    if (r.activeBatch === 0) {
      r.activeBatch = 1;
      const b1 = r.batches[1];
      b1.options = buildDitesBatchOptions(b1.item, b1.submissions, b1.authorIds, state.lang, rng);
      b1.votes = {};
      r.item = b1.item;
      r.options = b1.options;
      r.votes = {};
      resetSkipAndSoftTimer(r);
      triggerFx(state, 'sparks', 'SEGONA RONDA!');
      return;
    }
  }

  const denom = Math.max(1, voters.length);
  const needed = Math.ceil(denom / 2);
  const revealData = Array.isArray(r.batches) && r.batches.length === 2
    ? { ...batchReveal, batches: r.batches.map((b) => b.revealed).filter(Boolean) }
    : batchReveal;

  if (voters.length > 0 && correctIds.length === voters.length) {
    finishRound(state, {
      success: true,
      deltaTier: 2,
      deltaHeat: 8,
      headline: pickHeadline('dites_win', rng),
      detail: {
        ca: `Ple total! Tots ${correctIds.length} heu reconegut la resposta real: «${t(r.item.answer, state.lang)}». Clavat!`
      },
      revealData
    });
  } else if (correctIds.length >= needed && voters.length > 0) {
    finishRound(state, {
      success: true,
      deltaTier: 1,
      deltaHeat: 12,
      headline: pickHeadline('dites_partial', rng),
      detail: {
        ca: `${correctIds.length} de ${denom} heu trobat la bona («${t(r.item.answer, state.lang)}»). Molt bé!`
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
        ca: `Només ${correctIds.length} de ${denom} han encertat la real: «${t(r.item.answer, state.lang)}». Cap problema, a la propera cau!`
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
        ? `BUM! ${holderName} s’ha quedat la bomba, però havíeu fet ${r.passCount} / ${r.targetPasses} passades!`
        : `BUM! ${holderName} s’ha quedat la bomba! Només ${r.passCount} / ${r.targetPasses} passades. Cap problema, a la propera cau!`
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

function checkQuiCollaResolve(state, rng = Math.random, { force = false } = {}) {
  const r = state.round;
  const active = state.players.filter((p) => p.connected);
  if (active.length === 0) return;
  const voters = active.filter((p) => Boolean(r.votes[p.id]));
  if (!force && voters.length < active.length) return;
  const scored = voters.length > 0 ? voters : active;

  const tally = {};
  for (const p of scored) {
    const targetId = r.votes[p.id];
    if (!targetId) continue;
    tally[targetId] = (tally[targetId] || 0) + 1;
  }
  const values = Object.values(tally);
  const topCount = values.length > 0 ? Math.max(...values) : 0;
  const winnerIds = Object.keys(tally).filter((id) => tally[id] === topCount);
  const consensusRatio = voters.length > 0 ? topCount / voters.length : 0;
  const hasConsensus = consensusRatio >= 0.5 && voters.length > 0;

  const winnerNames = winnerIds
    .map((id) => state.players.find((p) => p.id === id)?.name || id)
    .join(' i ');

  if (hasConsensus) {
    for (const p of voters) {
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
        ? `Consens! ${winnerNames} s’endú la majoria (${topCount} de ${voters.length} vots). Prova superada!`
        : `Divisió total (${topCount} / ${Math.max(1, voters.length)} vots màxims per ${winnerNames || 'ningú'}). No arribeu al 50%.`
    },
    revealData: {
      prompt: r.prompt,
      winnerIds,
      tally,
      votes: { ...r.votes },
      topCount,
      total: voters.length || active.length,
      consensusRatio
    }
  });
}

function checkPreuJustResolve(state, rng = Math.random, { force = false } = {}) {
  const r = state.round;
  const active = state.players.filter((p) => p.connected);
  if (active.length === 0) return;
  const locked = active.filter((p) => Boolean(r.guesses[p.id]?.locked));
  if (!force && locked.length < active.length) return;
  const scored = locked.length > 0 ? locked : active;

  const min = Number(r.item.min);
  const max = Number(r.item.max);
  const range = Math.max(1e-6, max - min);
  const answer = Number(r.item.answer);
  const stepDecimals = getStepDecimals(r.item.step);

  let minErr = Infinity;
  let sumVal = 0;
  for (const p of scored) {
    const val = Number(r.guesses[p.id]?.value ?? min);
    sumVal += val;
    const err = Math.abs(val - answer);
    if (err < minErr) minErr = err;
  }

  const closestIds = scored
    .filter((p) => Math.abs(Math.abs(Number(r.guesses[p.id]?.value ?? min) - answer) - minErr) < 1e-9)
    .map((p) => p.id);

  for (const pid of closestIds) {
    const p = state.players.find((pl) => pl.id === pid);
    if (p) p.points = (p.points || 0) + 2;
  }

  const errorPct = Math.round((minErr / range) * 1000) / 10;
  const avgRaw = sumVal / scored.length;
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
          ? `Xifra real: ${answer}${unit}. ${closestNames} l’ha clavat EXACTAMENT! Punteria pura!`
          : `Xifra real: ${answer}${unit}. ${closestNames} s’ha quedat a només un ${errorPct}% del rang! Clavat!`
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
        ca: `Xifra real: ${answer}${unit}. ${closestNames} ha clavat un marge del ${errorPct}%. Molt a prop!`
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
        ca: `Xifra real: ${answer}${unit}. El més proper (${closestNames}) s’ha desviat un ${errorPct}%. Cap problema, a la propera cau!`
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
  if (r.subPhase === 'briefing') {
    if (r.briefingStartsAt && now >= r.briefingStartsAt) {
      return startBriefingRound(state, now);
    }
    return false;
  }
  let changed = false;

  if (r.softDeadlineAt && now >= r.softDeadlineAt) {
    forceAdvanceSubPhase(state, rng);
    return true;
  }

  if (r.mode === 'coartada' && r.subPhase === 'prep' && r.prepEndsAt && now >= r.prepEndsAt) {
    r.subPhase = 'interrogate';
    r.qIndex = 0;
    resetSkipAndSoftTimer(r);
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
    const cgIds = getCaganerClueGiverIds(r);
    if (r.subPhase === 'clue') {
      if (Array.isArray(r.cards) && r.cards.length > 0) {
        const pendingCard = r.cards.find((c) => !c.clueText && bots.some((b) => b.id === c.authorId));
        if (pendingCard) {
          const hints = pendingCard.spectrum?.hints?.ca || [];
          const clue = hints[Math.floor(rng() * hints.length)] || 'Festa Major a tope';
          applyPlayerAction(state, pendingCard.authorId, { type: 'CAGANER_CLUE', clue }, rng);
          return true;
        }
      } else {
        const pendingBotId = cgIds.find((id) => bots.some((b) => b.id === id) && !r.clues?.[id]);
        if (pendingBotId) {
          const hints = r.spectrum.hints.ca || [];
          const clue = hints[Math.floor(rng() * hints.length)] || 'Festa Major a tope';
          applyPlayerAction(state, pendingBotId, { type: 'CAGANER_CLUE', clue }, rng);
          return true;
        }
      }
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
        const batch = Array.isArray(r.batches) && r.batches.length === 2
          ? (r.batches.find((bt) => bt.authorIds.includes(waitingBot.id)) || r.batches[0])
          : null;
        const targetItem = batch ? batch.item : r.item;
        const targetSubs = batch ? batch.submissions : r.submissions;
        const norm = (s) => String(s || '').trim().toLowerCase();
        const usedTexts = new Set(Object.values(targetSubs).map(norm));
        const fallbackDecoys = [
          'Un costum antic que només recorden les iaies del barri',
          'Expressió que es crida quan s’acaba el vermut massa d’hora',
          'Excusa oficial per fer una migdiada llarga després de dinar',
          'Objecte misteriós que sempre acaba perdut al fons del calaix'
        ];
        const fakeList = (targetItem.fakeHints || []).map((h) => t(h, state.lang)).filter(Boolean);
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
    hostTerm: state.hostTerm || 1,
    hostId: state.hostId || null,
    skipVotes: getSkipVoteStatus(state, viewerId),
    nextRoundVotes: state.phase === 'round_result' ? getSkipVoteStatus(state, viewerId) : null,
    viewerId,
    isController: Boolean(viewer?.isHost),
    rank: getCollaRank(state.castellTier),
    round: null
  };

  if (!state.round) return base;
  const r = state.round;

  if (r.mode === 'caganer') {
    const cgIds = getCaganerClueGiverIds(r);
    const hasCards = Array.isArray(r.cards) && r.cards.length > 0;
    if (hasCards) {
      if (r.subPhase === 'clue') {
        const myCard = r.cards.find((c) => c.authorId === viewerId) || null;
        const submittedAuthorIds = r.cards.filter((c) => Boolean(c.clueText)).map((c) => c.authorId);
        base.round = {
          mode: 'caganer',
          meta: MODE_META.caganer,
          subPhase: 'clue',
          spectrum: myCard ? myCard.spectrum : null,
          clueGiverId: myCard ? myCard.authorId : r.clueGiverId,
          clueGiverIds: cgIds,
          isClueGiver: Boolean(myCard),
          secretTarget: myCard ? myCard.secretTarget : null,
          hasSubmittedClue: Boolean(myCard?.clueText),
          myClueSubmitted: Boolean(myCard?.clueText),
          cluesSubmittedCount: submittedAuthorIds.length,
          cluesNeededCount: r.cards.length,
          submittedAuthorIds,
          cardIndex: 0,
          totalCards: r.cards.length,
          clueEntries: [],
          clueText: '',
          guesses: {}
        };
      } else if (r.subPhase === 'guess') {
        const isClueGiver = viewerId === r.clueGiverId;
        base.round = {
          mode: 'caganer',
          meta: MODE_META.caganer,
          subPhase: 'guess',
          spectrum: r.spectrum,
          clueGiverId: r.clueGiverId,
          clueGiverIds: [r.clueGiverId],
          isClueGiver,
          secretTarget: isClueGiver ? r.secretTarget : null,
          hasSubmittedClue: true,
          myClueSubmitted: true,
          cluesSubmittedCount: r.cards.length,
          cluesNeededCount: r.cards.length,
          cardIndex: r.cardIndex || 0,
          totalCards: r.cards.length,
          clueEntries: r.clueEntries || [],
          clueText: r.clueText,
          guesses: r.guesses
        };
      } else {
        const activeCard = r.cards[r.cardIndex || 0];
        base.round = {
          mode: 'caganer',
          meta: MODE_META.caganer,
          subPhase: 'card_reveal',
          spectrum: r.spectrum,
          clueGiverId: r.clueGiverId,
          clueGiverIds: [r.clueGiverId],
          isClueGiver: viewerId === r.clueGiverId,
          secretTarget: r.secretTarget,
          hasSubmittedClue: true,
          myClueSubmitted: true,
          cluesSubmittedCount: r.cards.length,
          cluesNeededCount: r.cards.length,
          cardIndex: r.cardIndex || 0,
          totalCards: r.cards.length,
          clueEntries: r.clueEntries || [],
          clueText: r.clueText,
          guesses: r.guesses,
          cardResult: activeCard?.result || null
        };
      }
    } else {
      const isClueGiver = cgIds.includes(viewerId);
      const cluesSubmittedCount = cgIds.filter((id) => Boolean(r.clues?.[id] || (cgIds.length === 1 && r.clueText))).length;
      base.round = {
        mode: 'caganer',
        meta: MODE_META.caganer,
        subPhase: r.subPhase,
        spectrum: r.spectrum,
        clueGiverId: r.clueGiverId,
        clueGiverIds: cgIds,
        isClueGiver,
        secretTarget: isClueGiver ? r.secretTarget : null,
        myClueSubmitted: Boolean(r.clues?.[viewerId] || (cgIds.length === 1 && isClueGiver && r.clueText)),
        cluesSubmittedCount,
        cluesNeededCount: cgIds.length,
        clueEntries: r.subPhase === 'guess' ? (r.clueEntries || []) : [],
        clueText: r.subPhase === 'guess' ? r.clueText : '',
        guesses: r.guesses
      };
    }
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
    const hasBatches = Array.isArray(r.batches) && r.batches.length === 2;
    const myWriteBatch = hasBatches
      ? (r.batches.find((b) => b.authorIds.includes(viewerId)) || r.batches[0])
      : null;
    const shownItem = (r.subPhase === 'write' && myWriteBatch) ? myWriteBatch.item : r.item;
    base.round = {
      mode: 'dites',
      meta: MODE_META.dites,
      subPhase: r.subPhase,
      kind: shownItem.kind,
      pack: shownItem.pack,
      prompt: shownItem.prompt,
      fakeHints: r.subPhase === 'write' ? (shownItem.fakeHints || []) : [],
      mySubmission: r.submissions[viewerId] ?? null,
      submittedIds: Object.keys(r.submissions),
      batchIndex: r.activeBatch || 0,
      batchCount: hasBatches ? r.batches.length : 1,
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

  if (base.round) {
    base.round.softDeadlineAt = r.softDeadlineAt || null;
    if (r.subPhase === 'briefing') {
      const ack = getBriefingAckStatus(state, viewerId);
      base.round.briefingAckIds = ack.ackIds;
      base.round.briefingAckCount = ack.ackCount;
      base.round.briefingNeededCount = ack.neededCount;
      base.round.briefingStartsAt = ack.startsAt;
      base.round.hasAckedBriefing = ack.hasAcked;
    }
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
    hostTerm: state.hostTerm || 1,
    hostId: state.hostId || null,
    skipVotes: getSkipVoteStatus(state, null),
    nextRoundVotes: state.phase === 'round_result' ? getSkipVoteStatus(state, null) : null,
    rank: getCollaRank(state.castellTier),
    round: null
  };

  if (!state.round) return base;
  const r = state.round;

  if (r.mode === 'caganer') {
    const cgIds = getCaganerClueGiverIds(r);
    const hasCards = Array.isArray(r.cards) && r.cards.length > 0;
    if (hasCards) {
      if (r.subPhase === 'clue') {
        const submittedAuthorIds = r.cards.filter((c) => Boolean(c.clueText)).map((c) => c.authorId);
        base.round = {
          mode: 'caganer',
          meta: MODE_META.caganer,
          subPhase: 'clue',
          clueGiverIds: cgIds,
          cluesSubmittedCount: submittedAuthorIds.length,
          cluesNeededCount: r.cards.length,
          submittedAuthorIds,
          cardIndex: 0,
          totalCards: r.cards.length
        };
      } else if (r.subPhase === 'guess') {
        const guessers = state.players.filter((p) => p.id !== r.clueGiverId && p.connected);
        const lockedCount = guessers.filter((p) => Boolean(r.guesses?.[p.id]?.locked)).length;
        base.round = {
          mode: 'caganer',
          meta: MODE_META.caganer,
          subPhase: 'guess',
          spectrum: r.spectrum,
          clueGiverId: r.clueGiverId,
          clueGiverIds: [r.clueGiverId],
          clueText: r.clueText,
          clueEntries: r.clueEntries || [],
          cardIndex: r.cardIndex || 0,
          totalCards: r.cards.length,
          guesses: r.guesses,
          lockedCount,
          totalGuessers: guessers.length
        };
      } else {
        const activeCard = r.cards[r.cardIndex || 0];
        base.round = {
          mode: 'caganer',
          meta: MODE_META.caganer,
          subPhase: 'card_reveal',
          spectrum: r.spectrum,
          clueGiverId: r.clueGiverId,
          clueGiverIds: [r.clueGiverId],
          clueText: r.clueText,
          clueEntries: r.clueEntries || [],
          cardIndex: r.cardIndex || 0,
          totalCards: r.cards.length,
          secretTarget: r.secretTarget,
          guesses: r.guesses,
          cardResult: activeCard?.result || null
        };
      }
    } else {
      const cluesSubmittedCount = cgIds.filter((id) => Boolean(r.clues?.[id] || (cgIds.length === 1 && r.clueText))).length;
      base.round = {
        mode: 'caganer',
        meta: MODE_META.caganer,
        subPhase: r.subPhase,
        spectrum: r.spectrum,
        clueGiverId: r.clueGiverId,
        clueGiverIds: cgIds,
        cluesSubmittedCount,
        cluesNeededCount: cgIds.length,
        clueEntries: r.subPhase === 'guess' ? (r.clueEntries || []) : [],
        clueText: r.subPhase === 'guess' ? r.clueText : '',
        guesses: r.guesses
      };
    }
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
    const hasBatches = Array.isArray(r.batches) && r.batches.length === 2;
    base.round = {
      mode: 'dites',
      meta: MODE_META.dites,
      subPhase: r.subPhase,
      kind: r.item.kind,
      pack: r.item.pack,
      prompt: r.subPhase === 'write' && hasBatches
        ? { ca: 'Cada grup inventa una resposta al seu mòbil!' }
        : r.item.prompt,
      submittedIds: Object.keys(r.submissions),
      batchIndex: r.activeBatch || 0,
      batchCount: hasBatches ? r.batches.length : 1,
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

  if (base.round) {
    base.round.softDeadlineAt = r.softDeadlineAt || null;
    if (r.subPhase === 'briefing') {
      const ack = getBriefingAckStatus(state, null);
      base.round.briefingAckIds = ack.ackIds;
      base.round.briefingAckCount = ack.ackCount;
      base.round.briefingNeededCount = ack.neededCount;
      base.round.briefingStartsAt = ack.startsAt;
    }
  }

  return base;
}

export function getCollaRank(castellTier) {
  for (const r of COLLA_RANKS) {
    if (castellTier >= r.minTier) return r;
  }
  return COLLA_RANKS[COLLA_RANKS.length - 1];
}
