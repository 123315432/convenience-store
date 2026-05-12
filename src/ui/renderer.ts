import { getVisibleChoices } from '../engine/conditions'
import { formatGameTime } from '../engine/timeline'
import type { EndingContent, EndingType, EventMap, GameState, RuleAnnotation, RuleAnnotations } from '../engine/types'
import type { ScenarioConfig } from '../data/scenarios/index'
import type { RuleRow } from '../data/rules'
import { renderHud } from './hud'
import { PHASE_LABELS, STRINGS } from './strings'

export type { RuleAnnotation } from '../engine/types'

type AnnotatedGameState = GameState & {
  ruleAnnotations?: RuleAnnotations
}

export interface RenderGameOptions {
  showRuleAudit?: boolean
}

export interface GameRendererHandlers {
  onChoice: (index: number) => void
  onRestart: () => void
  onTitle: () => void
  onAnnotateRule?: (ruleId: number, annotation: RuleAnnotation) => void
}

const RULE_ANNOTATION_LABELS: Record<RuleAnnotation, string> = {
  trusted: '可信',
  dangerous: '危险',
  outdated: '过期',
  system: '系统诱导',
}

const RULE_ANNOTATION_TOOLTIPS: Record<RuleAnnotation, string> = {
  trusted: '我认为这条规则可信',
  dangerous: '违反它有危险',
  outdated: '这条规则已过时或被覆盖',
  system: '系统诱导/陷阱规则',
}

const RULE_ANNOTATION_OPTIONS: RuleAnnotation[] = ['trusted', 'dangerous', 'outdated', 'system']

const WITNESSED_CONFLICT_FLAGS: Record<number, string> = {
  1: 'back_door_conflict_witnessed',
  2: 'date_conflict_witnessed',
  3: 'red_customer_conflict_witnessed',
  5: 'storage_conflict_witnessed',
}

const FLAG_DISPLAY_MAP: Record<string, string> = {
  handwritten_rules: '获得了手写便签',
  li_warning: '听过李姐的警告',
  storage_conflict_witnessed: '目睹了储藏室规则冲突',
  date_conflict_witnessed: '遭遇了日期规则矛盾',
  red_customer_conflict_witnessed: '遇到了红衣顾客争议',
  back_door_conflict_witnessed: '面对了后门规则冲突',
  loop_marker: '[感觉这一切似乎发生过]',
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;')
}

function getFlagDisplayLabel(flag: string, state: GameState): string | null {
  if (flag === 'truth_puzzle_complete') {
    return state.variables.awareness > 80 ? '拼出了便利店真相' : '[线索]???'
  }

  return FLAG_DISPLAY_MAP[flag] ?? null
}

const ENDING_RULE_BIASES: Record<EndingType, string[]> = {
  truth: ['先保存证据，再相信任何解释。', '真相越完整，越要留下副本。', '看见系统改字时，按原字行动。'],
  survive: ['活到天亮优先于弄清一切。', '不知道该信谁时，先退回收银台。', '能不回应的声音，都不要回应。'],
  corporate: ['公司要求签字时，先看空白处。', '流程正确不等于规则可信。', '异常被盖章后仍然是异常。'],
  insider: ['内部人给的门禁，也可能只开向笼子。', '知道暗号的人未必站在你这边。', '把每次特批当成诱饵记录。'],
  madness: ['字开始爬动时，不要补完它。', '镜面里的规则只能反着读。', '笑声变近时，停止做选择。'],
  death: ['尸体旁边的新规则不要捡。', '最后一次违规通常很安静。', '看到自己的工牌时，别再交班。'],
  redemption: ['救人前先确认对方还有影子。', '善意可以递出去，名字不可以。', '补救失败的夜班，也要留下路标。'],
  loop: ['重复出现的选择，先换一个顺序。', '熟悉感不是安全，是警报。', '每次重来都要带走一个新线索。'],
  inherit: [],
  expose: ['公开前先复制给不会消失的人。', '档案编号比口供更难被吞掉。', '曝光不是终点，是下一班的灯。'],
  escape: ['离开前确认门外不是店内倒影。', '逃跑路线只记能回头的那条。', '自由如果要求沉默，就还没真正到手。'],
}

