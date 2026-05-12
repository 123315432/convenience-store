import { loadCrossScenario } from '../utils/cross-scenario'
import type { Choice, ConditionOperator, EventCondition, GameState, FlagCondition } from './types'

function compare(left: number, op: ConditionOperator, right: number): boolean {
  switch (op) {
    case '>':
      return left > right
    case '<':
      return left < right
    case '==':
      return left === right
    case '>=':
      return left >= right
    case '<=':
      return left <= right
    case '!=':
      return left !== right
  }
}

function evaluateFlagCondition(flag: string | FlagCondition | undefined, state: GameState): boolean {
  if (typeof flag === 'string') return state.flags.has(flag)
  if (!flag) return false
  if (flag.has) return state.flags.has(flag.has)
  if (flag.notHas) return !state.flags.has(flag.notHas)
  return false
}

export function evaluateCondition(condition: EventCondition, state: GameState): boolean {
  switch (condition.type) {
    case 'and':
      return (condition.children ?? []).every((child) => evaluateCondition(child, state))
    case 'or':
      return (condition.children ?? []).some((child) => evaluateCondition(child, state))
    case 'not':
      return condition.condition ? !evaluateCondition(condition.condition, state) : true
    case 'var':
      return compare(
        state.variables[condition.variable ?? 'sanity'],
        condition.op ?? '==',
        condition.value ?? 0,
      )
    case 'flag':
      return evaluateFlagCondition(condition.flag, state)
    case 'phase':
      return state.phase === condition.phase
    case 'rule_annotation':
      return !!condition.ruleId && state.ruleAnnotations[state.scenario]?.[condition.ruleId] === condition.annotation
    case 'cross_scenario': {
      const summary = loadCrossScenario()[condition.crossScenario ?? 'night1_store']
      if (!summary) return false
      if (condition.crossCheck === 'ending') return summary.ending === condition.crossValue
      if (condition.crossCheck === 'flag') return summary.flags.includes(condition.crossValue as string)
      if (condition.crossCheck === 'min_awareness') return summary.awareness >= (condition.crossValue as number)
      return false
    }
  }
}

export function getVisibleChoices(choices: Choice[], state: GameState): Choice[] {
  return choices.filter((choice) => !choice.when || evaluateCondition(choice.when, state))
}
