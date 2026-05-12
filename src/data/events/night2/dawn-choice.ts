import type { GameEvent } from '../../../engine/types'

const HOSPITAL_NURSE_STATION = 'images/generated/hospital_nurse_station.webp'
const HOSPITAL_CORRIDOR = 'images/generated/hospital_corridor_end.webp'
const HOSPITAL_BED_12 = 'images/generated/hospital_bed_12.webp'
const HOSPITAL_OLD_MAN = 'images/generated/hospital_old_man.webp'
const HOSPITAL_ARCHIVE = 'images/generated/hospital_archive_room.webp'

export const n2DawnChoiceEvents: GameEvent[] = [
  {
    id: 'n2_dc_pre_dawn_station',
    phase: 'dawn_choice',
    timeMinute: 28 * 60,
    title: '四点护士站',
    image: HOSPITAL_NURSE_STATION,
    description: [
      '04:00，急诊大厅的钟恢复走动。病区门一扇扇闭紧，像一排刚合上的眼睛。',
      '护士站台面上留下三样东西：公司交班单、前任手记、没有姓名的出院通知。',
    ],
    choices: [
      {
        text: '把三样东西并排摊开',
        effects: [
          { variable: 'awareness', operation: 'add', value: 6 },
          { variable: 'sanity', operation: 'add', value: 2 },
        ],
        addFlags: ['n2_dawn_evidence_arranged'],
        nextEvent: 'n2_dc_shift_summary',
        narration: '纸张边缘互相贴合，像它们原本就是同一份档案。',
      },
      {
        text: '先填写公司交班单',
        effects: [
          { variable: 'trust', operation: 'add', value: 12 },
          { variable: 'awareness', operation: 'add', value: -3 },
        ],
        addFlags: ['n2_dawn_company_form_started'],
        nextEvent: 'n2_dc_shift_summary',
        narration: '交班单第一行自动生成：本夜秩序稳定。',
      },
    ],
  },
  {
    id: 'n2_dc_shift_summary',
    phase: 'dawn_choice',
    timeMinute: 28 * 60 + 12,
    title: '交班摘要',
    image: HOSPITAL_NURSE_STATION,
    description: [
      '系统要求你在五分钟内提交夜班摘要。',
      '摘要模板里没有“被困”“名字”“出院”这些词，只有病区平稳、流程合规、无异常。',
    ],
    choices: [
      {
        text: '照实写下异常经过',
        effects: [
          { variable: 'trust', operation: 'add', value: -10 },
          { variable: 'awareness', operation: 'add', value: 10 },
        ],
        addFlags: ['n2_true_shift_summary', 'truth_fragment'],
        nextEvent: 'n2_dc_exit_hall',
        narration: '你每写一个字，模板里就有一行“无异常”被划掉。',
      },
      {
        text: '使用模板，提交无异常摘要',
        effects: [
          { variable: 'trust', operation: 'add', value: 16 },
          { variable: 'danger', operation: 'add', value: 4 },
        ],
        addFlags: ['n2_clean_shift_summary'],
        nextEvent: 'n2_dc_exit_hall',
        narration: '系统审核通过，右下角出现一枚红色印章：可复用。',
      },
    ],
  },
  {
    id: 'n2_dc_exit_hall',
    phase: 'dawn_choice',
    timeMinute: 28 * 60 + 24,
    title: '出口走廊',
    image: HOSPITAL_CORRIDOR,
    description: [
      '急诊出口的玻璃门外有一点灰蓝色天光。',
      '可走廊中段仍然黑着，两盏被关掉的灯像两只没有睁开的眼睛。',
    ],
    choices: [
      {
        text: '沿黑暗中段走向出口',
        effects: [
          { variable: 'danger', operation: 'add', value: -5 },
          { variable: 'sanity', operation: 'add', value: 4 },
        ],
        addFlags: ['n2_exit_by_dark_section'],
        nextEvent: 'n2_dc_file_choice',
        narration: '黑暗替你遮住工牌，门后的目光没有追上来。',
      },
      {
        text: '打开所有灯，按流程离岗',
        effects: [
          { variable: 'trust', operation: 'add', value: 10 },
          { variable: 'danger', operation: 'add', value: 8 },
        ],
        addFlags: ['n2_exit_by_full_light'],
        nextEvent: 'n2_dc_file_choice',
        narration: '灯光亮起时，玻璃门上的倒影比你晚一步转身。',
      },
    ],
  },
  {
    id: 'n2_dc_file_choice',
    phase: 'dawn_choice',
    timeMinute: 28 * 60 + 36,
    title: '带不走的档案',
    image: HOSPITAL_ARCHIVE,
    description: [
      '档案室门开了一条缝，里面没有人，只有一台还亮着的复印机。',
      '复印机托盘里躺着十二份档案，最后一份姓名栏空着。',
    ],
    choices: [
      {
        text: '复印十二份档案，夹进手记',
        effects: [
          { variable: 'awareness', operation: 'add', value: 12 },
          { variable: 'truthFragments', operation: 'add', value: 2 },
        ],
        addFlags: ['n2_dawn_files_copied', 'truth_fragment'],
        nextEvent: 'n2_dc_soul_choice',
        narration: '复印出的第十二份背面，有前任护士写给你的半句话。',
      },
      {
        text: '把空白档案放回原位',
        effects: [
          { variable: 'trust', operation: 'add', value: 10 },
          { variable: 'danger', operation: 'add', value: -2 },
        ],
        addFlags: ['n2_blank_file_returned'],
        nextEvent: 'n2_dc_soul_choice',
        narration: '档案夹合上时，里面传来一声很轻的锁扣声。',
      },
    ],
  },
  {
    id: 'n2_dc_soul_choice',
    phase: 'dawn_choice',
    timeMinute: 28 * 60 + 48,
    title: '门里的人',
    image: HOSPITAL_BED_12,
    description: [
      '12床门内传来女人的声音。她不再求你开门，只问你有没有看见她被写错的名字。',
      '门缝下推出一枚断裂的护士胸牌，断口处还带着烟草味。',
    ],
    choices: [
      {
        text: '承诺替她划掉错误档案',
        effects: [
          { variable: 'kindness', operation: 'add', value: 16 },
          { variable: 'awareness', operation: 'add', value: 8 },
        ],
        addFlags: ['n2_soul_promised_release', 'truth_fragment'],
        nextEvent: 'n2_dc_company_choice',
        narration: '胸牌背面浮出一句话：别救我出去，救我离开档案。',
      },
      {
        text: '把胸牌交给系统登记',
        effects: [
          { variable: 'trust', operation: 'add', value: 14 },
          { variable: 'kindness', operation: 'add', value: -5 },
        ],
        addFlags: ['n2_soul_badge_registered'],
        nextEvent: 'n2_dc_company_choice',
        narration: '登记完成后，门内的声音被压成一段平直的心电音。',
      },
    ],
  },
  {
    id: 'n2_dc_company_choice',
    phase: 'dawn_choice',
    timeMinute: 29 * 60,
    title: '总部来电',
    image: HOSPITAL_NURSE_STATION,
    description: [
      '护士站电话响起。来电方自称总部质控，要求你在天亮前选择交班方式。',
      '听筒里很安静，安静得像对方早就知道你会怎么说。',
    ],
    choices: [
      {
        text: '要求总部解释仁爱医院夜班档案',
        effects: [
          { variable: 'trust', operation: 'add', value: -16 },
          { variable: 'awareness', operation: 'add', value: 10 },
        ],
        addFlags: ['n2_company_questioned', 'truth_fragment'],
        nextEvent: 'n2_dc_final_crossroads',
        narration: '电话那头停顿了一秒：“你不该保留这么多自己。”',
      },
      {
        text: '接受质控，等待正式交班',
        effects: [
          { variable: 'trust', operation: 'add', value: 18 },
          { variable: 'sanity', operation: 'add', value: -3 },
        ],
        addFlags: ['n2_quality_control_accepted'],
        nextEvent: 'n2_dc_final_crossroads',
        narration: '听筒里传来盖章声，一下，又一下，像心跳被流程替代。',
      },
    ],
  },
  {
    id: 'n2_dc_final_crossroads',
    phase: 'dawn_choice',
    timeMinute: 29 * 60 + 12,
    title: '天亮前的八扇门',
    image: HOSPITAL_CORRIDOR,
    description: [
      '05:12，急诊大厅尽头出现八扇门。每扇门上都贴着同一张交班单，只是签字栏不同。',
      '你听见自己的名字在八个方向被轻声念出，像医院把所有结局都提前放在台面上。',
    ],
    choices: [
      {
        text: '带着档案和手记走向真相',
        effects: [{ variable: 'awareness', operation: 'add', value: 1 }],
        addFlags: ['n2_route_truth_selected'],
        nextEvent: 'n2_dc_truth_route',
        narration: '最左边的门后没有灯，只有纸页翻动的白声。',
      },
      {
        text: '丢下档案，只走向出口',
        effects: [{ variable: 'danger', operation: 'add', value: -1 }],
        addFlags: ['n2_route_survive_selected'],
        nextEvent: 'n2_dc_survive_route',
        narration: '出口门缝里吹来早晨的风，带着街边早餐摊的热气。',
      },
      {
        text: '签下公司交班单',
        effects: [{ variable: 'trust', operation: 'add', value: 1 }],
        addFlags: ['n2_route_corporate_selected'],
        nextEvent: 'n2_dc_corporate_route',
        narration: '那扇门的把手很暖，像有人刚刚替你握过。',
      },
      {
        text: '撕开交班单背面的内线编号',
        effects: [{ variable: 'trust', operation: 'add', value: -1 }],
        addFlags: ['n2_route_insider_selected'],
        nextEvent: 'n2_dc_insider_route',
        narration: '纸背露出一串旧工号，每个工号都少了一位姓名。',
      },
      {
        text: '回应所有叫你名字的声音',
        effects: [{ variable: 'sanity', operation: 'add', value: -1 }],
        addFlags: ['n2_route_madness_selected'],
        nextEvent: 'n2_dc_madness_route',
        narration: '八扇门里的声音同时笑了，像终于等到你抬头。',
      },
      {
        text: '推开写着12床的门',
        effects: [{ variable: 'danger', operation: 'add', value: 1 }],
        addFlags: ['n2_route_death_selected'],
        nextEvent: 'n2_dc_death_route',
        narration: '门后伸出一截输液管，轻轻缠住你的手腕。',
      },
      {
        text: '替门里的人带走错误姓名',
        effects: [{ variable: 'kindness', operation: 'add', value: 1 }],
        addFlags: ['n2_route_redemption_selected'],
        nextEvent: 'n2_dc_redemption_route',
        narration: '断裂胸牌在你掌心发热，像有个人终于把手放了上来。',
      },
      {
        text: '把值班钟拨回22:00',
        effects: [{ variable: 'sanity', operation: 'add', value: 1 }],
        addFlags: ['n2_route_loop_selected'],
        nextEvent: 'n2_dc_loop_route',
        narration: '秒针倒退一格，整栋医院安静得像第一次见你。',
      },
    ],
  },
  {
    id: 'n2_dc_truth_route',
    phase: 'dawn_choice',
    timeMinute: 29 * 60 + 24,
    title: '把名字拼回去',
    image: HOSPITAL_ARCHIVE,
    description: [
      '你把十二份档案、手记缺页、老人缴费单和胸牌编号摊在护士站上。',
      '仁爱医院的夜班不是收治病人，而是在每晚挑选一个可以替换档案的人。',
    ],
    choices: [
      {
        text: '把完整规则写进交班系统',
        effects: [
          { variable: 'danger', operation: 'set', value: 20 },
          { variable: 'sanity', operation: 'set', value: 60 },
          { variable: 'awareness', operation: 'set', value: 100 },
          { variable: 'truthFragments', operation: 'set', value: 12 },
        ],
        addFlags: ['n2_truth_declared'],
        nextEvent: 'ending_truth',
        narration: '系统第一次没有纠错，只把所有病房门牌改成了真实姓名。',
      },
    ],
  },
  {
    id: 'n2_dc_survive_route',
    phase: 'dawn_choice',
    timeMinute: 29 * 60 + 24,
    title: '清晨出口',
    image: HOSPITAL_CORRIDOR,
    description: [
      '你没有再翻档案，也没有回应门里的请求。',
      '出口玻璃门开了一条缝，外面的天光很薄，却足够让你看清自己还站着。',
    ],
    choices: [
      {
        text: '低头离开急诊大厅',
        effects: [
          { variable: 'danger', operation: 'set', value: 30 },
          { variable: 'sanity', operation: 'set', value: 55 },
          { variable: 'awareness', operation: 'set', value: 45 },
          { variable: 'truthFragments', operation: 'set', value: 0 },
        ],
        addFlags: ['dawn_survived'],
        nextEvent: 'ending_survive',
        narration: '门铃没有响，身后的护士站也没有叫你的名字。',
      },
    ],
  },
  {
    id: 'n2_dc_corporate_route',
    phase: 'dawn_choice',
    timeMinute: 29 * 60 + 24,
    title: '质控通过',
    image: HOSPITAL_NURSE_STATION,
    description: [
      '你把所有异常写成流程偏差，把所有求救写成沟通误差。',
      '总部质控在电话里轻轻笑了一声，说仁爱医院需要像你这样稳定的人。',
    ],
    choices: [
      {
        text: '签字确认本夜无异常',
        effects: [
          { variable: 'trust', operation: 'set', value: 100 },
          { variable: 'danger', operation: 'set', value: 25 },
          { variable: 'sanity', operation: 'set', value: 60 },
          { variable: 'awareness', operation: 'set', value: 40 },
          { variable: 'truthFragments', operation: 'set', value: 0 },
        ],
        addFlags: ['shift_completed'],
        nextEvent: 'ending_corporate',
        narration: '红章落下，交班单上的“护士”两个字被改成“管理”。',
      },
    ],
  },
  {
    id: 'n2_dc_insider_route',
    phase: 'dawn_choice',
    timeMinute: 29 * 60 + 24,
    title: '反向交班',
    image: HOSPITAL_ARCHIVE,
    description: [
      '你撕开公司交班单，背面藏着前任护士留下的内线编号。',
      '不是每个留在系统里的人都属于公司。有些人只是在等下一位能读懂反面的人。',
    ],
    choices: [
      {
        text: '用内线编号提交破坏交班',
        effects: [
          { variable: 'trust', operation: 'set', value: -100 },
          { variable: 'danger', operation: 'set', value: 25 },
          { variable: 'sanity', operation: 'set', value: 60 },
          { variable: 'awareness', operation: 'set', value: 45 },
          { variable: 'truthFragments', operation: 'set', value: 0 },
        ],
        addFlags: ['shift_completed', 'n2_inside_line_used'],
        nextEvent: 'ending_insider',
        narration: '系统显示交班失败，却给你打开了另一条没有灯的员工通道。',
      },
    ],
  },
  {
    id: 'n2_dc_madness_route',
    phase: 'dawn_choice',
    timeMinute: 29 * 60 + 24,
    title: '所有名字',
    image: HOSPITAL_CORRIDOR,
    description: [
      '你终于抬头回应每一个声音。',
      '老人、女人、白大褂、前任护士和玻璃里的你同时转身，嘴唇开合，念出同一个名字。',
    ],
    choices: [
      {
        text: '承认那些名字都是你',
        effects: [
          { variable: 'danger', operation: 'set', value: 20 },
          { variable: 'sanity', operation: 'set', value: 0 },
        ],
        addFlags: ['n2_names_accepted'],
        nextEvent: 'ending_madness',
        narration: '你的工牌碎成很多片，每一片都照出一张不同的脸。',
      },
    ],
  },
  {
    id: 'n2_dc_death_route',
    phase: 'dawn_choice',
    timeMinute: 29 * 60 + 24,
    title: '12床收治',
    image: HOSPITAL_BED_12,
    description: [
      '你推开12床的门。里面没有房间，只有一张已经铺好的床。',
      '床头卡空着，输液瓶满着，白大褂站在床尾，像终于等到最后一项流程。',
    ],
    choices: [
      {
        text: '躺上床，让流程完成',
        effects: [{ variable: 'danger', operation: 'set', value: 100 }],
        addFlags: ['fatal_event'],
        nextEvent: 'ending_death',
        narration: '腕带合拢时，护士站电话响起，通知下一位夜班准时到岗。',
      },
    ],
  },
  {
    id: 'n2_dc_redemption_route',
    phase: 'dawn_choice',
    timeMinute: 29 * 60 + 24,
    title: '出院名单',
    image: HOSPITAL_OLD_MAN,
    description: [
      '你把错误姓名从档案上划掉，又把老人缴费单压在出院通知下面。',
      '门里的人没有出来。她只是把所有被写错的人名递给你，一张接一张。',
    ],
    choices: [
      {
        text: '替他们完成真正的出院手续',
        effects: [
          { variable: 'danger', operation: 'set', value: 25 },
          { variable: 'sanity', operation: 'set', value: 60 },
          { variable: 'kindness', operation: 'set', value: 90 },
          { variable: 'awareness', operation: 'set', value: 75 },
          { variable: 'truthFragments', operation: 'set', value: 0 },
        ],
        addFlags: ['trapped_soul_saved'],
        nextEvent: 'ending_redemption',
        narration: '第一张出院通知盖章时，急诊大厅里有人终于哭出了声。',
      },
    ],
  },
  {
    id: 'n2_dc_loop_route',
    phase: 'dawn_choice',
    timeMinute: 29 * 60 + 24,
    title: '倒回的钟',
    image: HOSPITAL_NURSE_STATION,
    description: [
      '你把值班钟拨回22:00。秒针倒退，呼叫灯一盏盏熄灭，病房门重新闭合。',
      '前任护士的手记翻到第一页，空白处多出你刚写完的字。',
    ],
    choices: [
      {
        text: '保留记忆，重新开始夜班',
        effects: [
          { variable: 'danger', operation: 'set', value: 20 },
          { variable: 'sanity', operation: 'set', value: 60 },
        ],
        addFlags: ['loop_marker'],
        nextEvent: 'ending_loop',
        narration: '护士长推门进来，像第一次见你：“今晚辛苦，交给你了。”',
      },
    ],
  },
]
