// Shared resilience utilities: lazy module loader with retry, Catalan error translator,
// accessible status announcer, global error boundary, and idle scheduler.

const moduleCache = new Map();
const inflightCache = new Map();

const RAW_JS_ERROR_RE = /^(?:TypeError|ReferenceError|SyntaxError|RangeError|URIError|EvalError|ChunkLoadError|Error:)/i;
const NETWORK_ERROR_RE = /failed to fetch|networkerror|importing a module script failed|load failed|dynamically imported module|err_internet_disconnected|err_connection/i;

function delay(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export function clearLazyImportCache(key) {
  if (key === undefined) {
    moduleCache.clear();
    inflightCache.clear();
  } else {
    moduleCache.delete(key);
    inflightCache.delete(key);
  }
}

let onLazyImportError = null;

export function setLazyImportErrorHandler(fn) {
  onLazyImportError = typeof fn === 'function' ? fn : null;
}

export async function lazyImport(loaderFn, {
  key,
  label = 'mòdul',
  retries = 2,
  baseDelayMs = 420
} = {}) {
  const cacheKey = key ?? loaderFn;
  if (moduleCache.has(cacheKey)) {
    return moduleCache.get(cacheKey);
  }
  if (inflightCache.has(cacheKey)) {
    return inflightCache.get(cacheKey);
  }

  const task = (async () => {
    let lastErr = null;
    const isOffline = typeof navigator !== 'undefined' && navigator.onLine === false;
    const maxAttempts = isOffline ? 1 : Math.max(1, retries + 1);

    for (let attempt = 0; attempt < maxAttempts; attempt += 1) {
      try {
        const mod = await loaderFn();
        moduleCache.set(cacheKey, mod);
        inflightCache.delete(cacheKey);
        return mod;
      } catch (err) {
        lastErr = err;
        if (attempt + 1 < maxAttempts) {
          await delay(baseDelayMs * (attempt + 1));
        }
      }
    }

    inflightCache.delete(cacheKey);
    try { onLazyImportError?.(cacheKey, lastErr); } catch {}
    const wrapped = new Error(`No s’ha pogut carregar ${label}. Comprova la connexió i torna-ho a provar.`, {
      cause: lastErr
    });
    wrapped.code = 'LAZY_LOAD_FAILED';
    throw wrapped;
  })();

  inflightCache.set(cacheKey, task);
  return task;
}

export function formatUserError(err, fallback = 'Hi ha hagut un error inesperat. Torna-ho a provar.') {
  if (!err) return fallback;
  const name = typeof err === 'object' ? String(err.name || '') : '';
  const message = typeof err === 'string'
    ? err.trim()
    : (typeof err.message === 'string' ? err.message.trim() : '');

  if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
    return 'Permís de càmera denegat. Activa’l als ajustos del navegador o fes servir Foto QR / Codi.';
  }
  if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
    return 'No s’ha trobat cap càmera en aquest dispositiu. Fes servir Foto QR o enganxa el codi.';
  }
  if (name === 'NotReadableError' || name === 'TrackStartError') {
    return 'La càmera està ocupada per una altra app. Tanca-la o fes servir Foto QR.';
  }
  if (name === 'QuotaExceededError') {
    return 'La memòria del navegador és plena. Tanca pestanyes o esborra dades antigues.';
  }
  if (err.code === 'LAZY_LOAD_FAILED' && message) {
    return message;
  }
  if (NETWORK_ERROR_RE.test(message)) {
    return 'Sense connexió per carregar aquest recurs. Comprova el Wi-Fi o les dades mòbils i torna-ho a provar.';
  }
  if (message && !RAW_JS_ERROR_RE.test(message)) {
    // Preserve readable Catalan/user-facing messages (e.g. from P2P/scanner)
    if (/[àèéíòóúç·’]|sala|connex|càmera|qr|codi|memòria|temps|recurs|carregar/i.test(message)) {
      return message;
    }
  }
  return fallback;
}

export function createStatusAnnouncer(el) {
  let lastMessage = '';
  let timer = 0;

  return {
    announce(message, delayMs = 80) {
      if (!el) return;
      clearTimeout(timer);
      const clean = String(message || '').trim();
      if (!clean) {
        el.textContent = '';
        return;
      }
      timer = setTimeout(() => {
        let text = clean;
        if (text === lastMessage) text += '\u00A0';
        lastMessage = text;
        el.textContent = text;
      }, delayMs);
    },
    clear() {
      clearTimeout(timer);
      if (el) el.textContent = '';
    }
  };
}

function isExternalNoise(filename, message) {
  const f = String(filename || '');
  const m = String(message || '');
  if (m === 'Script error.' && !f) return true;
  if (/fonts\.googleapis\.com|fonts\.gstatic\.com|gc\.zgo\.at/i.test(f)) return true;
  if (/fonts\.googleapis\.com|fonts\.gstatic\.com|gc\.zgo\.at/i.test(m)) return true;
  if (f && typeof location !== 'undefined') {
    try {
      const url = new URL(f, location.href);
      if (url.origin !== location.origin) return true;
    } catch {}
  }
  return false;
}

export function installGlobalErrorBoundary({ onError } = {}) {
  if (typeof window === 'undefined') return () => {};
  let lastToastAt = 0;

  const notify = (err) => {
    const now = Date.now();
    if (now - lastToastAt < 1800) return;
    lastToastAt = now;
    const text = formatUserError(err);
    onError?.(text, err);
  };

  const handleError = (ev) => {
    if (isExternalNoise(ev?.filename, ev?.message)) return;
    notify(ev?.error || ev?.message);
  };

  const handleRejection = (ev) => {
    const reason = ev?.reason;
    const msg = typeof reason === 'string' ? reason : reason?.message;
    if (isExternalNoise('', msg)) return;
    notify(reason);
  };

  window.addEventListener('error', handleError);
  window.addEventListener('unhandledrejection', handleRejection);
  return () => {
    window.removeEventListener('error', handleError);
    window.removeEventListener('unhandledrejection', handleRejection);
  };
}

export function scheduleIdle(fn, timeoutMs = 1200) {
  if (typeof window !== 'undefined' && typeof window.requestIdleCallback === 'function') {
    const id = window.requestIdleCallback(() => fn(), { timeout: timeoutMs });
    return () => window.cancelIdleCallback?.(id);
  }
  const id = setTimeout(() => fn(), 650);
  return () => clearTimeout(id);
}
