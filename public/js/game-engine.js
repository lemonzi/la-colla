import {
  BOT_ROSTER,
  CAGANER_SPECTRUMS,
  COARTADA_CASES,
  COLLA_RANKS,
  MODE_META,
  RAUXA_DILEMMAS,
  TIO_CONTROLS,
  filterBySpice,
  pickHeadline
} from './content.js';

export const MODE_ORDER = ['caganer', 'tio', 'coartada', 'rauxa'];
export const COARTADA_PREP_MS = 65000;
export const TIO_BLITZ_MS = 42000;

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

function shuffle(arr, rng = Math.random) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function buildRoundQueue(allowedModes, caganerRounds = 1) {
  const safeCount = Math.max(1, Math.min(4, Math.round(Number(caganerRounds) || 1)));
  const ordered = MODE_ORDER.filter((m) => Array.isArray(allowedModes) && allowedModes.includes(m));
  const active = ordered.length > 0 ? ordered : [...MODE_ORDER];
  const queue = [];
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
  caganerRounds = 1,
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
    for (const bot of BOT_ROSTER) {
      players.push({ ...bot, isHost: false, connected: true, points: 0 });
    }
  }

  const allowedModes = [...MODE_ORDER];
  const safeCag = Math.max(1, Math.min(4, Math.round(Number(caganerRounds) || 1)));
  const roundQueue = buildRoundQueue(allowedModes, safeCag);

  return {
    roomCode,
    lang,
    spice,
    playStyle,
    caganerRounds: safeCag,
    roundQueue,
    totalRounds: totalRounds || roundQueue.length,
    phase: 'lobby', // 'lobby' | 'playing' | 'round_result' | 'game_over'
    players,
    castellTier: 1, // 0..10
    barretines: 3, // 0..3
    escandol: 15, // 0..100
    roundIndex: 0,
    allowedModes,
    usedIds: [],
    caganerOrder: [],
    rauxaOrder: [],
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
  const player = {
    id: profile.id,
    name: String(profile.name || `Amic ${state.players.length + 1}`).slice(0, 18),
    avatar: profile.avatar || 'gegant',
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
  if (options.caganerRounds !== undefined) {
    state.caganerRounds = Math.max(1, Math.min(4, Math.round(Number(options.caganerRounds) || 1)));
  }

  if (Array.isArray(options.allowedModes) && options.allowedModes.length > 0) {
    const valid = options.allowedModes.filter((m) => MODE_ORDER.includes(m));
    state.allowedModes = valid.length > 0 ? valid : [...MODE_ORDER];
  } else if (options.forceMode && MODE_ORDER.includes(options.forceMode)) {
    state.allowedModes = [options.forceMode];
  } else if (!Array.isArray(state.allowedModes) || state.allowedModes.length === 0) {
    state.allowedModes = [...MODE_ORDER];
  }

  // Ensure at least 2 players (auto-add witty bots if host launches solo!)
  if (state.players.length < 2) {
    for (const bot of BOT_ROSTER) {
      if (state.players.length >= 4) break;
      state.players.push({ ...bot, isHost: false, connected: true, points: 0 });
    }
  }

  state.roundQueue = buildRoundQueue(state.allowedModes, state.caganerRounds);
  state.totalRounds = options.totalRounds || state.roundQueue.length;

  // Shuffle actor turn orders so Round 1 clue-giver & hot-seat are always random!
  const humanPlayers = state.players.filter((p) => !p.isBot && p.connected);
  const actorPool = humanPlayers.length > 0 ? humanPlayers : state.players;
  state.caganerOrder = shuffle(actorPool.map((p) => p.id), rng);
  state.rauxaOrder = shuffle(actorPool.map((p) => p.id), rng);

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
    : buildRoundQueue(state.allowedModes, state.caganerRounds);
  const mode = forceMode || queue[state.roundIndex % queue.length];
  state.roundIndex += 1;
  state.phase = 'playing';
  state.lastResult = null;

  const used = new Set(state.usedIds || []);
  const humanPlayers = state.players.filter((p) => !p.isBot && p.connected);
  const actorPool = humanPlayers.length > 0 ? humanPlayers : state.players;

  if (mode === 'caganer') {
    const pool = filterBySpice(CAGANER_SPECTRUMS, state.spice);
    const spectrum = pickRandom(pool, used, rng);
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
    const pool = filterBySpice(COARTADA_CASES, state.spice);
    const kase = pickRandom(pool, used, rng);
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
  } else {
    // 'rauxa'
    const pool = filterBySpice(RAUXA_DILEMMAS, state.spice);
    const dilemma = pickRandom(pool, used, rng);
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

  // --- PRE-TIMER BRIEFING START (Coartada & Caga Tió!) ---
  if (action.type === 'ROUND_START_TIMER' && r.subPhase === 'briefing') {
    const now = Date.now();
    if (r.mode === 'coartada') {
      r.subPhase = 'prep';
      r.prepEndsAt = now + (r.prepDurationMs || COARTADA_PREP_MS);
    } else if (r.mode === 'tio') {
      r.subPhase = 'blitz';
      r.endsAt = now + (r.blitzDurationMs || TIO_BLITZ_MS);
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

/**
 * Trigger periodic Caga Tió Pinya sync event or auto-advance timers on host tick.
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

  return changed;
}

/**
 * Build a privacy-preserving per-player view so secret targets/clues never leak over P2P.
 */
export function buildPlayerView(state, viewerId) {
  const viewer = state.players.find((p) => p.id === viewerId);
  const base = {
    roomCode: state.roomCode,
    lang: state.lang,
    spice: state.spice,
    playStyle: state.playStyle,
    caganerRounds: state.caganerRounds || 1,
    totalRounds: state.totalRounds,
    phase: state.phase,
    players: state.players,
    allowedModes: state.allowedModes,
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
    totalRounds: state.totalRounds,
    phase: state.phase,
    players: state.players,
    allowedModes: state.allowedModes,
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
