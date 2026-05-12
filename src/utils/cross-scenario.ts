import type { EndingType, Scenario } from '../engine/types'
import { getRuntimeStorageItem, setRuntimeStorageItem } from '../platform/runtime'

export interface ScenarioSummary {
  ending: EndingType | null
  awareness: number
  flags: string[]
}

export type CrossScenarioRecord = Partial<Record<Scenario, ScenarioSummary>>

const CROSS_SCENARIO_KEY = 'convenience-store.cross-scenario.v1'

export function loadCrossScenario(): CrossScenarioRecord {
  try {
    return JSON.parse(getRuntimeStorageItem(CROSS_SCENARIO_KEY) ?? '{}') as CrossScenarioRecord
  } catch {
    return {}
  }
}

export function saveCrossScenario(record: CrossScenarioRecord): void {
  setRuntimeStorageItem(CROSS_SCENARIO_KEY, JSON.stringify(record))
}

export function recordScenarioEnd(
  scenario: Scenario,
  ending: EndingType | null,
  awareness: number,
  flags: string[],
): void {
  const record = loadCrossScenario()
  record[scenario] = { ending, awareness, flags }
  saveCrossScenario(record)
}

export function hasCompletedAnyScenario(): boolean {
  return Object.keys(loadCrossScenario()).length > 0
}

export function getScenarioSummary(scenario: Scenario): ScenarioSummary | undefined {
  return loadCrossScenario()[scenario]
}
