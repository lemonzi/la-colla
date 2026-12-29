// Extracted minigame, round-result, and game-over renderers for La Colla mobile UI.
import { sound } from './audio.js';
import { AVATARS, MODE_META, t } from './content-meta.js';
import { getSpriteSvg } from './sprites.js';
import {
  MODE_NAMES_COMPACT_CA as MODE_NAMES_CA,
  buildPorroPinsSvg,
  escapeHtml,
  formatNumCa,
  getStepDecimals,
  renderPorroGaugeSvg
} from './ui-shared.js';

export function renderSpectrumPlates(leftTxt, rightTxt) {
  return `
    <div class="spectrum-plates">
      <div class="spectrum-plate spectrum-plate--left">
        <span class="spectrum-num">0</span>
        <span>${escapeHtml(leftTxt)}</span>
      </div>
      <div class="spectrum-plate spectrum-plate--right">
        <span>${escapeHtml(rightTxt)}</span>
        <span class="spectrum-num">100</span>
      </div>
    </div>
  `;
}

// ---- PROVA 1: EL CAGANER AMAGAT ----
export function renderCaganer(app, v, r) {
  const clueGiver = v.players.find((p) => p.id === r.clueGiverId);
  const leftTxt = r.spectrum ? t(r.spectrum.left, 'ca') : '';
  const rightTxt = r.spectrum ? t(r.spectrum.right, 'ca') : '';

  if (r.subPhase === 'clue') {
    app.activeGuessRenderKey = '';
    const submitted = r.cluesSubmittedCount || 0;
    const needed = r.cluesNeededCount || 1;
    const submittedSet = new Set(r.submittedAuthorIds || []);
    const cgIds = Array.isArray(r.clueGiverIds) && r.clueGiverIds.length > 0 ? r.clueGiverIds : [r.clueGiverId];
    const dotsHtml = cgIds.map((id) => {
      const p = v.players.find((pl) => pl.id === id);
      const done = submittedSet.has(id);
      return `<span class="progress-dot ${done ? 'done' : ''}" title="${escapeHtml(p?.name || 'Amic')}"></span>`;
    }).join('');

    if (r.isClueGiver && !r.myClueSubmitted && r.spectrum) {
      const hints = (r.spectrum.hints.ca || [])
        .map((h) => `<button type="button" class="hint-chip ${app.caganerClueDraft === h ? 'picked' : ''}" data-hint="${escapeHtml(h)}"><span class="hint-plus" aria-hidden="true">+</span><span>${escapeHtml(h)}</span></button>`)
        .join('');
      app.root.innerHTML = `
        <section class="panel panel-framed">
          <div class="card-banner card-banner--caganer">
            <div class="card-banner-left">
              <span class="card-medallion">${getSpriteSvg('caganer', { size: 22 })}</span>
              <div>
                <div class="card-banner-title">El Caganer</div>
                <div class="card-banner-sub">${needed > 1 ? `Escriu la teva pista (${submitted}/${needed})` : 'Escriu una pista secreta'}</div>
              </div>
            </div>
            <span class="card-pill card-pill--ink">ETS TU</span>
          </div>

          <div class="panel-body">
            <p class="game-lead">${needed > 1 ? 'Tothom escriu pista a la vegada! Només tu veus aquesta diana.' : 'Només tu veus la diana. Inventa una pista perquè la colla clavi l’agulla!'}</p>

            ${renderPorroGaugeSvg({ target: r.secretTarget, needle: r.secretTarget, uid: 'clue' })}
            <div class="gauge-readout-wrap">
              <span class="gauge-readout-pill">OBJECTIU <strong>${r.secretTarget}</strong></span>
            </div>

            ${renderSpectrumPlates(leftTxt, rightTxt)}

            <input id="caganer-clue-input" class="text-input" maxlength="90" value="${escapeHtml(app.caganerClueDraft)}" placeholder="Escriu la teva pista…" aria-label="La teva pista" />

            <div class="hint-section">
              <button type="button" class="hint-reveal-btn" id="btn-toggle-hints" aria-expanded="${app.showCaganerHints ? 'true' : 'false'}">
                ${getSpriteSvg('spark', { size: 15 })}
                <span id="hint-reveal-label">${app.showCaganerHints ? 'Amaga idees' : 'Sense idees? Mostra suggeriments'}</span>
              </button>
              <div class="hint-chips" id="caganer-hints-box" ${app.showCaganerHints ? '' : 'hidden'}>${hints}</div>
            </div>

            <button type="button" class="btn btn-primary btn-full" id="btn-send-clue">
              ${getSpriteSvg('flame', { size: 18 })} Envia pista
            </button>
          </div>
        </section>
      `;

      const inp = app.root.querySelector('#caganer-clue-input');
      const chipEls = app.root.querySelectorAll('[data-hint]');
      const toggleBtn = app.root.querySelector('#btn-toggle-hints');
      const toggleLbl = app.root.querySelector('#hint-reveal-label');
      const hintsBox = app.root.querySelector('#caganer-hints-box');

      toggleBtn?.addEventListener('click', () => {
        sound.playTap();
        app.showCaganerHints = !app.showCaganerHints;
        if (hintsBox) hintsBox.hidden = !app.showCaganerHints;
        toggleBtn.setAttribute('aria-expanded', app.showCaganerHints ? 'true' : 'false');
        if (toggleLbl) toggleLbl.textContent = app.showCaganerHints ? 'Amaga idees' : 'Sense idees? Mostra suggeriments';
      });

      inp.addEventListener('input', () => {
        app.caganerClueDraft = inp.value;
        chipEls.forEach((c) => c.classList.toggle('picked', c.dataset.hint === inp.value));
      });
      chipEls.forEach((chip) => {
        chip.addEventListener('click', () => {
          sound.playTap();
          app.caganerClueDraft = chip.dataset.hint;
          inp.value = chip.dataset.hint;
          chipEls.forEach((c) => c.classList.toggle('picked', c === chip));
        });
      });
      app.root.querySelector('#btn-send-clue').addEventListener('click', () => {
        const clue = inp.value.trim();
        if (!clue) {
          app.showToast('Escriu una pista abans d’enviar!');
          return;
        }
        sound.playSparkBurst();
        app.sendAction({ type: 'CAGANER_CLUE', clue });
      });
    } else {
      const waitTitle = r.myClueSubmitted
        ? `Pista enviada! (${submitted}/${needed} pistes)`
        : `Escrivint pistes… (${submitted}/${needed})`;
      app.root.innerHTML = `
        <section class="panel panel-framed">
          <div class="card-banner card-banner--caganer">
            <div class="card-banner-left">
              <span class="card-medallion">${getSpriteSvg('caganer', { size: 22 })}</span>
              <div>
                <div class="card-banner-title">El Caganer</div>
                <div class="card-banner-sub">${submitted}/${needed} pistes enviades</div>
              </div>
            </div>
            <span class="card-pill">${submitted}/${needed}</span>
          </div>
          <div class="panel-body">
            <p class="game-lead">${r.myClueSubmitted ? 'No ensenyis la diana! En breu endevinareu les pistes una a una.' : 'Tothom escriu pista alhora. Quan acabin, endevinarem cada diana!'}</p>
            ${r.spectrum ? renderPorroGaugeSvg({ target: r.isClueGiver ? r.secretTarget : null, needle: r.isClueGiver ? r.secretTarget : 50, uid: 'wait' }) : ''}
            <div class="progress-dots" aria-label="${submitted} de ${needed} pistes enviades">${dotsHtml}</div>
            <h2 class="panel-heading" style="text-align:center;">${escapeHtml(waitTitle)}</h2>
            ${r.spectrum ? renderSpectrumPlates(leftTxt, rightTxt) : ''}
            ${app.renderSkipVoteBar(v, 'Avança')}
          </div>
        </section>
      `;
      app.bindSkipVoteBtn();
    }
    return;
  }

  if (r.subPhase === 'card_reveal') {
    app.activeGuessRenderKey = '';
    const cr = r.cardResult || { avg: 50, diff: 0, success: false, bullseye: false };
    const pins = Object.entries(r.guesses || {}).map(([pid, g]) => {
      const p = v.players.find((pl) => pl.id === pid);
      const av = AVATARS.find((a) => a.id === p?.avatar);
      return { name: p?.name || '?', value: g.value, color: av?.color || '#1957A6' };
    });
    const outcomeTxt = cr.bullseye ? 'CLAVAT!' : (cr.success ? 'MOLT A PROP!' : `A ${cr.diff} PUNTS`);
    const nextNum = (r.cardIndex || 0) + 2;
    const totalCards = r.totalCards || 1;
    app.root.innerHTML = `
      <section class="panel panel-framed">
        <div class="card-banner card-banner--caganer">
          <div class="card-banner-left">
            <span class="card-medallion">${getSpriteSvg('caganer', { size: 22 })}</span>
            <div>
              <div class="card-banner-title">Resultat</div>
              <div class="card-banner-sub">Pista: ${escapeHtml(clueGiver?.name || 'El Caganer')}${totalCards > 1 ? ` · ${(r.cardIndex || 0) + 1}/${totalCards}` : ''}</div>
            </div>
          </div>
          <span class="card-pill card-pill--ink">${escapeHtml(outcomeTxt)}</span>
        </div>
        <div class="panel-body">
          <div class="clue-quote-box">«${escapeHtml(r.clueText)}»</div>
          ${renderPorroGaugeSvg({ target: r.secretTarget, needle: cr.avg, pins, uid: 'cardrev' })}
          <div class="gauge-readout-wrap">
            <span class="gauge-readout-pill">OBJ <strong>${r.secretTarget}</strong> · COLLA <strong>${cr.avg}</strong></span>
          </div>
          ${renderSpectrumPlates(leftTxt, rightTxt)}
          ${v.isController ? `
            <button type="button" class="btn btn-primary btn-full" id="btn-caganer-next-card">
              Següent pista (${nextNum}/${totalCards}) →
            </button>
          ` : ''}
          ${app.renderSkipVoteBar(v, 'Següent pista')}
        </div>
      </section>
    `;
    app.root.querySelector('#btn-caganer-next-card')?.addEventListener('click', () => {
      sound.playTap();
      app.sendAction({ type: 'CAGANER_NEXT_CARD' });
    });
    app.bindSkipVoteBtn();
    return;
  }

  // Fase d'endevinar — actualització in-place sense interrompre mai l'arrossegat del dit!
  const myGuess = r.guesses[v.viewerId];
  const isLocked = Boolean(myGuess?.locked);
  const dialVal = isLocked ? (myGuess?.value ?? app.caganerDialDraft) : app.caganerDialDraft;
  const pins = Object.entries(r.guesses).map(([pid, g]) => {
    const p = v.players.find((pl) => pl.id === pid);
    const av = AVATARS.find((a) => a.id === p?.avatar);
    return { name: p?.name || '?', value: g.value, color: av?.color || '#1957A6' };
  });

  const guessKey = `${v.roundIndex}:${r.cardIndex || 0}:${r.clueText}:${r.isClueGiver ? 'g' : 'p'}`;
  if (app.activeGuessRenderKey === guessKey && app.root.querySelector('#porro-pins-layer')) {
    const pinsLayer = app.root.querySelector('#porro-pins-layer');
    if (pinsLayer) pinsLayer.innerHTML = buildPorroPinsSvg(pins);
    const sl = app.root.querySelector('#porro-dial-range');
    const lockBtn = app.root.querySelector('#btn-lock-dial');
    const nudges = app.root.querySelectorAll('[data-dial-nudge]');
    if (sl) sl.disabled = isLocked;
    nudges.forEach((b) => { b.disabled = isLocked; });
    if (lockBtn) {
      lockBtn.disabled = isLocked;
      lockBtn.textContent = isLocked ? 'Confirmat! Esperant la Colla…' : `${app.tr('lockIn')} (${sl ? sl.value : dialVal})`;
    }
    return;
  }

  app.activeGuessRenderKey = guessKey;
  const totalCards = r.totalCards || 1;
  app.root.innerHTML = `
    <section class="panel panel-framed">
      <div class="card-banner card-banner--caganer">
        <div class="card-banner-left">
          <span class="card-medallion">${getSpriteSvg('caganer', { size: 22 })}</span>
          <div>
            <div class="card-banner-title">Dial del Porró</div>
            <div class="card-banner-sub">Pista: ${escapeHtml(clueGiver?.name || 'El Caganer')}${totalCards > 1 ? ` · ${(r.cardIndex || 0) + 1}/${totalCards}` : ''}</div>
          </div>
        </div>
        <span class="card-pill card-pill--ink">${r.isClueGiver ? `OBJ ${r.secretTarget}` : 'CLAVA-HO'}</span>
      </div>

      <div class="panel-body">
        <p class="game-lead">${r.isClueGiver ? 'No facis pistes amb la cara! Espera que la colla confirmi el dial.' : 'Toca el dial, llisca la barra o ajusta amb −/+ per clavar el número!'}</p>

        <div class="clue-quote-box">«${escapeHtml(r.clueText)}»</div>

        ${renderPorroGaugeSvg({
          target: r.isClueGiver ? r.secretTarget : null,
          needle: r.isClueGiver ? null : dialVal,
          pins,
          uid: 'guess'
        })}

        ${!r.isClueGiver ? `
          <div class="dial-stepper-bar">
            <button type="button" class="dial-nudge-btn" data-dial-nudge="-5" ${isLocked ? 'disabled' : ''} aria-label="Restar 5">−5</button>
            <button type="button" class="dial-nudge-btn" data-dial-nudge="-1" ${isLocked ? 'disabled' : ''} aria-label="Restar 1">−1</button>
            <span class="gauge-readout-pill">DIAL <strong id="dial-val-readout">${dialVal}</strong></span>
            <button type="button" class="dial-nudge-btn" data-dial-nudge="1" ${isLocked ? 'disabled' : ''} aria-label="Sumar 1">+1</button>
            <button type="button" class="dial-nudge-btn" data-dial-nudge="5" ${isLocked ? 'disabled' : ''} aria-label="Sumar 5">+5</button>
          </div>
        ` : ''}

        ${renderSpectrumPlates(leftTxt, rightTxt)}

        ${!r.isClueGiver ? `
          <div class="porro-slider-wrap">
            <input id="porro-dial-range" class="porro-slider" type="range" min="0" max="100" step="1" value="${dialVal}" aria-label="Dial del Porró" aria-valuetext="${dialVal} de 100" ${isLocked ? 'disabled' : ''} />
          </div>
          <button type="button" class="btn btn-gold btn-full" id="btn-lock-dial" ${isLocked ? 'disabled' : ''}>
            ${isLocked ? 'Confirmat! Esperant la Colla…' : `${app.tr('lockIn')} (${dialVal})`}
          </button>
          ${isLocked ? app.renderSkipVoteBar(v, 'Salta qui falta') : ''}
        ` : (app.isRoomController() ? `
          <button type="button" class="btn btn-primary btn-full" id="btn-force-reveal">Descobreix ara!</button>
          ${app.renderSkipVoteBar(v, 'Salta qui falta')}
        ` : `<p class="muted" style="text-align:center;">Objectiu secret: <strong>${r.secretTarget}</strong></p>${app.renderSkipVoteBar(v, 'Salta qui falta')}`)}
      </div>
    </section>
  `;

  app.bindSkipVoteBtn();
  const slider = app.root.querySelector('#porro-dial-range');
  const svgDial = app.root.querySelector('#porro-svg-dial');
  if (slider) {
    const setDialValue = (rawVal, sendNet = false) => {
      if (slider.disabled) return;
      const val = Math.max(0, Math.min(100, Math.round(Number(rawVal) || 0)));
      app.caganerDialDraft = val;
      slider.value = String(val);
      slider.style.setProperty('--attr-min', '0');
      slider.style.setProperty('--attr-max', '100');
      slider.style.setProperty('--control-value', String(val));
      slider.setAttribute('aria-valuetext', `${val} de 100`);
      const ro = app.root.querySelector('#dial-val-readout');
      if (ro) ro.textContent = String(val);
      const needle = app.root.querySelector('#porro-needle-group');
      if (needle) {
        const deg = -90 + (val / 100) * 180;
        needle.setAttribute('transform', `rotate(${deg.toFixed(1)} 140 132)`);
      }
      const lockBtn = app.root.querySelector('#btn-lock-dial');
      if (lockBtn && !lockBtn.disabled) lockBtn.textContent = `${app.tr('lockIn')} (${val})`;
      if (sendNet) {
        app.sendAction({ type: 'CAGANER_SLIDE', value: val, lock: false });
      }
    };

    setDialValue(dialVal, false);

    slider.addEventListener('input', () => setDialValue(slider.value, false));
    slider.addEventListener('change', () => {
      sound.playTap();
      setDialValue(slider.value, true);
    });

    app.root.querySelectorAll('[data-dial-nudge]').forEach((btn) => {
      btn.addEventListener('click', () => {
        sound.playTap();
        const delta = Number(btn.dataset.dialNudge) || 0;
        setDialValue(app.caganerDialDraft + delta, true);
      });
    });

    // Permet arrossegar o tocar directament el dial semicircular SVG!
    if (svgDial) {
      svgDial.classList.add('gauge-interactive');
      let dragging = false;
      const pointToValue = (ev) => {
        const rect = svgDial.getBoundingClientRect();
        if (!rect.width || !rect.height) return app.caganerDialDraft;
        const sx = ((ev.clientX - rect.left) / rect.width) * 280;
        const sy = ((ev.clientY - rect.top) / rect.height) * 158;
        const dx = sx - 140;
        const dy = 132 - sy;
        let angle = Math.atan2(dy, dx); // PI (esquerra) -> 0 (dreta)
        if (angle < 0) angle = dx < 0 ? Math.PI : 0;
        return Math.round(((Math.PI - angle) / Math.PI) * 100);
      };
      svgDial.addEventListener('pointerdown', (ev) => {
        if (slider.disabled) return;
        dragging = true;
        svgDial.setPointerCapture?.(ev.pointerId);
        setDialValue(pointToValue(ev), false);
      });
      svgDial.addEventListener('pointermove', (ev) => {
        if (!dragging || slider.disabled) return;
        setDialValue(pointToValue(ev), false);
      });
      const endDrag = () => {
        if (!dragging) return;
        dragging = false;
        sound.playTap();
        app.sendAction({ type: 'CAGANER_SLIDE', value: app.caganerDialDraft, lock: false });
      };
      svgDial.addEventListener('pointerup', endDrag);
      svgDial.addEventListener('pointercancel', endDrag);
    }
  }

  app.root.querySelector('#btn-lock-dial')?.addEventListener('click', () => {
    sound.playSparkBurst();
    const val = slider ? Number(slider.value) : app.caganerDialDraft;
    app.sendAction({ type: 'CAGANER_SLIDE', value: val, lock: true });
  });

  app.root.querySelector('#btn-force-reveal')?.addEventListener('click', () => {
    sound.playSparkBurst();
    app.sendAction({ type: 'CAGANER_FORCE_LOCK' });
  });
}

