import type { GameEvent } from '../../../engine/types'

const FUNERAL_DESK = 'images/generated/funeral_desk.webp'
const FUNERAL_COLD_ROOM = 'images/generated/funeral_cold_room.webp'
const FUNERAL_CABINET = 'images/generated/funeral_cabinet_19.webp'
const FUNERAL_LABEL_BOX = 'images/generated/funeral_label_box.webp'
const FUNERAL_DARK_CORRIDOR = 'images/generated/funeral_dark_corridor.webp'

export const n3DuskEvents: GameEvent[] = [
  {
    id: 'n3_d_handover_log',
    phase: 'dusk',
    timeMinute: 22 * 60 + 5,
    title: '交班记录',
    image: FUNERAL_DESK,
    description: [
      '交班册摊在值班台上，上一班只写了四个字：柜门正常。',
      '笔尖停在37号柜那一行，墨水还湿，像有人刚刚从这里离开。',
    ],
    choices: [
      {
        text: '按交班册逐项核对',
        effects: [
          { variable: 'trust', operation: 'add', value: 8 },
          { variable: 'danger', operation: 'add', value: 2 },
        ],
        addFlags: ['n3_handover_logged'],
        nextEvent: 'n3_li_smell_clue',
        narration: '你把“柜门正常”抄了一遍，字迹却比上一行浅。',
      },
      {
        text: '先翻老李留下的便签',
        effects: [
          { variable: 'awareness', operation: 'add', value: 6 },
          { variable: 'trust', operation: 'add', value: -4 },
        ],
        addFlags: ['n3_li_note_prioritized'],
        nextEvent: 'n3_li_smell_clue',
        narration: '便签被压在空茶杯下面，杯底有一圈很淡的白色水痕。',
      },
    ],
  },
  {
    id: 'n3_li_smell_clue',
    phase: 'dusk',
    timeMinute: 22 * 60 + 10,
    title: '便签的气味',
    image: FUNERAL_DESK,
    description: [
      '你翻看老李的便签，纸面有一股消毒水味，不像殡仪馆常用的味道，更像医院走廊。',
      '纸背印着被裁掉的病历格线。最后一条便签被撕掉了，只剩墨水渗透的压痕。',
      '压痕是一个8字开头的条目，后面的字被人用指甲刮花，辨认不出来。',
    ],
    choices: [
      {
        text: '仔细研究气味和纸张来源',
        effects: [
          { variable: 'awareness', operation: 'add', value: 12 },
        ],
        addFlags: ['author_fate_clue', 'li_hospital_connection'],
        nextEvent: 'n3_d_cold_room_first',
        narration: '你在纸角看见“仁爱医院”四个淡字，像从上一夜渗到这一夜。',
      },
      {
        text: '把便签夹好，继续工作',
        effects: [
          { variable: 'trust', operation: 'add', value: 3 },
        ],
        addFlags: ['n3_li_note_put_away'],
        nextEvent: 'n3_d_cold_room_first',
        narration: '便签被夹进规程时，纸页里传出很轻的摩擦声。',
      },
    ],
  },
  {
    id: 'n3_d_cold_room_first',
    phase: 'dusk',
    timeMinute: 22 * 60 + 16,
    title: '第一次巡冷藏室',
    image: FUNERAL_COLD_ROOM,
    description: [
      '冷藏室门缝往外吐白雾，温度表停在零下四度。',
      '三排柜门沉默地贴在墙上，编号像一排闭着的眼睛。',
    ],
    choices: [
      {
        text: '按规程记录温度并上报正常',
        effects: [
          { variable: 'trust', operation: 'add', value: 8 },
          { variable: 'awareness', operation: 'add', value: -2 },
        ],
        addFlags: ['n3_cold_room_logged'],
        nextEvent: 'n3_d_cabinet_37_register',
        narration: '系统自动回执：本馆夜间温度稳定。',
      },
      {
        text: '把温度和便签第六条对照',
        effects: [
          { variable: 'awareness', operation: 'add', value: 8 },
          { variable: 'sanity', operation: 'add', value: -2 },
        ],
        addFlags: ['n3_temperature_rule_compared', 'truth_fragment'],
        nextEvent: 'n3_d_cabinet_37_register',
        narration: '便签说升温正常，可这里太冷，冷得像在等人犯错。',
      },
    ],
  },
  {
    id: 'n3_d_cabinet_37_register',
    phase: 'dusk',
    timeMinute: 22 * 60 + 23,
    title: '37号柜登记',
    image: FUNERAL_CABINET,
    description: [
      '37号柜的登记单夹在透明板下，姓名栏空着，接收时间却已经写好：23:40。',
      '公司规程说今晚会送来一具，按正常程序处理。老李写的第一条只有一句：不要开。',
    ],
    choices: [
      {
        text: '提前填好接收编号',
        effects: [
          { variable: 'trust', operation: 'add', value: 10 },
          { variable: 'danger', operation: 'add', value: 4 },
        ],
        addFlags: ['n3_cabinet_37_pre_registered'],
        nextEvent: 'n3_d_corridor_lamps',
        narration: '编号落笔后，柜门里传来一次很轻的回响。',
      },
      {
        text: '只写时间，不填姓名',
        effects: [
          { variable: 'awareness', operation: 'add', value: 6 },
          { variable: 'trust', operation: 'add', value: -3 },
        ],
        addFlags: ['n3_cabinet_37_name_blank'],
        nextEvent: 'n3_d_corridor_lamps',
        narration: '空白姓名栏在灯下发白，像一小块没有盖上的皮肤。',
      },
    ],
  },
  {
    id: 'n3_d_corridor_lamps',
    phase: 'dusk',
    timeMinute: 22 * 60 + 30,
    title: '走廊灯',
    image: FUNERAL_DARK_CORRIDOR,
    description: [
      '走廊灯一共三排，最深处那排有一盏总比其他灯慢半拍亮起。',
      '规程要求全程开启。便签却写着凌晨2点要关掉第二排。',
    ],
    choices: [
      {
        text: '检查总闸，确认全亮',
        effects: [
          { variable: 'trust', operation: 'add', value: 8 },
          { variable: 'danger', operation: 'add', value: 3 },
        ],
        addFlags: ['n3_lamps_all_on'],
        nextEvent: 'n3_d_first_sound',
        narration: '总闸标签很新，第二排灯的开关却有被反复触摸过的油光。',
      },
      {
        text: '记下第二排灯的开关位置',
        effects: [
          { variable: 'awareness', operation: 'add', value: 7 },
          { variable: 'sanity', operation: 'add', value: -1 },
        ],
        addFlags: ['n3_second_row_lamp_marked'],
        nextEvent: 'n3_d_first_sound',
        narration: '你用指甲在开关边缘划了一下，塑料下面露出旧的黑痕。',
      },
    ],
  },
  {
    id: 'n3_d_first_sound',
    phase: 'dusk',
    timeMinute: 22 * 60 + 38,
    title: '第一次声音',
    image: FUNERAL_DARK_CORRIDOR,
    soundEffect: 'storage-thud',
    description: [
      '走廊最深处传来“咚”的一声，不重，却让整排柜门同时轻轻震了一下。',
      '声音只响一次，像有人试着确认你会不会过去。',
    ],
    choices: [
      {
        text: '按规程立刻过去检查',
        effects: [
          { variable: 'trust', operation: 'add', value: 9 },
          { variable: 'danger', operation: 'add', value: 12 },
        ],
        addFlags: ['n3_first_sound_checked'],
        nextEvent: 'n3_d_temperature_report',
        narration: '你走到半途，声音从你身后的值班台下又响了一次。',
      },
      {
        text: '照便签不回应声音',
        effects: [
          { variable: 'awareness', operation: 'add', value: 5 },
          { variable: 'danger', operation: 'add', value: -3 },
        ],
        addFlags: ['n3_first_sound_ignored'],
        nextEvent: 'n3_d_temperature_report',
        narration: '那声响停住了，像一口气被硬生生憋回柜子里。',
      },
    ],
  },
  {
    id: 'n3_d_temperature_report',
    phase: 'dusk',
    timeMinute: 22 * 60 + 45,
    title: '温度报表',
    image: FUNERAL_COLD_ROOM,
    description: [
      '电脑弹出冷藏室日报，曲线在21:59以前平稳，22:00后忽然像心电图一样起伏。',
      '最新温度是零下三度，系统标成绿色。',
    ],
    choices: [
      {
        text: '提交系统日报',
        effects: [
          { variable: 'trust', operation: 'add', value: 10 },
          { variable: 'awareness', operation: 'add', value: -2 },
        ],
        addFlags: ['n3_temperature_report_submitted'],
        nextEvent: 'n3_d_label_box',
        narration: '提交后，曲线自动被抹平，像什么都没有发生过。',
      },
      {
        text: '截图保存异常曲线',
        effects: [
          { variable: 'awareness', operation: 'add', value: 10 },
          { variable: 'sanity', operation: 'add', value: -2 },
        ],
        addFlags: ['n3_temperature_graph_saved', 'truth_fragment'],
        nextEvent: 'n3_d_label_box',
        narration: '截图里曲线多出一段你没看见的峰值，时间标着明天凌晨。',
      },
    ],
  },
  {
    id: 'n3_d_label_box',
    phase: 'dusk',
    timeMinute: 22 * 60 + 52,
    title: '标签盒',
    image: FUNERAL_LABEL_BOX,
    description: [
      '抽屉里放着一盒备用标签，号码从1到48整齐排列。',
      '唯独19号标签厚了一截，像被人撕下又贴回去很多次。',
    ],
    choices: [
      {
        text: '拿出19号备用标签',
        effects: [
          { variable: 'danger', operation: 'add', value: 6 },
          { variable: 'awareness', operation: 'add', value: 5 },
        ],
        addFlags: ['n3_19_label_taken'],
        nextEvent: 'n3_d_family_register',
        narration: '标签背面粘着一根白发，轻得几乎没有重量。',
      },
      {
        text: '不碰19号，只检查其他标签',
        effects: [
          { variable: 'danger', operation: 'add', value: -2 },
          { variable: 'awareness', operation: 'add', value: 4 },
        ],
        addFlags: ['n3_19_label_avoided'],
        nextEvent: 'n3_d_family_register',
        narration: '你合上抽屉时，里面有一张标签自己轻轻翘起。',
      },
    ],
  },
  {
    id: 'n3_d_family_register',
    phase: 'dusk',
    timeMinute: 23 * 60,
    title: '家属登记簿',
    image: FUNERAL_DESK,
    description: [
      '接待室的登记簿空了三页，上一位家属的签名被水洇开，只剩一个“接”字。',
      '门外没有人，感应铃却亮了一下。',
    ],
    choices: [
      {
        text: '按规程打开接待室灯',
        effects: [
          { variable: 'trust', operation: 'add', value: 8 },
          { variable: 'danger', operation: 'add', value: 5 },
        ],
        addFlags: ['n3_reception_ready'],
        nextEvent: 'n3_d_monitor_delay',
        narration: '接待室沙发微微凹下去，像刚有人坐起来。',
      },
      {
        text: '在登记簿旁写下“请说明来接谁”',
        effects: [
          { variable: 'awareness', operation: 'add', value: 6 },
          { variable: 'kindness', operation: 'add', value: 3 },
        ],
        addFlags: ['n3_reception_question_prepared'],
        nextEvent: 'n3_d_monitor_delay',
        narration: '墨水还没干，纸背已经透出一个很老的指印。',
      },
    ],
  },
  {
    id: 'n3_d_monitor_delay',
    phase: 'dusk',
    timeMinute: 23 * 60 + 10,
    title: '监控延迟',
    image: FUNERAL_COLD_ROOM,
    description: [
      '监控屏把冷藏室分成四格。你抬手，画面里的你慢了两秒。',
      '只有19号柜那一格没有延迟，像它一直看着现在。',
    ],
    choices: [
      {
        text: '把延迟写进设备记录',
        effects: [
          { variable: 'trust', operation: 'add', value: 7 },
          { variable: 'danger', operation: 'add', value: 4 },
        ],
        addFlags: ['n3_monitor_delay_logged'],
        nextEvent: 'n3_d_37_delivery',
        narration: '系统自动补全：监控设备运行正常。',
      },
      {
        text: '盯住19号柜那一格',
        effects: [
          { variable: 'awareness', operation: 'add', value: 11 },
          { variable: 'sanity', operation: 'add', value: -3 },
        ],
        addFlags: ['n3_19_monitor_noted', 'truth_fragment'],
        nextEvent: 'n3_d_37_delivery',
        narration: '画面里，19号柜标签已经掉在地上。现实里它还贴着。',
      },
    ],
  },
  {
    id: 'n3_d_37_delivery',
    phase: 'dusk',
    timeMinute: 23 * 60 + 40,
    title: '37号柜送达',
    image: FUNERAL_CABINET,
    soundEffect: 'door-chime',
    description: [
      '后门响了三下。两个穿灰色工作服的人推来密封担架，脸被口罩和帽檐遮住。',
      '他们没有签名，只把37号柜的封条放在值班台上。',
    ],
    choices: [
      {
        text: '按公司流程接收并签字',
        effects: [
          { variable: 'trust', operation: 'add', value: 14 },
          { variable: 'danger', operation: 'add', value: 7 },
        ],
        addFlags: ['n3_37_received_by_procedure'],
        nextEvent: 'n3_d_19_tag_falls',
        narration: '你签完字，两名工人同时低头看了一眼你的工牌。',
      },
      {
        text: '要求他们补写姓名',
        effects: [
          { variable: 'awareness', operation: 'add', value: 9 },
          { variable: 'trust', operation: 'add', value: -5 },
        ],
        addFlags: ['n3_delivery_names_requested', 'truth_fragment'],
        nextEvent: 'n3_d_19_tag_falls',
        narration: '其中一人写下“来接的人”，另一个把那行字划掉。',
      },
    ],
  },
  {
    id: 'n3_d_19_tag_falls',
    phase: 'dusk',
    timeMinute: 23 * 60 + 47,
    title: '19号标签',
    image: FUNERAL_LABEL_BOX,
    description: [
      '担架推进冷藏室时，19号柜的标签无声落下。',
      '它不是被风吹掉的。白色标签在地上翻了一面，背面写着一个小小的“等”。',
    ],
    choices: [
      {
        text: '重新贴好并封存记录',
        effects: [
          { variable: 'trust', operation: 'add', value: 10 },
          { variable: 'danger', operation: 'add', value: 8 },
        ],
        addFlags: ['n3_19_tag_resealed'],
        nextEvent: 'n3_d_company_call',
        narration: '标签刚贴上，边角就慢慢翘起，像在抗拒你的手。',
      },
      {
        text: '照便签不碰19号柜',
        effects: [
          { variable: 'awareness', operation: 'add', value: 8 },
          { variable: 'kindness', operation: 'add', value: 5 },
        ],
        addFlags: ['n3_19_tag_left_alone'],
        nextEvent: 'n3_d_company_call',
        narration: '标签停在地上，没有再动。你却听见柜内有人松了一口气。',
      },
    ],
  },
  {
    id: 'n3_d_company_call',
    phase: 'dusk',
    timeMinute: 23 * 60 + 51,
    title: '公司来电',
    image: FUNERAL_DESK,
    soundEffect: 'phone-ring',
    description: [
      '值班电话响起，屏幕显示“馆务中心”。',
      '对方只问了一句：“37号柜是否已按正常程序处理？”背景里有人在很远的地方哭。',
    ],
    choices: [
      {
        text: '回答“已按流程处理”',
        effects: [
          { variable: 'trust', operation: 'add', value: 15 },
          { variable: 'awareness', operation: 'add', value: -4 },
        ],
        addFlags: ['n3_company_confirmed'],
        nextEvent: 'n3_d_rule_conflict',
        narration: '电话那头说“很好”，然后传来盖章的声音。',
      },
      {
        text: '反问37号柜为什么没有姓名',
        effects: [
          { variable: 'trust', operation: 'add', value: -12 },
          { variable: 'awareness', operation: 'add', value: 12 },
        ],
        addFlags: ['n3_company_questioned', 'truth_fragment'],
        nextEvent: 'n3_d_rule_conflict',
        narration: '电话静了一秒。对方换成老李的声音说：“别问到第八条。”',
      },
    ],
  },
  {
    id: 'n3_d_rule_conflict',
    phase: 'dusk',
    timeMinute: 23 * 60 + 55,
    title: '早期矛盾',
    image: FUNERAL_LABEL_BOX,
    description: [
      '你把规程和便签摊开。它们不是互相补充，而是在同一个夜晚互相否认。',
      '37号柜、走廊灯、清点表、19号柜，每一条都像一扇只开半边的门。',
    ],
    choices: [
      {
        text: '圈出所有冲突，按便签旁注编号',
        effects: [
          { variable: 'awareness', operation: 'add', value: 12 },
          { variable: 'sanity', operation: 'add', value: -3 },
        ],
        addFlags: ['n3_rule_conflicts_marked', 'truth_fragment'],
        nextEvent: 'n3_d_midnight_threshold',
        narration: '八条规则连成一圈，圈心正好压在“入职日期”四个字上。',
      },
      {
        text: '把便签收进抽屉，今晚只按规程',
        effects: [
          { variable: 'trust', operation: 'add', value: 18 },
          { variable: 'awareness', operation: 'add', value: -6 },
        ],
        addFlags: ['n3_company_path_declared'],
        nextEvent: 'n3_d_midnight_threshold',
        narration: '抽屉合上后，里面的纸发出一声很轻的叹息。',
      },
      {
        text: '把规程和便签都留在台面上',
        effects: [
          { variable: 'awareness', operation: 'add', value: 7 },
          { variable: 'kindness', operation: 'add', value: 4 },
        ],
        addFlags: ['n3_both_rules_kept'],
        nextEvent: 'n3_d_midnight_threshold',
        narration: '两张纸边缘慢慢贴在一起，像两个人在黑暗里握手。',
      },
    ],
  },
  {
    id: 'n3_d_midnight_threshold',
    phase: 'dusk',
    timeMinute: 23 * 60 + 59,
    title: '午夜前',
    image: FUNERAL_COLD_ROOM,
    description: [
      '23:59，馆内所有电子钟同时慢了一秒。',
      '冷藏室里有东西跟着那一秒停住，又在午夜到来前重新开始呼吸。',
    ],
    choices: [
      {
        text: '守在值班台，等午夜过去',
        effects: [
          { variable: 'sanity', operation: 'add', value: 2 },
          { variable: 'danger', operation: 'add', value: -2 },
        ],
        addFlags: ['n3_waited_for_midnight'],
        nextEvent: 'n3_m_zero_bell',
        narration: '钟声没有响。你却清楚地知道，午夜已经进来了。',
      },
      {
        text: '去冷藏室门口听最后一次',
        effects: [
          { variable: 'awareness', operation: 'add', value: 6 },
          { variable: 'sanity', operation: 'add', value: -4 },
        ],
        addFlags: ['n3_listened_before_midnight'],
        nextEvent: 'n3_m_zero_bell',
        narration: '门后传来很多人的呼吸，整齐得像同一具身体。',
      },
    ],
  },
]
