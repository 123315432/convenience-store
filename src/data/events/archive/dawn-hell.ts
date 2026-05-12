import type { GameEvent } from '../../../engine/types'

const ARCHIVE_HALL = 'images/generated/archive_infinite_hall.webp'
const ARCHIVE_OLD_MAN = 'images/generated/archive_old_man_chair.webp'
const ARCHIVE_RULES = 'images/generated/archive_blank_rules.webp'
const ARCHIVE_SERVER = 'images/generated/archive_server_wall.webp'
const ARCHIVE_NETWORK = 'images/generated/archive_network_interface.webp'
const ARCHIVE_DOOR = 'images/generated/archive_outer_door.webp'
const ARCHIVE_MAP = 'images/generated/archive_system_map.webp'

export const archiveDawnHellEvents: GameEvent[] = [
  {
    id: 'arch_dh_crossroads',
    phase: 'dawn_hell',
    timeMinute: 0,
    title: '三条路',
    image: ARCHIVE_HALL,
    description: [
      '走廊尽头的地板裂开三道细缝。左边是一张空桌和八张索引卡，中间是一束从墙里垂下来的网线，右边是老人身后那片没有编号的黑暗。',
      '档案室没有催促。它只是把前三夜所有规则翻到同一页，让你看见每条规则最后都会通向一个选择。',
      '写下新的手写规则，找到网络接口，或者问老人门在哪里。三条路都能离开这一刻，只有代价不同。',
    ],
    choices: [
      {
        text: '坐到空桌前，写下新的手写规则',
        effects: [
          { variable: 'awareness', operation: 'add', value: 4 },
          { variable: 'sanity', operation: 'add', value: 3 },
        ],
        addFlags: ['archive_inherit_route'],
        nextEvent: 'arch_dh_inherit_desk',
        narration: '椅子自己向后退开半寸，像已经量好你的身高。',
      },
      {
        text: '撬开墙面，寻找网络接口',
        effects: [
          { variable: 'awareness', operation: 'add', value: 15 },
          { variable: 'danger', operation: 'add', value: 4 },
        ],
        addFlags: ['archive_expose_route'],
        nextEvent: 'arch_dh_network_cable',
        narration: '墙皮剥落后露出一排接口，接口编号和三地档案柜完全一致。',
      },
      {
        text: '问老人：门在哪里',
        when: { type: 'flag', flag: 'old_man_freed' },
        effects: [
          { variable: 'kindness', operation: 'add', value: 4 },
          { variable: 'awareness', operation: 'add', value: 6 },
        ],
        addFlags: ['archive_escape_route'],
        nextEvent: 'arch_dh_door_question',
        narration: '老人站起来，椅子下面没有影子，只有一枚褪色的门牌。',
      },
    ],
  },
  {
    id: 'arch_dh_inherit_desk',
    phase: 'dawn_hell',
    timeMinute: 0,
    title: '空桌',
    image: ARCHIVE_RULES,
    description: [
      '桌上有八张索引卡，纸质和前三夜的手写便签一模一样。',
      '第一张已经自动浮出半行字：你来这里不是你的选择。后面七张空着，像七个还没有发生的黎明。',
      '老人站在桌旁，没有阻止你，也没有鼓励你。他只是看着那支笔，像看一个终于能放下的重物。',
    ],
    choices: [
      {
        text: '按档案室给出的顺序摆好八张卡',
        effects: [
          { variable: 'trust', operation: 'add', value: 6 },
          { variable: 'awareness', operation: 'add', value: 4 },
        ],
        addFlags: ['archive_cards_ordered'],
        nextEvent: 'arch_dh_blank_rules',
        narration: '卡片排成一条窄路，路的尽头仍然是你的手。',
      },
      {
        text: '把第八张卡放到最前面',
        effects: [
          { variable: 'awareness', operation: 'add', value: 8 },
          { variable: 'trust', operation: 'add', value: -4 },
        ],
        addFlags: ['archive_rule_eight_first'],
        nextEvent: 'arch_dh_blank_rules',
        narration: '第八张卡没有反抗，只在边角露出一点未干的墨。',
      },
      {
        text: '先问老人这些卡会给谁看',
        effects: [
          { variable: 'kindness', operation: 'add', value: 5 },
          { variable: 'awareness', operation: 'add', value: 5 },
        ],
        addFlags: ['archive_cards_recipient_asked'],
        nextEvent: 'arch_dh_next_worker_audio',
        narration: '老人说：“给下一个以为自己只是来上班的人。”',
      },
    ],
  },
  {
    id: 'arch_dh_blank_rules',
    phase: 'dawn_hell',
    timeMinute: 0,
    title: '空白规则',
    image: ARCHIVE_RULES,
    description: [
      '空白卡片开始吸收走廊里的声音。收银机、呼叫铃、冷柜压缩机，全都被压成可书写的墨。',
      '你意识到每一条规则都必须够短。太长的真相会被系统吞掉，太温柔的提醒会被后来者误解。',
      '桌边多出一只旧订书机，里面只有八枚订针。',
    ],
    choices: [
      {
        text: '把真相写得尽量短',
        effects: [
          { variable: 'awareness', operation: 'add', value: 6 },
          { variable: 'sanity', operation: 'add', value: 3 },
        ],
        addFlags: ['archive_rules_shortened'],
        nextEvent: 'arch_dh_next_worker_audio',
        narration: '短句落在纸上，像被削到只剩骨头的路标。',
      },
      {
        text: '把前三夜全部写进去',
        effects: [
          { variable: 'awareness', operation: 'add', value: 8 },
          { variable: 'sanity', operation: 'add', value: -5 },
        ],
        addFlags: ['archive_rules_overwritten'],
        nextEvent: 'arch_dh_next_worker_audio',
        narration: '纸面很快变黑，只有少数词还浮在墨里。',
      },
      {
        text: '只写你亲眼确认过的事',
        effects: [
          { variable: 'awareness', operation: 'add', value: 5 },
          { variable: 'kindness', operation: 'add', value: 4 },
        ],
        addFlags: ['archive_rules_witnessed_only'],
        nextEvent: 'arch_dc_inherit_table',
        narration: '订书机轻响一声，像认可这种不完整的诚实。',
      },
    ],
  },
  {
    id: 'arch_dh_next_worker_audio',
    phase: 'dawn_hell',
    timeMinute: 0,
    title: '下一个脚步',
    image: ARCHIVE_RULES,
    description: [
      '走廊另一端传来脚步声。那人还没有出现，档案却已经为他生成了空白封面。',
      '你从脚步里听见自己第一夜的迟疑，也听见医院门口的风和殡仪馆冷柜的响动。',
      '档案室在等你决定：把他变成记录，还是给他一条可能看懂的提醒。',
    ],
    choices: [
      {
        text: '继续写，直到脚步声靠近',
        effects: [
          { variable: 'sanity', operation: 'add', value: 4 },
          { variable: 'awareness', operation: 'add', value: 4 },
        ],
        addFlags: ['archive_waited_for_next_worker'],
        nextEvent: 'arch_dc_inherit_table',
        narration: '每写下一行，脚步声就慢一点，像有人在黑暗里读到了提示。',
      },
      {
        text: '把笔尖停在第八张卡前',
        effects: [
          { variable: 'awareness', operation: 'add', value: 6 },
        ],
        addFlags: ['archive_rule_eight_unfinished'],
        nextEvent: 'arch_dc_rule_seven',
        narration: '第八张卡的空白比其他七张都重。',
      },
      {
        text: '回头看老人是否还在',
        effects: [
          { variable: 'kindness', operation: 'add', value: 3 },
          { variable: 'danger', operation: 'add', value: -2 },
        ],
        addFlags: ['archive_old_man_checked_before_inherit'],
        nextEvent: 'arch_dc_inherit_table',
        narration: '老人还在，但他已经不像被困住的人，更像交接完成前的见证人。',
      },
    ],
  },
  {
    id: 'arch_dh_network_cable',
    phase: 'dawn_hell',
    timeMinute: 0,
    title: '墙内网线',
    image: ARCHIVE_NETWORK,
    description: [
      '墙内的网线很新，和档案柜的陈旧外壳格格不入。接口旁贴着封条：内部系统，禁止外传。',
      '线缆另一端分成三股，分别接向便利店监控、医院病案系统和殡仪馆冷藏登记。',
      '只要把三股线接回同一个端口，所有档案就会短暂暴露在系统外。',
    ],
    choices: [
      {
        text: '把三股线接回同一个端口',
        effects: [
          { variable: 'awareness', operation: 'add', value: 20 },
          { variable: 'danger', operation: 'add', value: 8 },
        ],
        addFlags: ['archive_network_joined'],
        nextEvent: 'arch_dh_server_room',
        narration: '端口亮起绿灯，三地的监控时间第一次同步。',
      },
      {
        text: '先读取接口旁的封条编号',
        effects: [
          { variable: 'awareness', operation: 'add', value: 18 },
          { variable: 'trust', operation: 'add', value: -6 },
        ],
        addFlags: ['archive_seal_number_read'],
        nextEvent: 'arch_dh_server_room',
        narration: '封条编号不是安全编号，而是事故编号，已经被重复使用很多年。',
      },
      {
        text: '用手里的笔戳开接口防尘盖',
        effects: [
          { variable: 'awareness', operation: 'add', value: 16 },
          { variable: 'sanity', operation: 'add', value: -3 },
        ],
        addFlags: ['archive_interface_opened_by_pen'],
        nextEvent: 'arch_dh_upload_key',
        narration: '笔尖没坏，接口里的绿光反而沾到了笔帽上。',
      },
    ],
  },
  {
    id: 'arch_dh_server_room',
    phase: 'dawn_hell',
    timeMinute: 0,
    title: '服务器间',
    image: ARCHIVE_SERVER,
    description: [
      '档案柜背后不是墙，而是一间低矮的服务器间。机柜里没有硬盘，只有一排排透明抽屉。',
      '每个抽屉里都放着一个名字。名字被接入线路，替三地的异常秩序供电。',
      '你的名字也在其中，暂时还没有插到底。',
    ],
    choices: [
      {
        text: '把自己的名字从接口里拔出来',
        effects: [
          { variable: 'awareness', operation: 'add', value: 20 },
          { variable: 'sanity', operation: 'add', value: -6 },
        ],
        addFlags: ['archive_name_unplugged'],
        nextEvent: 'arch_dh_upload_key',
        narration: '名字离开接口时，你短暂忘记了自己为什么害怕。',
      },
      {
        text: '复制全部透明抽屉的编号',
        effects: [
          { variable: 'awareness', operation: 'add', value: 18 },
          { variable: 'danger', operation: 'add', value: 6 },
        ],
        addFlags: ['archive_server_numbers_copied'],
        nextEvent: 'arch_dh_upload_key',
        narration: '编号越复制越多，像有人终于把名单从暗处拖出来。',
      },
      {
        text: '寻找外部上传权限',
        effects: [
          { variable: 'awareness', operation: 'add', value: 22 },
          { variable: 'trust', operation: 'add', value: -8 },
        ],
        addFlags: ['archive_external_permission_sought'],
        nextEvent: 'arch_dc_upload_bundle',
        narration: '权限窗口弹出时，提示语只有一句：代价将从记录中扣除。',
      },
    ],
  },
  {
    id: 'arch_dh_upload_key',
    phase: 'dawn_hell',
    timeMinute: 0,
    title: '上传密钥',
    image: ARCHIVE_NETWORK,
    description: [
      '上传密钥被藏在你的档案封底。它不是密码，而是一句需要你亲自承认的话：这些记录不属于公司。',
      '说出这句话，就等于把自己从档案室的所有归属里剥离出来。',
      '服务器风声越来越大，像三地所有电路都在等你按下确认。',
    ],
    choices: [
      {
        text: '说出：这些记录不属于公司',
        effects: [
          { variable: 'awareness', operation: 'add', value: 20 },
          { variable: 'trust', operation: 'add', value: -10 },
        ],
        addFlags: ['archive_upload_key_spoken'],
        nextEvent: 'arch_dc_upload_bundle',
        narration: '密钥通过，墙上的封条一张张卷起，露出真正的接口地址。',
      },
      {
        text: '把密钥写在空白档案封面上',
        effects: [
          { variable: 'awareness', operation: 'add', value: 18 },
          { variable: 'danger', operation: 'add', value: 5 },
        ],
        addFlags: ['archive_upload_key_written'],
        nextEvent: 'arch_dc_upload_bundle',
        narration: '封面立刻被系统吞掉，又从服务器屏幕里吐出来。',
      },
      {
        text: '让三地系统同时验证密钥',
        effects: [
          { variable: 'awareness', operation: 'add', value: 22 },
          { variable: 'sanity', operation: 'add', value: -5 },
        ],
        addFlags: ['archive_three_systems_verified'],
        nextEvent: 'arch_dc_three_blackouts',
        narration: '三声提示音重叠在一起，像同一扇门被从三面敲响。',
      },
    ],
  },
  {
    id: 'arch_dh_door_question',
    phase: 'dawn_hell',
    timeMinute: 0,
    title: '门在哪里',
    image: ARCHIVE_DOOR,
    description: [
      '老人把椅子推回走廊边，动作很轻。椅脚下没有灰，只有一条被挡住很久的黑线。',
      '他说门一直在那里，只是只有不再需要接替他的人才能看见。',
      '黑线通向档案室更深处，那里没有柜号，也没有规则编号。',
    ],
    choices: [
      {
        text: '跟着老人越过椅子',
        effects: [
          { variable: 'kindness', operation: 'add', value: 4 },
          { variable: 'awareness', operation: 'add', value: 6 },
        ],
        addFlags: ['archive_crossed_old_chair'],
        nextEvent: 'arch_dh_old_man_walks',
        narration: '越过椅子后，身后的三地声音变得很远。',
      },
      {
        text: '带上自己的档案再走',
        effects: [
          { variable: 'sanity', operation: 'add', value: 4 },
          { variable: 'awareness', operation: 'add', value: 4 },
        ],
        addFlags: ['archive_self_file_taken_to_door'],
        nextEvent: 'arch_dh_old_man_walks',
        narration: '老人看见你抱着档案，点了点头：“名字要自己带走。”',
      },
      {
        text: '问老人出去以后会看见什么',
        effects: [
          { variable: 'awareness', operation: 'add', value: 8 },
          { variable: 'kindness', operation: 'add', value: 2 },
        ],
        addFlags: ['archive_outside_asked'],
        nextEvent: 'arch_dh_system_map',
        narration: '老人说：“不是天亮，是没有人替你解释天亮。”',
      },
    ],
  },
  {
    id: 'arch_dh_old_man_walks',
    phase: 'dawn_hell',
    timeMinute: 0,
    title: '老人带路',
    image: ARCHIVE_OLD_MAN,
    description: [
      '老人走得很慢，每一步都让一排档案柜失去标签。',
      '他不再像便利店的顾客，也不再像医院的病人或冷柜里的遗体。他只是一个在规则里坐了太久的人。',
      '你们身后，那把椅子慢慢合进地板，像一个终于注销的岗位。',
    ],
    choices: [
      {
        text: '扶他走过没有编号的柜列',
        effects: [
          { variable: 'kindness', operation: 'add', value: 6 },
          { variable: 'sanity', operation: 'add', value: 3 },
        ],
        addFlags: ['archive_old_man_supported'],
        nextEvent: 'arch_dh_system_map',
        narration: '他的手很轻，轻得像只剩下被人记住这件事。',
      },
      {
        text: '把第七条手写规则念给他听',
        effects: [
          { variable: 'awareness', operation: 'add', value: 6 },
          { variable: 'kindness', operation: 'add', value: 5 },
        ],
        addFlags: ['archive_rule_seven_read_to_old_man'],
        nextEvent: 'arch_dc_outer_door',
        narration: '老人笑了一下：“写这条的人，比我勇敢。”',
      },
      {
        text: '回头确认椅子是否还在',
        effects: [
          { variable: 'awareness', operation: 'add', value: 5 },
          { variable: 'danger', operation: 'add', value: -3 },
        ],
        addFlags: ['archive_chair_gone_seen'],
        nextEvent: 'arch_dh_system_map',
        narration: '椅子消失了，地上只剩一块没被灰尘覆盖的方形痕迹。',
      },
    ],
  },
  {
    id: 'arch_dh_system_map',
    phase: 'dawn_hell',
    timeMinute: 0,
    title: '系统平面图',
    image: ARCHIVE_MAP,
    description: [
      '深处墙面挂着一张平面图。便利店、医院、殡仪馆并排画着，却共享同一组承重墙。',
      '收银台正下方是护士站，护士站背后是冷藏室，冷藏室尽头接回档案柜。',
      '所谓地点差异，只是系统给同一块空间套上的三层解释。',
    ],
    choices: [
      {
        text: '记住三地重叠的位置',
        effects: [
          { variable: 'awareness', operation: 'add', value: 8 },
          { variable: 'sanity', operation: 'add', value: -2 },
        ],
        addFlags: ['archive_three_faces_mapped'],
        nextEvent: 'arch_dc_outside_view',
        narration: '地图被你看懂以后，墙上的比例尺失去意义。',
      },
      {
        text: '沿着平面图上的门线走',
        effects: [
          { variable: 'awareness', operation: 'add', value: 5 },
          { variable: 'danger', operation: 'add', value: -4 },
        ],
        addFlags: ['archive_door_line_followed'],
        nextEvent: 'arch_dc_outer_door',
        narration: '门线从图上延伸到地面，像专门等你踩上去。',
      },
      {
        text: '把平面图折成一张纸带走',
        effects: [
          { variable: 'awareness', operation: 'add', value: 6 },
          { variable: 'trust', operation: 'add', value: -4 },
        ],
        addFlags: ['archive_system_map_taken'],
        nextEvent: 'arch_dc_outer_door',
        narration: '纸张离墙以后，图上的三地仍在同时闪烁。',
      },
    ],
  },
]