// ---- PROVA 2: LA COARTADA ----
export function renderCoartada(app, v, r) {
  if (r.subPhase === 'briefing') {
    app.root.innerHTML = `
      <section class="panel panel-framed">
        <div class="card-banner card-banner--coartada">
          <div class="card-banner-left">
            <span class="card-medallion">${getSpriteSvg('coartada', { size: 22 })}</span>
            <div>
              <div class="card-banner-title">La Coartada</div>
              <div class="card-banner-sub">Llegiu el cas i les instruccions</div>
            </div>
          </div>
          <span class="card-pill card-pill--timer">${Math.round((r.prepDurationMs || 65000) / 1000)}s</span>
        </div>
        <div class="panel-body">
          <p class="muted" style="text-align:center;">El temporitzador està aturat fins que el Cap de Colla premi <strong>Comença el temps!</strong></p>
        </div>
      </section>
    `;
    return;
  }

  if (r.subPhase === 'prep') {
    const cluesHtml = r.myClues.map((c, idx) => `
      <div class="intel-slip">
        <span class="intel-tag">DETALL 0${idx + 1}</span>
        <span>${escapeHtml(t(c, 'ca'))}</span>
      </div>
    `).join('');
    const totalMs = r.prepDurationMs || 65000;
    const rem = Math.max(0, Math.ceil(((r.prepEndsAt || Date.now()) - Date.now()) / 1000));
    const pct = Math.min(100, (Math.max(0, (r.prepEndsAt || Date.now()) - Date.now()) / totalMs) * 100);
    app.root.innerHTML = `
      <section class="panel panel-framed">
        <div class="card-banner card-banner--coartada">
          <div class="card-banner-left">
            <span class="card-medallion">${getSpriteSvg('coartada', { size: 22 })}</span>
            <div>
              <div class="card-banner-title">La Coartada</div>
              <div class="card-banner-sub">Quadreu la versió oficial</div>
            </div>
          </div>
          <span class="card-pill card-pill--timer" id="prep-timer-sec">${rem}s</span>
        </div>

        <div class="panel-body">
          <div class="timer-bar-bg"><div id="prep-timer-fill" class="timer-bar-fill" style="width:${pct}%;"></div></div>

          <p class="game-lead">Expliqueu els vostres detalls en veu alta i pacteu <strong>UNA sola versió</strong> del que va passar. Després haureu de coincidir tots a l’interrogatori!</p>

          <div class="newspaper-banner">
            <div class="newspaper-masthead">
              <span>EL DIARI DEL CAOS • CATALUNYA</span>
              <span class="noir-stamp">ÚLTIMA HORA</span>
            </div>
            <h3>${escapeHtml(t(r.kase.headline, 'ca'))}</h3>
            <p class="muted" style="font-size:0.83rem;">${escapeHtml(t(r.kase.brief, 'ca'))}</p>
          </div>

          <div class="field-group">
            <span class="field-label">La teva part de la història (comparteix-ho en veu alta!)</span>
            ${cluesHtml}
          </div>

          ${app.isRoomController() ? `
            <button type="button" class="btn btn-primary btn-full" id="btn-start-interrogation">
              Coartada llesta! A l’interrogatori →
            </button>
          ` : `<p class="muted" style="text-align:center;">Poseu-vos d’acord abans que s’acabi el temps!</p>`}
        </div>
      </section>
    `;
    app.root.querySelector('#btn-start-interrogation')?.addEventListener('click', () => {
      sound.playPinyaDrum();
      app.sendAction({ type: 'COARTADA_START_EXAM' });
    });
    return;
  }

  // Fase d'interrogatori
  const qObj = r.kase.currentQuestion;
  const letters = ['A', 'B', 'C', 'D'];
  const optsHtml = qObj.options.map((opt, idx) => `
    <button type="button" class="option-btn ${r.myAnswer === idx ? 'selected' : ''}" data-opt="${idx}" ${r.myAnswer !== null ? 'disabled' : ''}>
      <span class="opt-letter">${letters[idx]}</span>
      <span>${escapeHtml(t(opt, 'ca'))}</span>
    </button>
  `).join('');

  const dotsHtml = v.players.map((p) =>
    `<span class="progress-dot ${r.answeredIds.includes(p.id) ? 'done' : ''}" title="${escapeHtml(p.name)}"></span>`
  ).join('');

  app.root.innerHTML = `
    <section class="panel panel-framed">
      <div class="card-banner card-banner--coartada">
        <div class="card-banner-left">
          <span class="card-medallion">${getSpriteSvg('coartada', { size: 22 })}</span>
          <div>
            <div class="card-banner-title">Interrogatori</div>
            <div class="card-banner-sub">Pregunta ${r.qIndex + 1} de ${r.kase.questionCount}</div>
          </div>
        </div>
        <div class="progress-dots" aria-label="${r.answeredIds.length} de ${v.players.length} han respost">${dotsHtml}</div>
      </div>
      <div class="panel-body">
        <p class="game-lead">En silenci! Heu de triar TOTS la mateixa resposta segons la coartada pactada.</p>
        <h2 class="panel-heading">${escapeHtml(t(qObj.q, 'ca'))}</h2>
        <div class="option-grid">${optsHtml}</div>
        ${r.myAnswer !== null ? app.renderSkipVoteBar(v, 'Salta qui falta') : ''}
      </div>
    </section>
  `;

  app.bindSkipVoteBtn();
  app.root.querySelectorAll('[data-opt]').forEach((btn) => {
    btn.addEventListener('click', () => {
      sound.playTap();
      app.sendAction({ type: 'COARTADA_ANSWER', optionIndex: Number(btn.dataset.opt) });
    });
  });
}

