import './style.css'
import { playChoice, playClick, playEnding, playSfx, stopAllBgm, switchBgmSrc } from './audio/sfx'
import { SCENARIOS } from './data/scenarios/index'
import type { ImplementedScenario, ScenarioConfig } from './data/scenarios/index'
import { reduceGame } from './engine/reducer'
import { createInitialState } from './engine/state'
import type { GameState, Scenario } from './engine/types'
import { applySanityEffects, revealChoices, runTypewriter } from './ui/effects'
import { showPhaseFlowchart } from './ui/flowchart'
import { attachGameRenderer, renderGame } from './ui/renderer'
import { attachTitleScreen, renderTitleScreen } from './ui/title-screen'
import { h5CommercialBreak, h5GameplayStart, h5GameplayStop, h5LoadingFinished, initH5Platform } from './platform/h5-platform'
import { getRuntimeStorageItem, setRuntimeStorageItem } from './platform/runtime'
import { hasCompletedAnyScenario, recordScenarioEnd } from './utils/cross-scenario'
import { clearGameState, hasSavedGame, loadGameState, saveGameState } from './utils/storage'

const app = document.querySelector<HTMLDivElement>('#app')
const PLAYTHROUGH_STORAGE_KEY = 'convenience-store.playthrough.v1'

if (!app) throw new Error('Missing #app root')
const appRoot = app

function loadPlaythrough(): number {
  return Number(getRuntimeStorageItem(PLAYTHROUGH_STORAGE_KEY)) || 1
}

function savePlaythrough(value: number): void {
  setRuntimeStorageItem(PLAYTHROUGH_STORAGE_KEY, String(value))
}

function isImplementedScenario(_id: Scenario): _id is ImplementedScenario {
  return true
}

const scenarioList: ScenarioConfig[] = Object.values(SCENARIOS)
let playthrough = loadPlaythrough()
let currentScenario: ScenarioConfig = SCENARIOS.night1_store
let state: GameState = loadGameState(currentScenario.id) ?? createInitialState(playthrough, currentScenario.id, currentScenario.startEventId)
let screen: 'title' | 'game' = 'title'
let typewriterTimer = 0

function clearTypewriter(): void {
  if (typewriterTimer) window.clearInterval(typewriterTimer)
  typewriterTimer = 0
}

function renderTitle(): void {
  clearTypewriter()
  applySanityEffects(100)
  stopAllBgm()
  if (screen === 'game') h5GameplayStop()
  screen = 'title'
  appRoot.innerHTML = renderTitleScreen(scenarioList, (id) => hasSavedGame(id), hasCompletedAnyScenario(), currentScenario.id)
  attachTitleScreen(appRoot, {
    async onSelectScenario(id, mode) {
      if (id === 'night4_archive' && !hasCompletedAnyScenario()) return
      if (!isImplementedScenario(id)) return
      currentScenario = SCENARIOS[id]
      playClick()

      if (mode === 'continue') {
        state = loadGameState(id) ?? createInitialState(playthrough, id, currentScenario.startEventId)
        playthrough = state.playthrough
        savePlaythrough(playthrough)
      } else {
        await h5CommercialBreak({ onPause: () => stopAllBgm(), onResume: () => {} })
        clearGameState(id)
        playthrough = 1
        savePlaythrough(playthrough)
        state = createInitialState(playthrough, id, currentScenario.startEventId)
        saveGameState(state)
      }

      renderPlay()
    },
  })
  h5LoadingFinished()
}

function renderPlay(activePanel?: 'rules' | 'info'): void {
  clearTypewriter()
  if (screen === 'title') h5GameplayStart()
  screen = 'game'
  appRoot.innerHTML = renderGame(state, currentScenario)
  attachGameRenderer(appRoot, {
    onChoice(index) {
      const previousEnding = state.ending
      const previousPhase = state.phase
      state = reduceGame(state, { type: 'choose', eventId: state.currentEventId, choiceIndex: index }, currentScenario)
      saveGameState(state)
      const newEvent = currentScenario.events[state.currentEventId]
      if (newEvent?.soundEffect) playSfx(newEvent.soundEffect)
      if (newEvent?.bgmChange) switchBgmSrc(newEvent.bgmChange)
      if (!previousEnding && state.ending) {
        recordScenarioEnd(currentScenario.id, state.ending, state.variables.awareness, Array.from(state.flags))
        playEnding()
        h5GameplayStop()
      } else {
        playChoice()
      }
      if (!state.ending && state.phase !== previousPhase) showPhaseFlowchart(state, currentScenario, renderPlay)
      else renderPlay()
    },
    async onRestart() {
      await h5CommercialBreak({ onPause: () => stopAllBgm(), onResume: () => {} })
      playthrough = state.ending ? state.playthrough + 1 : state.playthrough
      savePlaythrough(playthrough)
      clearGameState(currentScenario.id)
      state = createInitialState(playthrough, currentScenario.id, currentScenario.startEventId)
      saveGameState(state)
      playClick()
      renderPlay()
    },
    onTitle() {
      renderTitle()
    },
    onAnnotateRule(ruleId, annotation) {
      state = reduceGame(state, { type: 'annotate_rule', ruleId, annotation }, currentScenario)
      saveGameState(state)
      playClick()
      renderPlay('rules')
    },
  })
  if (activePanel) appRoot.querySelector<HTMLElement>('.game-shell')?.setAttribute('data-active-panel', activePanel)
  applySanityEffects(state.variables.sanity)
  typewriterTimer = runTypewriter(appRoot)
  revealChoices(appRoot)
}

if (screen === 'title') renderTitle()
void initH5Platform().finally(() => h5LoadingFinished())
