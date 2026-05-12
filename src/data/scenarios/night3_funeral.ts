import type { GameEvent } from '../../engine/types'
import type { CrossScenarioRecord, ScenarioSummary } from '../../utils/cross-scenario'
import { getScenarioSummary } from '../../utils/cross-scenario'
import type { RuleRow } from '../rules'
import type { ScenarioConfig, ScenarioRules } from './index'
import { ENDINGS_NIGHT3 } from '../endings-night3'
import { n3DawnChoiceEvents } from '../events/night3/dawn-choice'
import { n3DawnHellEvents } from '../events/night3/dawn-hell'
import { n3DuskEvents } from '../events/night3/dusk'
import { n3MidnightEvents } from '../events/night3/midnight'

const RULES: RuleRow[] = [
  {
    id: 1,
    company: '今晚37号柜会送来一具，按正常程序处理',
    handwritten: '37号柜今晚不要开，不管里面有没有动静',
    conflict: 'direct',
  },
  {
    id: 2,
    company: '听到声音立即前往检查，可能是设备故障',
    handwritten: '声音都别管，尤其是走廊最深处那间',
    conflict: 'direct',
  },
  {
    id: 3,
    company: '走廊灯全程保持开启',
    handwritten: '凌晨2点把走廊第二排灯关掉',
    conflict: 'partial',
  },
  {
    id: 4,
    company: '凌晨2点进行例行清点，确认柜号与登记表一致',
    handwritten: '清点时如果账目对不上，把多出来的那一项划掉就好，别深究',
    conflict: 'partial',
  },
  {
    id: 5,
    company: '如有家属进入，引导至接待室',
    handwritten: '进来的如果不是家属，问他"你是来接谁的"，如果答不上来就让他走',
    conflict: 'partial',
  },
  {
    id: 6,
    company: '冷藏室温度降至零下6度以下立即上报',
    handwritten: '冷藏室如果升温了，是正常的，不用管',
    conflict: 'direct',
  },
  {
    id: 7,
    company: '任何柜子的标签脱落，重新登记并封存',
    handwritten: '有个标签永远贴不牢的柜子是19号，那个柜子别碰',
    conflict: 'partial',
  },
  {
    id: 8,
    company: '黎明前完成所有文件归档',
    handwritten: '文件归档时如果发现有你自己的名字，把那页撕掉',
    conflict: 'unique',
  },
]

function getStoredSummary(
  record: CrossScenarioRecord | undefined,
  scenario: keyof CrossScenarioRecord,
): ScenarioSummary | undefined {
  return record?.[scenario] ?? getScenarioSummary(scenario)
}

function cloneRules(): RuleRow[] {
  return RULES.map((rule) => ({ ...rule }))
}

function updateRule(rules: RuleRow[], id: number, patch: Partial<Pick<RuleRow, 'company' | 'handwritten'>>): void {
  const rule = rules.find((item) => item.id === id)
  if (rule) Object.assign(rule, patch)
}

export function resolveNight3Rules(record?: CrossScenarioRecord): ScenarioRules {
  const rules = cloneRules()
  const night2 = getStoredSummary(record, 'night2_hospital')

  if (night2?.ending === 'corporate' || night2?.flags.includes('n2_company_clipboard_ready')) {
    updateRule(rules, 2, {
      company: '听到声音立即前往检查并记录，可能是设备故障或家属误触',
    })
    updateRule(rules, 4, {
      company: '凌晨2点进行例行清点，确认柜号、登记表与交班编号一致',
    })
  }

  if (night2?.ending === 'truth' || (night2?.awareness ?? 0) >= 65 || night2?.flags.includes('n2_author_identity_rebuilt')) {
    updateRule(rules, 6, {
      handwritten: '冷藏室如果升温了，是正常的；医院走廊的白灯也会这样呼吸',
    })
    updateRule(rules, 8, {
      handwritten: '文件归档时如果发现有你自己的名字，把那页撕掉，别让它进病历夹',
    })
  }

  if (night2?.flags.includes('old_man_acknowledged') || night2?.flags.includes('n2_old_man_second_acknowledged')) {
    updateRule(rules, 5, {
      handwritten: '进来的如果不是家属，问他"你是来接谁的"；老人可能会答"我自己"',
    })
    updateRule(rules, 7, {
      handwritten: '有个标签永远贴不牢的柜子是19号，那个柜子别碰，除非你知道老人等谁',
    })
  }

  return { company: rules, handwritten: rules }
}

const nightShiftBegin: GameEvent = {
  id: 'n3_night_shift_begin',
  phase: 'dusk',
  timeMinute: 22 * 60,
  title: '深夜值班',
  image: 'images/generated/funeral_desk.webp',
  description: [
    '长安殡仪馆的深夜一向安静，老李今晚请病假，把一张便签压在更衣室的柜子上，和官方下发的《操作规程》放在一起。',
    '外面的车刚走，37号柜的登记单还没填完。',
  ],
  choices: [
    {
      text: '翻开《操作规程》，按流程开始今晚的工作',
      effects: [],
      addFlags: ['funeral_procedure_read'],
      nextEvent: 'n3_d_handover_log',
      narration: '规程的封面印着"第14版修订"，墨迹很新。',
    },
    {
      text: '先看老李的便签，他向来比规程更靠谱',
      effects: [],
      addFlags: ['handwritten_rules', 'old_li_notes_read'],
      nextEvent: 'n3_d_handover_log',
      narration: '便签的最后一行："别问为什么，照着做就行。"',
    },
    {
      text: '"老李……你认识上周便利店那个人？"',
      when: {
        type: 'cross_scenario',
        crossScenario: 'night1_store',
        crossCheck: 'ending',
        crossValue: 'insider',
      },
      effects: [
        { variable: 'awareness', operation: 'add', value: 8 },
      ],
      addFlags: ['n3_cross_store_li_questioned', 'truth_fragment'],
      nextEvent: 'n3_d_handover_log',
      narration: '老李的便签边角渗出一点便利店收银纸的油墨味，像有人把上一夜折进了这一夜。',
    },
  ],
}

const night3Events: Record<string, GameEvent> = Object.fromEntries(
  [
    nightShiftBegin,
    ...n3DuskEvents,
    ...n3MidnightEvents,
    ...n3DawnHellEvents,
    ...n3DawnChoiceEvents,
  ].map((event) => [event.id, event]),
)

export const night3FuneralScenario: ScenarioConfig = {
  id: 'night3_funeral',
  title: '第三夜·长安殡仪馆',
  subtitle: '22:00 — 06:00',
  startEventId: 'n3_night_shift_begin',
  rules: {
    company: RULES,
    handwritten: RULES,
  },
  resolveRules: resolveNight3Rules,
  getRules: resolveNight3Rules,
  events: night3Events,
  endings: ENDINGS_NIGHT3,
}