// ---- PROVA 3: CAGA TIÓ! BLITZ ----
export function renderTio(app, v, r) {
  if (r.subPhase === 'briefing') {
    const secs = Math.round((r.blitzDurationMs || 42000) / 1000);
    app.root.innerHTML = `
      <section class="panel panel-framed">
        <div class="card-banner card-banner--tio">
          <div class="card-banner-left">
            <span class="card-medallion">${getSpriteSvg('tio', { size: 22 })}</span>
            <div>
              <div class="card-banner-title">Caga Tió! Blitz</div>
              <div class="card-banner-sub">Prepareu els dits i la veu</div>
            </div>
          </div>
          <span class="card-pill card-pill--timer">${secs}s</span>
        </div>
        <div class="panel-body">
          <p class="muted" style="text-align:center;">El temporitzador està aturat fins que el Cap de Colla premi <strong>Comença el temps!</strong></p>
        </div>
      </section>
    `;
    return;
  }

  const totalMs = r.blitzDurationMs || 42000;
  const remMs = Math.max(0, (r.endsAt || Date.now()) - Date.now());
  const rem = Math.max(0, Math.ceil(remMs / 1000));
  const pct = Math.min(100, (remMs / totalMs) * 100);
  const order = r.myOrder;
  const targetOwner = order ? v.players.find((p) => p.id === order.targetOwnerId) : null;
  const isBotTarget = Boolean(targetOwner?.isBot);

  const formatOrderText = (ord) => {
    if (!ord) return 'ESPERANT ORDRE…';
    const valLabel = ord.control.type === 'toggle'
      ? (ord.targetValue ? 'ACTIU' : 'APAGAT')
      : String(ord.targetValue);
    return t(ord.control.verb, 'ca').replace('{v}', valLabel);
  };

  const botShoutsHtml = (r.botShouts || []).map((bs) => `
    <div class="bot-shout-strip">
      ${escapeHtml(bs.fromName)} et crida: <u>${escapeHtml(formatOrderText(bs.order))}</u>
    </div>
  `).join('');

  const pinyaActive = Boolean(r.pinyaEvent?.active);
  const pinyaCount = pinyaActive ? Object.keys(r.pinyaEvent.holders || {}).length : 0;
  const iHoldPinya = Boolean(r.pinyaEvent?.holders?.[v.viewerId]);

  const pipsHtml = Array.from({ length: r.targetScore }, (_, i) =>
    `<span class="tio-pip ${i < r.completed ? 'filled' : ''}"></span>`
  ).join('');

  const boardHtml = r.myBoard.map((ctrl) => {
    const val = r.controlValues[ctrl.instanceId];
    const lbl = t(ctrl.label, 'ca');
    if (ctrl.type === 'tap') {
      return `
        <div class="console-module console-module--tap">
          <div class="console-head"><span>${escapeHtml(lbl)}</span><span class="console-val-tag">COPS: ${Number(val) || 0}</span></div>
          <button type="button" class="arcade-btn" data-tio-tap="${ctrl.instanceId}" data-cur="${Number(val) || 0}">
            ${getSpriteSvg('tio', { size: 20 })} ${escapeHtml(lbl)}!
          </button>
        </div>
      `;
    }
    if (ctrl.type === 'toggle') {
      const on = Boolean(val);
      return `
        <div class="console-module console-module--toggle">
          <label class="console-head" style="cursor:pointer;">
            <span><span class="switch-led ${on ? 'on' : ''}"></span>${escapeHtml(lbl)} — <strong>${on ? 'ACTIU' : 'APAGAT'}</strong></span>
            <input type="checkbox" switch data-tio-toggle="${ctrl.instanceId}" ${on ? 'checked' : ''} aria-label="${escapeHtml(lbl)}" />
          </label>
        </div>
      `;
    }
    const numVal = Number(val) || 1;
    const stepsHtml = [1, 2, 3, 4, 5].map((n) =>
      `<button type="button" class="led-step ${n === numVal ? 'active' : ''}" data-tio-step="${ctrl.instanceId}" data-val="${n}">${n}</button>`
    ).join('');
    return `
      <div class="console-module console-module--slider">
        <div class="console-head">
          <label for="sl_${ctrl.instanceId}">${escapeHtml(lbl)}</label>
          <span class="console-val-tag">${numVal} / 5</span>
        </div>
        <div class="led-steps">${stepsHtml}</div>
        <input id="sl_${ctrl.instanceId}" class="porro-slider porro-slider--compact" type="range" min="1" max="5" step="1" value="${numVal}" data-tio-slider="${ctrl.instanceId}" />
      </div>
    `;
  }).join('');

  app.root.innerHTML = `
    <section class="panel panel-framed">
      <div class="card-banner card-banner--tio">
        <div class="card-banner-left">
          <span class="card-medallion">${getSpriteSvg('tio', { size: 22 })}</span>
          <div>
            <div class="card-banner-title">Caga Tió! Blitz</div>
            <div class="card-banner-sub">Ordres ${r.completed} / ${r.targetScore}</div>
          </div>
        </div>
        <span class="card-pill card-pill--timer" id="tio-timer-sec">${rem}s</span>
      </div>

      <div class="panel-body">
        <div class="tio-progress-track" aria-hidden="true">${pipsHtml}</div>
        <div class="timer-bar-bg"><div id="tio-timer-fill" class="timer-bar-fill" style="width:${pct}%;"></div></div>

        <p class="game-lead">L’ordre és per a un ALTRE mòbil! Crideu fort i toqueu el que us cridin.</p>

        ${pinyaActive ? `
          <div class="pinya-banner">
            <div style="font-size:0.74rem;font-weight:900;letter-spacing:0.1em;color:#FFF0B8;">PINYA • ${pinyaCount}/${v.players.length}</div>
            <button type="button" class="btn btn-gold btn-full" id="btn-pinya-hold" style="margin-top:8px;">
              ${iHoldPinya ? 'AGUANTANT!!' : escapeHtml(app.tr('pinyaHold'))}
            </button>
          </div>
        ` : ''}

        <div class="order-banner">
          <div class="order-target-pill">
            ${targetOwner ? `CRIDA: ${escapeHtml(targetOwner.name.toUpperCase())}` : 'ORDRE:'}
          </div>
          <div class="order-command">${escapeHtml(formatOrderText(order))}</div>
          ${isBotTarget ? `
            <button type="button" class="btn btn-gold btn-sm" id="btn-yell-bot" style="margin-top:4px;">
              Crida: ${escapeHtml(targetOwner.name)}!
            </button>
          ` : ''}
        </div>

        ${botShoutsHtml}

        <div class="tio-console">${boardHtml}</div>
      </div>
    </section>
  `;

  app.root.querySelector('#btn-yell-bot')?.addEventListener('click', () => {
    sound.playTioKnock();
    app.sendAction({ type: 'TIO_YELL_BOT' });
  });

  const pinyaBtn = app.root.querySelector('#btn-pinya-hold');
  if (pinyaBtn) {
    pinyaBtn.addEventListener('pointerdown', () => {
      sound.playPinyaDrum();
      app.sendAction({ type: 'TIO_PINYA_HOLD', holding: true });
    });
    pinyaBtn.addEventListener('click', () => {
      if (!iHoldPinya) app.sendAction({ type: 'TIO_PINYA_HOLD', holding: true });
    });
  }

  app.root.querySelectorAll('[data-tio-tap]').forEach((btn) => {
    btn.addEventListener('click', () => {
      sound.playTioKnock();
      const cur = Number(btn.dataset.cur) || 0;
      app.sendAction({ type: 'TIO_CONTROL', instanceId: btn.dataset.tioTap, value: cur + 1 });
    });
  });

  app.root.querySelectorAll('[data-tio-toggle]').forEach((inp) => {
    inp.addEventListener('change', () => {
      sound.playTap();
      app.sendAction({ type: 'TIO_CONTROL', instanceId: inp.dataset.tioToggle, value: inp.checked });
    });
  });

  app.root.querySelectorAll('[data-tio-step]').forEach((btn) => {
    btn.addEventListener('click', () => {
      sound.playTap();
      app.sendAction({ type: 'TIO_CONTROL', instanceId: btn.dataset.tioStep, value: Number(btn.dataset.val) });
    });
  });

  app.root.querySelectorAll('[data-tio-slider]').forEach((sl) => {
    sl.style.setProperty('--attr-min', '1');
    sl.style.setProperty('--attr-max', '5');
    sl.style.setProperty('--control-value', sl.value);
    sl.addEventListener('input', () => {
      sl.style.setProperty('--control-value', sl.value);
    });
    sl.addEventListener('change', () => {
      sound.playTap();
      app.sendAction({ type: 'TIO_CONTROL', instanceId: sl.dataset.tioSlider, value: Number(sl.value) });
    });
  });
}

