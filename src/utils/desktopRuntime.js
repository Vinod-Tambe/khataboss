import appConfig from '../config/appConfig';

const DEFAULT_PORT = 9000;

export function isTauriDesktop() {
  if (typeof window === 'undefined') return false;
  return (
    window.__TAURI__ != null ||
    window.__TAURI_INTERNALS__ != null ||
    window.location.protocol === 'tauri:' ||
    window.location.hostname === 'tauri.localhost'
  );
}

function getTauriInvoke() {
  const tauri = window.__TAURI__;
  if (!tauri) return null;
  if (typeof tauri.core?.invoke === 'function') return tauri.core.invoke.bind(tauri.core);
  if (typeof tauri.invoke === 'function') return tauri.invoke.bind(tauri);
  return null;
}

export function getDesktopApiOrigin() {
  const port =
    typeof appConfig.desktopBackendPort === 'number'
      ? appConfig.desktopBackendPort
      : DEFAULT_PORT;
  return `http://127.0.0.1:${port}`;
}

export function getHealthUrl() {
  return `${getDesktopApiOrigin()}/health`;
}

async function pingHealthViaInvoke() {
  const invoke = getTauriInvoke();
  if (!invoke) return null;
  try {
    return Boolean(await invoke('ping_backend_health'));
  } catch (err) {
    console.warn('[desktop] ping_backend_health invoke failed:', err);
    return false;
  }
}

async function pingHealthViaFetch() {
  try {
    const res = await fetch(getHealthUrl(), { method: 'GET', cache: 'no-store' });
    if (!res.ok) {
      const body = await res.json().catch(() => ({}));
      return { ok: false, message: body.message || `Health HTTP ${res.status}` };
    }
    const body = await res.json().catch(() => ({}));
    if (body.status === true) return { ok: true };
    return { ok: false, message: body.message || 'Backend not ready' };
  } catch (err) {
    return { ok: false, message: err.message || 'Cannot reach local backend' };
  }
}

/**
 * Poll until backend health succeeds.
 * Tauri: Rust invoke first, then fetch (CSP allows localhost in tauri.conf).
 */
export async function waitForBackendHealth({
  timeoutMs = 120000,
  intervalMs = 500,
} = {}) {
  const deadline = Date.now() + timeoutMs;
  let lastError = 'Backend is starting…';

  while (Date.now() < deadline) {
    if (isTauriDesktop()) {
      const viaInvoke = await pingHealthViaInvoke();
      if (viaInvoke === true) return { ok: true };
      if (viaInvoke === false) {
        lastError = 'Backend or database not ready';
      } else {
        const viaFetch = await pingHealthViaFetch();
        if (viaFetch.ok) return { ok: true };
        lastError = viaFetch.message || lastError;
      }
    } else {
      const viaFetch = await pingHealthViaFetch();
      if (viaFetch.ok) return { ok: true };
      lastError = viaFetch.message || lastError;
    }

    await new Promise((r) => setTimeout(r, intervalMs));
  }

  return { ok: false, message: lastError };
}
