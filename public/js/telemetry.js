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

const sentSessionEvents = new Set();
const ALLOWED_ERROR_KINDS = new Set(['connect-timeout', 'chunk-load', 'runtime']);

export function resetTelemetrySession() {
  sentSessionEvents.clear();
}

export function trackOncePerSession(path, title = '', deps = {}) {
  if (!path || sentSessionEvents.has(path)) return false;
  const ok = trackEvent(path, title, deps);
  if (ok) sentSessionEvents.add(path);
  return ok;
}

export function trackError(kind, deps = {}) {
  const safeKind = slug(kind);
  if (!ALLOWED_ERROR_KINDS.has(safeKind)) return false;
  return trackOncePerSession(`event/err/${safeKind}`, `err:${safeKind}`, deps);
}

export function trackFailover(deps = {}) {
  return trackOncePerSession('event/net/failover', 'net:failover', deps);
}

export function isSoloTestMatch(state) {
  if (!state) return false;
  if (state.playStyle === 'solo') return true;
  const players = Array.isArray(state.players) ? state.players : [];
  const humans = players.filter((p) => !p.isBot);
  const bots = players.filter((p) => p.isBot);
  return humans.length <= 1 && bots.length > 0;
}

export function trackMatchStart(
  { hostType = 'phone', spice = 'correfoc', playerCount = 2, packs = [], totalPacks = 12, isSolo = false } = {},
  deps = {}
) {
  const safeHost = slug(hostType) || 'phone';
  const safeSpice = slug(spice) || 'correfoc';
  const safePlayers = Math.max(1, Math.min(10, Number(playerCount) || 1));
  const solo = Boolean(isSolo || safeHost === 'solo');
  if (solo) {
    trackEvent('event/solo/match-start', 'solo:match-start', deps);
    return;
  }

  trackEvent('event/match-start', 'event/match-start', deps);
  trackEvent(`event/host/${safeHost}`, `host:${safeHost}`, deps);
  trackEvent(`event/spice/${safeSpice}`, `spice:${safeSpice}`, deps);
  trackEvent(`event/players/${safePlayers}`, `players:${safePlayers}`, deps);

  if (Array.isArray(packs)) {
    const uniquePacks = [...new Set(packs.map(slug).filter(Boolean))];
    if (uniquePacks.length >= totalPacks && totalPacks > 0) {
      trackEvent('event/pack/all', 'pack:all', deps);
    } else {
      for (const p of uniquePacks) {
        trackEvent(`event/pack/${p}`, `pack:${p}`, deps);
      }
    }
  }
}

export function trackRoundStart(mode, opts = {}, deps = opts) {
  const safeMode = slug(mode);
  if (!safeMode) return false;
  if (opts?.isSolo) return false;
  const resolvedDeps = (deps && (deps.location || deps.gc)) ? deps : opts;
  return trackEvent(`event/mode/${safeMode}`, `mode:${safeMode}`, resolvedDeps);
}

export function trackMatchEnd(opts = {}, deps = opts) {
  if (opts?.isSolo) return false;
  const resolvedDeps = (deps && (deps.location || deps.gc)) ? deps : opts;
  return trackEvent('event/match-end', 'match-end', resolvedDeps);
}