// ---- PROVA 4: VERITAT O RAUXA ----
export function renderRauxa(app, v, r) {
  const hotPlayer = v.players.find((p) => p.id === r.hotSeatId);
  const hotAvatar = AVATARS.find((a) => a.id === hotPlayer?.avatar) || AVATARS[0];
  const letters = ['A', 'B', 'C', 'D'];

  const optsHtml = r.dilemma.options.map((opt, idx) => `
    <button type="button" class="option-btn ${r.myChoice === idx ? 'selected' : ''}" data-rauxa-opt="${idx}" ${r.myChoice !== null ? 'disabled' : ''}>
      <span class="opt-letter">${letters[idx]}</span>
      <span>${escapeHtml(t(opt, 'ca'))}</span>
    </button>
  `).join('');

  const bannerHtml = `
    <div class="card-banner card-banner--rauxa">
      <div class="card-banner-left">
        <span class="card-medallion">${getSpriteSvg(hotAvatar.id, { size: 24 })}</span>
        <div>
          <div class="card-banner-title">${r.isHotSeat ? 'Ets al Foc!' : escapeHtml(hotPlayer?.name || 'Al Foc')}</div>
          <div class="card-banner-sub">Veritat o Rauxa</div>
        </div>
      </div>
      <span class="card-pill card-pill--saffron">${r.subPhase === 'hotseat' ? 'DECISIÓ' : 'VOTACIÓ'}</span>
    </div>
  `;

  if (r.subPhase === 'hotseat') {
    if (r.isHotSeat) {
      app.root.innerHTML = `
        <section class="panel panel-framed">
          ${bannerHtml}
          <div class="panel-body">
            <p class="game-lead">Tria en secret què faries DE VERITAT — després la colla intentarà endevinar-ho!</p>
            <p class="dilemma-card">${escapeHtml(t(r.dilemma.prompt, 'ca'))}</p>
            <div class="option-grid">${optsHtml}</div>
          </div>
        </section>
      `;
    } else {
      app.root.innerHTML = `
        <section class="panel panel-framed">
          ${bannerHtml}
          <div class="panel-body">
            <p class="game-lead">Espera que ${escapeHtml(hotPlayer?.name || 'l’amic')} triï en secret; després votareu què ha triat!</p>
            <p class="dilemma-card">${escapeHtml(t(r.dilemma.prompt, 'ca'))}</p>
            ${app.renderSkipVoteBar(v, 'Salta torn')}
          </div>
        </section>
      `;
    }
  } else {
    if (r.isHotSeat) {
      const dotsHtml = v.players.filter((p) => p.id !== r.hotSeatId).map((p) =>
        `<span class="progress-dot ${r.predictedIds.includes(p.id) ? 'done' : ''}" title="${escapeHtml(p.name)}"></span>`
      ).join('');
      app.root.innerHTML = `
        <section class="panel panel-framed">
          ${bannerHtml}
          <div class="panel-body">
            <p class="game-lead">Posa cara de pòquer mentre la colla debat què has triat!</p>
            <div style="display:flex;align-items:center;justify-content:space-between;">
              <h2 class="panel-heading">Vots rebuts</h2>
              <div class="progress-dots">${dotsHtml}</div>
            </div>
            ${app.renderSkipVoteBar(v, 'Salta qui falta')}
          </div>
        </section>
      `;
    } else {
      app.root.innerHTML = `
        <section class="panel panel-framed">
          ${bannerHtml}
          <div class="panel-body">
            <p class="game-lead">Debatiu en veu alta i voteu què creieu que ha triat ${escapeHtml(hotPlayer?.name || 'en secret')}!</p>
            <p class="dilemma-card">${escapeHtml(t(r.dilemma.prompt, 'ca'))}</p>
            <div class="option-grid">${optsHtml}</div>
            ${r.myChoice !== null ? app.renderSkipVoteBar(v, 'Salta qui falta') : ''}
          </div>
        </section>
      `;
    }
  }

  app.bindSkipVoteBtn();
  app.root.querySelectorAll('[data-rauxa-opt]').forEach((btn) => {
    btn.addEventListener('click', () => {
      sound.playSparkBurst();
      const idx = Number(btn.dataset.rauxaOpt);
      app.sendAction({
        type: r.subPhase === 'hotseat' ? 'RAUXA_HOTSEAT' : 'RAUXA_PREDICT',
        optionIndex: idx
      });
    });
  });
}

