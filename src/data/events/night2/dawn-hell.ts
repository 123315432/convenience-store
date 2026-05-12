import type { GameEvent } from '../../../engine/types'

const HOSPITAL_NURSE_STATION = 'images/generated/hospital_nurse_station.webp'
const HOSPITAL_CORRIDOR = 'images/generated/hospital_corridor_end.webp'
const HOSPITAL_BED_12 = 'images/generated/hospital_bed_12.webp'
const HOSPITAL_OLD_MAN = 'images/generated/hospital_old_man.webp'
const HOSPITAL_ARCHIVE = 'images/generated/hospital_archive_room.webp'

export const n2DawnHellEvents: GameEvent[] = [
  {
    id: 'n2_dh_iv_hour',
    phase: 'dawn_hell',
    timeMinute: 26 * 60 + 8,
    title: '两点零八分',
    image: HOSPITAL_NURSE_STATION,
    description: [
      '输液瓶的滴速同时变慢，走廊尽头传来玻璃轻碰玻璃的声音。',
      '护士站屏幕上跳出一行红字：未完成更换者，请补签责任人。',
    ],
    choices: [
      {
        text: '在系统里补签“病区拒绝更换”',
        effects: [
          { variable: 'trust', operation: 'add', value: 8 },
          { variable: 'danger', operation: 'add', value: 5 },
        ],
        addFlags: ['n2_iv_refusal_signed'],
        nextEvent: 'n2_dh_station_reflection',
        narration: '签字框自动补全了你的全名，比你自己写得端正。',
      },
      {
        text: '把红字拍下，留作异常证据',
        effects: [
          { variable: 'awareness', operation: 'add', value: 8 },
          { variable: 'trust', operation: 'add', value: -4 },
        ],
        addFlags: ['n2_iv_warning_photo', 'truth_fragment'],
        nextEvent: 'n2_dh_station_reflection',
        narration: '照片里红字多出半句：证据不能带出病区。',
      },
    ],
  },
  {
    id: 'n2_dh_station_reflection',
    phase: 'dawn_hell',
    timeMinute: 26 * 60 + 16,
    title: '玻璃里的护士',
    image: HOSPITAL_NURSE_STATION,
    description: [
      '护士站玻璃映出另一个你。她低着头写记录，胸前工牌没有名字。',
      '你停笔时，她还在写，像替你补完没做过的事。',
    ],
    choices: [
      {
        text: '用手遮住工牌，不让倒影看见',
        effects: [
          { variable: 'sanity', operation: 'add', value: 3 },
          { variable: 'danger', operation: 'add', value: -3 },
        ],
        addFlags: ['n2_reflection_badge_hidden'],
        nextEvent: 'n2_archive_door',
        narration: '倒影抬起头，脸上有一瞬间不是你的表情。',
      },
      {
        text: '看清倒影正在写的那一页',
        effects: [
          { variable: 'awareness', operation: 'add', value: 10 },
          { variable: 'sanity', operation: 'add', value: -5 },
        ],
        addFlags: ['n2_reflection_record_read', 'truth_fragment'],
        nextEvent: 'n2_archive_door',
        narration: '那一页标题是：夜班护士入院评估。',
      },
    ],
  },
  {
    id: 'n2_archive_door',
    phase: 'dawn_hell',
    timeMinute: 26 * 60 + 25,
    title: '档案室门缝',
    image: HOSPITAL_ARCHIVE,
    description: [
      '档案室门缝透出灯光，门从里面上锁。里面有人翻文件，一页一页，像在找你的名字。',
      '公司规程说任何情况下不得擅自打开档案室；手记说锁是反的，从里面锁上的。',
    ],
    choices: [
      {
        text: '敲门喊话，问里面是谁',
        effects: [{ variable: 'awareness', operation: 'add', value: 10 }],
        addFlags: ['archive_approached', 'truth_fragment'],
        nextEvent: 'n2_dh_name_on_file',
        narration: '翻纸声停了。门内有人用你的声音说：“别念我的名字。”',
      },
      {
        text: '按规程走开，不碰档案室',
        effects: [{ variable: 'trust', operation: 'add', value: 5 }],
        addFlags: ['n2_archive_left_alone'],
        nextEvent: 'n2_dh_name_on_file',
        narration: '你转身时，门缝里的灯光追到脚边，像一张被推出来的病历。',
      },
    ],
  },
  {
    id: 'n2_dh_name_on_file',
    phase: 'dawn_hell',
    timeMinute: 26 * 60 + 34,
    title: '姓名侵蚀',
    image: HOSPITAL_ARCHIVE,
    description: [
      '电脑屏保忽然亮起，显示一份未提交档案。',
      '姓名栏里的字不断变化，最后停在你的名字上。诊断栏写着：自称夜班护士。',
    ],
    choices: [
      {
        text: '删除姓名栏，保留诊断记录',
        effects: [
          { variable: 'awareness', operation: 'add', value: 9 },
          { variable: 'sanity', operation: 'add', value: -4 },
        ],
        addFlags: ['n2_name_field_deleted', 'truth_fragment'],
        nextEvent: 'n2_dh_three_oclock_lights',
        narration: '删除键按下去后，你一时想不起母亲怎么叫你。',
      },
      {
        text: '提交档案，换取系统放行',
        effects: [
          { variable: 'trust', operation: 'add', value: 12 },
          { variable: 'danger', operation: 'add', value: 8 },
        ],
        addFlags: ['n2_name_file_submitted'],
        nextEvent: 'n2_dh_three_oclock_lights',
        narration: '系统提示：患者资料已归档，护理关系已建立。',
      },
    ],
  },
  {
    id: 'n2_dh_three_oclock_lights',
    phase: 'dawn_hell',
    timeMinute: 27 * 60,
    title: '三点灯光',
    image: HOSPITAL_CORRIDOR,
    description: [
      '03:00，走廊灯同时发出电流声。',
      '公司规程要求全程亮灯。手写规则说，凌晨3点关掉走廊中段两盏灯。',
    ],
    soundEffect: 'light-flicker',
    choices: [
      {
        text: '保持所有走廊灯亮起',
        effects: [
          { variable: 'trust', operation: 'add', value: 12 },
          { variable: 'danger', operation: 'add', value: 18 },
        ],
        addFlags: ['n2_all_lights_kept_on'],
        nextEvent: 'n2_dh_middle_lamps_off',
        narration: '灯光亮到发白，照出每扇门后都站着一个人形。',
      },
      {
        text: '关掉中段两盏灯',
        effects: [
          { variable: 'danger', operation: 'add', value: -10 },
          { variable: 'awareness', operation: 'add', value: 10 },
        ],
        addFlags: ['n2_middle_lights_off', 'truth_fragment'],
        nextEvent: 'n2_dh_middle_lamps_off',
        narration: '两段黑暗落下来，像给走廊缝上两道伤口。',
      },
    ],
  },
  {
    id: 'n2_dh_middle_lamps_off',
    phase: 'dawn_hell',
    timeMinute: 27 * 60 + 8,
    title: '黑暗中段',
    image: HOSPITAL_CORRIDOR,
    description: [
      '中段灯暗下后，病房门终于不再震动。',
      '黑暗里传来女人的低语：“她每晚都在灯下面挑一个名字。”',
    ],
    choices: [
      {
        text: '把这句话写进手记空白处',
        effects: [
          { variable: 'awareness', operation: 'add', value: 8 },
          { variable: 'sanity', operation: 'add', value: -3 },
        ],
        addFlags: ['n2_light_clue_written', 'truth_fragment'],
        nextEvent: 'n2_dh_white_coat_return',
        narration: '墨水渗进纸里，背面浮出前任护士的半个签名。',
      },
      {
        text: '不回应低语，继续守护士站',
        effects: [
          { variable: 'sanity', operation: 'add', value: 5 },
          { variable: 'danger', operation: 'add', value: -2 },
        ],
        addFlags: ['n2_light_whisper_ignored'],
        nextEvent: 'n2_dh_white_coat_return',
        narration: '低语停了，黑暗里有谁轻轻叹气。',
      },
    ],
  },
  {
    id: 'n2_dh_white_coat_return',
    phase: 'dawn_hell',
    timeMinute: 27 * 60 + 17,
    title: '白大褂回诊',
    image: HOSPITAL_CORRIDOR,
    description: [
      '白大褂再次出现在护士站外。现在已经过了凌晨1点。',
      '他隔着玻璃举起检查单，姓名栏空白，签字处却留着你的指纹。',
    ],
    choices: [
      {
        text: '假装没看见，继续低头写记录',
        effects: [
          { variable: 'danger', operation: 'add', value: -8 },
          { variable: 'awareness', operation: 'add', value: 8 },
        ],
        addFlags: ['n2_white_coat_ignored_late', 'truth_fragment'],
        nextEvent: 'n2_dh_bed12_opens',
        narration: '他贴在玻璃上看你，口罩里慢慢鼓出一口没有温度的雾。',
      },
      {
        text: '打开玻璃门接过检查单',
        effects: [
          { variable: 'trust', operation: 'add', value: 15 },
          { variable: 'danger', operation: 'add', value: 25 },
        ],
        addFlags: ['n2_white_coat_late_complied'],
        nextEvent: 'n2_dh_bed12_opens',
        narration: '纸张碰到手指的瞬间，你腕上浮出一圈针孔。',
      },
    ],
  },
  {
    id: 'n2_dh_bed12_opens',
    phase: 'dawn_hell',
    timeMinute: 27 * 60 + 25,
    title: '12床开门',
    image: HOSPITAL_BED_12,
    description: [
      '废弃诊室的门开了一条缝，门牌已经完全变成“12床”。',
      '里面没有床，只有一排空输液架，架子上挂着前任护士的工牌。',
    ],
    choices: [
      {
        text: '伸手取下前任护士工牌',
        effects: [
          { variable: 'awareness', operation: 'add', value: 10 },
          { variable: 'danger', operation: 'add', value: 10 },
        ],
        addFlags: ['n2_former_badge_taken', 'truth_fragment'],
        nextEvent: 'n2_dh_old_man_again',
        narration: '工牌背面刻着一句话：我没有下班。',
      },
      {
        text: '把门缝推回去，不取任何东西',
        effects: [
          { variable: 'danger', operation: 'add', value: -6 },
          { variable: 'sanity', operation: 'add', value: 4 },
        ],
        addFlags: ['n2_bed12_door_closed'],
        nextEvent: 'n2_dh_old_man_again',
        narration: '门合上前，里面所有输液架同时向你弯了一下。',
      },
    ],
  },
  {
    id: 'n2_dh_old_man_again',
    phase: 'dawn_hell',
    timeMinute: 27 * 60 + 33,
    title: '老人又来',
    image: HOSPITAL_OLD_MAN,
    description: [
      '老人站在急诊大厅门口，像从未离开。',
      '他问：“今天能出院了吗？”这一次，他把缴费单递给你，单据抬头是前任护士的名字。',
    ],
    choices: [
      {
        text: '仍然告诉他明天，替他收好单据',
        effects: [
          { variable: 'kindness', operation: 'add', value: 12 },
          { variable: 'awareness', operation: 'add', value: 6 },
        ],
        addFlags: ['n2_old_man_second_acknowledged', 'truth_fragment'],
        nextEvent: 'n2_dh_trapped_voice',
        narration: '老人点头，轻声说：“她也是这么救我的。”',
      },
      {
        text: '把单据退回，要求他离开病区',
        effects: [
          { variable: 'trust', operation: 'add', value: 10 },
          { variable: 'kindness', operation: 'add', value: -6 },
        ],
        addFlags: ['n2_old_man_sent_away'],
        nextEvent: 'n2_dh_trapped_voice',
        narration: '老人转身时，大厅玻璃上留下一个很久以前的日期。',
      },
    ],
  },
  {
    id: 'n2_dh_trapped_voice',
    phase: 'dawn_hell',
    timeMinute: 27 * 60 + 40,
    title: '门里的请求',
    image: HOSPITAL_BED_12,
    description: [
      '废弃诊室里传来那个女人的声音：“不要开门，帮我把名字划掉。”',
      '门缝下推出半张纸，纸上只剩姓名栏，其他地方都被水泡烂。',
    ],
    choices: [
      {
        text: '用红笔划掉纸上的名字',
        effects: [
          { variable: 'kindness', operation: 'add', value: 15 },
          { variable: 'awareness', operation: 'add', value: 8 },
        ],
        addFlags: ['n2_trapped_name_crossed', 'truth_fragment'],
        nextEvent: 'n2_dh_nurse_signature',
        narration: '红线划过姓名时，门内传来一声终于能呼吸的抽气。',
      },
      {
        text: '把纸交给系统留档',
        effects: [
          { variable: 'trust', operation: 'add', value: 12 },
          { variable: 'danger', operation: 'add', value: 8 },
        ],
        addFlags: ['n2_trapped_file_archived'],
        nextEvent: 'n2_dh_nurse_signature',
        narration: '扫描仪吞下纸张，吐出的回执写着：收治成功。',
      },
    ],
  },
  {
    id: 'n2_dh_nurse_signature',
    phase: 'dawn_hell',
    timeMinute: 27 * 60 + 47,
    title: '前任签名',
    image: HOSPITAL_ARCHIVE,
    description: [
      '手记被风翻开，缺页处露出一行压在纸背的签名。',
      '签名只有姓，后面被烧掉。烟草味从焦痕里慢慢散出来。',
    ],
    choices: [
      {
        text: '把工牌上的编号和签名拼在一起',
        effects: [
          { variable: 'awareness', operation: 'add', value: 12 },
          { variable: 'truthFragments', operation: 'add', value: 2 },
        ],
        addFlags: ['n2_author_identity_rebuilt', 'truth_fragment'],
        nextEvent: 'n2_dh_patient_roll_call',
        narration: '你拼出的不是姓名，而是一段值班编号，从二十年前延续到今晚。',
      },
      {
        text: '用胶带封住焦痕，不再看签名',
        effects: [
          { variable: 'sanity', operation: 'add', value: 6 },
          { variable: 'awareness', operation: 'add', value: -2 },
        ],
        addFlags: ['n2_signature_sealed'],
        nextEvent: 'n2_dh_patient_roll_call',
        narration: '胶带下的字仍在发黑，像一块缓慢扩散的淤青。',
      },
    ],
  },
  {
    id: 'n2_dh_patient_roll_call',
    phase: 'dawn_hell',
    timeMinute: 27 * 60 + 52,
    title: '病区点名',
    image: HOSPITAL_NURSE_STATION,
    description: [
      '广播忽然响起，开始点名。每个名字后面都有人应“到”。',
      '最后一个名字是你。广播停住，像在等你承认自己属于哪一边。',
    ],
    choices: [
      {
        text: '不应答，在记录上写“夜班护士在岗”',
        effects: [
          { variable: 'awareness', operation: 'add', value: 8 },
          { variable: 'trust', operation: 'add', value: -6 },
        ],
        addFlags: ['n2_roll_call_denied', 'truth_fragment'],
        nextEvent: 'n2_dh_archive_gap',
        narration: '广播里传来一阵翻页声，像它在寻找另一个称呼。',
      },
      {
        text: '应一声“到”，维持病区安静',
        effects: [
          { variable: 'trust', operation: 'add', value: 12 },
          { variable: 'sanity', operation: 'add', value: -8 },
        ],
        addFlags: ['n2_roll_call_answered'],
        nextEvent: 'n2_dh_archive_gap',
        narration: '你刚说出口，腕带就在皮肤下勒出一圈白印。',
      },
    ],
  },
  {
    id: 'n2_dh_archive_gap',
    phase: 'dawn_hell',
    timeMinute: 27 * 60 + 56,
    title: '档案缺口',
    image: HOSPITAL_ARCHIVE,
    description: [
      '档案室的灯灭了，门缝下滑出一张空白目录。',
      '目录第十二栏没有编号，只有一句手写批注：留给交班失败的人。',
    ],
    choices: [
      {
        text: '撕掉第十二栏',
        effects: [
          { variable: 'awareness', operation: 'add', value: 10 },
          { variable: 'danger', operation: 'add', value: 6 },
        ],
        addFlags: ['n2_twelfth_archive_torn', 'truth_fragment'],
        nextEvent: 'n2_dh_last_patrol',
        narration: '纸栏断开时，整条走廊像被人短暂松开了喉咙。',
      },
      {
        text: '按目录编号重排档案',
        effects: [
          { variable: 'trust', operation: 'add', value: 14 },
          { variable: 'awareness', operation: 'add', value: -4 },
        ],
        addFlags: ['n2_archive_reordered'],
        nextEvent: 'n2_dh_last_patrol',
        narration: '空白栏自动移到最前面，等你把自己排进去。',
      },
    ],
  },
  {
    id: 'n2_dh_last_patrol',
    phase: 'dawn_hell',
    timeMinute: 27 * 60 + 58,
    title: '四点前巡查',
    image: HOSPITAL_CORRIDOR,
    description: [
      '03:58，病房门全部关紧，门缝里没有光。',
      '你知道再过两分钟，医院会把这一夜整理成一份可以签字的交班单。',
    ],
    choices: [
      {
        text: '带上手记和旧病历，准备最后交班',
        effects: [
          { variable: 'awareness', operation: 'add', value: 6 },
          { variable: 'sanity', operation: 'add', value: 2 },
        ],
        addFlags: ['n2_final_handoff_evidence_ready'],
        nextEvent: 'n2_dh_before_four',
        narration: '纸页很重，像每一张都压着一个没出院的人。',
      },
      {
        text: '只带公司夹板，清空异常记录',
        effects: [
          { variable: 'trust', operation: 'add', value: 16 },
          { variable: 'danger', operation: 'add', value: 4 },
        ],
        addFlags: ['n2_final_handoff_cleaned'],
        nextEvent: 'n2_dh_before_four',
        narration: '异常记录清空后，屏幕上浮出一行绿色小字：适合留用。',
      },
    ],
  },
  {
    id: 'n2_dh_before_four',
    phase: 'dawn_hell',
    timeMinute: 27 * 60 + 59,
    title: '四点前一秒',
    image: HOSPITAL_NURSE_STATION,
    description: [
      '秒针停在04:00前一格，整栋医院像屏住呼吸。',
      '护士站电话亮起，来电显示只有两个字：交班。',
    ],
    choices: [
      {
        text: '接起电话，说自己还在',
        effects: [
          { variable: 'sanity', operation: 'add', value: 3 },
          { variable: 'awareness', operation: 'add', value: 5 },
        ],
        addFlags: ['n2_before_four_answered'],
        nextEvent: 'n2_dc_pre_dawn_station',
        narration: '电话那头没有声音，只有很远的翻页声。',
      },
      {
        text: '不接电话，等秒针自己走完',
        effects: [
          { variable: 'danger', operation: 'add', value: -4 },
          { variable: 'trust', operation: 'add', value: -5 },
        ],
        addFlags: ['n2_before_four_silence'],
        nextEvent: 'n2_dc_pre_dawn_station',
        narration: '秒针终于跳过去，护士站外的黑暗像潮水一样退了一寸。',
      },
    ],
  },
]
