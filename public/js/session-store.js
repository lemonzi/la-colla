// Sticky URL (#r=ROOM) and browser storage helpers for accidental refresh recovery.

const SESSION_TTL_MS = 3 * 60 * 60 * 1000;
const TAB_ID_KEY = 'la_colla_tab_id';
const SESSION_KEY = 'la_colla_session';
const HOST_SNAPSHOT_KEY = 'la_colla_host_snapshot';

export function getOrCreateTabId() {
  try {
    let id = sessionStorage.getItem(TAB_ID_KEY);
    if (!id) {
      id = `p_${Math.random().toString(36).slice(2, 8)}${Date.now().toString(36).slice(-3)}`;
      sessionStorage.setItem(TAB_ID_KEY, id);
    }
    return id;
  } catch {
    return null;
  }
}

export function saveStickySession(session) {
  try {
    const payload = JSON.stringify({ ...session, updatedAt: Date.now() });
    sessionStorage.setItem(SESSION_KEY, payload);
    localStorage.setItem(SESSION_KEY, payload);
  } catch {}
}

export function loadStickySession(roomCode = null) {
  const tryParse = (raw) => {
    if (!raw) return null;
    try {
      const s = JSON.parse(raw);
      if (!s || !s.roomCode || !s.role || !s.updatedAt) return null;
      if (Date.now() - Number(s.updatedAt) > SESSION_TTL_MS) return null;
      if (roomCode && String(s.roomCode).toUpperCase() !== String(roomCode).toUpperCase()) return null;
      return s;
    } catch {
      return null;
    }
  };
  try {
    return tryParse(sessionStorage.getItem(SESSION_KEY)) || tryParse(localStorage.getItem(SESSION_KEY));
  } catch {
    return null;
  }
}

export function saveHostSnapshot(hostState) {
  if (!hostState) return;
  try {
    const raw = JSON.stringify(hostState);
    sessionStorage.setItem(HOST_SNAPSHOT_KEY, raw);
    localStorage.setItem(HOST_SNAPSHOT_KEY, raw);
  } catch {}
}

export function loadHostSnapshot(roomCode) {
  const tryParse = (raw) => {
    if (!raw) return null;
    try {
      const st = JSON.parse(raw);
      if (!st || !st.roomCode) return null;
      if (roomCode && String(st.roomCode).toUpperCase() !== String(roomCode).toUpperCase()) return null;
      return st;
    } catch {
      return null;
    }
  };
  try {
    return tryParse(sessionStorage.getItem(HOST_SNAPSHOT_KEY)) || tryParse(localStorage.getItem(HOST_SNAPSHOT_KEY));
  } catch {
    return null;
  }
}

export function clearStickySession() {
  try {
    sessionStorage.removeItem(SESSION_KEY);
    sessionStorage.removeItem(HOST_SNAPSHOT_KEY);
    localStorage.removeItem(SESSION_KEY);
    localStorage.removeItem(HOST_SNAPSHOT_KEY);
  } catch {}
}

export function setStickyRoomHash(roomCode) {
  if (!roomCode) return;
  try {
    const nextHash = `#r=${encodeURIComponent(String(roomCode).toUpperCase())}`;
    if (window.location.hash !== nextHash) {
      history.replaceState(null, '', `${window.location.pathname}${window.location.search}${nextHash}`);
    }
  } catch {}
}

export function clearRoomHash() {
  try {
    if (window.location.hash) {
      history.replaceState(null, '', `${window.location.pathname}${window.location.search}`);
    }
  } catch {}
}
