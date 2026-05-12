import type { EndingContent, EventMap, Scenario } from '../../engine/types'
import type { CrossScenarioRecord } from '../../utils/cross-scenario'
import type { RuleRow } from '../rules'
import { night1StoreScenario } from './night1_store'
import { night2HospitalScenario } from './night2_hospital'
import { night3FuneralScenario } from './night3_funeral'
import { night4ArchiveScenario } from './night4_archive'

export type ImplementedScenario = Scenario
export interface ScenarioRules {
  company: RuleRow[]
  handwritten: RuleRow[]
}
export type ScenarioRuleResolver = (record?: CrossScenarioRecord) => ScenarioRules

export interface ScenarioConfig {
  id: Scenario
  title: string
  subtitle: string
  startEventId: string
  rules: ScenarioRules
  resolveRules?: ScenarioRuleResolver
  getRules?: ScenarioRuleResolver
  events: EventMap
  endings: Record<string, EndingContent>
}

export const SCENARIOS: Record<ImplementedScenario, ScenarioConfig> = {
  night1_store: night1StoreScenario,
  night2_hospital: night2HospitalScenario,
  night3_funeral: night3FuneralScenario,
  night4_archive: night4ArchiveScenario,
}

export const SCENARIO_LIST: ScenarioConfig[] = [
  night1StoreScenario,
  night2HospitalScenario,
  night3FuneralScenario,
  night4ArchiveScenario,
]
