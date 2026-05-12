import type { GameEvent } from '../../../engine/types'

const ARCHIVE_HALL = 'images/generated/archive_infinite_hall.webp'
const ARCHIVE_DRAWER = 'images/generated/archive_drawer_open.webp'
const ARCHIVE_RULES = 'images/generated/archive_blank_rules.webp'
const ARCHIVE_MAP = 'images/generated/archive_system_map.webp'

export const archiveMidnightEvents: GameEvent[] = [
  {
    id: 'arch_m_your_archive',
    phase: 'midnight',
    timeMinute: 0,
    title: '你的档案',
    image: ARCHIVE_DRAWER,
    description: [
      '最后一排柜子没有标签，抽屉却在你靠近时自己弹开。里面的档案封面写着你的名字，墨迹还没有干。',
      '便利店的收银记录、医院的巡房记录、殡仪馆的冷柜记录被钉在同一本夹子里。每一次犹豫、每一次照做、每一次违背，都有时间戳。',
      '它们不像回忆，更像评估报告。某个东西一直在判断你是否适合接过这支笔。',
    ],
    choices: [
      {
        text: '翻看第一夜的评估页',
        effects: [
          { variable: 'awareness', operation: 'add', value: 8 },
          { variable: 'trust', operation: 'add', value: -4 },
        ],
        addFlags: ['archive_self_file_opened', 'archive_store_assessed'],
        nextEvent: 'arch_m_store_overlap',
        narration: '纸页背面浮出收银台的反光，像有人从监控里重新审视你。',
      },
      {
        text: '翻到所有选择的汇总表',
        effects: [
          { variable: 'awareness', operation: 'add', value: 10 },
        ],
        addFlags: ['archive_choice_report_read'],
        nextEvent: 'arch_m_choice_matrix',
        narration: '表格没有判断对错，只统计你愿意为谁承担后果。',
      },
      {
        text: '直接寻找档案最后一页',
        effects: [
          { variable: 'danger', operation: 'add', value: 4 },
          { variable: 'awareness', operation: 'add', value: 6 },
        ],
        addFlags: ['archive_self_file_last_page'],
        nextEvent: 'arch_m_inheritance_score',
        narration: '最后一页被红线封住，红线下写着：待分配。',
      },
    ],
  },
  {
    id: 'arch_m_three_locations',
    phase: 'midnight',
    timeMinute: 0,
    title: '相邻的三地',
    image: ARCHIVE_MAP,
    description: [
      '你找到三组相邻档案柜：夜明珠便利店、清河医院、长安殡仪馆。它们没有分区，只共享同一套编号系统。',
      '便利店柜号以C开头，医院以H开头，殡仪馆以F开头，但抽屉里的内页都盖着ARCH印章。',
      '编号001号档案摆在三组柜子之前，比任何一次夜班、任何一本员工手册都古老。',
    ],
    choices: [
      {
        text: '打开001号档案',
        effects: [
          { variable: 'awareness', operation: 'add', value: 12 },
          { variable: 'trust', operation: 'add', value: -6 },
        ],
        addFlags: ['archive_rule_001_found'],
        nextEvent: 'arch_m_rule_001',
        narration: '001号档案没有地点，只有一句话：第一个人需要一个理由留下。',
      },
      {
        text: '核对三组柜子的共同编号：C/H/F 都指向 ARCH-001',
        effects: [
          { variable: 'awareness', operation: 'add', value: 10 },
          { variable: 'sanity', operation: 'add', value: -2 },
        ],
        addFlags: ['archive_shared_numbering_seen', 'truth_fragment'],
        nextEvent: 'arch_m_assessment_index',
        narration: '三组前缀只是制服。ARCH-001 才是原始编号，像同一个人被拆进了三本档案。',
      },
      {
        text: '寻找三地之间的连接门',
        effects: [
          { variable: 'danger', operation: 'add', value: 3 },
          { variable: 'awareness', operation: 'add', value: 6 },
        ],
        addFlags: ['archive_location_joint_sought'],
        nextEvent: 'arch_m_archive_breathing',
        narration: '柜列深处传来轻微呼吸声，三个地点一起吸气，又一起停住。',
      },
    ],
  },
  {
    id: 'arch_m_assessment_index',
    phase: 'midnight',
    timeMinute: 0,
    title: '适配度索引',
    image: ARCHIVE_DRAWER,
    description: [
      '索引页列出很多指标：顺从、怀疑、同情、记忆保持、规则修订倾向。',
      '你的分数没有总评，只有一行备注：观察对象已多次在公司规则与手写规则之间选择第三种解释。',
      '档案室似乎不在乎你能不能活下来，它在乎你活下来以后会不会写点什么。',
    ],
    choices: [
      {
        text: '把“观察对象”改成自己的名字',
        effects: [
          { variable: 'awareness', operation: 'add', value: 6 },
          { variable: 'sanity', operation: 'add', value: -3 },
        ],
        addFlags: ['archive_subject_named'],
        nextEvent: 'arch_m_inheritance_score',
        narration: '名字刚写下去，整页纸像有了重量。',
      },
      {
        text: '划掉“适配度”三个字',
        effects: [
          { variable: 'awareness', operation: 'add', value: 9 },
          { variable: 'trust', operation: 'add', value: -8 },
        ],
        addFlags: ['archive_assessment_rejected'],
        nextEvent: 'arch_m_choice_matrix',
        narration: '红线划过以后，表格自动改名为“继承候选”。',
      },
      {
        text: '按索引继续找下一份报告',
        effects: [
          { variable: 'trust', operation: 'add', value: 4 },
          { variable: 'awareness', operation: 'add', value: 4 },
        ],
        addFlags: ['archive_index_followed'],
        nextEvent: 'arch_m_rule_001',
        narration: '索引把你带向更旧的柜子，那里没有公司抬头。',
      },
    ],
  },
  {
    id: 'arch_m_choice_matrix',
    phase: 'midnight',
    timeMinute: 0,
    title: '选择矩阵',
    image: ARCHIVE_MAP,
    description: [
      '矩阵把前三夜拆成密密麻麻的分支。你曾经以为自己在逃生，档案室却把它们视为测试。',
      '救人会被标成可继承，服从会被标成可管理，回头会被标成可回收。',
      '矩阵最右侧还有一列空白，列名是：下一批手写规则质量。',
    ],
    choices: [
      {
        text: '查看被标成“可继承”的选择',
        effects: [
          { variable: 'kindness', operation: 'add', value: 6 },
          { variable: 'awareness', operation: 'add', value: 8 },
        ],
        addFlags: ['archive_inheritable_choices_seen'],
        nextEvent: 'arch_m_inheritance_score',
        narration: '那些选择并不总是正确，却都让别人多活了一会儿。',
      },
      {
        text: '查看被标成“可管理”的选择',
        effects: [
          { variable: 'trust', operation: 'add', value: 8 },
          { variable: 'awareness', operation: 'add', value: 4 },
        ],
        addFlags: ['archive_manageable_choices_seen'],
        nextEvent: 'arch_m_three_locations',
        narration: '可管理意味着好归档，也意味着很容易被下一条规则覆盖。',
      },
      {
        text: '把空白列撕下来',
        effects: [
          { variable: 'awareness', operation: 'add', value: 10 },
          { variable: 'danger', operation: 'add', value: 5 },
        ],
        addFlags: ['archive_future_column_taken'],
        nextEvent: 'arch_m_archive_breathing',
        narration: '空白纸离开表格后，走廊灯第一次轻轻闪了一下。',
      },
    ],
  },
  {
    id: 'arch_m_store_overlap',
    phase: 'midnight',
    timeMinute: 0,
    title: '收银台重影',
    image: ARCHIVE_MAP,
    description: [
      '便利店那页档案里，收银台背后画着一条细线。细线穿过储藏室，尽头标注为“档案室临时入口”。',
      '李姐的名字被写过很多遍，又被很多遍划掉。她留下的便签不是为了反抗公司，而是为了拖慢系统替换新人。',
      '你看见第一夜的自己站在柜台后，低头读规则，完全不知道头顶还有一只档案柜正在打开。',
    ],
    choices: [
      {
        text: '记录李姐便签的真实用途',
        effects: [
          { variable: 'awareness', operation: 'add', value: 8 },
          { variable: 'kindness', operation: 'add', value: 4 },
        ],
        addFlags: ['archive_li_note_context_recorded'],
        nextEvent: 'arch_m_hospital_overlap',
        narration: '便签边缘渗出一点水痕，像有人终于被准确描述。',
      },
      {
        text: '沿着储藏室细线追踪',
        effects: [
          { variable: 'awareness', operation: 'add', value: 7 },
          { variable: 'danger', operation: 'add', value: 3 },
        ],
        addFlags: ['archive_store_line_followed'],
        nextEvent: 'arch_m_three_locations',
        narration: '细线没有通向门，而是绕回档案柜背面。',
      },
      {
        text: '把便利店页夹进自己的档案',
        effects: [
          { variable: 'sanity', operation: 'add', value: 3 },
          { variable: 'awareness', operation: 'add', value: 4 },
        ],
        addFlags: ['archive_store_page_kept'],
        nextEvent: 'arch_m_assessment_index',
        narration: '纸页贴近你的档案后，编号自动补齐了一位。',
      },
    ],
  },
  {
    id: 'arch_m_hospital_overlap',
    phase: 'midnight',
    timeMinute: 0,
    title: '走廊病案',
    image: ARCHIVE_DRAWER,
    description: [
      '医院档案页把病房画成一组抽屉。每个病人都不是病人，而是被暂时命名为病人的档案。',
      '老人那一页被单独压在最下面，备注写着：初代书写者，长期滞留，仍具引导价值。',
      '你终于明白，医院所谓治疗，是让人接受自己被分配的角色。',
    ],
    choices: [
      {
        text: '在老人备注后写“可以离开”',
        effects: [
          { variable: 'kindness', operation: 'add', value: 8 },
          { variable: 'awareness', operation: 'add', value: 6 },
        ],
        addFlags: ['archive_old_man_note_softened'],
        nextEvent: 'arch_m_funeral_overlap',
        narration: '字迹没有立刻生效，却让纸页上的病房号淡了一点。',
      },
      {
        text: '查找护士站的真实编号',
        effects: [
          { variable: 'awareness', operation: 'add', value: 9 },
        ],
        addFlags: ['archive_nurse_station_numbered'],
        nextEvent: 'arch_m_three_locations',
        narration: '护士站编号和便利店收银台一样，只是前缀不同。',
      },
      {
        text: '合上病案，保留那句“仍具引导价值”',
        effects: [
          { variable: 'trust', operation: 'add', value: 5 },
          { variable: 'sanity', operation: 'add', value: -2 },
        ],
        addFlags: ['archive_guidance_value_kept'],
        nextEvent: 'arch_m_inheritance_score',
        narration: '这句话像钩子，轻轻挂住你手里的笔。',
      },
    ],
  },
  {
    id: 'arch_m_funeral_overlap',
    phase: 'midnight',
    timeMinute: 0,
    title: '冷藏室归档',
    image: ARCHIVE_DRAWER,
    description: [
      '殡仪馆档案页比其他页冷。37号柜、19号柜和那条没有写完的第八条规则，被装订在同一个透明袋里。',
      '老李的字迹停在“别深究”三个字上，下面另有一行更旧的字：深究的人会来到这里。',
      '冷藏不是终点，只是系统把无法解释的人暂时保存起来的办法。',
    ],
    choices: [
      {
        text: '把19号柜标签翻到背面',
        effects: [
          { variable: 'awareness', operation: 'add', value: 9 },
          { variable: 'kindness', operation: 'add', value: 4 },
        ],
        addFlags: ['archive_19_back_read'],
        nextEvent: 'arch_m_rule_001',
        narration: '背面没有姓名，只有一枚通向档案室的旧门牌。',
      },
      {
        text: '记录老李没有写完的句子',
        effects: [
          { variable: 'awareness', operation: 'add', value: 6 },
          { variable: 'sanity', operation: 'add', value: 2 },
        ],
        addFlags: ['archive_old_li_sentence_kept'],
        nextEvent: 'arch_m_inheritance_score',
        narration: '句子被你补进自己的档案，像一块终于找回来的骨头。',
      },
      {
        text: '把透明袋放回原位',
        effects: [
          { variable: 'danger', operation: 'add', value: -2 },
          { variable: 'awareness', operation: 'add', value: 4 },
        ],
        addFlags: ['archive_funeral_bag_returned'],
        nextEvent: 'arch_m_archive_breathing',
        narration: '冷气退回柜里，走廊恢复了不属于任何地点的温度。',
      },
    ],
  },
  {
    id: 'arch_m_rule_001',
    phase: 'midnight',
    timeMinute: 0,
    title: '规则001',
    image: ARCHIVE_RULES,
    description: [
      '001号档案只有三页。第一页写着“保持秩序”，第二页写着“记录异常”，第三页写着“寻找继任者”。',
      '没有公司签章，没有医院抬头，没有殡仪馆登记员签名。它比所有机构更早，也比所有机构更像命令。',
      '你看见最早那行手写字：如果我出不去，至少让下一个人知道别往哪里走。',
    ],
    choices: [
      {
        text: '承认手写规则也是系统的一部分',
        effects: [
          { variable: 'awareness', operation: 'add', value: 10 },
          { variable: 'sanity', operation: 'add', value: -4 },
        ],
        addFlags: ['archive_handwriting_is_system'],
        nextEvent: 'arch_m_inheritance_score',
        narration: '承认这件事以后，你反而能看清更多夹层。',
      },
      {
        text: '寻找001号之前的空位',
        effects: [
          { variable: 'awareness', operation: 'add', value: 8 },
          { variable: 'danger', operation: 'add', value: 5 },
        ],
        addFlags: ['archive_before_001_sought'],
        nextEvent: 'arch_m_archive_breathing',
        narration: '001之前没有000，只有一个和你掌心一样的空编号。',
      },
      {
        text: '把第三页单独折起',
        effects: [
          { variable: 'kindness', operation: 'add', value: 4 },
          { variable: 'awareness', operation: 'add', value: 5 },
        ],
        addFlags: ['archive_successor_page_folded'],
        nextEvent: 'arch_m_choice_matrix',
        narration: '纸页折痕正好穿过“继任者”三个字。',
      },
    ],
  },
  {
    id: 'arch_m_inheritance_score',
    phase: 'midnight',
    timeMinute: 0,
    title: '继承判定',
    image: ARCHIVE_DRAWER,
    description: [
      '你的档案末尾生成一张新表，标题是“继承判定”。表格正在用前三夜的选择推算你的下一句话。',
      '它猜测你会写规避死亡的规则，也会写提醒后来者怀疑规则的规则。',
      '最底下一格仍是空的，旁注写着：候选人是否愿意留下自己的名字，尚待观察。',
    ],
    choices: [
      {
        text: '拒绝在表格里留下名字',
        effects: [
          { variable: 'awareness', operation: 'add', value: 8 },
          { variable: 'trust', operation: 'add', value: -8 },
        ],
        addFlags: ['archive_name_withheld'],
        nextEvent: 'arch_m_archive_breathing',
        narration: '表格没有生气，只把“拒绝”也记成一项能力。',
      },
      {
        text: '写下“我还没有决定”',
        effects: [
          { variable: 'sanity', operation: 'add', value: 4 },
          { variable: 'awareness', operation: 'add', value: 5 },
        ],
        addFlags: ['archive_decision_deferred'],
        nextEvent: 'arch_m_archive_breathing',
        narration: '档案室接受了这个答案，因为犹豫也是一种记录。',
      },
      {
        text: '让表格继续计算',
        effects: [
          { variable: 'danger', operation: 'add', value: 4 },
          { variable: 'awareness', operation: 'add', value: 6 },
        ],
        addFlags: ['archive_score_calculated'],
        nextEvent: 'arch_m_three_locations',
        narration: '计算结果没有显示在纸上，只从走廊尽头传来一声椅子移动。',
      },
    ],
  },
  {
    id: 'arch_m_archive_breathing',
    phase: 'midnight',
    timeMinute: 0,
    title: '档案室呼吸',
    image: ARCHIVE_HALL,
    description: [
      '午夜以后，档案室开始呼吸。柜门随节奏微微张合，像一排排肺叶。',
      '每一次吸气，前三夜的空间都会在金属缝里闪现：收银台、护士站、冷藏室。',
      '每一次呼气，走廊尽头都会更清晰一点。那里不只是老人和椅子，还有三条被压在地板下的路。',
    ],
    choices: [
      {
        text: '跟着呼吸走向尽头',
        effects: [
          { variable: 'awareness', operation: 'add', value: 6 },
          { variable: 'danger', operation: 'add', value: -2 },
        ],
        addFlags: ['archive_breath_followed'],
        nextEvent: 'arch_dh_crossroads',
        narration: '档案柜在你身后依次合拢，像把午夜封存起来。',
      },
      {
        text: '把自己的档案抱在怀里',
        effects: [
          { variable: 'sanity', operation: 'add', value: 4 },
          { variable: 'awareness', operation: 'add', value: 4 },
        ],
        addFlags: ['archive_self_file_carried'],
        nextEvent: 'arch_dh_crossroads',
        narration: '档案贴着胸口，心跳和纸页摩擦声短暂重合。',
      },
      {
        text: '把手里的笔举到灯下',
        effects: [
          { variable: 'awareness', operation: 'add', value: 9 },
          { variable: 'trust', operation: 'add', value: -5 },
        ],
        addFlags: ['archive_pen_under_light'],
        nextEvent: 'arch_dh_crossroads',
        narration: '笔尖投下三道影子，分别指向纸、网线和门。',
      },
    ],
  },
]
