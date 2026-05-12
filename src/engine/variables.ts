import type { GameVariables, VariableEffect, VariableKey } from './types'

const VARIABLE_LIMITS: Record<VariableKey, { min: number; max: number }> = {
  sanity: { min: 0, max: 100 },
  trust: { min: -100, max: 100 },
  awareness: { min: 0, max: 100 },
  danger: { min: 0, max: 100 },
  kindness: { min: 0, max: 100 },
  truthFragments: { min: 0, max: 999 },
}

export function clampVariable(variable: VariableKey, value: number): number {
  const limit = VARIABLE_LIMITS[variable]
  return Math.min(limit.max, Math.max(limit.min, Math.round(value)))
}

export function clampVariables(variables: GameVariables): GameVariables {
  return {
    sanity: clampVariable('sanity', variables.sanity),
    trust: clampVariable('trust', variables.trust),
    awareness: clampVariable('awareness', variables.awareness),
    danger: clampVariable('danger', variables.danger),
    kindness: clampVariable('kindness', variables.kindness),
    truthFragments: clampVariable('truthFragments', variables.truthFragments),
  }
}

export function applyEffect(variables: GameVariables, effect: VariableEffect): GameVariables {
  const current = variables[effect.variable]
  const nextValue =
    effect.operation === 'add'
      ? current + effect.value
      : effect.operation === 'set'
        ? effect.value
        : current * effect.value

  return clampVariables({
    ...variables,
    [effect.variable]: nextValue,
  })
}

export function applyEffects(variables: GameVariables, effects: VariableEffect[]): GameVariables {
  return effects.reduce((next, effect) => applyEffect(next, effect), variables)
}
