import { resolveMiniGameStorage } from './mini-adapter'

export function getRuntimeStorageItem(key: string): string | null {
  try {
    const value = resolveMiniGameStorage()?.getStorageSync(key)
    if (typeof value === 'string') return value
    if (value === undefined || value === null || value === '') return null
    return String(value)
  } catch {
    return null
  }
}

export function setRuntimeStorageItem(key: string, value: string): void {
  resolveMiniGameStorage()?.setStorageSync(key, value)
}

export function removeRuntimeStorageItem(key: string): void {
  try {
    resolveMiniGameStorage()?.removeStorageSync(key)
  } catch {
    // ignore storage failures in devtools
  }
}
