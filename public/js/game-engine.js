import {
  BOT_ROSTER,
  CAGANER_SPECTRUMS,
  COARTADA_CASES,
  COLLA_RANKS,
  DEVIL_PACTS,
  MODE_META,
  RAUXA_DILEMMAS,
  TIO_CONTROLS,
  filterBySpice
} from './content.js';

const MODE_ORDER = ['caganer', 'tio', 'coartada', 'rauxa'];

function pickRandom(list, usedSet, rng = Math.random) {
  const fresh = list.filter((item) => !usedSet.has(item.id));
  const pool = fresh.length > 0 ? fresh : list;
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

export function createInitialState({
  roomCode = 'FOC-42',
  hostPlayer = null,
  lang = 'ca',
  spice = 'correfoc',
  totalRounds = 5,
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

  return {
    roomCode,
    lang,
    spice,
    playStyle,
    totalRounds,
    phase: 'lobby', // 'lobby' | 'playing' | 'round_result' | 'game_over'
    players,
    castellTier: 1, // 0..10
    barretines: 3, // 0..3
    escandol: 15, // 0..100
    roundIndex: 0,
    allowedModes: [...MODE_ORDER],
    usedIds: [],
    round: null,
    lastResult: null,
    history: [],
    pactUsedThisRound: false,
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
  if (options.totalRounds) state.totalRounds = options.totalRounds;
  if (options.lang) state.lang = options.lang;
  if (Array.isArray(options.allowedModes) && options.allowedModes.length > 0) {
    const valid = options.allowedModes.filter((m) => MODE_ORDER.includes(m));
    state.allowedModes = valid.length > 0 ? valid : [...MODE_ORDER];
  } else if (options.forceMode && MODE_ORDER.includes(options.forceMode)) {
    state.allowedModes = [options.forceMode];
  } else {
    state.allowedModes = [...MODE_ORDER];
  }

  // Ensure at least 2 players (auto-add witty bots if host launches solo!)
  if (state.players.length < 2) {
    for (const bot of BOT_ROSTER) {
      if (state.players.length >= 4) break;
      state.players.push({ ...bot, isHost: false, connected: true, points: 0 });
    }
  }

  state.castellTier = 1;
  state.barretines = 3;
  state.escandol = state.spice === 'raval' ? 35 : state.spice === 'correfoc' ? 20 : 10;
  state.roundIndex = 0;
  state.usedIds = [];
  state.history = [];
  state.lastResult = null;
  state.pactUsedThisRound = false;

  return startNextRound(state, options.forceMode || null, rng);
}

export function startNextRound(state, forceMode = null, rng = Math.random) {
  if (state.barretines <= 0 || state.roundIndex >= state.totalRounds || state.castellTier >= 10) {
    state.phase = 'game_over';
    state.round = null;
    return state;
  }

  const poolModes = Array.isArray(state.allowedModes) && state.allowedModes.length > 0
    ? state.allowedModes
    : MODE_ORDER;
  const mode = forceMode || poolModes[state.roundIndex % poolModes.length];
  state.roundIndex += 1;
  state.phase = 'playing';
  state.lastResult = null;
  state.pactUsedThisRound = false;

  const used = new Set(state.usedIds);
  const humanPlayers = state.players.filter((p) => !p.isBot && p.connected);
  const actorPool = humanPlayers.length > 0 ? humanPlayers : state.players;

  if (mode === 'caganer') {
    const pool = filterBySpice(CAGANER_SPECTRUMS, state.spice);
    const spectrum = pickRandom(pool, used, rng);
    const clueGiver = actorPool[(state.roundIndex - 1) % actorPool.length];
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

    state.round = {
      mode: 'coartada',
      subPhase: 'prep', // 'prep' | 'interrogate'
      kase,
      secretClues,
      prepEndsAt: Date.now() + 26000,
      qIndex: 0,
      answers: {}, // qIndex -> { [playerId]: optionIdx }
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
    const round = {
      mode: 'tio',
      subPhase: 'blitz',
      boards,
      controlValues,
      allControls: allControlIds,
      orders: {}, // recipientPlayerId -> { id, controlInstanceId, targetOwnerId, control, targetValue, label }
      completed: 0,
      targetScore,
      endsAt: Date.now() + 36000,
      pinyaEvent: null, // { active, expiresAt, holders: { [pid]: true }, completedCount }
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
    const hotSeat = actorPool[(state.roundIndex - 1) % actorPool.length];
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
    triggerFx(state, 'wobble', headline?.en || '');
  } else {
    triggerFx(state, deltaTier >= 2 ? 'fireworks' : 'sparks', headline?.en || '');
  }

  const pact = DEVIL_PACTS[Math.floor(Math.random() * DEVIL_PACTS.length)];
  state.lastResult = {
    mode: state.round?.mode,
    success,
    deltaTier,
    deltaHeat,
    headline,
    detail,
    revealData,
    pact: !success && state.barretines > 0 ? pact : null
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
      r.guesses[playerId].value = Math.max(0, Math.min(100, Math.round(Number(action.value) || 50)));
      if (action.lock) r.guesses[playerId].locked = true;
      checkCaganerResolve(state);
      return state;
    }
    if (action.type === 'CAGANER_FORCE_LOCK' && r.subPhase === 'guess') {
      for (const g of Object.values(r.guesses)) g.locked = true;
      checkCaganerResolve(state);
      return state;
    }
  }

  // --- MODE 2: COARTADA DE FESTA MAJOR ---
  if (r.mode === 'coartada') {
    if (action.type === 'COARTADA_START_EXAM' && r.subPhase === 'prep') {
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
      checkCoartadaQuestion(state);
      return state;
    }
  }

  // --- MODE 3: CAGA TIÓ! BLITZ ---
  if (r.mode === 'tio' && r.subPhase === 'blitz') {
    if (action.type === 'TIO_CONTROL') {
      const instId = action.instanceId;
      if (!(instId in r.controlValues)) return state;
      r.controlValues[instId] = action.value;

      // Check if any player's active order was satisfied!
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
          headline: { en: 'EL TIÓ POOPED GOLD TORRÓ!', ca: 'EL TIÓ HA CAGAT TORRÓ D’OR!' },
          detail: {
            en: `Your colla nailed ${r.completed} chaotic orders in sync! +2 Castell Tiers!`,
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
            headline: { en: 'PINYA LEGENDÀRIA! TIÓ CLEARED!', ca: 'PINYA LEGENDÀRIA! TIÓ SUPERAT!' },
            detail: {
              en: 'Synchronized Pinya hold sent sparks across Barcelona! +2 Castell Tiers!',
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
        headline: ok
          ? { en: 'SURVIVED THE TIÓ CHAOS!', ca: 'HEU SOBREVISCUT AL CAOS DEL TIÓ!' }
          : { en: 'THE TIÓ POOPED COAL!', ca: 'EL TIÓ HA CAGAT CARBÓ!' },
        detail: {
          en: `Completed ${r.completed} / ${r.targetScore} orders before the bell.`,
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
        checkRauxaResolve(state);
      }
      return state;
    }
  }

  return state;
}

export function redeemDevilPact(state) {
  if (state.phase !== 'round_result' || !state.lastResult?.pact || state.pactUsedThisRound) {
    return state;
  }
  state.pactUsedThisRound = true;
  state.barretines = Math.min(3, state.barretines + 1);
  state.escandol = Math.min(100, state.escandol + 14);
  triggerFx(state, 'fireworks', 'PACTE DEL DIABLE!');
  return state;
}

function checkCaganerResolve(state) {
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
      headline: { en: 'BULLSEYE CAGANER! TELEPATHIC COLLA!', ca: 'DIANA DE CAGANER! TELEPATIA PURA!' },
      detail: {
        en: `Target was ${r.secretTarget}, crew averaged ${avg} (only ${diff} off!). +2 Castell Tiers!`,
        ca: `Objectiu: ${r.secretTarget}, la colla ha marcat ${avg} (només ${diff} de marge!). +2 pisos!`
      },
      revealData: { target: r.secretTarget, average: avg, diff, guesses: r.guesses }
    });
  } else if (diff <= 22) {
    finishRound(state, {
      success: true,
      deltaTier: 1,
      deltaHeat: 6,
      headline: { en: 'SOLID SENY! CLOSE ENOUGH!', ca: 'BON SENY! PROU A PROP!' },
      detail: {
        en: `Target was ${r.secretTarget}, crew averaged ${avg} (${diff} away). +1 Castell Tier!`,
        ca: `Objectiu: ${r.secretTarget}, la colla ha marcat ${avg} (a ${diff} punts). +1 pis!`
      },
      revealData: { target: r.secretTarget, average: avg, diff, guesses: r.guesses }
    });
  } else {
    finishRound(state, {
      success: false,
      deltaTier: -1,
      deltaHeat: 15,
      headline: { en: 'TOTAL MISREAD! THE CASTELL WOBBLES!', ca: 'DESCONCERT TOTAL! EL CASTELL TREMOLA!' },
      detail: {
        en: `Target was ${r.secretTarget}, crew averaged ${avg} (${diff} off!). Lost 1 Barretina.`,
        ca: `Objectiu: ${r.secretTarget}, la colla ha marcat ${avg} (${diff} de diferència!). Perdeu 1 Barretina.`
      },
      revealData: { target: r.secretTarget, average: avg, diff, guesses: r.guesses }
    });
  }
}

function checkCoartadaQuestion(state) {
  const r = state.round;
  const active = state.players.filter((p) => p.connected);
  const qi = r.qIndex;
  const ans = r.answers[qi] || {};
  if (active.some((p) => ans[p.id] === undefined)) return;

  // Tally votes for consensus!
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
      headline: wins === 3
        ? { en: 'AIRTIGHT ALIBI! CASE DISMISSED!', ca: 'COARTADA IMPECABLE! CAS ARXIVAT!' }
        : { en: 'BARELY CONVINCED THE INSPECTOR!', ca: 'L’INSPECTOR S’HO HA EMPASSAT PELS PÈLS!' },
      detail: {
        en: `Your colla stayed synchronized on ${wins} of ${r.qResults.length} questions!`,
        ca: `La colla ha coincidit en ${wins} de ${r.qResults.length} preguntes!`
      },
      revealData: { wins, total: r.qResults.length, qResults: r.qResults, kase: r.kase }
    });
  } else {
    finishRound(state, {
      success: false,
      deltaTier: -1,
      deltaHeat: 22,
      headline: { en: 'ALIBI SHATTERED! CONTRADICTIONS EVERYWHERE!', ca: 'COARTADA ENSAFONADA! US HEU DELATAT!' },
      detail: {
        en: `Only ${wins} of ${r.qResults.length} answers matched. Escàndol spikes!`,
        ca: `Només heu coincidit en ${wins} de ${r.qResults.length} preguntes. Escàndol pels núvols!`
      },
      revealData: { wins, total: r.qResults.length, qResults: r.qResults, kase: r.kase }
    });
  }
}

