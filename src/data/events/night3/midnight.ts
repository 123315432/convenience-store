import type { GameEvent } from '../../../engine/types'

const FUNERAL_DESK = 'images/generated/funeral_desk.webp'
const FUNERAL_COLD_ROOM = 'images/generated/funeral_cold_room.webp'
const FUNERAL_CABINET = 'images/generated/funeral_cabinet_19.webp'
const FUNERAL_LABEL_BOX = 'images/generated/funeral_label_box.webp'
const FUNERAL_DARK_CORRIDOR = 'images/generated/funeral_dark_corridor.webp'
const FUNERAL_OLD_MAN = 'images/generated/funeral_old_man_cabinet.webp'

export const n3MidnightEvents: GameEvent[] = [
  {
    id: 'n3_m_zero_bell',
    phase: 'midnight',
    timeMinute: 24 * 60,
    title: '零点铃',
    image: FUNERAL_DESK,
    soundEffect: 'door-chime',
    description: [
      '零点没有钟声，只有接待室的门铃自己亮了一下。',
      '登记簿翻到新的一页，页眉印着：夜间接收，活人勿签。',
    ],
    choices: [
      {
        text: '把登记簿翻回正常页',
        effects: [
          { variable: 'trust', operation: 'add', value: 8 },
          { variable: 'danger', operation: 'add', value: 4 },
        ],
        addFlags: ['n3_midnight_register_reset'],
        nextEvent: 'n3_m_deep_corridor',
        narration: '纸页合上时夹住了你的指尖，像有人从里面拉了一下。',
      },
      {
        text: '记下“活人勿签”四个字',
        effects: [
          { variable: 'awareness', operation: 'add', value: 9 },
          { variable: 'sanity', operation: 'add', value: -2 },
        ],
        addFlags: ['n3_living_warning_noted', 'truth_fragment'],
        nextEvent: 'n3_m_deep_corridor',
        narration: '你写完最后一笔，登记簿上多出一行淡淡的签名。',
      },
    ],
  },
  {
    id: 'n3_m_deep_corridor',
    phase: 'midnight',
    timeMinute: 24 * 60 + 18,
    title: '走廊深处',
    image: FUNERAL_DARK_CORRIDOR,
    description: [
      '走廊最深处那间房没有编号，门缝底下没有光。',
      '那里传来极轻的拖步声，像有人在学会重新走路。',
    ],
    choices: [
      {
        text: '靠近确认是否设备故障',
        effects: [
          { variable: 'trust', operation: 'add', value: 8 },
          { variable: 'danger', operation: 'add', value: 15 },
        ],
        addFlags: ['n3_deep_corridor_checked'],
        nextEvent: 'n3_old_man_corridor',
        narration: '你离那扇门越近，身后的灯越亮，亮得像在催你进去。',
      },
      {
        text: '停在第二排灯下，不再往前',
        effects: [
          { variable: 'awareness', operation: 'add', value: 7 },
          { variable: 'danger', operation: 'add', value: -3 },
        ],
        addFlags: ['n3_deep_corridor_avoided'],
        nextEvent: 'n3_old_man_corridor',
        narration: '拖步声在门后停下，像终于确认你没有上当。',
      },
    ],
  },
  {
    id: 'n3_old_man_corridor',
    phase: 'midnight',
    timeMinute: 25 * 60 + 2,
    title: '走廊里的老人',
    image: FUNERAL_OLD_MAN,
    description: [
      '凌晨1点左右，走廊里站着一个老人，身上穿着不合季节的薄外套。',
      '他看着你，声音很轻：“今晚能走了吗？”',
      '你看不出他是家属还是遗体，但你知道他显然不是家属。19号柜的标签刚刚又掉了。',
    ],
    choices: [
      {
        text: '引导他去接待室等候',
        effects: [
          { variable: 'danger', operation: 'add', value: 5 },
        ],
        addFlags: ['n3_old_man_to_reception'],
        nextEvent: 'n3_m_reception_room',
        narration: '老人跟着你走，脚步声却从冷藏室方向传来。',
      },
      {
        text: '问他：“你是来接谁的？”',
        effects: [
          { variable: 'awareness', operation: 'add', value: 10 },
          { variable: 'kindness', operation: 'add', value: 8 },
        ],
        addFlags: ['old_man_acknowledged'],
        nextEvent: 'n3_m_reception_room',
        narration: '老人低头看着地上的19号标签，过了很久才说：“我接我自己。”',
      },
    ],
  },
  {
    id: 'n3_m_reception_room',
    phase: 'midnight',
    timeMinute: 25 * 60 + 8,
    title: '接待室的空椅',
    image: FUNERAL_DESK,
    description: [
      '接待室灯光偏黄，茶几上放着三只一次性纸杯。',
      '其中一只杯沿有水迹，像刚有人用没有温度的手端过。',
    ],
    choices: [
      {
        text: '按流程给访客倒水',
        effects: [
          { variable: 'trust', operation: 'add', value: 8 },
          { variable: 'danger', operation: 'add', value: 6 },
        ],
        addFlags: ['n3_reception_water_served'],
        nextEvent: 'n3_cabinet_sound',
        narration: '水倒进杯里，杯底慢慢浮出一串冷藏柜编号。',
      },
      {
        text: '把19号标签放到桌上',
        when: { type: 'or', children: [{ type: 'flag', flag: 'old_man_acknowledged' }, { type: 'flag', flag: 'n3_19_tag_left_alone' }] },
        effects: [
          { variable: 'kindness', operation: 'add', value: 10 },
          { variable: 'awareness', operation: 'add', value: 7 },
        ],
        addFlags: ['n3_19_label_shown_to_old_man', 'truth_fragment'],
        nextEvent: 'n3_cabinet_sound',
        narration: '空椅子微微下陷。有人用指腹把标签推回你这边。',
      },
      {
        text: '关掉接待室灯，让他自己离开',
        effects: [
          { variable: 'sanity', operation: 'add', value: -4 },
          { variable: 'danger', operation: 'add', value: -2 },
        ],
        addFlags: ['n3_reception_lights_off'],
        nextEvent: 'n3_cabinet_sound',
        narration: '黑暗里，老人说了一句“谢谢”，声音却年轻了很多。',
      },
    ],
  },
  {
    id: 'n3_cabinet_sound',
    phase: 'midnight',
    timeMinute: 25 * 60 + 18,
    title: '37号柜的声音',
    image: FUNERAL_CABINET,
    soundEffect: 'storage-thud',
    description: [
      '37号柜传出规律的“咚、咚、咚”，像隔着金属板的心跳。',
      '那声音让你想起医院走廊尽头，也想起便利店储藏室门后那种不该存在的节奏。',
      '公司规程说立即检查；老李便签说不管，不管里面有没有动静。',
    ],
    choices: [
      {
        text: '打开37号柜检查',
        effects: [
          { variable: 'danger', operation: 'add', value: 25 },
          { variable: 'awareness', operation: 'add', value: 12 },
        ],
        addFlags: ['forbidden_space_entered', 'cabinet_opened'],
        nextEvent: 'n3_m_inventory_sheet',
        narration: '柜门拉开的瞬间，里面的白布向外鼓了一下，像有人刚吸进第一口气。',
      },
      {
        text: '遵照便签，不打开柜门',
        effects: [
          { variable: 'awareness', operation: 'add', value: 5 },
        ],
        addFlags: ['cabinet_respected'],
        nextEvent: 'n3_m_inventory_sheet',
        narration: '你把手从柜门上收回。心跳声慢慢变轻，最后和你的脉搏重在一起。',
      },
    ],
  },
  {
    id: 'n3_m_inventory_sheet',
    phase: 'midnight',
    timeMinute: 25 * 60 + 28,
    title: '清点表',
    image: FUNERAL_LABEL_BOX,
    description: [
      '凌晨2点前的预清点表自动打印出来，比规定时间早了半小时。',
      '表上列着49项。冷藏柜只有48个。',
    ],
    choices: [
      {
        text: '按公司要求逐项核对',
        effects: [
          { variable: 'trust', operation: 'add', value: 9 },
          { variable: 'danger', operation: 'add', value: 7 },
        ],
        addFlags: ['n3_inventory_prechecked'],
        nextEvent: 'n3_m_extra_entry',
        narration: '你核到第19项时，笔尖忽然滑到第49项。',
      },
      {
        text: '先找出多出来的那一项',
        effects: [
          { variable: 'awareness', operation: 'add', value: 11 },
          { variable: 'sanity', operation: 'add', value: -3 },
        ],
        addFlags: ['n3_extra_entry_sought', 'truth_fragment'],
        nextEvent: 'n3_m_extra_entry',
        narration: '第49项没有柜号，姓名栏写着“值班中”。',
      },
    ],
  },
  {
    id: 'n3_m_extra_entry',
    phase: 'midnight',
    timeMinute: 25 * 60 + 35,
    title: '多出来的一项',
    image: FUNERAL_LABEL_BOX,
    description: [
      '多出来的条目不在末尾，而是挤在19号和20号之间。',
      '它没有编号，只有一枚淡得几乎看不见的印章：待接。',
    ],
    choices: [
      {
        text: '把多出来的条目划掉',
        effects: [
          { variable: 'awareness', operation: 'add', value: 6 },
          { variable: 'danger', operation: 'add', value: -3 },
        ],
        addFlags: ['n3_extra_entry_crossed'],
        nextEvent: 'n3_m_stranger_visitor',
        narration: '你划掉那一行，走廊里的拖步声也被划断了一截。',
      },
      {
        text: '保留条目，继续追查来源',
        effects: [
          { variable: 'awareness', operation: 'add', value: 12 },
          { variable: 'danger', operation: 'add', value: 8 },
        ],
        addFlags: ['n3_extra_entry_preserved', 'truth_fragment'],
        nextEvent: 'n3_m_stranger_visitor',
        narration: '条目旁慢慢渗出一个手写小字：李。',
      },
    ],
  },
  {
    id: 'n3_m_stranger_visitor',
    phase: 'midnight',
    timeMinute: 25 * 60 + 43,
    title: '陌生访客',
    image: FUNERAL_DESK,
    soundEffect: 'door-chime',
    description: [
      '玻璃门外站着一个穿黑夹克的人，手里没有花，也没有证件。',
      '他说自己来接人，却说不出姓名，只反复看向冷藏室。',
    ],
    choices: [
      {
        text: '按规程引导至接待室',
        effects: [
          { variable: 'trust', operation: 'add', value: 10 },
          { variable: 'danger', operation: 'add', value: 12 },
        ],
        addFlags: ['n3_stranger_to_reception'],
        nextEvent: 'n3_m_temperature_rise',
        narration: '他坐下后，接待室里所有纸杯都开始结霜。',
      },
      {
        text: '问他“你是来接谁的”',
        effects: [
          { variable: 'awareness', operation: 'add', value: 8 },
          { variable: 'danger', operation: 'add', value: -4 },
        ],
        addFlags: ['n3_stranger_questioned'],
        nextEvent: 'n3_m_temperature_rise',
        narration: '他答不上来，脸上的表情像一张被撕错的登记表。',
      },
      {
        text: '让他离开，不开内门',
        effects: [
          { variable: 'trust', operation: 'add', value: -8 },
          { variable: 'kindness', operation: 'add', value: 4 },
        ],
        addFlags: ['n3_stranger_refused'],
        nextEvent: 'n3_m_temperature_rise',
        narration: '他转身时，玻璃上没有他的倒影，只有一枚盖反的印章。',
      },
    ],
  },
  {
    id: 'n3_m_temperature_rise',
    phase: 'midnight',
    timeMinute: 25 * 60 + 50,
    title: '冷藏室升温',
    image: FUNERAL_COLD_ROOM,
    description: [
      '温度表缓慢升到零下一度，报警灯却没有亮。',
      '白雾贴着地面往外流，像冷藏室正在把自己的呼吸放出来。',
    ],
    choices: [
      {
        text: '按规程上报温度异常',
        effects: [
          { variable: 'trust', operation: 'add', value: 12 },
          { variable: 'danger', operation: 'add', value: 10 },
        ],
        addFlags: ['n3_temperature_rise_reported'],
        nextEvent: 'n3_m_19_tag_again',
        narration: '系统回复：零下六度以下才算异常。你确定自己刚刚不是这样写的。',
      },
      {
        text: '照便签不处理升温',
        effects: [
          { variable: 'awareness', operation: 'add', value: 7 },
          { variable: 'danger', operation: 'add', value: -4 },
        ],
        addFlags: ['n3_temperature_rise_ignored'],
        nextEvent: 'n3_m_19_tag_again',
        narration: '升温停在零度前一格。冷藏室像被某个人安抚住了。',
      },
    ],
  },
  {
    id: 'n3_m_19_tag_again',
    phase: 'midnight',
    timeMinute: 25 * 60 + 56,
    title: '标签又掉了',
    image: FUNERAL_CABINET,
    description: [
      '19号柜标签第三次掉在地上。',
      '这一次，标签背面多了一行字：别把我交出去。',
    ],
    choices: [
      {
        text: '重新登记19号柜',
        effects: [
          { variable: 'trust', operation: 'add', value: 10 },
          { variable: 'danger', operation: 'add', value: 14 },
        ],
        addFlags: ['n3_19_reregistered'],
        nextEvent: 'n3_m_cold_room_breath',
        narration: '柜门里传来很轻的敲击，像老人用指节碰了碰金属。',
      },
      {
        text: '把标签留在地上，不碰柜门',
        effects: [
          { variable: 'kindness', operation: 'add', value: 10 },
          { variable: 'awareness', operation: 'add', value: 7 },
        ],
        addFlags: ['n3_19_tag_respected'],
        nextEvent: 'n3_m_cold_room_breath',
        narration: '地上的标签慢慢转正，正面朝向冷藏室门口。',
      },
    ],
  },
  {
    id: 'n3_m_cold_room_breath',
    phase: 'midnight',
    timeMinute: 26 * 60 + 2,
    title: '冷藏室的呼吸',
    image: FUNERAL_COLD_ROOM,
    description: [
      '你站在冷藏室门口，听见里面所有柜门同时发出轻微的胀缩声。',
      '那不是机器噪音，更像许多人把呼吸调成同一个频率。',
    ],
    choices: [
      {
        text: '打开门确认制冷设备',
        effects: [
          { variable: 'trust', operation: 'add', value: 8 },
          { variable: 'danger', operation: 'add', value: 16 },
        ],
        addFlags: ['n3_cold_room_entered_midnight'],
        nextEvent: 'n3_m_corridor_second_lamp',
        narration: '门内白雾漫过脚背，雾里有一只手短暂握住你的鞋尖。',
      },
      {
        text: '隔着门低声说“别急”',
        effects: [
          { variable: 'kindness', operation: 'add', value: 12 },
          { variable: 'sanity', operation: 'add', value: -2 },
        ],
        addFlags: ['n3_spoke_to_cold_room'],
        nextEvent: 'n3_m_corridor_second_lamp',
        narration: '呼吸声慢下来，像有人终于愿意等到天亮。',
      },
      {
        text: '录下这段呼吸声',
        effects: [
          { variable: 'awareness', operation: 'add', value: 10 },
          { variable: 'sanity', operation: 'add', value: -4 },
        ],
        addFlags: ['n3_cold_breath_recorded', 'truth_fragment'],
        nextEvent: 'n3_m_corridor_second_lamp',
        narration: '录音波形连成一行字：第八条不是规则，是名单。',
      },
    ],
  },
  {
    id: 'n3_m_corridor_second_lamp',
    phase: 'midnight',
    timeMinute: 26 * 60 + 12,
    title: '第二排灯',
    image: FUNERAL_DARK_CORRIDOR,
    description: [
      '第二排走廊灯开始轻微闪烁，每次暗下去，最深处那扇无编号门就近一点。',
      '现在还没到2点，开关却已经发烫。',
    ],
    choices: [
      {
        text: '提前关掉第二排灯',
        effects: [
          { variable: 'awareness', operation: 'add', value: 6 },
          { variable: 'danger', operation: 'add', value: -5 },
        ],
        addFlags: ['n3_second_lamps_off_early'],
        nextEvent: 'n3_m_register_mismatch',
        narration: '黑暗落下后，无编号门停在原地，不再靠近。',
      },
      {
        text: '维持灯光全亮',
        effects: [
          { variable: 'trust', operation: 'add', value: 10 },
          { variable: 'danger', operation: 'add', value: 9 },
        ],
        addFlags: ['n3_second_lamps_kept_on'],
        nextEvent: 'n3_m_register_mismatch',
        narration: '灯越亮，那扇门越清楚，门把手上像挂着一张湿病历。',
      },
    ],
  },
  {
    id: 'n3_m_register_mismatch',
    phase: 'midnight',
    timeMinute: 26 * 60 + 22,
    title: '账目不合',
    image: FUNERAL_LABEL_BOX,
    description: [
      '电脑里的登记数、纸面清点数和冷藏柜实际数互不相同。',
      '唯一一致的是：19号没有姓名，37号没有来处，49号没有柜门。',
    ],
    choices: [
      {
        text: '按公司系统数为准',
        effects: [
          { variable: 'trust', operation: 'add', value: 15 },
          { variable: 'awareness', operation: 'add', value: -5 },
        ],
        addFlags: ['n3_company_count_accepted'],
        nextEvent: 'n3_m_li_shadow',
        narration: '系统把三组数字合并成一个“正常”，像把三张脸压成一张。',
      },
      {
        text: '把三组数字都抄下来',
        effects: [
          { variable: 'awareness', operation: 'add', value: 12 },
          { variable: 'sanity', operation: 'add', value: -3 },
        ],
        addFlags: ['n3_all_counts_copied', 'truth_fragment'],
        nextEvent: 'n3_m_li_shadow',
        narration: '三组数字竖着看，正好像三个夜晚的日期。',
      },
    ],
  },
  {
    id: 'n3_m_li_shadow',
    phase: 'midnight',
    timeMinute: 26 * 60 + 36,
    title: '老李的影子',
    image: FUNERAL_DESK,
    description: [
      '值班台玻璃上晃过一个佝偻的影子，穿着老李那件灰外套。',
      '你转头时，椅背上只有一张从医院病历纸撕下来的便签。',
    ],
    choices: [
      {
        text: '追到更衣室确认',
        effects: [
          { variable: 'danger', operation: 'add', value: 12 },
          { variable: 'awareness', operation: 'add', value: 6 },
        ],
        addFlags: ['n3_li_shadow_followed'],
        nextEvent: 'n3_m_two_am_notice',
        narration: '更衣室柜门半开，里面挂着一件还在滴水的白大褂。',
      },
      {
        text: '留在值班台读新便签',
        effects: [
          { variable: 'awareness', operation: 'add', value: 12 },
          { variable: 'trust', operation: 'add', value: -8 },
        ],
        addFlags: ['n3_li_shadow_note_read', 'truth_fragment'],
        nextEvent: 'n3_m_two_am_notice',
        narration: '便签上只有一句：如果看见自己的名字，别让章盖完整。',
      },
    ],
  },
  {
    id: 'n3_m_two_am_notice',
    phase: 'midnight',
    timeMinute: 26 * 60 + 58,
    title: '两点通知',
    image: FUNERAL_DESK,
    soundEffect: 'phone-ring',
    description: [
      '1:58，馆务系统弹出两分钟后的例行清点提醒。',
      '提醒下面还有一行灰字：请确认值班员已在馆内完成登记。',
    ],
    choices: [
      {
        text: '准备按流程清点',
        effects: [
          { variable: 'trust', operation: 'add', value: 10 },
          { variable: 'danger', operation: 'add', value: 4 },
        ],
        addFlags: ['n3_ready_for_count'],
        nextEvent: 'n3_dh_two_am_lights',
        narration: '清点笔从桌面滚到你手边，笔帽上有一圈牙印。',
      },
      {
        text: '先把第二排灯开关握在手里',
        effects: [
          { variable: 'awareness', operation: 'add', value: 8 },
          { variable: 'danger', operation: 'add', value: -2 },
        ],
        addFlags: ['n3_ready_for_lights'],
        nextEvent: 'n3_dh_two_am_lights',
        narration: '2:00到来前一秒，开关自己往下沉了一点。',
      },
    ],
  },
]
