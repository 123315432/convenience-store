export function runTypewriter(root: ParentNode, speed = 16): number {
  const target = root.querySelector<HTMLElement>('[data-typewriter]')
  if (!target) return 0

  const fullText = target.dataset.typewriter ?? ''
  target.textContent = ''
  let index = 0

  const timer = window.setInterval(() => {
    target.textContent = fullText.slice(0, index)
    index += 1
    if (index > fullText.length) window.clearInterval(timer)
  }, speed)

  return timer
}

export function revealChoices(root: ParentNode): void {
  root.querySelectorAll<HTMLElement>('.choice-button').forEach((button, index) => {
    button.style.animationDelay = `${120 + index * 70}ms`
    button.classList.add('choice-button-ready')
  })
}

let textJitterTimer = 0
let blackFrameTimer = 0

function ensureVignette(): HTMLElement {
  const existing = document.querySelector<HTMLElement>('.sanity-vignette')
  if (existing) return existing

  const vignette = document.createElement('div')
  vignette.className = 'sanity-vignette'
  document.body.appendChild(vignette)
  return vignette
}

function triggerTextJitter(): void {
  const target = document.querySelector<HTMLElement>('.story-panel')
  if (!target) return

  target.classList.remove('sanity-text-jitter')
  void target.offsetWidth
  target.classList.add('sanity-text-jitter')
  window.setTimeout(() => target.classList.remove('sanity-text-jitter'), 220)
}

function triggerBlackFrame(): void {
  const frame = document.createElement('div')
  frame.className = 'sanity-blackout'
  document.body.appendChild(frame)
  window.setTimeout(() => frame.remove(), 50)
}

function clearTextJitterLoop(): void {
  if (textJitterTimer) window.clearInterval(textJitterTimer)
  textJitterTimer = 0
}

function clearBlackFrameLoop(): void {
  if (blackFrameTimer) window.clearTimeout(blackFrameTimer)
  blackFrameTimer = 0
}

function startTextJitterLoop(): void {
  if (textJitterTimer) return
  textJitterTimer = window.setInterval(triggerTextJitter, 30_000)
}

function startBlackFrameLoop(): void {
  if (blackFrameTimer) return

  blackFrameTimer = window.setTimeout(() => {
    blackFrameTimer = 0
    triggerBlackFrame()
    startBlackFrameLoop()
  }, 9_000 + Math.random() * 2_000)
}

function corruptText(value: string): string {
  return value
    .split(/(\s+)/)
    .map((part) => {
      if (!part.trim() || Math.random() >= 0.05) return part
      return '▓'.repeat(Math.max(2, Math.min(6, part.length)))
    })
    .join('')
}

function maybeCorruptNarration(): void {
  const target = document.querySelector<HTMLElement>('.story-text[data-typewriter]')
  if (!target?.dataset.typewriter) return
  target.dataset.typewriter = corruptText(target.dataset.typewriter)
}

function maybeReverseTitle(): void {
  if (Math.random() >= 0.28) return

  const title = document.querySelector<HTMLElement>('.story-panel h1')
  if (!title?.textContent) return
  title.textContent = Array.from(title.textContent).reverse().join('')
}

export function applySanityEffects(sanity: number): void {
  ensureVignette()
  document.body.style.setProperty('--vignette-color', '197, 79, 79')

  if (sanity >= 60) {
    document.body.style.setProperty('--vignette-opacity', '0')
    clearTextJitterLoop()
    clearBlackFrameLoop()
    return
  }

  if (sanity >= 40) {
    document.body.style.setProperty('--vignette-opacity', '0.15')
    clearTextJitterLoop()
    clearBlackFrameLoop()
    return
  }

  if (sanity >= 20) {
    document.body.style.setProperty('--vignette-opacity', '0.3')
    startTextJitterLoop()
    clearBlackFrameLoop()
    return
  }

  document.body.style.setProperty('--vignette-opacity', '0.5')
  startTextJitterLoop()
  startBlackFrameLoop()
  maybeCorruptNarration()
  maybeReverseTitle()
}
