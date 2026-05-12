import type { ScenarioConfig } from '../data/scenarios/index'
import type { Scenario } from '../engine/types'

const SCENARIO_ICONS: Record<Scenario, string> = {
  night1_store: '🏪',
  night2_hospital: '🏥',
  night3_funeral: '🕯️',
  night4_archive: '🗄️',
}

export function renderTitleScreen(
  scenarios: ScenarioConfig[],
  hasScenarioSave: (id: Scenario) => boolean,
  hasUnlockedFinal: boolean,
  savedScenario?: Scenario,
): string {
  const cards = scenarios.map((s) => {
    const hasSave = hasScenarioSave(s.id)
    const locked = s.id === 'night4_archive' && !hasUnlockedFinal
    const currentClass = savedScenario === s.id ? ' is-current' : ''
    const lockedClass = locked ? ' is-locked' : ''
    const saveTag = hasSave
      ? `<span class="scenario-save-tag">✓ 已探索</span>`
      : ''
    const continueBtn = hasSave && !locked
      ? `<button class="ghost-action scenario-btn" data-scenario="${s.id}" data-mode="continue">继续</button>`
      : ''
    const newButton = locked
      ? `<button class="primary-action scenario-btn" data-scenario="${s.id}" data-mode="new" disabled>完成任意一夜后解锁</button>`
      : `<button class="primary-action scenario-btn" data-scenario="${s.id}" data-mode="new">新游戏</button>`

    return `
      <article class="scenario-card${currentClass}${lockedClass}"${locked ? ' aria-disabled="true"' : ''}>
        <div class="scenario-icon">${SCENARIO_ICONS[s.id]}</div>
        <div class="scenario-info">
          <h2 class="scenario-title">${s.title}</h2>
          <p class="scenario-subtitle">${s.subtitle}</p>
          ${saveTag}
        </div>
        <div class="scenario-actions">
          ${newButton}
          ${continueBtn}
        </div>
      </article>
    `
  }).join('')

  return `
    <main class="title-screen">
      <header class="title-header">
        <h1 class="title-game-name">规则怪谈</h1>
        <p class="title-tagline">遵守规则，但是哪一套？</p>
      </header>
      <section class="scenario-list" aria-label="选择场景">
        ${cards}
      </section>
    </main>
  `
}

export function attachTitleScreen(
  root: ParentNode,
  handlers: { onSelectScenario: (id: Scenario, mode: 'new' | 'continue') => void },
): void {
  root.querySelectorAll<HTMLButtonElement>('[data-scenario]').forEach((button) => {
    button.addEventListener('click', () => {
      if (button.disabled) return
      const id = button.dataset.scenario as Scenario
      const mode = (button.dataset.mode ?? 'new') as 'new' | 'continue'
      handlers.onSelectScenario(id, mode)
    })
  })
}
