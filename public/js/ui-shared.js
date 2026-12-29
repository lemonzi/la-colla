// Shared UI helpers and constants reused across mobile (app.js) and Mode TV (tv-app.js).
import { buildRoundQueue, normalizeModeRounds } from './content-meta.js';

export const MODE_NAMES_CA = {
  caganer: 'CAGANER',
  tio: 'TIÓ',
  coartada: 'COARTADA',
  rauxa: 'RAUXA',
  dites: 'DITES',
  bomba: 'BOMBA',
  qui_colla: 'QUI DE LA COLLA',
  preu_just: 'PREU JUST'
};

export const MODE_NAMES_COMPACT_CA = {
  ...MODE_NAMES_CA,
  qui_colla: 'QUI?'
};

export const MODE_SHORT_LABELS = {
  caganer: 'Caganer',
  coartada: 'Coartada',
  tio: 'Caga Tió',
  rauxa: 'Rauxa',
  dites: 'Dites',
  bomba: 'La Bomba',
  qui_colla: 'Qui…?',
  preu_just: 'Preu Just'
};

export const MODE_LABELS = [
  { id: 'caganer', icon: 'caganer', label: 'Caganer' },
  { id: 'coartada', icon: 'coartada', label: 'Coartada' },
  { id: 'tio', icon: 'tio', label: 'Caga Tió' },
  { id: 'rauxa', icon: 'rauxa', label: 'Rauxa' },
  { id: 'dites', icon: 'dites', label: 'Dites i Mots' },
  { id: 'bomba', icon: 'bomba', label: 'Passa la Bomba' },
  { id: 'qui_colla', icon: 'qui_colla', label: 'Qui de la Colla' },
  { id: 'preu_just', icon: 'preu_just', label: 'El Preu Just' }
];

export const FUSE_LABELS_CA = {
  calm: 'Metxa llarga',
  warm: 'Espurnes!',
  panic: 'A punt de petar!'
};

export function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function getStepDecimals(step) {
  const str = String(step ?? 1);
  const idx = str.indexOf('.');
  return idx >= 0 ? str.length - idx - 1 : 0;
}

export function formatNumCa(value, step = 1) {
  const num = Number(value);
  if (!Number.isFinite(num)) return String(value ?? '0');
  const decimals = getStepDecimals(step);
  try {
    return num.toLocaleString('ca-ES', {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals
    });
  } catch {
    return decimals > 0 ? num.toFixed(decimals).replace('.', ',') : String(Math.round(num));
  }
}

export function buildPorroPinsSvg(pins = [], cx = 140, cy = 132, rOut = 108, { radius = 6, strokeWidth = 2 } = {}) {
  const clamp = (v) => Math.max(0, Math.min(100, v));
  const polar = (v, rad) => {
    const a = Math.PI - (clamp(v) / 100) * Math.PI;
    return [cx + Math.cos(a) * rad, cy - Math.sin(a) * rad];
  };
  return (pins || []).map((pin) => {
    const [p1x, p1y] = polar(pin.value, rOut + 1);
    const [p2x, p2y] = polar(pin.value, rOut + 12);
    return `
      <g>
        <line x1="${p1x.toFixed(1)}" y1="${p1y.toFixed(1)}" x2="${p2x.toFixed(1)}" y2="${p2y.toFixed(1)}" stroke="#16121A" stroke-width="${strokeWidth}"/>
        <circle cx="${p2x.toFixed(1)}" cy="${p2y.toFixed(1)}" r="${radius}" fill="${pin.color || '#1957A6'}" stroke="#16121A" stroke-width="${strokeWidth}"/>
        <title>${escapeHtml(pin.name)}: ${pin.value}</title>
      </g>
    `;
  }).join('');
}

