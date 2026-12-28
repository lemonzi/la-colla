/**
 * Telemetria anònima i lleugera via GoatCounter (sense cookies, zero PII).
 * Mai no envia noms de jugadors, codis de sala, IPs ni textos escrits.
 */

// Canvia aquest subdomini si crees el compte amb un altre nom a goatcounter.com
export const GOATCOUNTER_SITE = 'la-colla';

function slug(val) {
  return String(val || '')
    .toLowerCase()
    .replace(/[^a-z0-9_-]/g, '')
    .slice(0, 32);
}

export function isTelemetryEnabled(loc = globalThis.location) {
  if (!loc) return false;
  const proto = String(loc.protocol || '').toLowerCase();
  if (proto !== 'https:' && proto !== 'http:') return false;
  const host = String(loc.hostname || '').toLowerCase();
  if (!host) return false;
  if (host === 'localhost' || host === '127.0.0.1' || host === '0.0.0.0' || host === '::1' || host === '[::1]') {
    return false;
  }
  return true;
}

export function trackEvent(path, title = '', deps = {}) {
  const loc = deps.location ?? globalThis.location;
  const gc = deps.gc ?? globalThis.goatcounter;
  if (!isTelemetryEnabled(loc)) return false;
  if (typeof gc?.count !== 'function') return false;
  try {
    gc.count({ path, title: title || path, event: true });
    return true;
  } catch {
    return false;
  }
}

export function trackMatchStart(
  { hostType = 'phone', spice = 'correfoc', playerCount = 2, packs = [] } = {},
  deps = {}
) {
  const safeHost = slug(hostType) || 'phone';
  const safeSpice = slug(spice) || 'correfoc';
  const safePlayers = Math.max(1, Math.min(6, Number(playerCount) || 1));

  const mainEvent = safeHost === 'solo' ? 'event/solo-start' : 'event/match-start';
  trackEvent(mainEvent, mainEvent, deps);
  trackEvent(`event/host/${safeHost}`, `host:${safeHost}`, deps);
  trackEvent(`event/spice/${safeSpice}`, `spice:${safeSpice}`, deps);
  trackEvent(`event/players/${safePlayers}`, `players:${safePlayers}`, deps);

  if (Array.isArray(packs)) {
    const uniquePacks = [...new Set(packs.map(slug).filter(Boolean))];
    for (const p of uniquePacks) {
      trackEvent(`event/pack/${p}`, `pack:${p}`, deps);
    }
  }
}

export function trackRoundStart(mode, deps = {}) {
  const safeMode = slug(mode);
  if (!safeMode) return false;
  return trackEvent(`event/mode/${safeMode}`, `mode:${safeMode}`, deps);
}

export function trackMatchEnd(deps = {}) {
  return trackEvent('event/match-end', 'match-end', deps);
}