// ---- PROVA 5: DITES I MOTS ----
export function renderDitesRound(app, v, r) {
  const round = r || v.round;
  const isWrite = round.subPhase === 'write';
  const kindLabel = round.kind === 'dita' ? 'DITA POPULAR' : 'MOT CURIÓS';
  const promptTxt = t(round.prompt, 'ca');
  const submittedIds = round.submittedIds || [];
  const votedIds = round.votedIds || [];

  if (isWrite) {
    app.activePreuRenderKey = '';
    const hasSubmitted = Boolean(round.mySubmission);
    const writeKey = `${v.roundIndex}:dites:write:${hasSubmitted ? 'done' : 'edit'}`;

    if (!hasSubmitted && app.activeDitesWriteKey === writeKey && app.root.querySelector('#dites-input')) {
      const dotsWrap = app.root.querySelector('#dites-submit-dots');
      if (dotsWrap) {
        dotsWrap.innerHTML = v.players.map((p) =>
          `<span class="progress-dot ${submittedIds.includes(p.id) ? 'done' : ''}" title="${escapeHtml(p.name)}"></span>`
        ).join('');
        dotsWrap.setAttribute('aria-label', `${submittedIds.length} de ${v.players.length} han enviat`);
      }
      return;
    }

    app.activeDitesWriteKey = writeKey;
    const dotsHtml = v.players.map((p) =>
      `<span class="progress-dot ${submittedIds.includes(p.id) ? 'done' : ''}" title="${escapeHtml(p.name)}"></span>`
    ).join('');
    const hasHints = Array.isArray(round.fakeHints) && round.fakeHints.length > 0;

    app.root.innerHTML = `
      <section class="panel panel-framed">
        <div class="card-banner card-banner--dites" data-mode="dites">
          <div class="card-banner-left">
            <span class="card-medallion">${getSpriteSvg('dites', { size: 22 })}</span>
            <div>
              <div class="card-banner-title">Dites i Mots</div>
              <div class="card-banner-sub">${hasSubmitted ? 'Esperant la colla' : 'Inventa una trampa'}</div>
            </div>
          </div>
          <div class="progress-dots" id="dites-submit-dots" aria-label="${submittedIds.length} de ${v.players.length} han enviat">${dotsHtml}</div>
        </div>

        <div class="panel-body">
          <div class="dites-card">
            <span class="dites-kind-pill">${escapeHtml(kindLabel)}</span>
            <p class="dites-prompt">${escapeHtml(promptTxt)}</p>
          </div>

          ${hasSubmitted ? `
            <div class="clue-card" style="text-align:center;">
              <div class="field-label">La teva definició</div>
              <strong style="color:var(--ink);">«${escapeHtml(round.mySubmission)}»</strong>
            </div>
            <p class="muted" style="text-align:center;">Esperant que la resta de la colla enviï la seva… (${submittedIds.length}/${v.players.length})</p>
            ${app.renderSkipVoteBar(v, 'Salta qui falta')}
          ` : `
            <p class="game-lead">Escriu un significat o final ben creïble per despistar la colla. Després votareu quina és la de veritat!</p>
            <textarea id="dites-input" class="dites-textarea" maxlength="140" rows="3" placeholder="Ex: allò que dius quan et deixes les claus a dins i el pa encara és calent…" aria-label="La teva definició inventada">${escapeHtml(app.ditesDraft)}</textarea>
            ${hasHints ? `
              <button type="button" class="hint-reveal-btn" id="btn-dites-quick-idea">
                ${getSpriteSvg('spark', { size: 15 })}
                <span>Idea ràpida</span>
              </button>
            ` : ''}
            <button type="button" class="btn btn-primary btn-full" id="btn-dites-submit">
              ${getSpriteSvg('dites', { size: 18 })} Enviar definició
            </button>
          `}
        </div>
      </section>
    `;

    const inp = app.root.querySelector('#dites-input');
    if (inp) {
      inp.addEventListener('input', () => {
        app.ditesDraft = inp.value;
      });
      app.root.querySelector('#btn-dites-quick-idea')?.addEventListener('click', () => {
        sound.playTap();
        const hints = round.fakeHints || [];
        if (!hints.length) return;
        const pick = t(hints[app.ditesHintIdx % hints.length], 'ca');
        app.ditesHintIdx += 1;
        app.ditesDraft = pick;
        inp.value = pick;
        inp.focus();
      });
      app.root.querySelector('#btn-dites-submit')?.addEventListener('click', () => {
        const text = inp.value.trim();
        if (!text) {
          app.showToast('Escriu una definició abans d’enviar!');
          return;
        }
        sound.playSparkBurst();
        app.ditesDraft = '';
        app.sendAction({ type: 'DITES_SUBMIT', text });
      });
    }
    app.bindSkipVoteBtn();
    return;
  }

  // Subfase de votació (sense revelar mai quina és la real!)
  app.activeDitesWriteKey = '';
  const letters = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'];
  const dotsHtml = v.players.map((p) =>
    `<span class="progress-dot ${votedIds.includes(p.id) ? 'done' : ''}" title="${escapeHtml(p.name)}"></span>`
  ).join('');
  const optsHtml = (round.options || []).map((opt, idx) => {
    const isSelected = round.myVote === opt.id;
    const isMine = Boolean(opt.isMine);
    const disabled = Boolean(round.myVote) || isMine;
    return `
      <button type="button" class="dites-option ${isSelected ? 'is-selected' : ''} ${isMine ? 'is-own' : ''}" data-dites-opt="${escapeHtml(opt.id)}" ${disabled ? 'disabled' : ''}>
        <span class="dites-option-letter">${letters[idx] || idx + 1}</span>
        <span style="min-width:0;flex:1;">
          <span>${escapeHtml(opt.text)}</span>
          ${isMine ? '<span class="dites-own-pill">LA TEVA</span>' : ''}
        </span>
      </button>
    `;
  }).join('');

  app.root.innerHTML = `
    <section class="panel panel-framed">
      <div class="card-banner card-banner--dites" data-mode="dites">
        <div class="card-banner-left">
          <span class="card-medallion">${getSpriteSvg('dites', { size: 22 })}</span>
          <div>
            <div class="card-banner-title">Dites i Mots</div>
            <div class="card-banner-sub">${round.myVote ? 'Vot registrat' : 'Tria la real!'}</div>
          </div>
        </div>
        <div class="progress-dots" aria-label="${votedIds.length} de ${v.players.length} han votat">${dotsHtml}</div>
      </div>

      <div class="panel-body">
        <div class="dites-card">
          <span class="dites-kind-pill">${escapeHtml(kindLabel)}</span>
          ${(round.batchCount || 1) > 1 ? `<span class="batch-pill">Votació ${(round.batchIndex || 0) + 1}/${round.batchCount}</span>` : ''}
          <p class="dites-prompt">${escapeHtml(promptTxt)}</p>
        </div>
        <p class="game-lead">${round.myVote ? 'Esperant que voti la resta de la colla…' : 'Quina creus que és la resposta de veritat? No pots votar la teva!'}</p>
        <div class="dites-options">${optsHtml}</div>
        ${round.myVote ? app.renderSkipVoteBar(v, 'Salta qui falta') : ''}
      </div>
    </section>
  `;

  app.bindSkipVoteBtn();
  app.root.querySelectorAll('[data-dites-opt]').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (btn.disabled) return;
      sound.playTap();
      app.sendAction({ type: 'DITES_VOTE', optionId: btn.dataset.ditesOpt });
    });
  });
}

