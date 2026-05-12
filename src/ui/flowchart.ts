import type { ScenarioConfig } from '../data/scenarios/index'
import { getVisibleChoices } from '../engine/conditions'
import { reduceGame } from '../engine/reducer'
import { createInitialState } from '../engine/state'
import type { Choice, EventMap, GameEvent, GameState, HistoryEntry, Phase } from '../engine/types'
import { PHASE_LABELS } from './strings'

interface FlowStep {
  entry: HistoryEntry
  event: GameEvent
  visibleChoices: Choice[]
  selectedChoice: Choice | undefined
}

interface FlowNode {
  eventId: string
  title: string
  choiceText: string | null
  locked: boolean
  obscured: boolean
  children: FlowNode[]
}

interface FlowchartPollution {
  enabled: boolean
  lockedIndex: number
}

function shouldPolluteFlowchart(state: GameState): boolean {
  return state.scenario === 'night4_archive' || state.variables.awareness >= 70
}

function getResolvedEvent(choice: Choice, fallbackEventId: string, events: EventMap): GameEvent | undefined {
  if (choice.nextEvent.startsWith('ending_')) return undefined

  const directEvent = events[choice.nextEvent]
  if (directEvent) return directEvent

  const fallbackEvent = events[fallbackEventId]
  if (!fallbackEvent?.autoNext) return fallbackEvent

  return events[fallbackEvent.autoNext] ?? fallbackEvent
}

function getHiddenBranchTitle(choice: Choice, fallbackEventId: string, events: EventMap): string {
  if (choice.nextEvent.startsWith('ending_')) return '结局'
  return getResolvedEvent(choice, fallbackEventId, events)?.title ?? choice.nextEvent
}

function getTargetPhase(state: GameState, events: EventMap): Phase {
  for (let index = state.history.length - 1; index >= 0; index -= 1) {
    const event = events[state.history[index].eventId]
    if (event) return event.phase
  }

  return state.phase
}

function collectFlowSteps(state: GameState, scenario: ScenarioConfig, targetPhase: Phase): FlowStep[] {
  const events = scenario.events
  let replayState = createInitialState(state.playthrough, state.scenario, scenario.startEventId)
  const steps: FlowStep[] = []

  for (const entry of state.history) {
    const event = events[entry.eventId]
    if (!event) continue

    const visibleChoices = getVisibleChoices(event.choices, replayState)
    const selectedChoice = visibleChoices[entry.choiceIndex] ?? event.choices[entry.choiceIndex]

    if (event.phase === targetPhase) {
      steps.push({
        entry,
        event,
        visibleChoices,
        selectedChoice,
      })
    }

    replayState = reduceGame(replayState, { type: 'choose', eventId: entry.eventId, choiceIndex: entry.choiceIndex }, scenario)
  }

  return steps
}

function createLockedNode(choice: Choice, eventId: string, events: EventMap, revealTitle: boolean): FlowNode {
  return {
    eventId: choice.nextEvent,
    title: revealTitle ? getHiddenBranchTitle(choice, eventId, events) : '🔒 ???',
    choiceText: null,
    locked: true,
    obscured: !revealTitle,
    children: [],
  }
}

function buildFlowTree(steps: FlowStep[], events: EventMap, revealLockedTitles: boolean): FlowNode | null {
  let nextVisitedNode: FlowNode | null = null

  for (let index = steps.length - 1; index >= 0; index -= 1) {
    const step = steps[index]
    const selectedChoice = step.selectedChoice
    const node: FlowNode = {
      eventId: step.entry.eventId,
      title: step.event.title,
      choiceText: selectedChoice?.text ?? `选项 ${step.entry.choiceIndex + 1}`,
      locked: false,
      obscured: false,
      children: [],
    }

    for (const choice of step.visibleChoices) {
      if (choice === selectedChoice) {
        if (nextVisitedNode) node.children.push(nextVisitedNode)
      } else {
        node.children.push(createLockedNode(choice, step.entry.eventId, events, revealLockedTitles))
      }
    }

    if (step.visibleChoices.length === 0 && nextVisitedNode) node.children.push(nextVisitedNode)
    nextVisitedNode = node
  }

  return nextVisitedNode
}

