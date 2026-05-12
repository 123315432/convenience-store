import type { GameState, GameVariables, Scenario } from './types'

export const START_EVENT_ID = 'handoff'
export const DEFAULT_SCENARIO: Scenario = 'night1_store'
export const START_MINUTE = 22 * 60

export const INITIAL_VARIABLES: GameVariables = {
  sanity: 82,
  trust: 0,
  awareness: 0,
  danger: 8,
  kindness: 0,
  truthFragments: 0,
}

export function createInitialState(
  playthrough = 1,
  scenario: Scenario = DEFAULT_SCENARIO,
  startEventId = START_EVENT_ID,
): GameState {
  return {
    version: 1,
    scenario,
    phase: 'dusk',
    currentEventId: startEventId,
    currentMinute: START_MINUTE,
    variables: { ...INITIAL_VARIABLES },
    flags: new Set(['shift_started']),
    history: [],
    ruleAnnotations: {},
    hasHandwrittenRules: false,
    startTime: Date.now(),
    ending: null,
    playthrough,
    lastNarration: null,
  }
}
