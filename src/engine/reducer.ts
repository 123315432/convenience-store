import type { ScenarioConfig } from '../data/scenarios/index'
import { getVisibleChoices } from './conditions'
import { checkEndings, endingFromEventId } from './endings'
import { createInitialState } from './state'
import { advanceGameTime, getPhaseForMinute } from './timeline'
import { applyEffects, clampVariables } from './variables'
import type { EventMap, GameAction, GameState } from './types'

function resolveNextEventId(eventId: string, fallbackEventId: string, events: EventMap): string {
  if (eventId.startsWith('ending_')) return eventId
  if (events[eventId]) return eventId
  return events[fallbackEventId]?.autoNext ?? fallbackEventId
}

export function reduceGame(state: GameState, action: GameAction, scenario: ScenarioConfig): GameState {
  const events = scenario.events
  switch (action.type) {
    case 'new_game':
      return createInitialState(action.playthrough ?? 1, scenario.id, scenario.startEventId)
    case 'advance_time': {
      const currentMinute = advanceGameTime(state.currentMinute, action.minutes)
      return {
        ...state,
        currentMinute,
        phase: getPhaseForMinute(currentMinute),
      }
    }
    case 'trigger_ending':
      return {
        ...state,
        ending: action.ending,
        currentEventId: `ending_${action.ending}`,
      }
    case 'annotate_rule': {
      const scenarioAnnotations = { ...(state.ruleAnnotations[state.scenario] ?? {}) }
      const ruleAnnotations = { ...state.ruleAnnotations }

      if (scenarioAnnotations[action.ruleId] === action.annotation) {
        delete scenarioAnnotations[action.ruleId]
      } else {
        scenarioAnnotations[action.ruleId] = action.annotation
      }

      if (Object.keys(scenarioAnnotations).length === 0) {
        delete ruleAnnotations[state.scenario]
      } else {
        ruleAnnotations[state.scenario] = scenarioAnnotations
      }

      return {
        ...state,
        ruleAnnotations,
      }
    }
    case 'choose': {
      const event = events[action.eventId]
      const choice = getVisibleChoices(event.choices, state)[action.choiceIndex]
      let variables = clampVariables(applyEffects(state.variables, choice.effects))
      const flags = new Set(state.flags)

      for (const flag of choice.addFlags) {
        if (flag === 'truth_fragment') variables = { ...variables, truthFragments: variables.truthFragments + 1 }
        flags.add(flag)
      }
      variables = clampVariables(variables)

      for (const flag of choice.removeFlags ?? []) flags.delete(flag)

      const thresholdEnding = checkEndings(variables, flags)
      const directEnding = endingFromEventId(choice.nextEvent)
      const ending = thresholdEnding ?? directEnding
      const currentEventId = ending
        ? `ending_${ending}`
        : resolveNextEventId(choice.nextEvent, action.eventId, events)
      const nextEvent = ending ? undefined : events[currentEventId]
      const currentMinute = nextEvent?.timeMinute ?? advanceGameTime(state.currentMinute)
      const phase = nextEvent?.phase ?? getPhaseForMinute(currentMinute)

      return {
        ...state,
        phase,
        currentEventId,
        currentMinute,
        variables,
        flags,
        history: [
          ...state.history,
          {
            eventId: action.eventId,
            choiceIndex: action.choiceIndex,
            timestamp: state.currentMinute,
            narration: choice.narration,
          },
        ],
        hasHandwrittenRules: flags.has('handwritten_rules'),
        ending,
        lastNarration: choice.narration ?? null,
      }
    }
  }
}
