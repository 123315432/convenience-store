export type Phase = 'dusk' | 'midnight' | 'dawn_hell' | 'dawn_choice'
export type Scenario = 'night1_store' | 'night2_hospital' | 'night3_funeral' | 'night4_archive'
export type RuleAnnotation = 'trusted' | 'dangerous' | 'outdated' | 'system'
export type RuleAnnotations = Partial<Record<Scenario, Partial<Record<number, RuleAnnotation>>>>

export interface GameVariables {
  sanity: number
  trust: number
  awareness: number
  danger: number
  kindness: number
  truthFragments: number
}

export type VariableKey = keyof GameVariables
export type ConditionOperator = '>' | '<' | '==' | '>=' | '<=' | '!='

export interface FlagCondition {
  has?: string
  notHas?: string
}

export interface EventCondition {
  type: 'and' | 'or' | 'not' | 'var' | 'flag' | 'phase' | 'cross_scenario' | 'rule_annotation'
  children?: EventCondition[]
  condition?: EventCondition
  variable?: VariableKey
  op?: ConditionOperator
  value?: number
  flag?: string | FlagCondition
  phase?: Phase
  crossScenario?: Scenario
  crossCheck?: 'ending' | 'flag' | 'min_awareness'
  crossValue?: string | number
  ruleId?: number
  annotation?: RuleAnnotation
}

export interface VariableEffect {
  variable: VariableKey
  operation: 'add' | 'set' | 'multiply'
  value: number
}

export interface Choice {
  text: string
  when?: EventCondition
  effects: VariableEffect[]
  addFlags: string[]
  removeFlags?: string[]
  nextEvent: string
  narration?: string
}

export interface GameEvent {
  id: string
  phase: Phase
  trigger?: EventCondition
  title: string
  description: string[]
  image?: string
  choices: Choice[]
  autoNext?: string
  soundEffect?: string
  bgmChange?: string
  timeMinute?: number
}

export interface HistoryEntry {
  eventId: string
  choiceIndex: number
  timestamp: number
  narration?: string
}

export type EndingType =
  | 'truth'
  | 'survive'
  | 'corporate'
  | 'insider'
  | 'madness'
  | 'death'
  | 'redemption'
  | 'loop'
  | 'inherit'
  | 'expose'
  | 'escape'

export interface GameState {
  version: 1
  scenario: Scenario
  phase: Phase
  currentEventId: string
  currentMinute: number
  variables: GameVariables
  flags: Set<string>
  history: HistoryEntry[]
  ruleAnnotations: RuleAnnotations
  hasHandwrittenRules: boolean
  startTime: number
  ending: EndingType | null
  playthrough: number
  lastNarration: string | null
}

export type GameAction =
  | { type: 'choose'; eventId: string; choiceIndex: number }
  | { type: 'advance_time'; minutes?: number }
  | { type: 'trigger_ending'; ending: EndingType }
  | { type: 'annotate_rule'; ruleId: number; annotation: RuleAnnotation }
  | { type: 'new_game'; playthrough?: number }

export interface EndingContent {
  type: EndingType
  title: string
  body: string[]
}

export type EventMap = Record<string, GameEvent>