// ---- PROVA 6: PASSA LA BOMBA! ----
export function renderBombaRound(app, v, r) {
  const round = r || v.round;
  if (round.subPhase === 'briefing') {
    const secs = MODE_META.bomba?.durationSec || 36;
    app.root.innerHTML = `
      <section class="panel panel-framed">
        <div class="card-banner card-banner--bomba" data-mode="bomba">
          <div class="card-banner-left">
            <span class="card-medallion">${getSpriteSvg('bomba', { size: 22 })}</span>
            <div>
              <div class="card-banner-title">Passa la Bomba!</div>
              <div class="card-banner-sub">Prepareu la llengua ràpida</div>
            </div>
          </div>
          <span class="card-pill card-pill--timer">~${secs}s</span>
        </div>
        <div class="panel-body">
          <p class="muted" style="text-align:center;">La metxa està parada fins que el Cap de Colla premi <strong>Comença el temps!</strong></p>
        </div>
      </section>
    `;
    return;
  }

  const fuseState = round.fuseState === 'panic' || round.fuseState === 'warm' ? round.fuseState : 'calm';
  const fuseLabels = {
    calm: 'METXA LLARGA',
    warm: 'S’ESCALFA LA METXA!',
    panic: 'CORRE! A PUNT DE PETAR!'
  };
  const holder = v.players.find((p) => p.id === round.holderId);
  const holderAv = AVATARS.find((a) => a.id === holder?.avatar) || AVATARS[0];
  const isHolder = round.holderId === v.viewerId;
  const categoryTxt = t(round.prompt?.category, 'ca');
  const examplesHtml = (round.prompt?.examples || []).slice(0, 2).map((ex) =>
    `<span class="bomba-example-chip">ex. ${escapeHtml(t(ex, 'ca'))}</span>`
  ).join('');
  const otherPlayers = v.players.filter((p) => p.id !== v.viewerId && p.connected !== false);
  const targetsHtml = otherPlayers.map((p) => `
    <button type="button" class="bomba-target-chip" data-bomba-target="${escapeHtml(p.id)}">
      ${getSpriteSvg(p.avatar, { size: 15 })}
      <span>${escapeHtml(p.name)}</span>
    </button>
  `).join('');

  app.root.innerHTML = `
    <section class="panel panel-framed">
      <div class="card-banner card-banner--bomba" data-mode="bomba">
        <div class="card-banner-left">
          <span class="card-medallion">${getSpriteSvg('bomba', { size: 22 })}</span>
          <div>
            <div class="card-banner-title">Passa la Bomba!</div>
            <div class="card-banner-sub">${isHolder ? 'Et toca dir paraula!' : `La té ${escapeHtml(holder?.name || 'algú')}`}</div>
          </div>
        </div>
        <span class="card-pill card-pill--ink">${round.passCount} / ${round.targetPasses}</span>
      </div>

      <div class="panel-body">
        <div class="bomba-arena bomba-fuse-${fuseState}">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">
            <span class="bomba-fuse-status bomba-fuse-${fuseState}">${escapeHtml(fuseLabels[fuseState])}</span>
            <span class="console-val-tag">PASSADES ${round.passCount}/${round.targetPasses}</span>
          </div>
          <div class="bomba-fuse-track" aria-hidden="true">
            <div class="bomba-fuse-bar bomba-fuse-${fuseState}"></div>
          </div>

          <div class="bomba-category-box">
            <div class="field-label" style="margin:0;">Categoria en veu alta</div>
            <h2 class="bomba-category-title">${escapeHtml(categoryTxt)}</h2>
            ${examplesHtml ? `<div class="bomba-examples">${examplesHtml}</div>` : ''}
          </div>

          <div class="bomba-holder-row">
            <span class="bomba-bomb-badge" style="color:${fuseState === 'panic' ? '#FFFFFF' : holderAv.color};">
              ${getSpriteSvg(isHolder ? 'bomba' : (holder?.avatar || 'bomba'), { size: 24 })}
            </span>
            <div class="bomba-holder-copy">
              <strong>${isHolder ? 'TENS LA BOMBA!' : `La té ${escapeHtml(holder?.name || 'la colla')}`}</strong>
              <span>${isHolder ? 'Digues una paraula i passa-la corrents!' : 'Escolta i prepara’t per si t’arriba!'}</span>
            </div>
          </div>

          ${isHolder ? `
            <button type="button" class="bomba-pass-btn" id="btn-bomba-pass-next">
              ${getSpriteSvg('bomba', { size: 24 })} PASSA LA BOMBA!
            </button>
            ${otherPlayers.length > 1 ? `
              <div class="bomba-targets-row" aria-label="Passa a un company concret">
                ${targetsHtml}
              </div>
            ` : ''}
          ` : `
            <p class="muted" style="text-align:center;margin:2px 0 0;">Sense espòilers de temps: aguanteu la tensió!</p>
          `}
        </div>
      </div>
    </section>
  `;

  app.root.querySelector('#btn-bomba-pass-next')?.addEventListener('click', () => {
    sound.playTioKnock();
    app.sendAction({ type: 'BOMBA_PASS' });
  });

  app.root.querySelectorAll('[data-bomba-target]').forEach((btn) => {
    btn.addEventListener('click', () => {
      sound.playTioKnock();
      app.sendAction({ type: 'BOMBA_PASS', targetId: btn.dataset.bombaTarget });
    });
  });
}

// ---- PROVA 7: QUI DE LA COLLA…? ----
export function renderQuiCollaRound(app, v, r) {
  const round = r || v.round;
  const votedIds = round.votedIds || [];
  const hasVoted = Boolean(round.myVote);
  const dotsHtml = v.players.map((p) =>
    `<span class="progress-dot ${votedIds.includes(p.id) ? 'done' : ''}" title="${escapeHtml(p.name)}"></span>`
  ).join('');

  const playersHtml = v.players.map((p) => {
    const av = AVATARS.find((a) => a.id === p.avatar) || AVATARS[0];
    const selected = round.myVote === p.id;
    return `
      <button type="button" class="qui-player-btn ${selected ? 'is-selected' : ''}" data-qui-target="${escapeHtml(p.id)}" ${hasVoted ? 'disabled' : ''}>
        <span class="sticker-circle" style="border-color:${av.color};">${getSpriteSvg(p.avatar, { size: 22 })}</span>
        <span class="qui-player-btn-name">${escapeHtml(p.name)}</span>
      </button>
    `;
  }).join('');

  app.root.innerHTML = `
    <section class="panel panel-framed">
      <div class="card-banner card-banner--qui_colla" data-mode="qui_colla">
        <div class="card-banner-left">
          <span class="card-medallion">${getSpriteSvg('qui_colla', { size: 22 })}</span>
          <div>
            <div class="card-banner-title">Qui de la Colla…?</div>
            <div class="card-banner-sub">${hasVoted ? 'Vot secret enviat' : 'Vota sense dubtar'}</div>
          </div>
        </div>
        <div class="progress-dots" aria-label="${votedIds.length} de ${v.players.length} han votat">${dotsHtml}</div>
      </div>

      <div class="panel-body">
        <div class="qui-prompt-card">${escapeHtml(t(round.prompt, 'ca'))}</div>
        <p class="game-lead">${hasVoted ? 'Esperant el veredicte de la resta de la colla…' : 'Si com a mínim la meitat coincidiu, supereu la ronda!'}</p>
        <div class="qui-grid">${playersHtml}</div>
        ${hasVoted ? app.renderSkipVoteBar(v, 'Salta qui falta') : ''}
      </div>
    </section>
  `;

  app.bindSkipVoteBtn();
  app.root.querySelectorAll('[data-qui-target]').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (btn.disabled) return;
      sound.playSparkBurst();
      app.sendAction({ type: 'QUI_COLLA_VOTE', targetId: btn.dataset.quiTarget });
    });
  });
}