function createElement<K extends keyof HTMLElementTagNameMap>(
  tagName: K,
  className?: string,
  text?: string,
): HTMLElementTagNameMap[K] {
  const element = document.createElement(tagName)
  if (className) element.className = className
  if (text !== undefined) element.textContent = text
  return element
}

function renderFlowNode(node: FlowNode, animatedNodes: HTMLElement[], pollution: FlowchartPollution): HTMLElement {
  const pollutedLockedTitle = pollution.enabled && node.locked && pollution.lockedIndex % 2 === 0
  if (node.locked) pollution.lockedIndex += 1

  const entry = createElement('div', 'flowchart-entry')
  const card = createElement(
    'article',
    `flowchart-node${node.locked ? ' is-locked' : ''}${node.obscured ? ' is-obscured' : ''}${
      pollutedLockedTitle ? ' is-polluted' : ''
    }`,
  )
  const title = createElement('div', 'flowchart-node-title', pollutedLockedTitle ? '本分支无异常' : node.title)

  card.dataset.eventId = node.eventId
  card.appendChild(title)

  if (node.choiceText) {
    card.appendChild(createElement('div', 'flowchart-choice', `选择：${node.choiceText}`))
  }

  entry.appendChild(card)
  animatedNodes.push(card)

  if (node.children.length > 0) {
    const children = createElement('div', 'flowchart-children')

    for (const child of node.children) {
      const branch = createElement('div', 'flowchart-branch')
      branch.appendChild(createElement('div', 'flowchart-line'))
      branch.appendChild(renderFlowNode(child, animatedNodes, pollution))
      children.appendChild(branch)
    }

    entry.appendChild(children)
  }

  return entry
}

export function showPhaseFlowchart(state: GameState, scenario: ScenarioConfig, onClose: () => void): void {
  document.querySelector<HTMLElement>('.flowchart-overlay')?.remove()

  const events = scenario.events
  const targetPhase = getTargetPhase(state, events)
  const steps = collectFlowSteps(state, scenario, targetPhase)
  const rootNode = buildFlowTree(steps, events, state.playthrough > 1)
  const polluted = shouldPolluteFlowchart(state)
  const pollution: FlowchartPollution = { enabled: polluted, lockedIndex: 0 }
  const animatedNodes: HTMLElement[] = []
  const timers: number[] = []

  const overlay = createElement('div', `flowchart-overlay${polluted ? ' is-polluted' : ''}`)
  overlay.setAttribute('role', 'dialog')
  overlay.setAttribute('aria-modal', 'true')

  const panel = createElement('section', `flowchart-panel${polluted ? ' is-polluted' : ''}`)
  const header = createElement('header', 'flowchart-header')
  header.appendChild(createElement('h2', undefined, polluted ? '公司归档：路径记录' : '路径记录'))
  header.appendChild(createElement('p', 'flowchart-phase', polluted ? `审计分区 / ${PHASE_LABELS[targetPhase]}` : PHASE_LABELS[targetPhase]))

  const scroll = createElement('div', 'flowchart-scroll')
  const tree = createElement('div', 'flowchart-tree')

  if (rootNode) {
    tree.appendChild(renderFlowNode(rootNode, animatedNodes, pollution))
  } else {
    tree.appendChild(createElement('div', 'flowchart-empty', polluted ? '公司归档：本段无异常记录' : '这一段没有留下选择记录'))
  }

  scroll.appendChild(tree)

  const actions = createElement('div', 'flowchart-actions')
  const continueButton = createElement('button', 'flowchart-continue', '继续')
  continueButton.type = 'button'
  continueButton.addEventListener('click', () => {
    for (const timer of timers) window.clearTimeout(timer)
    overlay.remove()
    onClose()
  })
  actions.appendChild(continueButton)

  panel.appendChild(header)
  panel.appendChild(scroll)
  panel.appendChild(actions)
  overlay.appendChild(panel)
  document.body.appendChild(overlay)

  animatedNodes.forEach((node, index) => {
    timers.push(
      window.setTimeout(() => {
        node.classList.add('is-visible')
      }, index * 200),
    )
  })
}
