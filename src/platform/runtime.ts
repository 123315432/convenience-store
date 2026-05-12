type MiniGameStorage = {
  getStorageSync(key: string): unknown
  setStorageSync(key: string, value: string): void
  removeStorageSync(key: string): void
}

function miniGameStorage(): MiniGameStorage | null {
  const runtime = globalThis as typeof globalThis & {
    wx?: Partial<MiniGameStorage>
    tt?: Partial<MiniGameStorage>
    qq?: Partial<MiniGameStorage>
  }
  const candidates = [runtime.wx, runtime.tt, runtime.qq]

  for (const candidate of candidates) {
    if (
      typeof candidate?.getStorageSync === 'function' &&
      typeof candidate.setStorageSync === 'function' &&
      typeof candidate.removeStorageSync === 'function'
    ) {
      return candidate as MiniGameStorage
    }
  }

  return null
}

function browserStorage(): Storage | null {
  try {
    return globalThis.localStorage ?? null
  } catch {
    return null
  }
}

export function getRuntimeStorageItem(key: string): string | null {
  const miniStorage = miniGameStorage()
  if (miniStorage) {
    try {
      const value = miniStorage.getStorageSync(key)
      if (typeof value === 'string') return value
      if (value === undefined || value === null || value === '') return null
      return String(value)
    } catch {
      // Fall through to browser storage.
    }
  }

  try {
    return browserStorage()?.getItem(key) ?? null
  } catch {
    return null
  }
}

export function setRuntimeStorageItem(key: string, value: string): void {
  const miniStorage = miniGameStorage()
  if (miniStorage) {
    try {
      miniStorage.setStorageSync(key, value)
      return
    } catch {
      // Fall through to browser storage.
    }
  }

  try {
    browserStorage()?.setItem(key, value)
  } catch {
    // Browser storage may be blocked; callers keep their own fallback state.
  }
}

export function removeRuntimeStorageItem(key: string): void {
  const miniStorage = miniGameStorage()
  if (miniStorage) {
    try {
      miniStorage.removeStorageSync(key)
      return
    } catch {
      // Fall through to browser storage.
    }
  }

  try {
    browserStorage()?.removeItem(key)
  } catch {
    // Browser storage may be blocked.
  }
}