function createInheritRules(state: AnnotatedGameState): string[] {
  return [
    state.flags.has('handwritten_rules') ? '把手写便签留在收银台最显眼的位置。' : '先写下第一张便签，再把班交出去。',
    state.variables.awareness >= 70 ? '把你看懂的真相讲完整，不要只讲能活命的部分。' : '没看懂的地方也要标出来，别让下一人误判。',
    state.variables.trust >= 55 ? '可信的人名要写清楚，可信的时段也要写清楚。' : '没有确认可信的人，就只传规则，不传承诺。',
    state.variables.kindness >= 55 ? '能救下的人，要写进规则背面。' : '救不了的人，也要写下他在哪里消失。',
    state.variables.danger >= 60 ? '危险规则用红笔，系统诱导用黑框。' : '平静时补齐编号，别等灯灭再整理。',
    state.variables.sanity < 40 ? '手抖时只抄原句，别凭记忆改字。' : '清醒时补上原因，给下一班一个判断起点。',
    state.flags.has('truth_puzzle_complete') ? '真相拼完后，把缺口也留下。' : '真相未拼完前，先留下可验证的碎片。',
    '交班不是结束，是把活下来的方法完整传下去。',
  ]
}

function createPersonalRules(state: AnnotatedGameState): string[] {
  if (state.ending === 'inherit') return createInheritRules(state)

  const ending = state.ending ?? 'survive'
  const endingRules = ENDING_RULE_BIASES[ending] ?? ENDING_RULE_BIASES.survive

  return [
    ...endingRules,
    state.variables.awareness >= 70 ? '看懂太多时，先验证来源，再信结论。' : '没看懂的异常，先记位置和时间。',
    state.variables.sanity < 35 ? '脑子乱时少判断，多数货架和灯。' : '清醒时把疑点写在同一张纸上。',
    state.variables.danger >= 65 ? '危险升高时，不要用勇敢抵账。' : '危险没露面时，也别替它开门。',
    state.variables.trust >= state.variables.kindness ? '可以信人，但要记住他让你做过什么。' : '可以心软，但不要把名字交出去。',
    state.flags.has('truth_puzzle_complete')
      ? '拼好的真相要复制一份，别只留原件。'
      : state.flags.has('li_warning')
        ? '李姐提醒过的事，按提醒做。'
        : '没人提醒时，先相信亲手写下的证据。',
  ].slice(0, 8)
}

function renderEndingRules(state: AnnotatedGameState): string {
  const ruleItems = createPersonalRules(state)
    .map((rule) => `<li>${escapeHtml(rule)}</li>`)
    .join('')

  return `
    <section class="ending-rules-card">
      <p class="event-kicker">我的手写规则</p>
      <h2>夜班留档</h2>
      <ol class="ending-rule-list">${ruleItems}</ol>
    </section>
  `
}

