type H5CommercialBreakOptions = {
  onPause?: () => void
  onResume?: () => void
}

type PokiSDK = {
  init?: () => Promise<void>
  gameLoadingFinished?: () => void
  gameplayStart?: () => void
  gameplayStop?: () => void
  commercialBreak?: () => Promise<void>
}

type GameDistributionSDK = {
  showAd?: (adType?: string) => Promise<void>
}

type GameDistributionEvent = {
  name?: string
}

declare global {
  interface Window {
    PokiSDK?: PokiSDK
    gdsdk?: GameDistributionSDK
    GD_OPTIONS?: {
      gameId: string
      onEvent?: (event: GameDistributionEvent) => void
    }
    Capacitor?: {
      isNativePlatform?: () => boolean
    }
  }
}

const SCRIPT_LOAD_TIMEOUT_MS = 2500
const POKI_INIT_TIMEOUT_MS = 3000
const GD_CALLBACK_TTL_MS = 30000

let initPromise: Promise<void> | null = null
let pokiReady = false
let gdReady = false
let loadingFinished = false
let desiredLoadingFinished = false
let desiredGameplay = false
let gameplayActive = false
let currentCommercialBreak: H5CommercialBreakOptions | null = null
let currentCommercialBreakTimer = 0
let currentCommercialBreakPaused = false

function safeCall(callback?: () => void): void {
  try {
    callback?.()
  } catch {
    // no-op facade: SDK callbacks must not affect regular H5/APK runtimes.
  }
}

function getGameDistributionGameId(): string {
  return String(import.meta.env.VITE_GAMEDISTRIBUTION_GAME_ID || '')
}

function shouldLoadPoki(): boolean {
  if (window.PokiSDK) return true
  if (isNativeApp()) return false

  const query = window.location.search.toLowerCase()
  const host = window.location.host.toLowerCase()
  const referrer = document.referrer.toLowerCase()
  return query.includes('poki') || host.includes('poki') || referrer.includes('poki')
}

function isNativeApp(): boolean {
  try {
    return window.Capacitor?.isNativePlatform?.() === true
  } catch {
    return false
  }
}

function loadScript(src: string): Promise<void> {
  const existing = document.querySelector<HTMLScriptElement>(`script[src="${src}"]`)
  if (existing) return Promise.resolve()

  return new Promise((resolve) => {
    const script = document.createElement('script')
    const timer = window.setTimeout(resolve, SCRIPT_LOAD_TIMEOUT_MS)
    script.src = src
    script.async = true
    script.onload = () => {
      window.clearTimeout(timer)
      resolve()
    }
    script.onerror = () => {
      window.clearTimeout(timer)
      resolve()
    }
    document.head.appendChild(script)
  })
}

function withTimeout(promise: Promise<void> | undefined, timeoutMs: number): Promise<void> {
  if (!promise) return Promise.resolve()
  return new Promise((resolve) => {
    const timer = window.setTimeout(resolve, timeoutMs)
    promise
      .then(() => {
        window.clearTimeout(timer)
        resolve()
      })
      .catch(() => {
        window.clearTimeout(timer)
        resolve()
      })
  })
}

async function initPoki(): Promise<void> {
  try {
    if (shouldLoadPoki() && !window.PokiSDK) {
      await loadScript('https://game-cdn.poki.com/scripts/v2/poki-sdk.js')
    }
    if (window.PokiSDK?.init) await withTimeout(window.PokiSDK.init(), POKI_INIT_TIMEOUT_MS)
    pokiReady = Boolean(window.PokiSDK)
    applyLoadingState()
    applyGameplayState()
  } catch {
    pokiReady = Boolean(window.PokiSDK)
  }
}

async function initGameDistribution(): Promise<void> {
  try {
    if (isNativeApp()) return
    if (window.gdsdk) {
      window.GD_OPTIONS = {
        gameId: String(window.GD_OPTIONS?.gameId || getGameDistributionGameId()),
        onEvent: handleGameDistributionEvent,
      }
      gdReady = true
      return
    }

    const gameId = getGameDistributionGameId()
    if (!gameId) return

    window.GD_OPTIONS = {
      gameId,
      onEvent: handleGameDistributionEvent,
    }
    await loadScript('https://html5.api.gamedistribution.com/main.min.js')
    gdReady = Boolean(window.gdsdk)
  } catch {
    gdReady = Boolean(window.gdsdk)
  }
}

function handleGameDistributionEvent(event: GameDistributionEvent): void {
  if (event.name === 'SDK_GAME_PAUSE') {
    currentCommercialBreakPaused = true
    safeCall(currentCommercialBreak?.onPause)
  }
  if (event.name === 'SDK_GAME_START') {
    currentCommercialBreakPaused = false
    safeCall(currentCommercialBreak?.onResume)
    clearCurrentCommercialBreak()
  }
}

export function initH5Platform(): Promise<void> {
  initPromise ??= Promise.all([initPoki(), initGameDistribution()]).then(() => undefined)
  return initPromise
}

function clearCurrentCommercialBreak(): void {
  window.clearTimeout(currentCommercialBreakTimer)
  currentCommercialBreakTimer = 0
  currentCommercialBreak = null
  currentCommercialBreakPaused = false
}

export function h5LoadingFinished(): void {
  desiredLoadingFinished = true
  applyLoadingState()
  applyGameplayState()
}

export function h5GameplayStart(): void {
  desiredGameplay = true
  applyGameplayState()
}

export function h5GameplayStop(): void {
  desiredGameplay = false
  applyGameplayState()
}

function applyLoadingState(): void {
  if (!desiredLoadingFinished || loadingFinished || !pokiReady) return
  loadingFinished = true
  try {
    window.PokiSDK?.gameLoadingFinished?.()
  } catch {
    // no-op
  }
}

function applyGameplayState(): void {
  if (!loadingFinished || desiredGameplay === gameplayActive) return
  gameplayActive = desiredGameplay
  try {
    if (desiredGameplay && pokiReady) window.PokiSDK?.gameplayStart?.()
    else if (pokiReady) window.PokiSDK?.gameplayStop?.()
  } catch {
    // no-op
  }
}

function finishCommercialBreakWithResume(): void {
  if (currentCommercialBreakPaused) safeCall(currentCommercialBreak?.onResume)
  clearCurrentCommercialBreak()
}

export async function h5CommercialBreak(options?: H5CommercialBreakOptions): Promise<void> {
  currentCommercialBreak = options ?? null
  currentCommercialBreakPaused = false
  try {
    if (pokiReady && window.PokiSDK?.commercialBreak) {
      safeCall(options?.onPause)
      await window.PokiSDK.commercialBreak()
      safeCall(options?.onResume)
      return
    }

    if (gdReady && window.gdsdk?.showAd) {
      currentCommercialBreakTimer = window.setTimeout(finishCommercialBreakWithResume, GD_CALLBACK_TTL_MS)
      await window.gdsdk.showAd('interstitial')
      if (currentCommercialBreak === (options ?? null)) {
        finishCommercialBreakWithResume()
      }
    }
  } catch {
    clearCurrentCommercialBreak()
    // no-op
  } finally {
    if (!gdReady || !window.gdsdk?.showAd) clearCurrentCommercialBreak()
  }
}
