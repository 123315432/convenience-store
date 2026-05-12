import type { GameEvent } from '../../../engine/types'

const FUNERAL_DESK = 'images/generated/funeral_desk.webp'
const FUNERAL_COLD_ROOM = 'images/generated/funeral_cold_room.webp'
const FUNERAL_CABINET = 'images/generated/funeral_cabinet_19.webp'
const FUNERAL_LABEL_BOX = 'images/generated/funeral_label_box.webp'
const FUNERAL_DARK_CORRIDOR = 'images/generated/funeral_dark_corridor.webp'
const FUNERAL_OLD_MAN = 'images/generated/funeral_old_man_cabinet.webp'

export const n3DawnChoiceEvents: GameEvent[] = [
  {
    id: 'n3_dc_four_am',
    phase: 'dawn_choice',
    timeMinute: 28 * 60,
    title: '四点以后',
    image: FUNERAL_DESK,
    description: [
      '04:00，长安殡仪馆的墙钟慢了一拍，秒针像被冻住，又猛地跳到下一格。',
      '冷藏室不再发出白雾。所有柜门都安静下来，像把剩下的话交给你说。',
      '值班台上摊着登记表、老李的便签、19号标签和一页写着你名字的纸灰。',
    ],
    choices: [
      {
        text: '把今晚所有异常重新排序',
        effects: [
          { variable: 'awareness', operation: 'add', value: 10 },
          { variable: 'sanity', operation: 'add', value: -2 },
        ],
        addFlags: ['n3_dawn_evidence_sorted', 'truth_fragment'],
        nextEvent: 'n3_dc_sort_evidence',
        narration: '你把37号、19号、医院病历纸和自己的名字排在一条线上。纸页边缘渗出冷汗一样的水。',
      },
      {
        text: '去19号柜前找老人',
        effects: [
          { variable: 'kindness', operation: 'add', value: 12 },
          { variable: 'awareness', operation: 'add', value: 5 },
        ],
        addFlags: ['n3_dawn_old_man_sought'],
        nextEvent: 'n3_dc_old_man_release',
        narration: '走廊第二排灯很暗，你仍能看见19号柜前有一块更深的影子。',
      },
      {
        text: '按公司模板准备交班',
        effects: [
          { variable: 'trust', operation: 'add', value: 18 },
          { variable: 'awareness', operation: 'add', value: -5 },
        ],
        addFlags: ['n3_company_handover_started'],
        nextEvent: 'n3_dc_company_route',
        narration: '你把所有无法解释的内容写成“设备老化”。字一落下，走廊里安静了一些。',
      },
      {
        text: '守在门边，只等天亮',
        effects: [
          { variable: 'danger', operation: 'add', value: -10 },
          { variable: 'sanity', operation: 'add', value: 6 },
        ],
        addFlags: ['n3_dawn_exit_watched'],
        nextEvent: 'n3_dc_survival_route',
        narration: '玻璃门外不是太阳，只是一层灰白的雾。它没有进来，也没有退走。',
      },
    ],
  },
  {
    id: 'n3_dc_sort_evidence',
    phase: 'dawn_choice',
    timeMinute: 28 * 60 + 12,
    title: '证据的顺序',
    image: FUNERAL_LABEL_BOX,
    description: [
      '登记表上的号码终于连成一排：37号送来，19号脱落，8字开头的病历，最后是你的名字。',
      '它们不是四件事，是同一条流程的四个节点。',
      '殡仪馆把人送进柜子，公司把值班员送进记录。每一页纸都在等一个可以替换的名字。',
    ],
    choices: [
      {
        text: '继续拼出完整流程',
        effects: [
          { variable: 'awareness', operation: 'add', value: 18 },
          { variable: 'truthFragments', operation: 'add', value: 2 },
        ],
        addFlags: ['n3_process_pattern_seen', 'truth_fragment'],
        nextEvent: 'n3_dc_truth_route',
        narration: '你在纸页空白处写下“接收、冷藏、归档、替换”。最后两个字自己洇深。',
      },
      {
        text: '把证据收进交班袋',
        effects: [
          { variable: 'trust', operation: 'add', value: 22 },
          { variable: 'danger', operation: 'add', value: 4 },
        ],
        addFlags: ['n3_evidence_bagged_for_company'],
        nextEvent: 'n3_dc_manager_arrives',
        narration: '交班袋合上时鼓起一瞬，像里面装的不只是纸。',
      },
      {
        text: '拿着19号标签回冷藏室',
        effects: [
          { variable: 'kindness', operation: 'add', value: 15 },
          { variable: 'awareness', operation: 'add', value: 6 },
        ],
        addFlags: ['n3_19_tag_carried_to_dawn'],
        nextEvent: 'n3_dc_old_man_release',
        narration: '标签贴在你掌心，编号下方还有一行快要消失的小字：有人在等。',
      },
      {
        text: '把结论写进老李便签背面',
        effects: [
          { variable: 'trust', operation: 'add', value: -18 },
          { variable: 'awareness', operation: 'add', value: 10 },
        ],
        addFlags: ['n3_li_note_completed', 'truth_fragment'],
        nextEvent: 'n3_dc_insider_route',
        narration: '便签背面的病历格线慢慢浮出，像在给你留最后一栏。',
      },
    ],
  },
  {
    id: 'n3_dc_truth_route',
    phase: 'dawn_choice',
    timeMinute: 28 * 60 + 24,
    title: '殡仪馆的流程',
    image: FUNERAL_LABEL_BOX,
    description: [
      '你终于看懂了：37号柜不是遗体柜，是入口；19号柜不是禁忌，是被困者自己选择的暂避处。',
      '老李的便签从医院病历纸上裁下，因为上一夜的答案没有留在上一夜。',
      '你的名字被写进归档页，是流程发现了新的值班员。',
    ],
    choices: [
      {
        text: '把真相写成第三份规则',
        effects: [
          { variable: 'awareness', operation: 'set', value: 92 },
          { variable: 'truthFragments', operation: 'set', value: 12 },
          { variable: 'kindness', operation: 'set', value: 40 },
          { variable: 'danger', operation: 'set', value: 32 },
        ],
        addFlags: ['n3_truth_rule_written', 'truth_fragment'],
        nextEvent: 'n3_dc_final_archive',
        narration: '你写下第一句：不要让流程同时得到活人的名字和死者的位置。灯管闪了一下，没有再响。',
      },
      {
        text: '把真相装进公司交班袋',
        effects: [
          { variable: 'trust', operation: 'add', value: 28 },
          { variable: 'awareness', operation: 'add', value: -12 },
        ],
        addFlags: ['n3_truth_surrendered_to_company'],
        nextEvent: 'n3_dc_company_route',
        narration: '交班袋的封口自动粘紧，像一张合上的嘴。',
      },
      {
        text: '把真相拆成便签，留给下一个人',
        effects: [
          { variable: 'trust', operation: 'add', value: -28 },
          { variable: 'kindness', operation: 'add', value: 10 },
        ],
        addFlags: ['n3_truth_split_into_notes', 'truth_fragment'],
        nextEvent: 'n3_dc_insider_route',
        narration: '你把长句删短，只留下能救命的部分。每删一字，纸上就多一道指痕。',
      },
    ],
  },
  {
    id: 'n3_dc_redemption_route',
    phase: 'dawn_choice',
    timeMinute: 28 * 60 + 38,
    title: '走出19号',
    image: FUNERAL_OLD_MAN,
    description: [
      '老人站在冷藏室门口，没有影子，只有一枚贴不牢的标签。',
      '他说自己等了很多晚，等一个人问他要接谁，也等一个人敢承认这里不该只剩流程。',
      '19号柜里没有遗体，只有很多张被退回的接收单。',
    ],
    choices: [
      {
        text: '用你的工牌替他压住标签',
        effects: [
          { variable: 'kindness', operation: 'set', value: 86 },
          { variable: 'awareness', operation: 'set', value: 72 },
          { variable: 'sanity', operation: 'set', value: 48 },
          { variable: 'danger', operation: 'set', value: 28 },
        ],
        addFlags: ['trapped_soul_saved', 'dawn_survived', 'n3_old_man_released'],
        nextEvent: 'ending_redemption',
        narration: '工牌贴上去的一刻，19号柜门轻轻弹开，里面吹出的不是冷气，是清晨的风。',
      },
      {
        text: '只送他到接待室门口',
        effects: [
          { variable: 'kindness', operation: 'add', value: 12 },
          { variable: 'danger', operation: 'add', value: -6 },
        ],
        addFlags: ['n3_old_man_escorted_to_reception'],
        nextEvent: 'n3_dc_survival_route',
        narration: '老人没有责怪你，只把标签叠好，放回你手里。标签比刚才轻了。',
      },
      {
        text: '把19号按档案重新封存',
        effects: [
          { variable: 'trust', operation: 'add', value: 24 },
          { variable: 'kindness', operation: 'add', value: -12 },
        ],
        addFlags: ['n3_19_finally_resealed'],
        nextEvent: 'n3_dc_company_route',
        narration: '封条贴平了。老人也变平了，像被压进柜门内侧的一张旧照片。',
      },
    ],
  },
  {
    id: 'n3_dc_company_route',
    phase: 'dawn_choice',
    timeMinute: 28 * 60 + 48,
    title: '干净报表',
    image: FUNERAL_DESK,
    description: [
      '公司交班模板只有三栏：异常说明、处理结果、值班员签名。',
      '今晚所有声音、标签、升温和名字都能被塞进第一栏。',
      '表格越整齐，馆内越像什么都没有发生过。',
    ],
    choices: [
      {
        text: '补齐所有流程，等负责人验收',
        effects: [
          { variable: 'trust', operation: 'add', value: 28 },
          { variable: 'awareness', operation: 'add', value: -8 },
        ],
        addFlags: ['n3_report_cleaned'],
        nextEvent: 'n3_dc_manager_arrives',
        narration: '你把“19号标签脱落”改成“耗材更换”。柜门里传出很轻的一声笑。',
      },
      {
        text: '把异常全部写成设备故障',
        effects: [
          { variable: 'trust', operation: 'add', value: 22 },
          { variable: 'sanity', operation: 'add', value: 4 },
        ],
        addFlags: ['n3_abnormalities_as_failure'],
        nextEvent: 'n3_dc_final_archive',
        narration: '设备故障四个字很省事，省到连死者都不用再有名字。',
      },
      {
        text: '故意留下一处无法解释的空白',
        effects: [
          { variable: 'trust', operation: 'add', value: -12 },
          { variable: 'awareness', operation: 'add', value: 12 },
        ],
        addFlags: ['n3_blank_left_for_next_shift', 'truth_fragment'],
        nextEvent: 'n3_dc_insider_route',
        narration: '空白栏像一扇没关严的门。你听见纸后面有人吸了一口气。',
      },
    ],
  },
  {
    id: 'n3_dc_insider_route',
    phase: 'dawn_choice',
    timeMinute: 28 * 60 + 58,
    title: '写给下一任',
    image: FUNERAL_DESK,
    description: [
      '老李的便签剩下最后一小块空白，大小刚好够写一句话。',
      '你忽然明白便签为什么总是不完整：完整的规则会被流程学走，残缺的提醒才能传下去。',
      '门外的天色发白，值班台下却仍旧很黑。',
    ],
    choices: [
      {
        text: '写下“问清他来接谁”',
        effects: [
          { variable: 'trust', operation: 'add', value: -30 },
          { variable: 'kindness', operation: 'add', value: 14 },
          { variable: 'awareness', operation: 'add', value: 8 },
        ],
        addFlags: ['n3_next_shift_note_written', 'truth_fragment'],
        nextEvent: 'n3_dc_final_archive',
        narration: '字迹刚干，便签角落就多出一枚陌生指纹，像下一个人已经碰过它。',
      },
      {
        text: '把公司规程撕掉，塞进37号柜缝',
        effects: [
          { variable: 'trust', operation: 'add', value: -34 },
          { variable: 'danger', operation: 'add', value: 12 },
        ],
        addFlags: ['n3_manual_hidden_in_37'],
        nextEvent: 'n3_dc_loop_route',
        narration: '纸页塞进去后没有落地。柜内传来翻阅声，像有人从昨天读到今天。',
      },
      {
        text: '做一份假交班单误导流程',
        effects: [
          { variable: 'trust', operation: 'add', value: -24 },
          { variable: 'awareness', operation: 'add', value: 14 },
        ],
        addFlags: ['n3_false_handover_made', 'truth_fragment'],
        nextEvent: 'n3_dc_dawn_door',
        narration: '你把值班员姓名写成老李。墨水停了一下，像在判断这个人还算不算活着。',
      },
    ],
  },
  {
    id: 'n3_dc_survival_route',
    phase: 'dawn_choice',
    timeMinute: 29 * 60 + 8,
    title: '门边的椅子',
    image: FUNERAL_DARK_CORRIDOR,
    description: [
      '你把椅子拖到玻璃门旁，背对走廊坐下。',
      '身后有柜门开合的声音，有纸页翻动的声音，还有老人很轻的咳嗽。',
      '每一种声音都像在等你回头。',
    ],
    choices: [
      {
        text: '关掉手机，盯住门外的灰光',
        effects: [
          { variable: 'danger', operation: 'set', value: 35 },
          { variable: 'sanity', operation: 'set', value: 62 },
          { variable: 'truthFragments', operation: 'set', value: 0 },
        ],
        addFlags: ['dawn_survived', 'n3_exit_without_turning'],
        nextEvent: 'ending_survive',
        narration: '你把所有声音留在背后。门外第一辆车经过时，玻璃门终于能被推开。',
      },
      {
        text: '带走便签和那页残缺档案',
        effects: [
          { variable: 'awareness', operation: 'add', value: 10 },
          { variable: 'danger', operation: 'add', value: 6 },
        ],
        addFlags: ['n3_note_and_file_taken', 'truth_fragment'],
        nextEvent: 'n3_dc_final_archive',
        narration: '档案贴在胸口，隔着衣服发冷，像一块还没融化的冰。',
      },
      {
        text: '回头确认走廊是否真的没人',
        effects: [
          { variable: 'sanity', operation: 'add', value: -22 },
          { variable: 'danger', operation: 'add', value: 20 },
        ],
        addFlags: ['n3_looked_back_before_dawn'],
        nextEvent: 'n3_dc_madness_route',
        narration: '走廊里站满了值班员。他们都没有脸，工牌上却都是你的名字。',
      },
    ],
  },
  {
    id: 'n3_dc_loop_route',
    phase: 'dawn_choice',
    timeMinute: 29 * 60 + 16,
    title: '昨天的日期',
    image: FUNERAL_DESK,
    description: [
      '电脑屏幕自己亮起，交班系统停在日期栏。',
      '今天的日期被一层水痕盖住，下面露出昨天的数字。',
      '只要按下回车，这一夜就会被改成一次还没发生的值班。',
    ],
    choices: [
      {
        text: '把今天改成昨天',
        effects: [
          { variable: 'sanity', operation: 'add', value: -8 },
        ],
        addFlags: ['loop_marker', 'n3_yesterday_date_entered'],
        nextEvent: 'ending_loop',
        narration: '回车声落下，窗外的灰光往回缩，像有人把黎明折回信封里。',
      },
      {
        text: '删除日期栏里的水痕',
        effects: [
          { variable: 'awareness', operation: 'add', value: 12 },
          { variable: 'sanity', operation: 'add', value: -4 },
        ],
        addFlags: ['n3_loop_trace_erased', 'truth_fragment'],
        nextEvent: 'n3_dc_truth_route',
        narration: '水痕被擦开，底下不是日期，是一串柜号：37、19、37、19。',
      },
      {
        text: '让系统记住你的工号',
        effects: [
          { variable: 'trust', operation: 'add', value: 12 },
          { variable: 'danger', operation: 'add', value: 24 },
        ],
        addFlags: ['n3_badge_number_registered'],
        nextEvent: 'n3_dc_death_route',
        narration: '工号录入成功。冷藏室深处立刻有一只柜门弹开。',
      },
    ],
  },
  {
    id: 'n3_dc_madness_route',
    phase: 'dawn_choice',
    timeMinute: 29 * 60 + 24,
    title: '名字重影',
    image: FUNERAL_LABEL_BOX,
    description: [
      '你在每一张登记表上都看见自己的名字。',
      '有些写着值班员，有些写着遗体接收，有些写着家属签收。',
      '三种身份叠在一起，墨水像冻裂的玻璃。',
    ],
    choices: [
      {
        text: '盯着名字，直到它不再像字',
        effects: [
          { variable: 'sanity', operation: 'set', value: 0 },
        ],
        addFlags: ['n3_name_overlap_broke_mind'],
        nextEvent: 'ending_madness',
        narration: '名字散成一把黑色的针，扎进你能记住的每一件事里。',
      },
      {
        text: '闭眼数冷柜编号',
        effects: [
          { variable: 'sanity', operation: 'add', value: 12 },
          { variable: 'danger', operation: 'add', value: -6 },
        ],
        addFlags: ['n3_cabinet_numbers_counted'],
        nextEvent: 'n3_dc_survival_route',
        narration: '你数到19时停住，没有继续往下数。停住救了你一次。',
      },
      {
        text: '把名字页撕碎再拼回去',
        effects: [
          { variable: 'awareness', operation: 'add', value: 10 },
          { variable: 'sanity', operation: 'add', value: -12 },
        ],
        addFlags: ['n3_name_page_reassembled', 'truth_fragment'],
        nextEvent: 'n3_dc_loop_route',
        narration: '碎片拼回去后，入职日期变成了昨天。你听见墙钟倒走了一秒。',
      },
    ],
  },
  {
    id: 'n3_dc_death_route',
    phase: 'dawn_choice',
    timeMinute: 29 * 60 + 32,
    title: '最后一次开柜',
    image: FUNERAL_CABINET,
    description: [
      '37号柜又响了。',
      '这次不是心跳，而是有人在柜内用指节敲门，三下，然后停一秒。',
      '声音很熟，像你自己在里面提醒外面的人别开。',
    ],
    choices: [
      {
        text: '打开37号柜确认里面是谁',
        effects: [
          { variable: 'danger', operation: 'set', value: 100 },
        ],
        addFlags: ['fatal_event', 'n3_37_opened_at_dawn'],
        nextEvent: 'ending_death',
        narration: '柜门拉开的瞬间，你看见自己的后背。下一秒，外面的你不见了。',
      },
      {
        text: '后退，不让声音知道你听见了',
        effects: [
          { variable: 'danger', operation: 'add', value: -12 },
          { variable: 'awareness', operation: 'add', value: 6 },
        ],
        addFlags: ['n3_37_refused_at_dawn'],
        nextEvent: 'n3_dc_survival_route',
        narration: '敲门声停了。柜内有人笑了一下，很轻，很失望。',
      },
      {
        text: '把耳朵贴到19号柜上',
        effects: [
          { variable: 'kindness', operation: 'add', value: 10 },
          { variable: 'danger', operation: 'add', value: 10 },
        ],
        addFlags: ['n3_19_listened_at_dawn'],
        nextEvent: 'n3_dc_old_man_release',
        narration: '19号柜里没有心跳，只有老人问：“你还记得我来接谁吗？”',
      },
    ],
  },
  {
    id: 'n3_dc_final_archive',
    phase: 'dawn_choice',
    timeMinute: 29 * 60 + 40,
    title: '最后一盒档案',
    image: FUNERAL_LABEL_BOX,
    description: [
      '档案柜只剩最后一个空位，标签写着“夜班临时人员”。',
      '你可以把今晚塞进去，也可以让它缺一块。',
      '缺口会留下危险，也会留下后来者能看见的光。',
    ],
    choices: [
      {
        text: '盖下“未完成”章',
        effects: [
          { variable: 'awareness', operation: 'set', value: 90 },
          { variable: 'truthFragments', operation: 'set', value: 12 },
          { variable: 'kindness', operation: 'set', value: 42 },
          { variable: 'danger', operation: 'set', value: 30 },
        ],
        addFlags: ['n3_archive_marked_unfinished', 'truth_fragment'],
        nextEvent: 'n3_dc_last_choice',
        narration: '红章缺了一半。档案柜里所有纸页同时松了一口气。',
      },
      {
        text: '盖下“已完成”章',
        effects: [
          { variable: 'trust', operation: 'add', value: 26 },
          { variable: 'awareness', operation: 'add', value: -8 },
        ],
        addFlags: ['n3_archive_marked_complete'],
        nextEvent: 'n3_dc_manager_arrives',
        narration: '完整的红章像一块封死的伤口，盖住了你所有犹豫。',
      },
      {
        text: '不盖章，把档案藏进便签夹层',
        effects: [
          { variable: 'trust', operation: 'add', value: -24 },
          { variable: 'kindness', operation: 'add', value: 8 },
        ],
        addFlags: ['n3_archive_hidden_in_note'],
        nextEvent: 'n3_dc_insider_route',
        narration: '便签变厚了一点，像藏住了一枚还没烧完的骨灰。',
      },
      {
        text: '烧掉名字页，只留下灰',
        effects: [
          { variable: 'sanity', operation: 'add', value: 6 },
          { variable: 'danger', operation: 'add', value: -8 },
        ],
        addFlags: ['n3_name_page_burned_at_dawn'],
        nextEvent: 'n3_dc_dawn_door',
        narration: '灰落进烟灰缸，拼出一个很淡的李字，很快又散了。',
      },
    ],
  },
  {
    id: 'n3_dc_dawn_door',
    phase: 'dawn_choice',
    timeMinute: 29 * 60 + 48,
    title: '玻璃门',
    image: FUNERAL_DARK_CORRIDOR,
    description: [
      '05:48，玻璃门外出现第一道真正的晨光。',
      '门把手冰冷，但已经能转动。',
      '你身后还有许多没处理完的声音。活下去，有时只是先不回答它们。',
    ],
    choices: [
      {
        text: '推门离开，不回头',
        effects: [
          { variable: 'danger', operation: 'set', value: 34 },
          { variable: 'sanity', operation: 'set', value: 64 },
          { variable: 'truthFragments', operation: 'set', value: 0 },
        ],
        addFlags: ['dawn_survived', 'n3_left_without_looking_back'],
        nextEvent: 'ending_survive',
        narration: '门轴响了一声。你没有回头，所以不知道馆里的灯是不是全灭了。',
      },
      {
        text: '等负责人来接班',
        effects: [
          { variable: 'trust', operation: 'add', value: 18 },
          { variable: 'sanity', operation: 'add', value: 3 },
        ],
        addFlags: ['n3_waited_for_manager'],
        nextEvent: 'n3_dc_manager_arrives',
        narration: '晨光停在门外，不进来。它像也在等那个人签字。',
      },
      {
        text: '看向门外那个和你一样的人',
        effects: [
          { variable: 'awareness', operation: 'add', value: 12 },
          { variable: 'sanity', operation: 'add', value: -18 },
        ],
        addFlags: ['n3_saw_self_outside'],
        nextEvent: 'n3_dc_loop_route',
        narration: '门外的你抬手，按在玻璃上。掌心正好盖住你的工牌号。',
      },
      {
        text: '回去确认老人是否还在',
        effects: [
          { variable: 'kindness', operation: 'add', value: 18 },
          { variable: 'danger', operation: 'add', value: 5 },
        ],
        addFlags: ['n3_returned_for_old_man'],
        nextEvent: 'n3_dc_old_man_release',
        narration: '你一转身，19号柜的标签从值班台上飘了起来。',
      },
    ],
  },
  {
    id: 'n3_dc_manager_arrives',
    phase: 'dawn_choice',
    timeMinute: 29 * 60 + 54,
    title: '接班的人',
    image: FUNERAL_DESK,
    description: [
      '05:54，负责人准时出现，黑伞上没有雨。',
      '他没问你害不害怕，只看交班袋和档案章。',
      '他的工牌背面也贴着一小片病历纸，边角写着一个8字开头的编号。',
    ],
    choices: [
      {
        text: '签下干净的公司交班单',
        effects: [
          { variable: 'trust', operation: 'set', value: 90 },
          { variable: 'awareness', operation: 'set', value: 20 },
          { variable: 'truthFragments', operation: 'set', value: 0 },
        ],
        addFlags: ['shift_completed', 'n3_clean_handover_signed'],
        nextEvent: 'ending_corporate',
        narration: '负责人满意地点头。你胸前的工牌变重了一点，像被盖进了某个看不见的章。',
      },
      {
        text: '递出一份缺页交班单',
        effects: [
          { variable: 'trust', operation: 'set', value: -90 },
          { variable: 'awareness', operation: 'set', value: 65 },
          { variable: 'sanity', operation: 'set', value: 55 },
        ],
        addFlags: ['shift_completed', 'n3_missing_page_handover'],
        nextEvent: 'ending_insider',
        narration: '他看见缺页，脸上的笑停了一秒。你知道自己已经站到公司流程的背面。',
      },
      {
        text: '问他老李去了哪家医院',
        effects: [
          { variable: 'awareness', operation: 'add', value: 20 },
          { variable: 'trust', operation: 'add', value: -12 },
        ],
        addFlags: ['n3_asked_manager_about_li', 'truth_fragment'],
        nextEvent: 'n3_dc_truth_route',
        narration: '负责人第一次抬头看你。黑伞下方滴下一滴消毒水。',
      },
      {
        text: '拒绝签字',
        effects: [
          { variable: 'danger', operation: 'add', value: 24 },
          { variable: 'sanity', operation: 'add', value: -10 },
        ],
        addFlags: ['n3_refused_manager_signature'],
        nextEvent: 'n3_dc_death_route',
        narration: '负责人把笔收回去。你听见身后37号柜自己解锁。',
      },
    ],
  },
  {
    id: 'n3_dc_old_man_release',
    phase: 'dawn_choice',
    timeMinute: 29 * 60 + 56,
    title: '19号的名字',
    image: FUNERAL_OLD_MAN,
    description: [
      '老人站在19号柜前，手里攥着那张总贴不牢的标签。',
      '标签背面有一个名字，被冻得很浅，像一口气就能吹散。',
      '他说：“我不是要走。我是来接还没被写完的人。”',
    ],
    choices: [
      {
        text: '念出标签背面的名字',
        effects: [
          { variable: 'kindness', operation: 'add', value: 30 },
          { variable: 'awareness', operation: 'add', value: 14 },
        ],
        addFlags: ['trapped_soul_saved', 'n3_19_name_spoken'],
        nextEvent: 'n3_dc_redemption_route',
        narration: '名字出口时，冷藏室里所有柜门都轻轻震了一下，像很多人同时醒来。',
      },
      {
        text: '承认自己只想活到天亮',
        effects: [
          { variable: 'sanity', operation: 'add', value: 8 },
          { variable: 'danger', operation: 'add', value: -8 },
        ],
        addFlags: ['n3_old_man_truthfully_refused'],
        nextEvent: 'n3_dc_survival_route',
        narration: '老人点点头，把标签放在你脚边。它没有再追上来。',
      },
      {
        text: '问老人老李是不是也来过这里',
        effects: [
          { variable: 'awareness', operation: 'add', value: 16 },
          { variable: 'kindness', operation: 'add', value: 8 },
        ],
        addFlags: ['n3_li_at_funeral_confirmed', 'truth_fragment'],
        nextEvent: 'n3_dc_sort_evidence',
        narration: '老人看向走廊尽头，说：“他写完第八条，就被叫回去了。”',
      },
    ],
  },
  {
    id: 'n3_dc_last_choice',
    phase: 'dawn_choice',
    timeMinute: 29 * 60 + 59,
    title: '最后一分钟',
    image: FUNERAL_COLD_ROOM,
    description: [
      '05:59，殡仪馆外传来第一辆公交车的刹车声。',
      '所有规则、便签、档案和柜门都在这一分钟里安静下来。',
      '你知道选择已经不多，但每一种都会把你变成不同的记录。',
    ],
    choices: [
      {
        text: '把第三份规则贴在交班台上',
        effects: [
          { variable: 'awareness', operation: 'set', value: 92 },
          { variable: 'truthFragments', operation: 'set', value: 12 },
          { variable: 'kindness', operation: 'set', value: 40 },
          { variable: 'danger', operation: 'set', value: 26 },
        ],
        addFlags: ['n3_truth_completed', 'dawn_survived'],
        nextEvent: 'ending_truth',
        narration: '纸贴上去后，所有柜号都短暂变成了人的名字。你终于能看见流程真正的形状。',
      },
      {
        text: '放19号柜里的老人离开',
        effects: [
          { variable: 'kindness', operation: 'set', value: 88 },
          { variable: 'awareness', operation: 'set', value: 72 },
          { variable: 'sanity', operation: 'set', value: 50 },
        ],
        addFlags: ['trapped_soul_saved', 'dawn_survived', 'n3_final_release'],
        nextEvent: 'ending_redemption',
        narration: '老人走过你身边时，身上没有冷气，只有很淡的纸灰味。十九号柜空了。',
      },
      {
        text: '签署公司版“本夜无异常”',
        effects: [
          { variable: 'trust', operation: 'set', value: 90 },
          { variable: 'awareness', operation: 'set', value: 18 },
          { variable: 'truthFragments', operation: 'set', value: 0 },
        ],
        addFlags: ['shift_completed', 'n3_no_abnormality_signed'],
        nextEvent: 'ending_corporate',
        narration: '签字笔很顺滑，顺滑得像从来没有写过任何人的真名。',
      },
      {
        text: '把缺页便签塞进下一本规程',
        effects: [
          { variable: 'trust', operation: 'set', value: -90 },
          { variable: 'awareness', operation: 'set', value: 66 },
          { variable: 'sanity', operation: 'set', value: 54 },
        ],
        addFlags: ['shift_completed', 'n3_next_manual_seeded'],
        nextEvent: 'ending_insider',
        narration: '便签藏进去的一刻，你听见老李在很远的地方咳了一声，像在确认交接完成。',
      },
      {
        text: '空手推门离开',
        effects: [
          { variable: 'danger', operation: 'set', value: 34 },
          { variable: 'sanity', operation: 'set', value: 64 },
          { variable: 'truthFragments', operation: 'set', value: 0 },
        ],
        addFlags: ['dawn_survived', 'n3_final_exit_empty_handed'],
        nextEvent: 'ending_survive',
        narration: '你什么都没带走。晨光照在手上，手背上没有编号，也没有标签。',
      },
      {
        text: '把日期改回昨天',
        effects: [
          { variable: 'sanity', operation: 'add', value: -6 },
        ],
        addFlags: ['loop_marker', 'n3_final_yesterday'],
        nextEvent: 'ending_loop',
        narration: '墙钟倒退一格。你闻到刚进馆时那股冷消毒水味。夜班重新开始。',
      },
      {
        text: '承认登记表上所有名字都是你',
        effects: [
          { variable: 'sanity', operation: 'set', value: 0 },
        ],
        addFlags: ['n3_final_names_accepted'],
        nextEvent: 'ending_madness',
        narration: '名字们同时抬头。你听见自己的声音从每一页纸里回答：到。',
      },
      {
        text: '打开37号柜，接替里面的人',
        effects: [
          { variable: 'danger', operation: 'set', value: 100 },
        ],
        addFlags: ['fatal_event', 'n3_final_37_replaced'],
        nextEvent: 'ending_death',
        narration: '柜内伸出一只手，温度和你的手一模一样。它把你轻轻拉了进去。',
      },
    ],
  },
]
