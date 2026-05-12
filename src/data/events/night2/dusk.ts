import type { GameEvent } from '../../../engine/types'

const HOSPITAL_NURSE_STATION = 'images/generated/hospital_nurse_station.webp'
const HOSPITAL_CALL_LIGHT = 'images/generated/hospital_call_light.webp'
const HOSPITAL_CORRIDOR = 'images/generated/hospital_corridor_end.webp'
const HOSPITAL_BED_12 = 'images/generated/hospital_bed_12.webp'
const HOSPITAL_OLD_MAN = 'images/generated/hospital_old_man.webp'
const HOSPITAL_ARCHIVE = 'images/generated/hospital_archive_room.webp'

export const n2DuskEvents: GameEvent[] = [
  {
    id: 'n2_d_handover_room',
    phase: 'dusk',
    timeMinute: 22 * 60 + 6,
    title: '更衣室白灯',
    image: HOSPITAL_NURSE_STATION,
    description: [
      '护士长离开后，更衣室只剩一盏白灯。灯管里有细小的黑影，像一排被困住的虫。',
      '值班牌上写着你的名字，笔迹却比你自己的字更熟。',
    ],
    choices: [
      {
        text: '按交班单核对病区人数',
        effects: [
          { variable: 'trust', operation: 'add', value: 8 },
          { variable: 'awareness', operation: 'add', value: 2 },
        ],
        addFlags: ['n2_roster_checked'],
        nextEvent: 'n2_d_rule_clipboard',
        narration: '病区人数是十二，床位却只有十一张。',
      },
      {
        text: '先把前任护士的手记收进衣袋',
        effects: [
          { variable: 'trust', operation: 'add', value: -6 },
          { variable: 'awareness', operation: 'add', value: 8 },
        ],
        addFlags: ['handwritten_rules', 'n2_notes_kept', 'truth_fragment'],
        nextEvent: 'n2_d_rule_clipboard',
        narration: '纸页贴着你的掌心发冷，像刚从冰箱里取出来。',
      },
    ],
  },
  {
    id: 'n2_d_rule_clipboard',
    phase: 'dusk',
    timeMinute: 22 * 60 + 12,
    title: '夹板上的规程',
    image: HOSPITAL_NURSE_STATION,
    description: [
      '急诊护士站的夹板很新，八条公司规程被塑封在最上层。',
      '手写规则夹在后面，边缘卷起，像有人反复把它藏起来又拿出来。',
    ],
    choices: [
      {
        text: '把公司规程抄进值班记录',
        effects: [
          { variable: 'trust', operation: 'add', value: 12 },
          { variable: 'awareness', operation: 'add', value: -2 },
        ],
        addFlags: ['n2_company_rules_logged'],
        nextEvent: 'n2_nurse_diary_missing_page',
        narration: '笔尖划过“配合检查”四个字时，走廊里有人轻轻咳了一声。',
      },
      {
        text: '逐条对照手写规则',
        effects: [
          { variable: 'trust', operation: 'add', value: -8 },
          { variable: 'awareness', operation: 'add', value: 10 },
        ],
        addFlags: ['n2_rules_compared', 'truth_fragment'],
        nextEvent: 'n2_nurse_diary_missing_page',
        narration: '八条规则像两排病历号，只有夹在中间的人不知道自己属于哪边。',
      },
    ],
  },
  {
    id: 'n2_nurse_diary_missing_page',
    phase: 'dusk',
    timeMinute: 22 * 60 + 18,
    title: '被撕掉的两页',
    image: HOSPITAL_ARCHIVE,
    description: [
      '你翻开前任护士手记，最后两页被撕掉了，只剩毛糙的纸边。',
      '铅笔压印在空白处留下浅痕：“不要在3点前离开护士站——她来过。”没有签名。',
      '手记的纸边混着消毒水和烟草味，像有人一边值班一边等死。',
    ],
    choices: [
      {
        text: '用铅笔拓印，把压痕看清',
        effects: [{ variable: 'awareness', operation: 'add', value: 15 }],
        addFlags: ['author_fate_clue', 'truth_fragment'],
        nextEvent: 'n2_d_station_inventory',
        narration: '“她”字最后一笔被划得很重，几乎刺穿纸面。',
      },
      {
        text: '合上手记，不追究缺页',
        effects: [{ variable: 'sanity', operation: 'add', value: 5 }],
        addFlags: ['n2_diary_left_closed'],
        nextEvent: 'n2_d_station_inventory',
        narration: '纸页合拢前，你看见夹缝里有一小撮灰白色头发。',
      },
    ],
  },
  {
    id: 'n2_d_station_inventory',
    phase: 'dusk',
    timeMinute: 22 * 60 + 24,
    title: '护士站清点',
    image: HOSPITAL_NURSE_STATION,
    description: [
      '治疗盘、注射器、空药瓶在台面上排成整齐的线。',
      '清点表上多出一项：备用姓名牌，一枚。备注写着：必要时替换。',
    ],
    choices: [
      {
        text: '把多出的姓名牌锁进抽屉',
        effects: [
          { variable: 'danger', operation: 'add', value: -3 },
          { variable: 'awareness', operation: 'add', value: 4 },
        ],
        addFlags: ['n2_spare_badge_locked'],
        nextEvent: 'n2_d_first_call_light',
        narration: '抽屉合上后，里面传来很轻的一声：“到。”',
      },
      {
        text: '按物资异常上报系统',
        effects: [
          { variable: 'trust', operation: 'add', value: 10 },
          { variable: 'danger', operation: 'add', value: 4 },
        ],
        addFlags: ['n2_badge_reported'],
        nextEvent: 'n2_d_first_call_light',
        narration: '系统自动回复：姓名牌状态正常，使用人未定。',
      },
    ],
  },
  {
    id: 'n2_d_first_call_light',
    phase: 'dusk',
    timeMinute: 22 * 60 + 31,
    title: '第一盏呼叫灯',
    image: HOSPITAL_CALL_LIGHT,
    description: [
      '3床呼叫灯亮了，红点在护士站屏幕上一下一下跳。',
      '公司规程要求三分钟内查房。手写规则只说，23点后连响三声不要去。现在还差二十九分钟。',
    ],
    soundEffect: 'phone-ring',
    choices: [
      {
        text: '立刻去3床查房',
        effects: [
          { variable: 'trust', operation: 'add', value: 8 },
          { variable: 'danger', operation: 'add', value: 5 },
        ],
        addFlags: ['n2_first_call_answered'],
        nextEvent: 'n2_d_room_03_check',
        narration: '你刚离开护士站，呼叫灯就自己灭了。',
      },
      {
        text: '等到第三声后再决定',
        effects: [
          { variable: 'awareness', operation: 'add', value: 7 },
          { variable: 'trust', operation: 'add', value: -4 },
        ],
        addFlags: ['n2_call_timing_tested', 'truth_fragment'],
        nextEvent: 'n2_d_room_03_check',
        narration: '第三声没有来。屏幕上的红点却慢慢移到了你站的位置。',
      },
      {
        text: '按审计标记，把第1条视为过期流程，先校准呼叫屏时间',
        when: { type: 'rule_annotation', ruleId: 1, annotation: 'outdated' },
        effects: [
          { variable: 'awareness', operation: 'add', value: 8 },
          { variable: 'danger', operation: 'add', value: -3 },
        ],
        addFlags: ['n2_rule1_outdated_audit_applied', 'truth_fragment'],
        nextEvent: 'n2_d_room_03_check',
        narration: '屏幕时间比护士站慢三分钟。你刚记下这一点，3床的红点就从名单里消失了。',
      },
    ],
  },
  {
    id: 'n2_d_room_03_check',
    phase: 'dusk',
    timeMinute: 22 * 60 + 37,
    title: '3床空被',
    image: HOSPITAL_BED_12,
    description: [
      '3床被子隆起，床头卡写着“急性胃痛”。',
      '你掀开被角，里面没有人，只有一件叠好的白大褂，口袋还在轻轻起伏。',
    ],
    choices: [
      {
        text: '把白大褂放回原位，记录病人离床',
        effects: [
          { variable: 'trust', operation: 'add', value: 7 },
          { variable: 'sanity', operation: 'add', value: -3 },
        ],
        addFlags: ['n2_empty_bed_logged'],
        nextEvent: 'n2_d_unknown_patient',
        narration: '记录写完时，床头卡上的病名变成了你的姓。',
      },
      {
        text: '检查白大褂口袋',
        effects: [
          { variable: 'awareness', operation: 'add', value: 10 },
          { variable: 'danger', operation: 'add', value: 4 },
        ],
        addFlags: ['n2_coat_pocket_checked', 'truth_fragment'],
        nextEvent: 'n2_d_unknown_patient',
        narration: '口袋里有一张交班照，照片上的你已经穿着这件衣服。',
      },
    ],
  },
  {
    id: 'n2_d_unknown_patient',
    phase: 'dusk',
    timeMinute: 22 * 60 + 44,
    title: '陌生病人',
    image: HOSPITAL_BED_12,
    description: [
      '输液区最里侧坐着一个年轻女人，腕带空白，鞋底干净得不像从外面来。',
      '她看着你胸前的工牌，低声说：“你今晚也被安排进来了？”',
    ],
    choices: [
      {
        text: '安抚她，询问姓名和症状',
        effects: [
          { variable: 'trust', operation: 'add', value: 6 },
          { variable: 'kindness', operation: 'add', value: 5 },
        ],
        addFlags: ['n2_unknown_patient_comforted'],
        nextEvent: 'n2_d_triage_bell',
        narration: '她摇头，说名字会被听见。',
      },
      {
        text: '追问“安排进来”是什么意思',
        effects: [
          { variable: 'awareness', operation: 'add', value: 9 },
          { variable: 'sanity', operation: 'add', value: -4 },
        ],
        addFlags: ['n2_arranged_in_clue', 'truth_fragment'],
        nextEvent: 'n2_d_triage_bell',
        narration: '她指了指你的值班牌。背面不知道什么时候多了住院号。',
      },
    ],
  },
  {
    id: 'n2_d_triage_bell',
    phase: 'dusk',
    timeMinute: 22 * 60 + 50,
    title: '分诊铃',
    image: HOSPITAL_NURSE_STATION,
    description: [
      '急诊大厅的分诊铃响了一下。门外没有人，玻璃门却印出一排湿手印。',
      '每个手印都很小，像孩子排队等着被叫号。',
    ],
    soundEffect: 'door-chime',
    choices: [
      {
        text: '打开分诊窗口，按流程叫下一位',
        effects: [
          { variable: 'trust', operation: 'add', value: 8 },
          { variable: 'danger', operation: 'add', value: 7 },
        ],
        addFlags: ['n2_triage_window_opened'],
        nextEvent: 'n2_d_med_cart_shadow',
        narration: '叫号屏亮起：第零号，请到护士站。',
      },
      {
        text: '关掉叫号屏，只看门外倒影',
        effects: [
          { variable: 'awareness', operation: 'add', value: 7 },
          { variable: 'danger', operation: 'add', value: -2 },
        ],
        addFlags: ['n2_triage_reflection_seen'],
        nextEvent: 'n2_d_med_cart_shadow',
        narration: '倒影里，候诊椅坐满了没有脸的人。',
      },
    ],
  },
  {
    id: 'n2_d_med_cart_shadow',
    phase: 'dusk',
    timeMinute: 22 * 60 + 57,
    title: '药车影子',
    image: HOSPITAL_CORRIDOR,
    description: [
      '药车停在护士站旁，轮子被锁住，影子却沿着地砖往病房方向滑。',
      '影子经过每一扇门，门缝里就亮起一条细红的光。',
    ],
    choices: [
      {
        text: '拉住药车，重新锁轮',
        effects: [
          { variable: 'trust', operation: 'add', value: 6 },
          { variable: 'danger', operation: 'add', value: 3 },
        ],
        addFlags: ['n2_med_cart_secured'],
        nextEvent: 'n2_d_abandoned_chart',
        narration: '轮锁扣住的一瞬间，影子比车身多停了两秒。',
      },
      {
        text: '跟着影子看它停在哪间病房',
        effects: [
          { variable: 'awareness', operation: 'add', value: 8 },
          { variable: 'sanity', operation: 'add', value: -3 },
        ],
        addFlags: ['n2_med_cart_shadow_followed', 'truth_fragment'],
        nextEvent: 'n2_d_abandoned_chart',
        narration: '影子停在废弃诊室门前，像在等你替它敲门。',
      },
    ],
  },
  {
    id: 'n2_d_abandoned_chart',
    phase: 'dusk',
    timeMinute: 23 * 60 + 3,
    title: '废弃病历夹',
    image: HOSPITAL_ARCHIVE,
    description: [
      '护士站打印机吐出一张旧病历，纸张发黄，抬头是二十年前的仁爱医院。',
      '姓名栏被涂黑，职业栏写着：便利店夜班员工。',
    ],
    choices: [
      {
        text: '把旧病历夹进手记',
        effects: [
          { variable: 'awareness', operation: 'add', value: 10 },
          { variable: 'trust', operation: 'add', value: -5 },
        ],
        addFlags: ['n2_old_chart_kept', 'truth_fragment'],
        nextEvent: 'n2_d_three_rings',
        narration: '手记里被撕掉的位置正好能盖住这张病历。',
      },
      {
        text: '按废纸处理，丢进保密箱',
        effects: [
          { variable: 'trust', operation: 'add', value: 9 },
          { variable: 'awareness', operation: 'add', value: -3 },
        ],
        addFlags: ['n2_old_chart_discarded'],
        nextEvent: 'n2_d_three_rings',
        narration: '保密箱里传出碎纸机的声音，可箱子没有插电。',
      },
    ],
  },
  {
    id: 'n2_d_three_rings',
    phase: 'dusk',
    timeMinute: 23 * 60 + 10,
    title: '三声呼叫',
    image: HOSPITAL_CALL_LIGHT,
    description: [
      '23点刚过，呼叫灯连响三声。屏幕显示的床号是“走廊尽头”。',
      '规程要求三分钟内到场。手写规则说，23点后连响三声不要去。',
    ],
    soundEffect: 'phone-ring',
    choices: [
      {
        text: '按规程前往走廊尽头',
        effects: [
          { variable: 'trust', operation: 'add', value: 10 },
          { variable: 'danger', operation: 'add', value: 12 },
        ],
        addFlags: ['n2_three_rings_answered'],
        nextEvent: 'n2_d_whiteboard_names',
        narration: '你还没走到尽头，身后的护士站也响起同样三声。',
      },
      {
        text: '留在护士站，不回应三声呼叫',
        effects: [
          { variable: 'danger', operation: 'add', value: -6 },
          { variable: 'sanity', operation: 'add', value: 3 },
        ],
        addFlags: ['n2_three_rings_ignored'],
        nextEvent: 'n2_d_whiteboard_names',
        narration: '呼叫灯灭了。屏幕上多出一行小字：已确认你听见。',
      },
    ],
  },
  {
    id: 'n2_d_whiteboard_names',
    phase: 'dusk',
    timeMinute: 23 * 60 + 18,
    title: '白板名字',
    image: HOSPITAL_BED_12,
    description: [
      '病区白板写着今夜床位分布，十一行姓名都被黑笔划掉。',
      '最下面空着一行，行首已经写好你的姓。',
    ],
    choices: [
      {
        text: '擦掉自己的姓',
        effects: [
          { variable: 'sanity', operation: 'add', value: -4 },
          { variable: 'awareness', operation: 'add', value: 8 },
        ],
        addFlags: ['n2_name_erased_from_board', 'truth_fragment'],
        nextEvent: 'n2_d_sleeping_guard',
        narration: '白板被擦干净的位置渗出一点血色，像皮肤被磨破。',
      },
      {
        text: '核对行号：最下面不是空行，是被隐藏的12床',
        effects: [
          { variable: 'awareness', operation: 'add', value: 9 },
          { variable: 'sanity', operation: 'add', value: -3 },
        ],
        addFlags: ['n2_hidden_bed_12_noted', 'truth_fragment'],
        nextEvent: 'n2_d_sleeping_guard',
        narration: '你没有写下自己的值班号。白板最底行却自己补出“12床：待分配”。',
      },
      {
        text: '补全值班编号，假装只是排班',
        effects: [
          { variable: 'trust', operation: 'add', value: 9 },
          { variable: 'danger', operation: 'add', value: 3 },
        ],
        addFlags: ['n2_board_completed'],
        nextEvent: 'n2_d_sleeping_guard',
        narration: '编号写完后，其他十一行姓名同时变成了同一个字：前。',
      },
    ],
  },
  {
    id: 'n2_d_sleeping_guard',
    phase: 'dusk',
    timeMinute: 23 * 60 + 28,
    title: '睡着的保安',
    image: HOSPITAL_OLD_MAN,
    description: [
      '保安趴在急诊大厅门口，帽檐压得很低。',
      '他旁边的登记本摊开着，今晚访客第一行写着：老人，来查出院。',
    ],
    choices: [
      {
        text: '叫醒保安，核对访客登记',
        effects: [
          { variable: 'trust', operation: 'add', value: 6 },
          { variable: 'danger', operation: 'add', value: 5 },
        ],
        addFlags: ['n2_guard_woken'],
        nextEvent: 'n2_d_second_call_light',
        narration: '保安抬头时，你看见他的眼睛一直闭着。',
      },
      {
        text: '拍下登记本，不叫醒他',
        effects: [
          { variable: 'awareness', operation: 'add', value: 8 },
          { variable: 'danger', operation: 'add', value: -2 },
        ],
        addFlags: ['n2_visitor_log_photo', 'truth_fragment'],
        nextEvent: 'n2_d_second_call_light',
        narration: '照片里，老人登记了七百多个“今晚”。',
      },
    ],
  },
  {
    id: 'n2_d_second_call_light',
    phase: 'dusk',
    timeMinute: 23 * 60 + 42,
    title: '第二盏红灯',
    image: HOSPITAL_CALL_LIGHT,
    description: [
      '呼叫屏又亮了，这次是12床。',
      '病区没有12床。最末端的废弃诊室门牌却从“诊室”闪成了“12”。',
    ],
    choices: [
      {
        text: '在记录表上写“12床不存在”',
        effects: [
          { variable: 'awareness', operation: 'add', value: 7 },
          { variable: 'trust', operation: 'add', value: -4 },
        ],
        addFlags: ['n2_bed_12_denied', 'truth_fragment'],
        nextEvent: 'n2_d_midnight_threshold',
        narration: '写下“不存在”三个字后，走廊尽头有人笑了一声。',
      },
      {
        text: '按异常床位上报系统',
        effects: [
          { variable: 'trust', operation: 'add', value: 8 },
          { variable: 'danger', operation: 'add', value: 5 },
        ],
        addFlags: ['n2_bed_12_reported'],
        nextEvent: 'n2_d_midnight_threshold',
        narration: '系统回复：12床已入住，请保持安静。',
      },
    ],
  },
  {
    id: 'n2_d_midnight_threshold',
    phase: 'dusk',
    timeMinute: 23 * 60 + 58,
    title: '午夜交界',
    image: HOSPITAL_CORRIDOR,
    description: [
      '23:58，所有病房门缝下都漏出同一种白光。',
      '护士站电话没有响，听筒里却传出忙音，像整栋楼正在给某个地方拨号。',
    ],
    choices: [
      {
        text: '把手册、手记和病历压在台面上',
        effects: [
          { variable: 'awareness', operation: 'add', value: 5 },
          { variable: 'sanity', operation: 'add', value: 2 },
        ],
        addFlags: ['n2_all_notes_ready'],
        nextEvent: 'n2_m_triage_clock',
        narration: '午夜到来前一秒，手记自己翻到了被撕掉的位置。',
      },
      {
        text: '只留下公司夹板，准备按流程夜巡',
        effects: [
          { variable: 'trust', operation: 'add', value: 12 },
          { variable: 'awareness', operation: 'add', value: -3 },
        ],
        addFlags: ['n2_company_clipboard_ready'],
        nextEvent: 'n2_m_triage_clock',
        narration: '夹板很轻，轻得像里面没有纸，只有一层薄薄的皮。',
      },
    ],
  },
]