export function renderPorroGaugeSvg({
  target = null,
  needle = null,
  pins = [],
  uid = 'mob',
  wrapClass = 'gauge-wrap',
  svgId = 'porro-svg-dial',
  pinsLayerId = 'porro-pins-layer',
  needleGroupId = 'porro-needle-group',
  pinRadius = 6,
  pinStrokeWidth = 2
} = {}) {
  const cx = 140;
  const cy = 132;
  const rOut = 108;
  const rIn = 70;
  const clipId = `porro-clip-${uid}`;
  const gradBaseId = `porro-base-${uid}`;

  const clamp = (v) => Math.max(0, Math.min(100, v));
  const valToRad = (v) => Math.PI - (clamp(v) / 100) * Math.PI;
  const polar = (v, rad = rOut) => {
    const a = valToRad(v);
    return [cx + Math.cos(a) * rad, cy - Math.sin(a) * rad];
  };
  const annularWedge = (v1, v2, outer = rOut, inner = rIn) => {
    const a1 = clamp(v1);
    const a2 = clamp(v2);
    if (a2 <= a1) return '';
    const [ox1, oy1] = polar(a1, outer);
    const [ox2, oy2] = polar(a2, outer);
    const [ix2, iy2] = polar(a2, inner);
    const [ix1, iy1] = polar(a1, inner);
    const large = (a2 - a1) > 50 ? 1 : 0;
    return `M ${ox1.toFixed(1)} ${oy1.toFixed(1)} A ${outer} ${outer} 0 ${large} 1 ${ox2.toFixed(1)} ${oy2.toFixed(1)} L ${ix2.toFixed(1)} ${iy2.toFixed(1)} A ${inner} ${inner} 0 ${large} 0 ${ix1.toFixed(1)} ${iy1.toFixed(1)} Z`;
  };

  const ringPath = annularWedge(0, 100, rOut, rIn);

  const ticks = [];
  for (let v = 5; v < 100; v += 5) {
    const isMajor = v % 10 === 0;
    const isQuarter = v % 25 === 0;
    const len = isQuarter ? 12 : (isMajor ? 8.5 : 5);
    const [x1, y1] = polar(v, rIn);
    const [x2, y2] = polar(v, rIn + len);
    ticks.push(`<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="#16121A" stroke-opacity="${isMajor ? 0.55 : 0.25}" stroke-width="${isQuarter ? 2.2 : (isMajor ? 1.6 : 1.1)}" stroke-linecap="round"/>`);
  }

  let targetZones = '';
  let targetOuterPip = '';
  if (target !== null) {
    const closeWedge = annularWedge(target - 22, target + 22, rOut, rIn);
    const bullWedge = annularWedge(target - 10, target + 10, rOut, rIn);
    const [tx1, ty1] = polar(target, rIn + 2);
    const [tx2, ty2] = polar(target, rOut - 2);
    const tDeg = -90 + (clamp(target) / 100) * 180;
    targetZones = `
      <path d="${closeWedge}" fill="#F5B700" stroke="#16121A" stroke-width="1.8"/>
      <path d="${bullWedge}" fill="#E03A2B" stroke="#16121A" stroke-width="1.8"/>
      <line x1="${tx1.toFixed(1)}" y1="${ty1.toFixed(1)}" x2="${tx2.toFixed(1)}" y2="${ty2.toFixed(1)}" stroke="#FFFBF2" stroke-width="2.2" stroke-dasharray="4 3" stroke-linecap="round"/>
    `;
    targetOuterPip = `<g transform="rotate(${tDeg.toFixed(1)} ${cx} ${cy})"><polygon points="${cx},${cy - rOut - 2} ${cx - 6},${cy - rOut - 12} ${cx + 6},${cy - rOut - 12}" fill="#F5B700" stroke="#16121A" stroke-width="2" stroke-linejoin="round"/></g>`;
  }

  const pinSvg = buildPorroPinsSvg(pins, cx, cy, rOut, { radius: pinRadius, strokeWidth: pinStrokeWidth });

  let needleSvg = '';
  if (needle !== null) {
    const deg = -90 + (clamp(needle) / 100) * 180;
    const tipY = cy - rIn - 24;
    const idAttr = needleGroupId ? ` id="${needleGroupId}"` : '';
    needleSvg = `
      <g${idAttr} transform="rotate(${deg.toFixed(1)} ${cx} ${cy})">
        <polygon points="${cx - 4.8},${cy} ${cx},${tipY} ${cx + 4.8},${cy}" fill="#16121A" stroke="#16121A" stroke-width="1.4" stroke-linejoin="round"/>
        <line x1="${cx}" y1="${cy - 14}" x2="${cx}" y2="${tipY + 13}" stroke="#FFFBF2" stroke-width="1.8" stroke-linecap="round"/>
      </g>
    `;
  }

  const svgIdAttr = svgId ? ` id="${svgId}"` : '';
  const pinsWrap = pinsLayerId ? `<g id="${pinsLayerId}">${pinSvg}</g>` : pinSvg;

  return `
    <div class="${wrapClass}">
      <svg${svgIdAttr} class="gauge-svg" viewBox="0 0 280 158" aria-hidden="true">
        <defs>
          <clipPath id="${clipId}">
            <path d="${ringPath}"/>
          </clipPath>
          <linearGradient id="${gradBaseId}" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stop-color="#DCEBFF"/>
            <stop offset="50%" stop-color="#FFFBF2"/>
            <stop offset="100%" stop-color="#FFE1DA"/>
          </linearGradient>
        </defs>
        <path d="${ringPath}" transform="translate(3, 3.5)" fill="#16121A" opacity="0.16"/>
        <path d="${ringPath}" fill="url(#${gradBaseId})"/>
        <g clip-path="url(#${clipId})">
          ${targetZones}
          ${ticks.join('')}
        </g>
        <path d="${ringPath}" fill="none" stroke="#16121A" stroke-width="3" stroke-linejoin="round"/>
        ${targetOuterPip}
        ${pinsWrap}
        ${needleSvg}
        <circle cx="${cx}" cy="${cy}" r="12.5" fill="#F5B700" stroke="#16121A" stroke-width="2.8"/>
        <circle cx="${cx}" cy="${cy}" r="6.8" fill="#FFFBF2" stroke="#16121A" stroke-width="2"/>
        <circle cx="${cx}" cy="${cy}" r="2.8" fill="#E03A2B"/>
        <rect x="37" y="140" width="28" height="16" rx="8" fill="#DCEBFF" stroke="#16121A" stroke-width="1.6"/>
        <text x="51" y="151.5" text-anchor="middle" font-size="10" font-weight="900" font-family="var(--font-mono)" fill="#113F7A">0</text>
        <rect x="211" y="140" width="36" height="16" rx="8" fill="#FFE1DA" stroke="#16121A" stroke-width="1.6"/>
        <text x="229" y="151.5" text-anchor="middle" font-size="10" font-weight="900" font-family="var(--font-mono)" fill="#B92619">100</text>
      </svg>
    </div>
  `;
}

