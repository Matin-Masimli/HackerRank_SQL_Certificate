/** localStorage helpers that never throw (private mode, blocked storage, quota). */
export function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key)
    return raw ? (JSON.parse(raw) as T) : fallback
  } catch {
    return fallback
  }
}

export function writeJson(key: string, value: unknown): boolean {
  try {
    localStorage.setItem(key, JSON.stringify(value))
    return true
  } catch {
    return false
  }
}

export function removeKey(key: string) {
  try {
    localStorage.removeItem(key)
  } catch {
    /* ignore */
  }
}

/** A tiny external store with optional persistence and cross-tab sync. */
export function createStore<T>(key: string, initial: T, migrate?: (raw: unknown) => T) {
  let state: T = migrate ? migrate(readJson<unknown>(key, initial)) : readJson<T>(key, initial)
  const listeners = new Set<() => void>()
  const emit = () => listeners.forEach((l) => l())
  if (typeof window !== 'undefined') {
    window.addEventListener('storage', (e) => {
      if (e.key !== key) return
      state = migrate ? migrate(readJson<unknown>(key, initial)) : readJson<T>(key, initial)
      emit()
    })
  }
  return {
    get: () => state,
    set(update: T | ((prev: T) => T)) {
      state = typeof update === 'function' ? (update as (p: T) => T)(state) : update
      writeJson(key, state)
      emit()
    },
    subscribe(fn: () => void) {
      listeners.add(fn)
      return () => listeners.delete(fn)
    },
  }
}