function checkRauxaResolve(state) {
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
      headline: ratio === 1
        ? { en: 'YOU KNOW YOUR COLLA SCARY WELL!', ca: 'CONEIXEU LA COLLA QUE FA POR!' }
        : { en: 'GOOD READ ON THE HOT SEAT!', ca: 'BONA LECTURA DEL PERSONATGE!' },
      detail: {
        en: `${matches} of ${predictors.length} friends predicted ${hotPlayer?.name || 'Hot Seat'}’s real move!`,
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
      headline: { en: 'EXPOSED! YOU BARELY KNOW EACH OTHER!', ca: 'DESCOBERTS! NO US CONEIXEU GENS!' },
      detail: {
        en: `Only ${matches} of ${predictors.length} guessed ${hotPlayer?.name}’s chaotic choice!`,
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
 */
export function tickHostTimers(state, now = Date.now(), rng = Math.random) {
  if (state.phase !== 'playing' || !state.round) return false;
  const r = state.round;
  let changed = false;

  if (r.mode === 'coartada' && r.subPhase === 'prep' && now >= r.prepEndsAt) {
    r.subPhase = 'interrogate';
    r.qIndex = 0;
    changed = true;
  }

  if (r.mode === 'tio' && r.subPhase === 'blitz') {
    if (now >= r.endsAt) {
      applyPlayerAction(state, 'host', { type: 'TIO_TIMEOUT' }, rng);
      return true;
    }
    const remaining = r.endsAt - now;
    if (!r.pinyaEvent && r.pinyaDone === 0 && remaining < 21000 && remaining > 12000) {
      r.pinyaEvent = { active: true, expiresAt: now + 6500, holders: {} };
      triggerFx(state, 'pinya_alert', 'PINYA!');
      changed = true;
    } else if (r.pinyaEvent?.active && now >= r.pinyaEvent.expiresAt) {
      r.pinyaEvent.active = false;
      state.escandol = Math.min(100, state.escandol + 8);
      triggerFx(state, 'wobble', 'PINYA MISSED!');
      changed = true;
    }
  }

  return changed;
}

/**
 * Automated witty Bot Colla actions for Solo / Instant Play mode so 1 player gets the full multiplayer feel!
 */
export function runBotStep(state, rng = Math.random) {
  if (state.phase !== 'playing' || !state.round) return false;
  const bots = state.players.filter((p) => p.isBot);
  if (bots.length === 0) return false;
  const r = state.round;
  let changed = false;

  if (r.mode === 'caganer') {
    if (r.subPhase === 'clue' && bots.some((b) => b.id === r.clueGiverId)) {
      const hints = r.spectrum.hints[state.lang] || r.spectrum.hints.en;
      const clue = hints[Math.floor(rng() * hints.length)];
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
      // Bots mostly sync with the human's verbal story (75% match) for fun cooperative momentum!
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
    // Occasionally bots execute orders meant for THEIR boards!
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
 * Build a privacy-preserving per-player view so secret targets/clues never leak to other phones over P2P.
 */
export function buildPlayerView(state, viewerId) {
  const viewer = state.players.find((p) => p.id === viewerId);
  const base = {
    roomCode: state.roomCode,
    lang: state.lang,
    spice: state.spice,
    playStyle: state.playStyle,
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
    pactUsedThisRound: state.pactUsedThisRound,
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
      myClues: r.secretClues[viewerId] || [],
      prepEndsAt: r.prepEndsAt,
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
 * Never exposes secret targets, private Coartada clues, individual phone boards, or hidden Hot-Seat choices.
 */
export function buildTvView(state) {
  const base = {
    isTv: true,
    roomCode: state.roomCode,
    lang: state.lang,
    spice: state.spice,
    playStyle: state.playStyle,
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
    pactUsedThisRound: state.pactUsedThisRound,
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
