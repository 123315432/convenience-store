import { formatGameTime } from '../engine/timeline'
import type { GameState } from '../engine/types'

export function renderHud(state: GameState): string {
  const sanity = state.variables.sanity
  const sanityStyle = `width: ${sanity}%`
  return `
    <header class="hud">
      <div class="hud-time">
        <span class="hud-label">时间</span>
        <strong>${formatGameTime(state.currentMinute)}</strong>
      </div>
      <div class="hud-sanity" aria-label="理智值 ${sanity}">
        <span class="hud-label">理智</span>
        <div class="sanity-track">
          <div class="sanity-fill" style="${sanityStyle}"></div>
        </div>
        <strong>${sanity}</strong>
      </div>
    </header>
  `
}