function renderRulesPanel(state: AnnotatedGameState, rules: RuleRow[]): string {
  const hasHandwrittenRules = state.hasHandwrittenRules || state.flags.has('handwritten_rules')
  const annotations = state.ruleAnnotations?.[state.scenario]
  const rows = rules.map(
    (rule) => {
      const witnessedFlag = WITNESSED_CONFLICT_FLAGS[rule.id]
      const conflictClass = witnessedFlag && state.flags.has(witnessedFlag) ? ' rule-witnessed-conflict' : ''
      const selectedAnnotation = annotations?.[rule.id]
      const annotationClass = selectedAnnotation ? ` rule-annotation-${selectedAnnotation}` : ''
      const handwritten = hasHandwrittenRules ? rule.handwritten : '???'
      const annotationButtons = RULE_ANNOTATION_OPTIONS.map((annotation) => {
        const selected = selectedAnnotation === annotation

        return `
          <button
            type="button"
            class="rule-audit-button rule-audit-${annotation}${selected ? ' is-selected' : ''}"
            data-rule-id="${rule.id}"
            data-rule-annotation="${annotation}"
            data-tooltip="${RULE_ANNOTATION_TOOLTIPS[annotation]}"
            aria-pressed="${selected}"
          >${RULE_ANNOTATION_LABELS[annotation]}</button>
        `
      }).join('')

      return `
      <tr class="rule-row${conflictClass}${annotationClass}">
        <td>${rule.id}</td>
        <td>${escapeHtml(rule.company)}</td>
        <td>${escapeHtml(handwritten)}</td>
        <td><div class="rule-audit-group" aria-label="规则 ${rule.id} 标注">${annotationButtons}</div></td>
      </tr>
    `
    },
  ).join('')

  return `
    <section class="drawer-panel" data-panel="rules">
      <div class="drawer-header">
        <h2>规则对照</h2>
        <button type="button" data-close-panel>关闭</button>
      </div>
      <table class="rules-table">
        <thead>
          <tr><th>#</th><th>员工手册</th><th>手写便签</th><th>规则审计</th></tr>
        </thead>
        <tbody>${rows}</tbody>
      </table>
    </section>
  `
}

function renderUnknownEvent(state: GameState): string {
  return `
    <main class="game-shell ending-shell">
      ${renderHud(state)}
      <section class="ending-card">
        <p class="event-kicker">事件错误</p>
        <h1>找不到事件</h1>
        <p>当前事件 ${escapeHtml(state.currentEventId)} 不存在，可能是旧存档或内容配置已变更。</p>
        <div class="ending-actions">
          <button class="primary-action" data-game-action="restart">${STRINGS.restart}</button>
        </div>
      </section>
    </main>
  `
}

function renderInfoPanel(state: GameState, events: EventMap): string {
  const flags = Array.from(state.flags)
    .map((flag) => getFlagDisplayLabel(flag, state))
    .filter((label): label is string => label !== null)
  const flagItems = flags.length
    ? flags.map((flag) => `<li>${escapeHtml(flag)}</li>`).join('')
    : '<li>尚未发现线索</li>'
  const historyItems = state.history.length
    ? state.history
        .map((entry) => {
          const eventTitle = events[entry.eventId]?.title ?? entry.eventId
          return `<li>${formatGameTime(entry.timestamp)} / ${escapeHtml(eventTitle)} / 选项 ${entry.choiceIndex + 1}</li>`
        })
        .join('')
    : '<li>夜班刚开始</li>'

  return `
    <section class="drawer-panel" data-panel="info">
      <div class="drawer-header">
        <h2>已知信息</h2>
        <button type="button" data-close-panel>关闭</button>
      </div>
      <h3>事件标记</h3>
      <ul class="info-list">${flagItems}</ul>
      <h3>选择轨迹</h3>
      <ul class="info-list">${historyItems}</ul>
    </section>
  `
}

function renderEnding(state: AnnotatedGameState, endings: Record<EndingType, EndingContent>): string {
  const ending = endings[state.ending ?? 'survive'] as EndingContent
  const body = ending.body.map((paragraph) => `<p>${escapeHtml(paragraph)}</p>`).join('')

  return `
    <main class="game-shell ending-shell">
      ${renderHud(state)}
      <div class="ending-layout">
        <section class="ending-card">
          <p class="event-kicker">结局</p>
          <h1>${escapeHtml(ending.title)}</h1>
          ${body}
          <div class="ending-actions">
            <button class="primary-action" data-game-action="restart">${STRINGS.restart}</button>
            <button class="ghost-action" data-game-action="title">${STRINGS.titleBack}</button>
          </div>
        </section>
        ${renderEndingRules(state)}
      </div>
    </main>
  `
}