export function tickSoftDeadlines(rootEl, now = Date.now()) {
  if (!rootEl?.querySelectorAll) return;
  rootEl.querySelectorAll('[data-soft-deadline]').forEach((el) => {
    const deadline = Number(el.dataset.softDeadline);
    if (!Number.isFinite(deadline) || deadline <= 0) return;
    const sec = Math.max(0, Math.ceil((deadline - now) / 1000));
    el.textContent = `⏱ ${sec}s`;
  });
}

export function applyHostConfigPatch(state, cmd, { packIds = null } = {}) {
  if (!state || !cmd) return state;
  if (Array.isArray(cmd.allowedModes) && cmd.allowedModes.length > 0) {
    state.allowedModes = [...cmd.allowedModes];
  }
  if (Array.isArray(cmd.allowedPacks) && cmd.allowedPacks.length > 0) {
    const nextPacks = Array.isArray(packIds)
      ? cmd.allowedPacks.filter((id) => packIds.includes(id))
      : [...cmd.allowedPacks];
    if (nextPacks.length > 0) state.allowedPacks = nextPacks;
  }
  if (cmd.modeRounds && typeof cmd.modeRounds === 'object') {
    state.modeRounds = normalizeModeRounds(cmd.modeRounds, state.caganerRounds);
    state.caganerRounds = state.modeRounds.caganer;
  } else if (cmd.caganerRounds !== undefined) {
    state.caganerRounds = Math.max(1, Math.min(4, Number(cmd.caganerRounds) || 1));
    state.modeRounds = normalizeModeRounds(state.modeRounds, state.caganerRounds);
    state.modeRounds.caganer = state.caganerRounds;
  }
  if (cmd.spice) {
    state.spice = cmd.spice;
  }
  state.roundQueue = buildRoundQueue(state.allowedModes, state.modeRounds || state.caganerRounds);
  state.totalRounds = state.roundQueue.length;
  return state;
}
