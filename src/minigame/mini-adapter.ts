export type MiniGameCanvas = {
  width: number
  height: number
  style?: Record<string, string>
  getContext: (kind: '2d') => CanvasRenderingContext2D
}

export type TouchPoint = {
  clientX: number
  clientY: number
}

export type TouchEventLike = {
  touches?: TouchPoint[]
  changedTouches?: TouchPoint[]
}

export type MiniGameStorage = {
  getStorageSync(key: string): unknown
  setStorageSync(key: string, value: string): void
  removeStorageSync(key: string): void
}

export type MiniGameApi = Partial<MiniGameStorage> & {
  createCanvas: () => MiniGameCanvas
  getSystemInfoSync?: () => { windowWidth?: number; windowHeight?: number; pixelRatio?: number }
  onTouchStart: (handler: (event: TouchEventLike) => void) => void
  onTouchEnd: (handler: (event: TouchEventLike) => void) => void
  onShow: (handler: () => void) => void
  onHide: (handler: () => void) => void
}

export type Button<Action extends string> = {
  action: Action
  x: number
  y: number
  w: number
  h: number
}

export type CanvasViewport = {
  canvas: MiniGameCanvas
  ctx: CanvasRenderingContext2D
  width: number
  height: number
  dpr: number
}

type RuntimeScope = typeof globalThis & {
  wx?: MiniGameApi
  tt?: MiniGameApi
  qq?: MiniGameApi
}

export function resolveMiniGameApi(): MiniGameApi {
  const runtime = globalThis as RuntimeScope
  const platformApi = runtime.wx ?? runtime.tt ?? runtime.qq ?? null
  if (!platformApi) {
    throw new Error('Missing mini-game platform API')
  }
  return platformApi
}

export function resolveMiniGameStorage(): MiniGameStorage | null {
  const runtime = globalThis as RuntimeScope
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

export function createCanvasViewport(platformApi: MiniGameApi): CanvasViewport {
  const canvas = platformApi.createCanvas()
  const ctx = canvas.getContext('2d')
  const systemInfo = platformApi.getSystemInfoSync ? platformApi.getSystemInfoSync() : { windowWidth: 390, windowHeight: 844, pixelRatio: 1 }
  const width = systemInfo.windowWidth || 390
  const height = systemInfo.windowHeight || 844
  const dpr = systemInfo.pixelRatio || 1

  canvas.width = Math.floor(width * dpr)
  canvas.height = Math.floor(height * dpr)
  canvas.style = canvas.style || {}
  canvas.style.width = `${width}px`
  canvas.style.height = `${height}px`
  ctx.scale(dpr, dpr)

  return { canvas, ctx, width, height, dpr }
}

export function readViewportSize(platformApi: MiniGameApi, viewport: CanvasViewport): Pick<CanvasViewport, 'width' | 'height'> {
  const systemInfo = platformApi.getSystemInfoSync ? platformApi.getSystemInfoSync() : null
  return {
    width: systemInfo?.windowWidth || viewport.width,
    height: systemInfo?.windowHeight || viewport.height,
  }
}

export function hitButton<Action extends string>(buttons: Button<Action>[], x: number, y: number): Button<Action> | undefined {
  return buttons.find((button) => x >= button.x && x <= button.x + button.w && y >= button.y && y <= button.y + button.h)
}

export function bindTouchButtons<Action extends string>(
  platformApi: MiniGameApi,
  actions: {
    currentButtons: () => Button<Action>[]
    setActiveAction: (action: Action | null) => void
    getActiveAction: () => Action | null
    redraw: () => void
    perform: (action: Action) => void
  },
): void {
  platformApi.onTouchStart((event) => {
    const touch = event.touches?.[0]
    if (!touch) return
    actions.setActiveAction(hitButton(actions.currentButtons(), touch.clientX, touch.clientY)?.action ?? null)
    actions.redraw()
  })

  platformApi.onTouchEnd((event) => {
    const touch = event.changedTouches?.[0]
    if (!touch) return
    const action = hitButton(actions.currentButtons(), touch.clientX, touch.clientY)?.action ?? null
    const selected = actions.getActiveAction()
    actions.setActiveAction(null)
    if (selected && selected === action) {
      actions.perform(selected)
    } else {
      actions.redraw()
    }
  })
}
