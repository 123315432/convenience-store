import type { GameEvent } from '../../../engine/types'

const FUNERAL_DESK = 'images/generated/funeral_desk.webp'
const FUNERAL_COLD_ROOM = 'images/generated/funeral_cold_room.webp'
const FUNERAL_CABINET = 'images/generated/funeral_cabinet_19.webp'
const FUNERAL_LABEL_BOX = 'images/generated/funeral_label_box.webp'
const FUNERAL_DARK_CORRIDOR = 'images/generated/funeral_dark_corridor.webp'
const FUNERAL_OLD_MAN = 'images/generated/funeral_old_man_cabinet.webp'

export const n3DawnHellEvents: GameEvent[] = [
  {
    id: 'n3_dh_two_am_lights',
    phase: 'dawn_hell',
    timeMinute: 26 * 60,
    title: '凌晨两点',
    image: FUNERAL_DARK_CORRIDOR,
    description: [
      '2:00，走廊灯同时亮到刺眼，冷藏柜的金属边缘泛出白光。',
      '第二排灯的开关在你掌心下轻轻发抖。',
    ],
    choices: [
      {
        text: '按便签关掉第二排灯',
        effects: [
          { variable: 'awareness', operation: 'add', value: 8 },
          { variable: 'danger', operation: 'add', value: -8 },
        ],
        addFlags: ['n3_second_row_off_at_two'],
        nextEvent: 'n3_dh_second_row_dark',
        narration: '第二排灯灭掉后，最深处那间房像被黑暗重新缝回墙里。',
      },
      {
        text: '按规程保持灯光全亮',
        effects: [
          { variable: 'trust', operation: 'add', value: 12 },
          { variable: 'danger', operation: 'add', value: 14 },
        ],
        addFlags: ['n3_lights_all_on_at_two'],
        nextEvent: 'n3_dh_second_row_dark',
        narration: '灯光越亮，冷藏柜里的影子越清楚，每一格都像有人站着。',
      },
    ],
  },
  {
    id: 'n3_dh_second_row_dark',
    phase: 'dawn_hell',
    timeMinute: 26 * 60 + 6,
    title: '第二排黑暗',
    image: FUNERAL_DARK_CORRIDOR,
    description: [
      '第二排灯下的黑暗没有扩散，只静静横在走廊中间。',
      '你听见黑暗里有人数数，从一数到十九，又从十九倒回一。',
    ],
    choices: [
      {
        text: '沿黑暗边缘走过去',
        effects: [
          { variable: 'awareness', operation: 'add', value: 7 },
          { variable: 'sanity', operation: 'add', value: -3 },
        ],
        addFlags: ['n3_walked_dark_edge'],
        nextEvent: 'n3_dh_inventory_count',
        narration: '你的影子留在灯外，比你晚一步才跟上来。',
      },
      {
        text: '打开手机照明',
        effects: [
          { variable: 'trust', operation: 'add', value: 6 },
          { variable: 'danger', operation: 'add', value: 10 },
        ],
        addFlags: ['n3_phone_light_used'],
        nextEvent: 'n3_dh_inventory_count',
        narration: '手机光照进黑暗，照出一排没有脸的家属。',
      },
    ],
  },
  {
    id: 'n3_dh_inventory_count',
    phase: 'dawn_hell',
    timeMinute: 26 * 60 + 14,
    title: '例行清点',
    image: FUNERAL_CABINET,
    description: [
      '清点从1号柜开始。每拉开一次目视窗，里面的白布都比上一次更像人脸。',
      '清到19号时，你发现登记表的编号跳到了20号。',
    ],
    choices: [
      {
        text: '照规程补上19号记录',
        effects: [
          { variable: 'trust', operation: 'add', value: 12 },
          { variable: 'danger', operation: 'add', value: 12 },
        ],
        addFlags: ['n3_19_record_repaired'],
        nextEvent: 'n3_dh_extra_item_cross',
        narration: '你写下19，柜门里立刻响起很轻的一声“不”。',
      },
      {
        text: '跳过19号，继续清点',
        effects: [
          { variable: 'awareness', operation: 'add', value: 8 },
          { variable: 'kindness', operation: 'add', value: 8 },
        ],
        addFlags: ['n3_19_skipped_by_note'],
        nextEvent: 'n3_dh_extra_item_cross',
        narration: '你绕过19号时，落在地上的标签轻轻贴住你的鞋尖，又松开。',
      },
    ],
  },
  {
    id: 'n3_dh_extra_item_cross',
    phase: 'dawn_hell',
    timeMinute: 26 * 60 + 22,
    title: '划掉多项',
    image: FUNERAL_LABEL_BOX,
    description: [
      '清点表末尾多出三行空白条目，姓名栏都盖着半枚红章。',
      '半枚红章拼起来，像“已归档”的前两个字。',
    ],
    choices: [
      {
        text: '把多出来的条目逐一划掉',
        effects: [
          { variable: 'awareness', operation: 'add', value: 8 },
          { variable: 'danger', operation: 'add', value: -5 },
        ],
        addFlags: ['n3_extra_items_crossed'],
        nextEvent: 'n3_dh_19_cabinet_waits',
        narration: '每划掉一行，走廊深处就少一声呼吸。',
      },
      {
        text: '留下条目拍照存证',
        effects: [
          { variable: 'awareness', operation: 'add', value: 12 },
          { variable: 'danger', operation: 'add', value: 8 },
        ],
        addFlags: ['n3_extra_items_preserved', 'truth_fragment'],
        nextEvent: 'n3_dh_19_cabinet_waits',
        narration: '照片里三行空白都有姓名，其中一个名字和你差一个字。',
      },
    ],
  },
  {
    id: 'n3_dh_19_cabinet_waits',
    phase: 'dawn_hell',
    timeMinute: 26 * 60 + 31,
    title: '19号柜在等',
    image: FUNERAL_OLD_MAN,
    description: [
      '19号柜没有响，也没有动。',
      '它只是比周围所有柜子都更安静，安静得像一个老人把话咽回去很多年。',
    ],
    choices: [
      {
        text: '伸手确认柜门是否锁好',
        effects: [
          { variable: 'danger', operation: 'add', value: 18 },
          { variable: 'awareness', operation: 'add', value: 5 },
        ],
        addFlags: ['n3_19_cabinet_touched'],
        nextEvent: 'n3_dh_dark_steps',
        narration: '你的手刚碰到柜门，里面就有另一只手隔着金属贴上来。',
      },
      {
        text: '隔着柜门问“你还想走吗”',
        when: { type: 'or', children: [{ type: 'flag', flag: 'old_man_acknowledged' }, { type: 'flag', flag: 'n3_19_tag_respected' }] },
        effects: [
          { variable: 'kindness', operation: 'add', value: 16 },
          { variable: 'awareness', operation: 'add', value: 8 },
        ],
        addFlags: ['n3_19_old_man_spoken', 'truth_fragment'],
        nextEvent: 'n3_dh_dark_steps',
        narration: '柜里没有回答。地上的标签却慢慢翻到背面，露出一个“想”。',
      },
      {
        text: '后退三步，不碰19号',
        effects: [
          { variable: 'danger', operation: 'add', value: -5 },
          { variable: 'sanity', operation: 'add', value: 2 },
        ],
        addFlags: ['n3_19_cabinet_left'],
        nextEvent: 'n3_dh_dark_steps',
        narration: '你退开后，冷藏室里的白雾也跟着退了一点。',
      },
    ],
  },
  {
    id: 'n3_dh_dark_steps',
    phase: 'dawn_hell',
    timeMinute: 26 * 60 + 42,
    title: '黑暗里的脚步',
    image: FUNERAL_DARK_CORRIDOR,
    description: [
      '第二排灯灭着，黑暗里却传来清楚的脚步声。',
      '脚步停在你背后，一道苍老的声音问：“我是不是还欠一个名字？”',
    ],
    choices: [
      {
        text: '回答“你在19号”',
        effects: [
          { variable: 'kindness', operation: 'add', value: 12 },
          { variable: 'awareness', operation: 'add', value: 6 },
        ],
        addFlags: ['n3_old_man_named_19'],
        nextEvent: 'n3_dh_temperature_six',
        narration: '脚步声绕过你，向19号柜走去，像终于找到了路。',
      },
      {
        text: '沉默不答，继续清点',
        effects: [
          { variable: 'trust', operation: 'add', value: 8 },
          { variable: 'sanity', operation: 'add', value: -5 },
        ],
        addFlags: ['n3_dark_steps_ignored'],
        nextEvent: 'n3_dh_temperature_six',
        narration: '脚步声没有离开，只是学着你的节奏继续走。',
      },
    ],
  },
  {
    id: 'n3_dh_temperature_six',
    phase: 'dawn_hell',
    timeMinute: 26 * 60 + 55,
    title: '零下六度',
    image: FUNERAL_COLD_ROOM,
    description: [
      '温度突然跌到零下六度以下，报警灯这才迟缓地亮起。',
      '红光扫过冷藏柜，所有标签都短暂变成同一个名字。',
    ],
    choices: [
      {
        text: '按规程立即上报',
        effects: [
          { variable: 'trust', operation: 'add', value: 15 },
          { variable: 'danger', operation: 'add', value: 10 },
        ],
        addFlags: ['n3_minus_six_reported'],
        nextEvent: 'n3_dh_visitor_returns',
        narration: '馆务中心回复：已收到你的遗体异常报告。',
      },
      {
        text: '关掉报警，照便签不处理',
        effects: [
          { variable: 'awareness', operation: 'add', value: 9 },
          { variable: 'danger', operation: 'add', value: -4 },
        ],
        addFlags: ['n3_minus_six_muted'],
        nextEvent: 'n3_dh_visitor_returns',
        narration: '报警声停下后，你听见某个柜门里面传来一句“谢谢”。',
      },
    ],
  },
  {
    id: 'n3_dh_visitor_returns',
    phase: 'dawn_hell',
    timeMinute: 27 * 60 + 4,
    title: '访客回来',
    image: FUNERAL_DESK,
    soundEffect: 'door-chime',
    description: [
      '黑夹克访客又站在玻璃门外，这次他手里捧着一束白菊。',
      '他隔着门说：“我想起来了，我来接值班员。”',
    ],
    choices: [
      {
        text: '开门让他进来',
        effects: [
          { variable: 'danger', operation: 'add', value: 35 },
          { variable: 'sanity', operation: 'add', value: -10 },
        ],
        addFlags: ['n3_visitor_invited'],
        nextEvent: 'n3_dh_archive_start',
        narration: '门打开后，白菊的香味像湿纸一样贴住你的喉咙。',
      },
      {
        text: '问他值班员叫什么',
        effects: [
          { variable: 'awareness', operation: 'add', value: 10 },
          { variable: 'danger', operation: 'add', value: -5 },
        ],
        addFlags: ['n3_visitor_name_challenged', 'truth_fragment'],
        nextEvent: 'n3_dh_archive_start',
        narration: '他张了张嘴，吐出的不是名字，而是一枚没盖完的红章。',
      },
      {
        text: '把门反锁，拉上帘子',
        effects: [
          { variable: 'trust', operation: 'add', value: -10 },
          { variable: 'sanity', operation: 'add', value: -2 },
        ],
        addFlags: ['n3_visitor_locked_out'],
        nextEvent: 'n3_dh_archive_start',
        narration: '帘子外面安静下来，只剩白菊的影子还留在玻璃上。',
      },
    ],
  },
  {
    id: 'n3_dh_archive_start',
    phase: 'dawn_hell',
    timeMinute: 27 * 60 + 16,
    title: '归档开始',
    image: FUNERAL_LABEL_BOX,
    description: [
      '黎明前必须完成所有文件归档。档案柜自己弹开，露出一摞厚厚的登记表。',
      '第一页是37号柜，第二页是19号柜，第三页没有编号。',
    ],
    choices: [
      {
        text: '按公司模板整理归档',
        effects: [
          { variable: 'trust', operation: 'add', value: 15 },
          { variable: 'awareness', operation: 'add', value: -4 },
        ],
        addFlags: ['n3_archive_by_template'],
        nextEvent: 'n3_name_in_files',
        narration: '模板自动填满空格，连你没有见过的姓名也变得工整。',
      },
      {
        text: '先检查每页背面的压痕',
        effects: [
          { variable: 'awareness', operation: 'add', value: 12 },
          { variable: 'sanity', operation: 'add', value: -3 },
        ],
        addFlags: ['n3_archive_imprints_checked', 'truth_fragment'],
        nextEvent: 'n3_name_in_files',
        narration: '压痕都是同一个句子：不要让第八条写完。',
      },
    ],
  },
  {
    id: 'n3_name_in_files',
    phase: 'dawn_hell',
    timeMinute: 27 * 60 + 25,
    title: '你的名字',
    image: FUNERAL_LABEL_BOX,
    description: [
      '归档文件时，你发现最后一份登记表上写着一个很熟悉的名字——你的名字。',
      '职位一栏写“值班员”，入职日期是今天。',
      '表格右下角盖着红章：长安殡仪馆已归档。',
    ],
    choices: [
      {
        text: '把那页撕掉',
        effects: [
          { variable: 'sanity', operation: 'add', value: -5 },
          { variable: 'awareness', operation: 'add', value: 15 },
        ],
        addFlags: ['name_torn'],
        nextEvent: 'n3_dh_torn_page_echo',
        narration: '纸页撕开时，红章断成两半。冷藏室里有人同时吸了一口气。',
      },
      {
        text: '留着研究',
        effects: [
          { variable: 'awareness', operation: 'add', value: 20 },
          { variable: 'danger', operation: 'add', value: 10 },
        ],
        addFlags: ['name_preserved', 'truth_fragment'],
        nextEvent: 'n3_dh_torn_page_echo',
        narration: '你的名字在纸上微微鼓起，像正从墨水下面长出来。',
      },
    ],
  },
  {
    id: 'n3_dh_torn_page_echo',
    phase: 'dawn_hell',
    timeMinute: 27 * 60 + 34,
    title: '撕页回声',
    image: FUNERAL_LABEL_BOX,
    description: [
      '档案柜深处传来纸张被反复撕开的声音。',
      '每撕一次，值班台上的工牌就轻轻跳一下，像有人在练习拿走你的名字。',
    ],
    choices: [
      {
        text: '把撕下的纸塞进衣袋',
        effects: [
          { variable: 'awareness', operation: 'add', value: 8 },
          { variable: 'sanity', operation: 'add', value: -3 },
        ],
        addFlags: ['n3_torn_page_kept', 'truth_fragment'],
        nextEvent: 'n3_dh_cabinet_37_heartbeat',
        narration: '纸在衣袋里变冷，冷得像一小片柜门。',
      },
      {
        text: '把纸烧掉，只留灰烬',
        effects: [
          { variable: 'danger', operation: 'add', value: -6 },
          { variable: 'trust', operation: 'add', value: -5 },
        ],
        addFlags: ['n3_torn_page_burned'],
        nextEvent: 'n3_dh_cabinet_37_heartbeat',
        narration: '灰烬落在桌上，自动排成“未完成归档”五个字。',
      },
    ],
  },
  {
    id: 'n3_dh_cabinet_37_heartbeat',
    phase: 'dawn_hell',
    timeMinute: 27 * 60 + 42,
    title: '37号再次心跳',
    image: FUNERAL_CABINET,
    soundEffect: 'storage-thud',
    description: [
      '37号柜的心跳声又响起来，比午夜更近。',
      '这一次，心跳不是从柜里传出，而是从档案柜里、从登记表里、从你的工牌背面传出。',
    ],
    choices: [
      {
        text: '打开37号柜，彻底确认',
        effects: [
          { variable: 'danger', operation: 'add', value: 30 },
          { variable: 'awareness', operation: 'add', value: 10 },
        ],
        addFlags: ['n3_37_opened_at_hell', 'forbidden_space_entered'],
        nextEvent: 'n3_dh_old_man_choice',
        narration: '柜里没有遗体，只有一条亮着白灯的医院走廊。',
      },
      {
        text: '把37号封条重新压紧',
        effects: [
          { variable: 'danger', operation: 'add', value: -5 },
          { variable: 'sanity', operation: 'add', value: 2 },
        ],
        addFlags: ['n3_37_seal_pressed'],
        nextEvent: 'n3_dh_old_man_choice',
        narration: '封条贴住后，心跳声退回很远，像一扇门被暂时关上。',
      },
      {
        text: '把医院病历纸贴在封条上',
        when: { type: 'flag', flag: 'li_hospital_connection' },
        effects: [
          { variable: 'awareness', operation: 'add', value: 14 },
          { variable: 'sanity', operation: 'add', value: -4 },
        ],
        addFlags: ['n3_hospital_link_proved', 'truth_fragment'],
        nextEvent: 'n3_dh_old_man_choice',
        narration: '病历纸上的残字和封条重合，拼出“长安殡仪馆收治”。',
      },
    ],
  },
  {
    id: 'n3_dh_old_man_choice',
    phase: 'dawn_hell',
    timeMinute: 27 * 60 + 50,
    title: '老人站在19号前',
    image: FUNERAL_OLD_MAN,
    description: [
      '老人站在19号柜前，手里拿着那张总贴不牢的标签。',
      '他说：“他们说我等的人会来。可我等到的，都是值班员。”',
    ],
    choices: [
      {
        text: '把标签交还给他',
        when: { type: 'or', children: [{ type: 'flag', flag: 'old_man_acknowledged' }, { type: 'flag', flag: 'n3_old_man_named_19' }] },
        effects: [
          { variable: 'kindness', operation: 'add', value: 18 },
          { variable: 'awareness', operation: 'add', value: 10 },
        ],
        addFlags: ['n3_old_man_label_returned', 'truth_fragment'],
        nextEvent: 'n3_dh_archive_stamp',
        narration: '老人把标签贴在自己胸口。19号柜第一次没有反抗。',
      },
      {
        text: '按档案把19号重新封存',
        effects: [
          { variable: 'trust', operation: 'add', value: 14 },
          { variable: 'danger', operation: 'add', value: 12 },
        ],
        addFlags: ['n3_19_resealed_final'],
        nextEvent: 'n3_dh_archive_stamp',
        narration: '封存条贴上去后，老人站在原地，像一张还没有被归档的照片。',
      },
      {
        text: '告诉他“黎明前我带你走”',
        effects: [
          { variable: 'kindness', operation: 'add', value: 20 },
          { variable: 'trust', operation: 'add', value: -10 },
        ],
        addFlags: ['n3_promised_old_man_release'],
        nextEvent: 'n3_dh_archive_stamp',
        narration: '老人点点头，走廊里所有脚步声都轻了一些。',
      },
    ],
  },
  {
    id: 'n3_dh_archive_stamp',
    phase: 'dawn_hell',
    timeMinute: 27 * 60 + 56,
    title: '归档印章',
    image: FUNERAL_LABEL_BOX,
    description: [
      '红色印章躺在档案盒边，印面潮湿，像刚从肉里取出来。',
      '只要盖下去，今晚所有文件都会变成“已完成”。',
    ],
    choices: [
      {
        text: '盖章完成归档',
        effects: [
          { variable: 'trust', operation: 'add', value: 18 },
          { variable: 'danger', operation: 'add', value: 8 },
        ],
        addFlags: ['n3_archive_stamped'],
        nextEvent: 'n3_dh_before_four',
        narration: '红章落下，桌面轻轻一震，像有什么东西被压进纸里。',
      },
      {
        text: '把印章扣在空白处，不盖完整',
        effects: [
          { variable: 'awareness', operation: 'add', value: 10 },
          { variable: 'danger', operation: 'add', value: -4 },
        ],
        addFlags: ['n3_archive_stamp_blocked', 'truth_fragment'],
        nextEvent: 'n3_dh_before_four',
        narration: '红章缺了一角，档案柜深处传来一阵混乱的翻页声。',
      },
    ],
  },
  {
    id: 'n3_dh_before_four',
    phase: 'dawn_hell',
    timeMinute: 27 * 60 + 59,
    title: '四点以前',
    image: FUNERAL_COLD_ROOM,
    description: [
      '3:59，走廊第二排灯自己恢复微光。',
      '馆内的寒意开始退到柜门后面，像所有东西都在等最后两小时的判决。',
    ],
    choices: [
      {
        text: '带着档案回值班台',
        effects: [
          { variable: 'sanity', operation: 'add', value: 3 },
          { variable: 'awareness', operation: 'add', value: 4 },
        ],
        addFlags: ['n3_returned_to_desk_before_dawn'],
        nextEvent: 'n3_dc_four_am',
        narration: '你走出冷藏室时，19号柜门内侧传来很轻的一声敲击。',
      },
      {
        text: '留在冷藏室门口等第一缕天光',
        effects: [
          { variable: 'kindness', operation: 'add', value: 6 },
          { variable: 'sanity', operation: 'add', value: -2 },
        ],
        addFlags: ['n3_waited_by_cold_room'],
        nextEvent: 'n3_dc_four_am',
        narration: '白雾围着你的脚踝，没有再往上爬。',
      },
    ],
  },
]
