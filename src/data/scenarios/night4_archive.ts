import type { EventMap } from '../../engine/types'
import type { CrossScenarioRecord, ScenarioSummary } from '../../utils/cross-scenario'
import { getScenarioSummary } from '../../utils/cross-scenario'
import type { RuleRow } from '../rules'
import { ENDINGS } from '../endings'
import { ENDINGS_ARCHIVE } from '../endings-archive'
import { archiveDawnChoiceEvents } from '../events/archive/dawn-choice'
import { archiveDawnHellEvents } from '../events/archive/dawn-hell'
import { archiveDuskEvents } from '../events/archive/dusk'
import { archiveMidnightEvents } from '../events/archive/midnight'
import type { ScenarioConfig, ScenarioRules } from './index'

const ARCHIVE_RULE_TEXTS = [
  '你来这里不是你的选择',
  '档案柜按时间排列不按字母',
  '你自己的档案在最后一排',
  '这里的灯不会灭',
  '走廊尽头有扇门那扇门通向外面',
  '不要相信任何说"这是规定"的人',
  '如果找到了老人告诉他——可以走了',
  '把你的名字带走不要留在这里。',
]

export const ARCHIVE_RULES: RuleRow[] = ARCHIVE_RULE_TEXTS.map((handwritten, index) => ({
  id: index + 1,
  company: '',
  handwritten,
  conflict: 'unique',
}))

function getStoredSummary(
  record: CrossScenarioRecord | undefined,
  scenario: keyof CrossScenarioRecord,
): ScenarioSummary | undefined {
  return record?.[scenario] ?? getScenarioSummary(scenario)
}

function cloneRules(): RuleRow[] {
  return ARCHIVE_RULES.map((rule) => ({ ...rule }))
}

function updateRule(rules: RuleRow[], id: number, handwritten: string): void {
  const rule = rules.find((item) => item.id === id)
  if (rule) rule.handwritten = handwritten
}

export function resolveArchiveRules(record?: CrossScenarioRecord): ScenarioRules {
  const rules = cloneRules()
  const night1 = getStoredSummary(record, 'night1_store')
  const night2 = getStoredSummary(record, 'night2_hospital')
  const night3 = getStoredSummary(record, 'night3_funeral')

  if (night1?.ending === 'truth' || night1?.flags.includes('receipt_read')) {
    updateRule(rules, 2, '档案柜按时间排列不按字母；小票日期只负责暴露入口')
  }

  if (night2?.flags.includes('old_man_acknowledged') || night3?.flags.includes('n3_old_man_released') || night3?.flags.includes('n3_final_release')) {
    updateRule(rules, 7, '如果找到了老人告诉他——可以走了；如果已经说过，就别让档案改口')
  }

  if (night3?.ending === 'corporate' || night3?.ending === 'insider' || night3?.flags.includes('n3_archive_marked_unfinished')) {
    updateRule(rules, 8, '把你的名字带走不要留在这里；留下空位会被下一条规则补上')
  }

  if ((night1?.awareness ?? 0) + (night2?.awareness ?? 0) + (night3?.awareness ?? 0) >= 180) {
    updateRule(rules, 6, '不要相信任何说"这是规定"的人，也不要轻信任何只说"这是污染"的人')
  }

  return { company: rules, handwritten: rules }
}

const archiveEvents: EventMap = Object.fromEntries(
  [
    ...archiveDuskEvents,
    ...archiveMidnightEvents,
    ...archiveDawnHellEvents,
    ...archiveDawnChoiceEvents,
  ].map((event) => [event.id, event]),
)

export const night4ArchiveScenario: ScenarioConfig = {
  id: 'night4_archive',
  title: '最终章·公司档案室',
  subtitle: '黎明之后',
  startEventId: 'arch_d_arrive',
  rules: {
    company: ARCHIVE_RULES,
    handwritten: ARCHIVE_RULES,
  },
  resolveRules: resolveArchiveRules,
  getRules: resolveArchiveRules,
  events: archiveEvents,
  endings: {
    ...ENDINGS,
    ...ENDINGS_ARCHIVE,
  },
}