// ---- PROVA 8: EL PREU JUST ----
export function renderPreuJustRound(app, v, r) {
  const round = r || v.round;
  const item = round.item || {};
  const min = Number.isFinite(Number(item.min)) ? Number(item.min) : 0;
  const max = Number.isFinite(Number(item.max)) ? Number(item.max) : 100;
  const step = Number(item.step) > 0 ? Number(item.step) : 1;
  const decimals = getStepDecimals(step);
  const bigStepRaw = step * 5;
  const bigStep = decimals > 0 ? Number(bigStepRaw.toFixed(decimals)) : Math.round(bigStepRaw);
  const unit = item.unit || '';
  const myGuess = round.myGuess || { value: min, locked: false };
  const isLocked = Boolean(myGuess.locked);
  const lockedIds = round.lockedIds || [];

  const clampStep = (raw) => {
    const n = Number(raw);
    const clamped = Number.isFinite(n) ? Math.max(min, Math.min(max, n)) : min;
    const snapped = min + Math.round((clamped - min) / step) * step;
    const rounded = decimals > 0 ? Number(snapped.toFixed(decimals)) : Math.round(snapped);
    return Math.max(min, Math.min(max, rounded));
  };

  const currentVal = isLocked
    ? clampStep(myGuess.value)
    : (app.preuDraft !== null ? clampStep(app.preuDraft) : clampStep(myGuess.value));
  app.preuDraft = currentVal;

  const preuKey = `${v.roundIndex}:${item.id}`;
  if (app.activePreuRenderKey === preuKey && app.root.querySelector('#preu-range')) {
    const dotsWrap = app.root.querySelector('#preu-locked-dots');
    if (dotsWrap) {
      dotsWrap.innerHTML = v.players.map((p) =>
        `<span class="progress-dot ${lockedIds.includes(p.id) ? 'done' : ''}" title="${escapeHtml(p.name)}"></span>`
      ).join('');
      dotsWrap.setAttribute('aria-label', `${lockedIds.length} de ${v.players.length} bloquejats`);
    }
    const sl = app.root.querySelector('#preu-range');
    const lockBtn = app.root.querySelector('#btn-lock-preu');
    const nudges = app.root.querySelectorAll('[data-preu-nudge]');
    if (sl) sl.disabled = isLocked;
    nudges.forEach((b) => { b.disabled = isLocked; });
    if (lockBtn) {
      lockBtn.disabled = isLocked;
      const shown = sl ? sl.value : currentVal;
      lockBtn.textContent = isLocked
        ? 'Bloquejat! Esperant la Colla…'
        : `Bloquejar estimació (${formatNumCa(shown, step)}${unit ? ` ${unit}` : ''})`;
    }
    const skipSlot = app.root.querySelector('#preu-skip-slot');
    if (skipSlot) {
      skipSlot.innerHTML = isLocked ? app.renderSkipVoteBar(v, 'Salta qui falta') : '';
      if (isLocked) app.bindSkipVoteBtn();
    }
    return;
  }

  app.activePreuRenderKey = preuKey;
  const dotsHtml = v.players.map((p) =>
    `<span class="progress-dot ${lockedIds.includes(p.id) ? 'done' : ''}" title="${escapeHtml(p.name)}"></span>`
  ).join('');

  app.root.innerHTML = `
    <section class="panel panel-framed">
      <div class="card-banner card-banner--preu_just" data-mode="preu_just">
        <div class="card-banner-left">
          <span class="card-medallion">${getSpriteSvg('preu_just', { size: 22 })}</span>
          <div>
            <div class="card-banner-title">El Preu Just</div>
            <div class="card-banner-sub">${isLocked ? 'Estimació bloquejada' : 'Calcula a ull'}</div>
          </div>
        </div>
        <div class="progress-dots" id="preu-locked-dots" aria-label="${lockedIds.length} de ${v.players.length} bloquejats">${dotsHtml}</div>
      </div>

      <div class="panel-body">
        <div class="preu-card">
          <h2 class="preu-question">${escapeHtml(t(item.question, 'ca'))}</h2>
          <div class="preu-range-meta">
            <span>${escapeHtml(formatNumCa(min, step))}${unit ? ` ${escapeHtml(unit)}` : ''}</span>
            <span>PAS ${escapeHtml(formatNumCa(step, step))}</span>
            <span>${escapeHtml(formatNumCa(max, step))}${unit ? ` ${escapeHtml(unit)}` : ''}</span>
          </div>

          <div class="preu-readout" aria-live="polite">
            <strong id="preu-val-readout">${escapeHtml(formatNumCa(currentVal, step))}</strong>
            ${unit ? `<span class="preu-unit">${escapeHtml(unit)}</span>` : ''}
          </div>

          <div class="porro-slider-wrap">
            <input id="preu-range" class="porro-slider" type="range" min="${min}" max="${max}" step="${step}" value="${currentVal}" aria-label="La teva estimació" aria-valuetext="${escapeHtml(formatNumCa(currentVal, step))}${unit ? ` ${escapeHtml(unit)}` : ''}" ${isLocked ? 'disabled' : ''} />
          </div>

          <div class="preu-nudge-row">
            <button type="button" class="preu-nudge-btn" data-preu-nudge="${-bigStep}" ${isLocked ? 'disabled' : ''} aria-label="Restar ${escapeHtml(formatNumCa(bigStep, step))}">−${escapeHtml(formatNumCa(bigStep, step))}</button>
            <button type="button" class="preu-nudge-btn" data-preu-nudge="${-step}" ${isLocked ? 'disabled' : ''} aria-label="Restar ${escapeHtml(formatNumCa(step, step))}">−${escapeHtml(formatNumCa(step, step))}</button>
            <button type="button" class="preu-nudge-btn" data-preu-nudge="${step}" ${isLocked ? 'disabled' : ''} aria-label="Sumar ${escapeHtml(formatNumCa(step, step))}">+${escapeHtml(formatNumCa(step, step))}</button>
            <button type="button" class="preu-nudge-btn" data-preu-nudge="${bigStep}" ${isLocked ? 'disabled' : ''} aria-label="Sumar ${escapeHtml(formatNumCa(bigStep, step))}">+${escapeHtml(formatNumCa(bigStep, step))}</button>
          </div>
        </div>

        <button type="button" class="btn btn-gold btn-full" id="btn-lock-preu" ${isLocked ? 'disabled' : ''}>
          ${isLocked
            ? 'Bloquejat! Esperant la Colla…'
            : `Bloquejar estimació (${escapeHtml(formatNumCa(currentVal, step))}${unit ? ` ${escapeHtml(unit)}` : ''})`}
        </button>
        <div id="preu-skip-slot">${isLocked ? app.renderSkipVoteBar(v, 'Salta qui falta') : ''}</div>
      </div>
    </section>
  `;
  if (isLocked) app.bindSkipVoteBtn();

  const slider = app.root.querySelector('#preu-range');
  const readout = app.root.querySelector('#preu-val-readout');
  const lockBtn = app.root.querySelector('#btn-lock-preu');

  const setPreuValue = (rawVal, sendNet = false) => {
    if (!slider || slider.disabled) return;
    const val = clampStep(rawVal);
    app.preuDraft = val;
    slider.value = String(val);
    slider.style.setProperty('--attr-min', String(min));
    slider.style.setProperty('--attr-max', String(max));
    slider.style.setProperty('--control-value', String(val));
    const formatted = formatNumCa(val, step);
    slider.setAttribute('aria-valuetext', `${formatted}${unit ? ` ${unit}` : ''}`);
    if (readout) readout.textContent = formatted;
    if (lockBtn && !lockBtn.disabled) {
      lockBtn.textContent = `Bloquejar estimació (${formatted}${unit ? ` ${unit}` : ''})`;
    }
    if (sendNet) {
      app.sendAction({ type: 'PREU_JUST_SLIDE', value: val, lock: false });
    }
  };

  setPreuValue(currentVal, false);

  slider?.addEventListener('input', () => setPreuValue(slider.value, false));
  slider?.addEventListener('change', () => {
    sound.playTap();
    setPreuValue(slider.value, true);
  });

  app.root.querySelectorAll('[data-preu-nudge]').forEach((btn) => {
    btn.addEventListener('click', () => {
      sound.playTap();
      const delta = Number(btn.dataset.preuNudge) || 0;
      setPreuValue((app.preuDraft ?? currentVal) + delta, true);
    });
  });

  lockBtn?.addEventListener('click', () => {
    if (lockBtn.disabled) return;
    sound.playSparkBurst();
    const val = slider ? clampStep(slider.value) : currentVal;
    app.sendAction({ type: 'PREU_JUST_SLIDE', value: val, lock: true });
  });
}

