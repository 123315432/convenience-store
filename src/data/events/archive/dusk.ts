import type { GameEvent } from '../../../engine/types'

const ARCHIVE_HALL = 'images/generated/archive_infinite_hall.webp'
const ARCHIVE_DRAWER = 'images/generated/archive_drawer_open.webp'
const ARCHIVE_OLD_MAN = 'images/generated/archive_old_man_chair.webp'
const ARCHIVE_RULES = 'images/generated/archive_blank_rules.webp'
const ARCHIVE_MAP = 'images/generated/archive_system_map.webp'

export const archiveDuskEvents: GameEvent[] = [
  {
    id: 'arch_d_arrive',
    phase: 'dusk',
    timeMinute: 0,
    title: '无入口档案室',
    image: ARCHIVE_HALL,
    description: [
      '你记不清自己是从哪里进来的。便利店储藏室的门缝、医院档案室的铁柜、殡仪馆19号柜的冷气，都像同一条走廊的不同入口。',
      '档案室向前无限延伸，归档柜不是按字母排列，而是按时间。更早的柜子在更深处，早到标签上的日期已经不像人类写法。',
      '你低头时，手里多了一支笔。笔尖没有墨，却在掌心留下黑色的编号：ARCH-000。',
    ],
    choices: [
      {
        text: '沿着最近的一排档案柜往前走',
        effects: [
          { variable: 'awareness', operation: 'add', value: 6 },
        ],
        addFlags: ['archive_entered'],
        nextEvent: 'arch_d_origin_uncertain',
        narration: '柜门上的金属牌轻轻震动，像在确认你已经进入归档范围。',
      },
      {
        text: '先检查手里的笔',
        effects: [
          { variable: 'awareness', operation: 'add', value: 8 },
          { variable: 'sanity', operation: 'add', value: -2 },
        ],
        addFlags: ['archive_pen_found', 'handwritten_rules'],
        nextEvent: 'arch_d_pen_marks',
        narration: '笔杆很旧，握痕却新得吓人，像刚从另一个人手里传过来。',
      },
      {
        text: '回头寻找进来的门',
        effects: [
          { variable: 'sanity', operation: 'add', value: -5 },
          { variable: 'danger', operation: 'add', value: 4 },
        ],
        addFlags: ['archive_looked_for_exit'],
        nextEvent: 'arch_d_no_return',
        narration: '身后没有门，只有一只空档案柜，标签上写着“入口已使用”。',
      },
    ],
  },
  {
    id: 'arch_d_origin_uncertain',
    phase: 'dusk',
    timeMinute: 0,
    title: '三个入口',
    image: ARCHIVE_DRAWER,
    description: [
      '第一排柜子里混着三种气味：便利店冷柜的塑料味，医院消毒水味，殡仪馆冷藏室的霜味。',
      '每个抽屉都标着同一个时间：22:00。它们像三份不同格式的入职登记，最后却盖了同一枚章。',
      '你看见自己的脚印从三个方向汇到这里，然后一起消失在更深的走廊里。',
    ],
    choices: [
      {
        text: '打开写着“储藏室”的抽屉',
        effects: [
          { variable: 'awareness', operation: 'add', value: 5 },
          { variable: 'truthFragments', operation: 'add', value: 1 },
        ],
        addFlags: ['archive_store_thread_seen', 'truth_fragment'],
        nextEvent: 'arch_d_store_receipts',
        narration: '抽屉里不是货单，是一叠被水泡过的小票，每张背面都有手写规则。',
      },
      {
        text: '打开写着“病案”的抽屉',
        effects: [
          { variable: 'kindness', operation: 'add', value: 4 },
          { variable: 'awareness', operation: 'add', value: 5 },
        ],
        addFlags: ['archive_hospital_thread_seen'],
        nextEvent: 'arch_d_hospital_charts',
        narration: '病历夹自动翻到最后一页，出院栏写着“转入档案室”。',
      },
      {
        text: '打开写着“19号”的抽屉',
        effects: [
          { variable: 'awareness', operation: 'add', value: 5 },
          { variable: 'sanity', operation: 'add', value: -2 },
        ],
        addFlags: ['archive_funeral_thread_seen'],
        nextEvent: 'arch_d_funeral_tags',
        narration: '抽屉里很冷，标签背后渗出一行浅字：他还在等。',
      },
    ],
  },
  {
    id: 'arch_d_pen_marks',
    phase: 'dusk',
    timeMinute: 0,
    title: '笔的旧伤',
    image: ARCHIVE_RULES,
    description: [
      '笔帽内侧刻着很多细小名字。有些像李姐的字，有些像老李的字，还有一些只是重复的短线。',
      '你试着在空白索引卡上画一道，纸面立刻出现完整句子：不要相信任何说这是规定的人。',
      '这支笔不写你想写的话，只写你已经付过代价才明白的事。',
    ],
    choices: [
      {
        text: '把索引卡收起来',
        effects: [
          { variable: 'awareness', operation: 'add', value: 6 },
          { variable: 'trust', operation: 'add', value: -4 },
        ],
        addFlags: ['archive_first_note_kept', 'handwritten_rules'],
        nextEvent: 'arch_d_company_rows',
        narration: '卡片贴住你的手心，像一小块还没决定归属的皮肤。',
      },
      {
        text: '继续让笔自己写下去',
        effects: [
          { variable: 'awareness', operation: 'add', value: 10 },
          { variable: 'sanity', operation: 'add', value: -6 },
        ],
        addFlags: ['archive_pen_allowed', 'truth_fragment'],
        nextEvent: 'arch_d_rule_zero',
        narration: '第二行字更慢：所有规则，都从第一个没能出去的人开始。',
      },
      {
        text: '把笔放回最近的柜子',
        effects: [
          { variable: 'danger', operation: 'add', value: 6 },
        ],
        addFlags: ['archive_pen_rejected'],
        nextEvent: 'arch_d_no_return',
        narration: '柜门立刻弹开，把笔推回你脚边。它比刚才更重了。',
      },
    ],
  },
  {
    id: 'arch_d_no_return',
    phase: 'dusk',
    timeMinute: 0,
    title: '入口已使用',
    image: ARCHIVE_HALL,
    description: [
      '你身后的空柜比人高一点，里面没有隔板，只有背板上一枚很淡的掌印。',
      '掌印旁边贴着三张标签：未交班、未出院、未接收。每张标签都像曾经属于你。',
      '档案室没有阻止你回头，只是把回头这件事也归了档。',
    ],
    choices: [
      {
        text: '把三张标签撕下来',
        effects: [
          { variable: 'awareness', operation: 'add', value: 7 },
          { variable: 'danger', operation: 'add', value: 3 },
        ],
        addFlags: ['archive_entry_labels_taken'],
        nextEvent: 'arch_d_company_rows',
        narration: '标签背面印着同一个编号，像三把钥匙来自同一把锁。',
      },
      {
        text: '把掌心按到背板上',
        effects: [
          { variable: 'sanity', operation: 'add', value: -6 },
          { variable: 'awareness', operation: 'add', value: 6 },
        ],
        addFlags: ['archive_handprint_matched', 'truth_fragment'],
        nextEvent: 'arch_d_rule_zero',
        narration: '两枚掌印完全重合。你听见柜子深处有人翻了一页。',
      },
      {
        text: '离开空柜，继续向走廊尽头走',
        effects: [
          { variable: 'danger', operation: 'add', value: -2 },
        ],
        addFlags: ['archive_return_abandoned'],
        nextEvent: 'arch_d_old_man_reveal',
        narration: '你不再回头。身后的柜门自己关上，响声像一个句号。',
      },
    ],
  },
  {
    id: 'arch_d_store_receipts',
    phase: 'dusk',
    timeMinute: 0,
    title: '便利店小票',
    image: ARCHIVE_DRAWER,
    description: [
      '小票上的商品名都被改成了选择：回头、开门、报真实日期、相信公司。',
      '每一项后面都有价格，价格不是钱，是某个人后来失去的东西。',
      '最底下一行写着：手写便签来源不明，暂定为系统外部污染。',
    ],
    choices: [
      {
        text: '把“外部污染”划掉',
        effects: [
          { variable: 'awareness', operation: 'add', value: 8 },
          { variable: 'trust', operation: 'add', value: -6 },
        ],
        addFlags: ['archive_store_pollution_denied', 'truth_fragment'],
        nextEvent: 'arch_d_company_rows',
        narration: '墨线划过时，小票背后的字变清楚了一点：不是污染，是交接。',
      },
      {
        text: '寻找李姐留下的记录',
        effects: [
          { variable: 'kindness', operation: 'add', value: 5 },
          { variable: 'awareness', operation: 'add', value: 4 },
        ],
        addFlags: ['archive_li_sister_record_sought'],
        nextEvent: 'arch_d_old_man_reveal',
        narration: '一张小票从夹层里滑出，签名栏只有一个被磨花的“李”。',
      },
      {
        text: '把小票按原样塞回去',
        effects: [
          { variable: 'trust', operation: 'add', value: 4 },
        ],
        addFlags: ['archive_store_file_closed'],
        nextEvent: 'arch_d_hospital_charts',
        narration: '抽屉合上前，收银机的提示音从很远的地方响了一声。',
      },
    ],
  },
  {
    id: 'arch_d_hospital_charts',
    phase: 'dusk',
    timeMinute: 0,
    title: '医院病案',
    image: ARCHIVE_DRAWER,
    description: [
      '病历夹里没有诊断，只有对行为的记录：是否遵医嘱，是否询问护士，是否承认看见老人。',
      '你的名字偶尔出现在页边，像旁听者，也像预备病人。',
      '一页复印纸夹在中间，上面写着：被看见的人，会被系统分配位置。',
    ],
    choices: [
      {
        text: '查找老人第一次出现的病历',
        effects: [
          { variable: 'awareness', operation: 'add', value: 6 },
          { variable: 'kindness', operation: 'add', value: 6 },
        ],
        addFlags: ['archive_old_man_file_sought'],
        nextEvent: 'arch_d_old_man_reveal',
        narration: '病历编号不是医院格式，而是档案室更深处的归档号。',
      },
      {
        text: '把“分配位置”改成“困住”',
        effects: [
          { variable: 'awareness', operation: 'add', value: 8 },
          { variable: 'trust', operation: 'add', value: -8 },
        ],
        addFlags: ['archive_hospital_language_corrected', 'truth_fragment'],
        nextEvent: 'arch_d_rule_zero',
        narration: '改完以后，整本病历夹轻了一点，像终于承认自己不是医疗文件。',
      },
      {
        text: '翻到出院记录',
        effects: [
          { variable: 'danger', operation: 'add', value: 4 },
          { variable: 'awareness', operation: 'add', value: 4 },
        ],
        addFlags: ['archive_discharge_record_read'],
        nextEvent: 'arch_d_funeral_tags',
        narration: '出院去向只有两个字：冷藏。',
      },
    ],
  },
  {
    id: 'arch_d_funeral_tags',
    phase: 'dusk',
    timeMinute: 0,
    title: '冷柜标签',
    image: ARCHIVE_DRAWER,
    description: [
      '19号标签被单独封在透明袋里，边缘仍然结霜。',
      '袋内还有一小截铅笔芯，短到几乎握不住。有人曾经用它写过第八条规则，却没有写完。',
      '标签背面的姓名栏被划掉，旁边盖着“等待接替”的红章。',
    ],
    choices: [
      {
        text: '用手里的笔补上姓名栏',
        effects: [
          { variable: 'kindness', operation: 'add', value: 8 },
          { variable: 'danger', operation: 'add', value: 5 },
        ],
        addFlags: ['archive_19_name_attempted'],
        nextEvent: 'arch_d_old_man_reveal',
        narration: '笔尖悬在姓名栏上方，却写不出字。你还不知道该写谁。',
      },
      {
        text: '撕掉“等待接替”的红章',
        effects: [
          { variable: 'awareness', operation: 'add', value: 8 },
          { variable: 'trust', operation: 'add', value: -6 },
        ],
        addFlags: ['archive_replacement_stamp_torn', 'truth_fragment'],
        nextEvent: 'arch_d_company_rows',
        narration: '红章下面还有一层旧字：等待下一个写规则的人。',
      },
      {
        text: '把铅笔芯收进衣袋',
        effects: [
          { variable: 'awareness', operation: 'add', value: 5 },
        ],
        addFlags: ['archive_pencil_core_kept'],
        nextEvent: 'arch_d_rule_zero',
        narration: '铅笔芯贴着衣袋，冷得像一小截没有走完的夜班。',
      },
    ],
  },
  {
    id: 'arch_d_company_rows',
    phase: 'dusk',
    timeMinute: 0,
    title: '公司列',
    image: ARCHIVE_MAP,
    description: [
      '你找到一排标着“公司规则”的柜子。所有抽屉都整齐、干净，标签统一，像从来没有出过错。',
      '打开以后，里面却只有空白纸。不是被拿走，而是从一开始就没有内容。',
      '所谓公司规则，像一层印章，只负责盖住真正发生过的事。',
    ],
    choices: [
      {
        text: '把空白纸和手写卡片并排放好',
        effects: [
          { variable: 'awareness', operation: 'add', value: 8 },
          { variable: 'truthFragments', operation: 'add', value: 1 },
        ],
        addFlags: ['archive_company_blank_seen', 'truth_fragment'],
        nextEvent: 'arch_d_rule_zero',
        narration: '空白纸被手写字映出浅痕，像规则从来只寄生在人的恐惧上。',
      },
      {
        text: '按审计标记，沿第6条反查所有“这是规定”的来源',
        when: { type: 'rule_annotation', ruleId: 6, annotation: 'trusted' },
        effects: [
          { variable: 'awareness', operation: 'add', value: 10 },
          { variable: 'trust', operation: 'add', value: -8 },
        ],
        addFlags: ['archive_rule6_trusted_audit_applied', 'truth_fragment'],
        nextEvent: 'arch_d_rule_zero',
        narration: '每张空白纸背面都浮出同一个签批人：无。所谓规定，只是被重复盖章的空位。',
      },
      {
        text: '按公司格式重新整理抽屉',
        effects: [
          { variable: 'trust', operation: 'add', value: 10 },
          { variable: 'awareness', operation: 'add', value: -4 },
        ],
        addFlags: ['archive_company_format_followed'],
        nextEvent: 'arch_d_rule_zero',
        narration: '抽屉变得更整齐，走廊也更长了。',
      },
      {
        text: '在空白纸上写“这不是规定”',
        effects: [
          { variable: 'awareness', operation: 'add', value: 10 },
          { variable: 'trust', operation: 'add', value: -10 },
        ],
        addFlags: ['archive_company_denied', 'truth_fragment'],
        nextEvent: 'arch_d_old_man_reveal',
        narration: '字迹刚落下，走廊尽头的椅子上传来一声很轻的咳嗽。',
      },
    ],
  },
  {
    id: 'arch_d_rule_zero',
    phase: 'dusk',
    timeMinute: 0,
    title: '零号规则',
    image: ARCHIVE_DRAWER,
    description: [
      '最深处的旧柜没有编号，只有一张发黄卡片：规则001之前，先有一个人选择留下。',
      '卡片背面记着无数次修订。每一次修订都来自一个没能离开的人。',
      '你终于意识到，手写规则不是系统漏洞，而是系统为自己准备的继承方式。',
    ],
    choices: [
      {
        text: '把“继承方式”记下来',
        effects: [
          { variable: 'awareness', operation: 'add', value: 10 },
          { variable: 'truthFragments', operation: 'add', value: 1 },
        ],
        addFlags: ['archive_inheritance_hint_seen', 'truth_fragment'],
        nextEvent: 'arch_d_old_man_reveal',
        narration: '你的笔记没有留在手里，而是自动归进下一只抽屉。',
      },
      {
        text: '寻找那个第一个留下的人',
        effects: [
          { variable: 'kindness', operation: 'add', value: 6 },
          { variable: 'awareness', operation: 'add', value: 5 },
        ],
        addFlags: ['archive_first_writer_sought'],
        nextEvent: 'arch_d_old_man_reveal',
        narration: '走廊尽头的灯亮了一点，照出一把椅子的轮廓。',
      },
      {
        text: '合上旧柜，假装没看见',
        effects: [
          { variable: 'sanity', operation: 'add', value: 4 },
          { variable: 'danger', operation: 'add', value: 4 },
        ],
        addFlags: ['archive_rule_zero_ignored'],
        nextEvent: 'arch_d_old_man_reveal',
        narration: '旧柜合上时夹住一角纸，你听见有人在里面说：已经太晚了。',
      },
    ],
  },
  {
    id: 'arch_d_old_man_reveal',
    phase: 'dusk',
    timeMinute: 0,
    title: '第一个写规则的人',
    image: ARCHIVE_OLD_MAN,
    description: [
      '老人坐在走廊尽头的椅子上，声音像纸页翻动：“我不是便利店的顾客，也不是医院的病人，更不是19号柜里的遗体。”',
      '“我是第一个写下手写规则的人。那时候还没有公司，没有编号，也没有夜班。只有一间房，一个活人，和一条为了活下去临时编出来的提醒。”',
      '他看着你手里的笔，轻声问：“你是来接我的吗？”',
    ],
    choices: [
      {
        text: '告诉他：可以走了',
        when: {
          type: 'cross_scenario',
          crossScenario: 'night2_hospital',
          crossCheck: 'flag',
          crossValue: 'old_man_acknowledged',
        },
        effects: [
          { variable: 'kindness', operation: 'add', value: 18 },
          { variable: 'awareness', operation: 'add', value: 8 },
        ],
        addFlags: ['old_man_freed', 'archive_old_man_released', 'truth_fragment'],
        nextEvent: 'arch_m_your_archive',
        narration: '老人闭上眼，像终于听见某个迟到了很多夜晚的判决。椅子下面落下一层白色纸灰。',
      },
      {
        text: '承认自己还不知道怎么接他',
        effects: [
          { variable: 'kindness', operation: 'add', value: 6 },
          { variable: 'awareness', operation: 'add', value: 6 },
        ],
        addFlags: ['archive_old_man_truthfully_answered'],
        nextEvent: 'arch_m_your_archive',
        narration: '老人点点头，并不失望：“不知道，比假装知道好。”',
      },
      {
        text: '问他为什么把规则留给后来的人',
        effects: [
          { variable: 'awareness', operation: 'add', value: 10 },
          { variable: 'truthFragments', operation: 'add', value: 1 },
        ],
        addFlags: ['archive_old_man_questioned', 'truth_fragment'],
        nextEvent: 'arch_m_three_locations',
        narration: '老人看向无尽柜列：“因为我出去不了，又不想让下一个人死得太快。”',
      },
    ],
  },
]
