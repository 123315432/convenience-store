import type { GameEvent } from '../../engine/types'
import type { CrossScenarioRecord, ScenarioSummary } from '../../utils/cross-scenario'
import { getScenarioSummary } from '../../utils/cross-scenario'
import type { RuleRow } from '../rules'
import type { ScenarioConfig, ScenarioRules } from './index'
import { ENDINGS_NIGHT2 } from '../endings-night2'
import { n2DawnChoiceEvents } from '../events/night2/dawn-choice'
import { n2DawnHellEvents } from '../events/night2/dawn-hell'
import { n2DuskEvents } from '../events/night2/dusk'
import { n2MidnightEvents } from '../events/night2/midnight'

const NIGHT2_EVENTS = [
  ...n2DuskEvents,
  ...n2MidnightEvents,
  ...n2DawnHellEvents,
  ...n2DawnChoiceEvents,
]

const RULES: RuleRow[] = [
  {
    id: 1,
    company: '病人呼叫灯亮，必须在3分钟内前往查房',
    handwritten: '23点之后呼叫灯如果连响三声，不要去',
    conflict: 'direct',
  },
  {
    id: 2,
    company: '走廊尽头是废弃诊室，设备故障，不要进入',
    handwritten: '走廊尽头那间——有人被关在里面，但不能让他出来',
    conflict: 'direct',
  },
  {
    id: 3,
    company: '遇到穿白大褂的人，配合其检查要求',
    handwritten: '穿白大褂的如果在凌晨1点后出现，不要配合，假装没看见',
    conflict: 'direct',
  },
  {
    id: 4,
    company: '凌晨2点准时更换所有病人的点滴',
    handwritten: '凌晨2点不要去病房，待在护士站',
    conflict: 'direct',
  },
  {
    id: 5,
    company: '如果病人说自己不是病人，安抚后记录在案',
    handwritten: '如果有人说自己不是病人，他说的是真的',
    conflict: 'direct',
  },
  {
    id: 6,
    company: '保持走廊灯光全程亮起',
    handwritten: '凌晨3点关掉走廊中段的两盏灯',
    conflict: 'partial',
  },
  {
    id: 7,
    company: '陌生人进入病区，按规程请其出示证件',
    handwritten: '有个老人每晚来问"今天出院了吗"，告诉他"明天"',
    conflict: 'partial',
  },
  {
    id: 8,
    company: '任何情况下不得擅自打开档案室',
    handwritten: '档案室的锁是反的——从里面锁上的',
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

export function resolveNight2Rules(record?: CrossScenarioRecord): ScenarioRules {
  const rules = cloneRules()
  const night1 = getStoredSummary(record, 'night1_store')

  if (night1?.ending === 'corporate' || night1?.flags.includes('manual_priority') || night1?.flags.includes('shift_company_line')) {
    updateRule(rules, 1, {
      company: '病人呼叫灯亮，必须在3分钟内前往查房；延误视同擅离岗位',
    })
    updateRule(rules, 3, {
      company: '遇到穿白大褂的人，配合其检查要求，不得追问身份',
    })
  }

  if (night1?.ending === 'truth' || (night1?.awareness ?? 0) >= 60 || night1?.flags.includes('receipt_read')) {
    updateRule(rules, 2, {
      handwritten: '走廊尽头那间——像储藏室一样有人被关在里面，但不能让他出来',
    })
    updateRule(rules, 8, {
      handwritten: '档案室的锁是反的——从里面锁上的，门缝会吐出小票',
    })
  }

  if (night1?.flags.includes('old_man_helped') || night1?.flags.includes('li_badge_taken')) {
    updateRule(rules, 7, {
      handwritten: '有个老人每晚来问"今天出院了吗"，告诉他"明天"；他记得便利店的烟',
    })
  }

  return { company: rules, handwritten: rules }
}

const nightShiftBegin: GameEvent = {
  id: 'n2_night_shift_begin',
  phase: 'dusk',
  timeMinute: 22 * 60,
  title: '夜班交接',
  image: 'images/generated/hospital_nurse_station.webp',
  description: [
    '你是急诊科的夜班护士，护士长刚交完班，在值班室角落留下了一本破旧的护理手册，和一本前任护士的手记。',
    '走廊尽头的灯已经暗了一盏，你不记得之前是否如此。',
  ],
  choices: [
    {
      text: '接过护理规程，按交班要求开始巡查',
      effects: [{ variable: 'trust', operation: 'add', value: 4 }],
      addFlags: ['hospital_procedure_read'],
      nextEvent: 'n2_d_handover_room',
      narration: '护理手册的纸页很新，像每晚都会被重新打印一遍。',
    },
    {
      text: '翻开前任护士的手记，先看被折起的那几页',
      effects: [{ variable: 'awareness', operation: 'add', value: 4 }],
      addFlags: ['handwritten_rules', 'former_nurse_notes_read'],
      nextEvent: 'n2_d_handover_room',
      narration: '手记边缘有消毒水的味道，最后一页写着：别相信白灯下面的人。',
    },
  ],
}

const events = Object.fromEntries(
  [nightShiftBegin, ...NIGHT2_EVENTS].map((event) => [event.id, event]),
)

export const night2HospitalScenario: ScenarioConfig = {
  id: 'night2_hospital',
  title: '第二夜·仁爱医院急诊',
  subtitle: '23:00 — 07:00',
  startEventId: 'n2_night_shift_begin',
  rules: {
    company: RULES,
    handwritten: RULES,
  },
  resolveRules: resolveNight2Rules,
  getRules: resolveNight2Rules,
  events,
  endings: ENDINGS_NIGHT2,
}