// ---- RESULTAT DE RONDA ----
export function renderRoundResult(app, v) {
  const res = v.lastResult;
  if (!res) return;
  const isHost = app.isRoomController();
  const nameOf = (id) => v.players.find((p) => p.id === id)?.name || 'Algú';

  let extraHtml = '';
  if (res.mode === 'caganer' && res.revealData) {
    const { target, average, cardSummaries } = res.revealData;
    const summaryHtml = Array.isArray(cardSummaries) && cardSummaries.length > 1
      ? `<div class="dites-options" style="margin-top:8px;">
          ${cardSummaries.map((c) => `
            <div class="dites-result-item ${c.success ? 'is-real' : ''}">
              <span><strong>${escapeHtml(c.authorName)}:</strong> «${escapeHtml(c.clueText)}»</span>
              <div class="dites-result-meta">
                <span>OBJ ${c.target} · COLLA ${c.avg}</span>
                <span>${c.bullseye ? 'Clavat!' : (c.success ? `A ${c.diff}` : `Desviat (${c.diff})`)}</span>
              </div>
            </div>
          `).join('')}
        </div>`
      : '';
    extraHtml = `
      ${renderPorroGaugeSvg({ target, needle: average, uid: 'res' })}
      <div class="gauge-readout-wrap">
        <span class="gauge-readout-pill">OBJ <strong>${target}</strong> · COLLA <strong>${average}</strong></span>
      </div>
      ${summaryHtml}
    `;
  } else if (res.mode === 'rauxa' && res.revealData) {
    const chosenOpt = res.revealData.dilemma.options[res.revealData.hotSeatChoice];
    extraHtml = `<div class="intel-slip"><span class="intel-tag">${escapeHtml((res.revealData.hotSeatName || 'AL FOC').toUpperCase())}</span><span>«${escapeHtml(t(chosenOpt, 'ca'))}»</span></div>`;
  } else if (res.mode === 'dites' && res.revealData) {
    const { options = [], answer } = res.revealData;
    const itemsHtml = options.map((opt) => {
      const votersNames = (opt.votes || []).map(nameOf);
      const authorTxt = opt.isReal ? 'RESPOSTA REAL' : `Inventada per ${nameOf(opt.authorId)}`;
      const voteTxt = votersNames.length > 0
        ? `${opt.isReal ? 'Encertat' : 'Enganyat'}: ${votersNames.join(', ')}`
        : '0 vots';
      return `
        <div class="dites-result-item ${opt.isReal ? 'is-real' : ''}">
          <span>${escapeHtml(opt.text)}</span>
          <div class="dites-result-meta">
            <span>${escapeHtml(authorTxt)}</span>
            <span>${escapeHtml(voteTxt)}</span>
          </div>
        </div>
      `;
    }).join('');
    extraHtml = `
      <div class="intel-slip">
        <span class="intel-tag">REAL</span>
        <span>«${escapeHtml(t(answer, 'ca'))}»</span>
      </div>
      <div class="dites-options">${itemsHtml}</div>
    `;
  } else if (res.mode === 'bomba' && res.revealData) {
    const { passCount, targetPasses, explodedOnName, prompt } = res.revealData;
    const defused = passCount >= targetPasses;
    const statusTitle = defused
      ? 'BOMBA DESACTIVADA!'
      : (res.success ? `BUM! ${explodedOnName} tenia la bomba, però salvada!` : `BUM! ${explodedOnName} s’ha quedat la bomba!`);
    extraHtml = `
      <div class="bomba-arena ${defused ? 'bomba-fuse-calm' : (res.success ? 'bomba-fuse-warm' : 'bomba-fuse-panic')}">
        <div class="bomba-category-box">
          <div class="field-label" style="margin:0;">${escapeHtml(t(prompt?.category, 'ca'))}</div>
          <h3 class="bomba-category-title">${escapeHtml(statusTitle)}</h3>
          <span class="console-val-tag" style="align-self:center;">PASSADES ${passCount} / ${targetPasses}</span>
        </div>
      </div>
    `;
  } else if (res.mode === 'qui_colla' && res.revealData) {
    const { winnerIds = [], tally = {}, total = 1, prompt } = res.revealData;
    const sorted = v.players
      .map((p) => ({ p, count: tally[p.id] || 0 }))
      .filter((x) => x.count > 0 || winnerIds.includes(x.p.id))
      .sort((a, b) => b.count - a.count);
    const rowsHtml = sorted.map(({ p, count }) => {
      const isWinner = winnerIds.includes(p.id);
      const pct = Math.round((count / Math.max(1, total)) * 100);
      return `
        <div class="qui-tally-row ${isWinner ? 'is-winner' : ''}">
          <div class="qui-tally-head">
            <span style="display:inline-flex;align-items:center;gap:6px;">
              ${getSpriteSvg(p.avatar, { size: 17 })}
              <span>${escapeHtml(p.name)}</span>
              ${isWinner ? '<span class="tag">TOP</span>' : ''}
            </span>
            <span style="font-family:var(--font-mono);">${count}/${total}</span>
          </div>
          <div class="qui-tally-track"><div class="qui-tally-fill" style="width:${pct}%;"></div></div>
        </div>
      `;
    }).join('');
    extraHtml = `
      <div class="qui-prompt-card" style="font-size:0.98rem;">${escapeHtml(t(prompt, 'ca'))}</div>
      <div class="qui-tally-list">${rowsHtml}</div>
    `;
  } else if (res.mode === 'preu_just' && res.revealData) {
    const { item, answer, note, unit = '', closestIds = [], guesses = {} } = res.revealData;
    const step = Number(item?.step) > 0 ? Number(item.step) : 1;
    const rowsHtml = v.players
      .map((p) => {
        const g = guesses[p.id];
        if (!g) return null;
        const diff = Math.abs(Number(g.value) - Number(answer));
        return { p, value: g.value, diff, isClosest: closestIds.includes(p.id) };
      })
      .filter(Boolean)
      .sort((a, b) => a.diff - b.diff)
      .map(({ p, value, isClosest }) => `
        <div class="preu-result-row ${isClosest ? 'is-closest' : ''}">
          <span style="display:inline-flex;align-items:center;gap:6px;">
            ${getSpriteSvg(p.avatar, { size: 17 })}
            <span>${escapeHtml(p.name)}</span>
            ${isClosest ? '<span class="tag">MÉS A PROP</span>' : ''}
          </span>
          <strong style="font-family:var(--font-mono);">${escapeHtml(formatNumCa(value, step))}${unit ? ` ${escapeHtml(unit)}` : ''}</strong>
        </div>
      `).join('');
    extraHtml = `
      <div class="preu-card" style="align-items:center;text-align:center;">
        <div class="field-label" style="margin:0;">Valor real</div>
        <div class="preu-readout">
          <strong>${escapeHtml(formatNumCa(answer, step))}</strong>
          ${unit ? `<span class="preu-unit">${escapeHtml(unit)}</span>` : ''}
        </div>
        ${note ? `<div class="preu-note-box" style="width:100%;text-align:left;">${escapeHtml(t(note, 'ca'))}</div>` : ''}
      </div>
      <div class="dites-options">${rowsHtml}</div>
    `;
  }

  app.root.innerHTML = `
    <section class="panel panel-framed">
      <div class="card-banner ${res.success ? 'card-banner--win' : 'card-banner--fail'}">
        <div class="card-banner-left">
          <span class="card-medallion">${getSpriteSvg(res.success ? 'spark' : 'diable', { size: 20 })}</span>
          <div>
            <div class="card-banner-title">${res.success ? 'Ronda superada!' : 'Quin quadre!'}</div>
            <div class="card-banner-sub">Resultat de ronda</div>
          </div>
        </div>
        <span class="card-pill card-pill--ink">${res.success ? 'SUPERADA ✓' : 'A LA PRÒXIMA'}</span>
      </div>
      <div class="panel-body">
        <h2 class="panel-heading">${escapeHtml(t(res.headline, 'ca'))}</h2>
        <p class="muted">${escapeHtml(t(res.detail, 'ca'))}</p>
        ${extraHtml}

        ${(() => {
          const sv = v.nextRoundVotes || v.skipVotes || { count: 0, needed: 1, myVoted: false };
          const isSolo = (v.players || []).filter((p) => !p.isBot && p.connected).length < 2;
          if (isSolo || isHost) {
            return `
              <button type="button" class="btn btn-primary btn-full" id="btn-next-round">
                ${escapeHtml(app.tr('nextRound'))} →
              </button>
              ${!isSolo ? app.renderSkipVoteBar(v, 'Següent ronda') : ''}
            `;
          }
          return `
            <button type="button" class="btn btn-primary btn-full" id="btn-skip-next-round">
              ${sv.myVoted ? `Votat ✓ (${sv.count}/${sv.needed})` : `${escapeHtml(app.tr('nextRound'))} (${sv.count}/${sv.needed}) →`}
            </button>
          `;
        })()}
        <div class="lobby-leave-row">
          <button type="button" class="text-link-btn btn-leave-room" id="btn-leave-game">← Sortir de la sala</button>
        </div>
      </div>
    </section>
  `;

  app.root.querySelector('#btn-next-round')?.addEventListener('click', () => {
    sound.playTap();
    app.sendHostCommand({ type: 'NEXT_ROUND' });
  });
  app.root.querySelector('#btn-skip-next-round')?.addEventListener('click', () => {
    sound.playTap();
    app.sendAction({ type: 'SKIP_VOTE' });
  });
  app.root.querySelector('#btn-leave-game')?.addEventListener('click', () => app.returnHome());
  app.bindSkipVoteBtn();
}

// ---- FINAL DE PARTIDA ----
export function renderGameOver(app, v) {
  const isHost = app.isRoomController();
  const rank = v.rank;
  const wins = (v.history || []).filter((h) => h.success).length;
  const histHtml = v.history.map((h) => `
    <span class="player-chip" style="border-color:${h.success ? 'var(--pine)' : 'var(--vermilion)'};">
      R${h.round} ${escapeHtml(MODE_NAMES_CA[h.mode] || h.mode.toUpperCase())} ${h.success ? '✓' : '✕'}
    </span>
  `).join('');

  app.root.innerHTML = `
    <section class="panel panel-framed">
      <div class="card-banner card-banner--caganer">
        <div class="card-banner-left">
          <span class="card-medallion">${getSpriteSvg('senyera', { size: 22 })}</span>
          <div>
            <div class="card-banner-title">Final de la partida</div>
            <div class="card-banner-sub">${v.history.length} rondes jugades</div>
          </div>
        </div>
        <span class="card-pill card-pill--ink">${wins}/${v.history.length}</span>
      </div>
      <div class="panel-body">
        <h2 class="panel-heading">${escapeHtml(t(rank.title, 'ca'))}</h2>
        <p class="muted">${escapeHtml(t(rank.blurb, 'ca'))}</p>

        <div class="btn-stack" style="text-align:center;">
          <div class="clue-card">
            <div style="font-size:0.7rem;color:var(--ink-soft);">RONDES SUPERADES</div>
            <strong style="font-size:1.38rem;color:var(--vermilion);font-family:var(--font-display);">${wins} / ${v.history.length}</strong>
          </div>
          <div class="clue-card">
            <div style="font-size:0.7rem;color:var(--ink-soft);">PROVES JUGADES</div>
            <strong style="font-size:1.38rem;color:var(--cobalt);font-family:var(--font-display);">${v.history.length}</strong>
          </div>
        </div>

        <div class="roster-list">${histHtml}</div>

        ${isHost ? `
          <div class="btn-stack">
            <button type="button" class="btn btn-primary" id="btn-play-again">${escapeHtml(app.tr('playAgain'))}</button>
            <button type="button" class="btn btn-ghost" id="btn-back-home">${escapeHtml(app.tr('backLobby'))}</button>
          </div>
        ` : `
          <button type="button" class="btn btn-ghost btn-full" id="btn-back-home">${escapeHtml(app.tr('backLobby'))}</button>
        `}
      </div>
    </section>
  `;

  app.root.querySelector('#btn-play-again')?.addEventListener('click', () => {
    sound.playGrallaFanfare();
    app.sendHostCommand({
      type: 'START_GAME',
      spice: app.spice,
      caganerRounds: app.caganerRounds,
      modeRounds: app.modeRounds,
      allowedModes: app.selectedModes,
      allowedPacks: app.selectedPacks
    });
  });

  app.root.querySelector('#btn-back-home')?.addEventListener('click', () => app.returnHome());
}