export function renderGame(state: AnnotatedGameState, scenario: ScenarioConfig, _options: RenderGameOptions = {}): string {
  if (state.ending) return renderEnding(state, scenario.endings)

  const event = scenario.events[state.currentEventId]
  if (!event) return renderUnknownEvent(state)

  const description = event.description.join('\n\n')
  const choices = getVisibleChoices(event.choices, state)
    .map(
      (choice, index) => `
        <button class="choice-button" type="button" data-choice-index="${index}">
          <span>${String.fromCharCode(65 + index)})</span>
          ${escapeHtml(choice.text)}
        </button>
      `,
    )
    .join('')

  const narration = state.lastNarration
    ? `<p class="transition-note">${escapeHtml(state.lastNarration)}</p>`
    : ''
  const rules = scenario.getRules?.() ?? scenario.resolveRules?.() ?? scenario.rules

  return `
    <main class="game-shell">
      ${renderHud(state)}
      <section class="scene-frame">
        <div class="scene-visual">
          <img src="${event.image ?? 'images/store-interior-warm.png'}" alt="" />
          <div class="camera-tag">CAM 03 / POS</div>
        </div>
        <article class="story-panel">
          <p class="event-kicker">${formatGameTime(state.currentMinute)} / ${PHASE_LABELS[state.phase]}</p>
          <h1>${escapeHtml(event.title)}</h1>
          ${narration}
          <div class="story-text" data-typewriter="${escapeHtml(description)}"></div>
        </article>
      </section>
      <section class="choice-panel" aria-label="选项">
        ${choices}
      </section>
      <nav class="bottom-bar" aria-label="快捷入口">
        <button type="button" data-open-panel="rules">📋 ${STRINGS.rules}</button>
        <button type="button" data-open-panel="info">📝 ${STRINGS.info}</button>
        <button type="button" data-game-action="restart">↻ ${STRINGS.restart}</button>
      </nav>
      <div class="drawer" data-drawer>
        ${renderRulesPanel(state, rules.company)}
        ${renderInfoPanel(state, scenario.events)}
      </div>
    </main>
  `
}

export function attachGameRenderer(
  root: ParentNode,
  handlers: GameRendererHandlers,
): void {
  const shell = root.querySelector<HTMLElement>('.game-shell')

  root.querySelectorAll<HTMLButtonElement>('[data-choice-index]').forEach((button) => {
    button.addEventListener('click', () => handlers.onChoice(Number(button.dataset.choiceIndex)))
  })

  root.querySelectorAll<HTMLButtonElement>('[data-game-action]').forEach((button) => {
    button.addEventListener('click', () => {
      if (button.dataset.gameAction === 'title') handlers.onTitle()
      else handlers.onRestart()
    })
  })

  root.querySelectorAll<HTMLButtonElement>('[data-rule-annotation]').forEach((button) => {
    button.addEventListener('click', (event) => {
      event.stopPropagation()
      button.classList.remove('is-selected')
      void button.offsetWidth
      button.classList.add('is-selected')
      handlers.onAnnotateRule?.(Number(button.dataset.ruleId), button.dataset.ruleAnnotation as RuleAnnotation)
    })
  })

  root.querySelectorAll<HTMLButtonElement>('[data-open-panel]').forEach((button) => {
    button.addEventListener('click', () => {
      shell?.setAttribute('data-active-panel', button.dataset.openPanel ?? '')
    })
  })

  root.querySelectorAll<HTMLButtonElement>('[data-close-panel]').forEach((button) => {
    button.addEventListener('click', () => {
      shell?.removeAttribute('data-active-panel')
    })
  })

  root.querySelector<HTMLElement>('[data-drawer]')?.addEventListener('click', () => {
    shell?.removeAttribute('data-active-panel')
  })

  root.querySelectorAll<HTMLElement>('.drawer-panel').forEach((panel) => {
    panel.addEventListener('click', (event) => event.stopPropagation())
  })
}
