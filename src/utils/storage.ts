import type { GameState, RuleAnnotations, Scenario } from '../engine/types'
import { createInitialState } from '../engine/state'
import { getRuntimeStorageItem, removeRuntimeStorageItem, setRuntimeStorageItem } from '../platform/runtime'

const LEGACY_STORAGE_KEY = 'convenience-store.save.v1'

function storageKey(scenario: Scenario = 'night1_store'): string {
  return `convenience-store.${scenario}.save.v1`
}

interface PersistedGameState extends Omit<GameState, 'flags' | 'scenario' | 'ruleAnnotations'> {
  scenario?: Scenario
  flags: string[]
  ruleAnnotations?: RuleAnnotations
}

function serialize(state: GameState): PersistedGameState {
  return {
    ...state,
    flags: Array.from(state.flags),
  }
}

function hydrate(state: PersistedGameState): GameState {
  const scenario: Scenario = state.scenario ?? 'night1_store'
  const initialState = createInitialState(state.playthrough, scenario)

  return {
    ...initialState,
    ...state,
    scenario,
    variables: {
      ...initialState.variables,
      ...(state.variables ?? {}),
    },
    flags: new Set(Array.isArray(state.flags) ? state.flags : []),
    history: Array.isArray(state.history) ? state.history : initialState.history,
    ruleAnnotations: state.ruleAnnotations ?? initialState.ruleAnnotations,
  }
}

export function hasSavedGame(scenario: Scenario = 'night1_store'): boolean {
  return (
    getRuntimeStorageItem(storageKey(scenario)) !== null ||
    (scenario === 'night1_store' && getRuntimeStorageItem(LEGACY_STORAGE_KEY) !== null)
  )
}

export function loadGameState(scenario: Scenario = 'night1_store'): GameState | null {
  const key = storageKey(scenario)
  const raw = getRuntimeStorageItem(key) ?? (scenario === 'night1_store' ? getRuntimeStorageItem(LEGACY_STORAGE_KEY) : null)
  if (!raw) return null
  try {
    return hydrate(JSON.parse(raw) as PersistedGameState)
  } catch {
    removeRuntimeStorageItem(key)
    if (scenario === 'night1_store') removeRuntimeStorageItem(LEGACY_STORAGE_KEY)
    return null
  }
}

export function saveGameState(state: GameState): void {
  setRuntimeStorageItem(storageKey(state.scenario), JSON.stringify(serialize(state)))
}

export function clearGameState(scenario: Scenario = 'night1_store'): void {
  removeRuntimeStorageItem(storageKey(scenario))
  if (scenario === 'night1_store') removeRuntimeStorageItem(LEGACY_STORAGE_KEY)
}
