import type { GameEvent } from '../../../engine/types'

const ARCHIVE_RULES = 'images/generated/archive_blank_rules.webp'
const ARCHIVE_NETWORK = 'images/generated/archive_network_interface.webp'
const ARCHIVE_DOOR = 'images/generated/archive_outer_door.webp'
const ARCHIVE_MAP = 'images/generated/archive_system_map.webp'

export const archiveDawnChoiceEvents: GameEvent[] = [
  {
    id: 'arch_dc_inherit_table',
    phase: 'dawn_choice',
    timeMinute: 0,
    title: '传承桌',
    image: ARCHIVE_RULES,
    description: [
      '八张索引卡在桌上排好，像一副不需要洗牌的牌。',
      '前七张已经有字，都是你见过、怕过、终于理解过的事。第八张还空着，只在边缘沾了一点冷柜里的霜。',
      '老人站在灯下，表情平静。档案室第一次不像牢房，更像一间值班室。',
    ],
    choices: [
      {
        text: '从第一条重新读到第七条',
        effects: [
          { variable: 'sanity', operation: 'add', value: 4 },
          { variable: 'awareness', operation: 'add', value: 3 },
        ],
        addFlags: ['archive_inherit_rules_reviewed'],
        nextEvent: 'arch_dc_rule_one',
        narration: '每读一条，走廊里就少一声不属于你的回响。',
      },
      {
        text: '直接拿起笔',
        effects: [
          { variable: 'awareness', operation: 'add', value: 4 },
        ],
        addFlags: ['archive_inherit_pen_taken'],
        nextEvent: 'arch_dc_final_inherit',
        narration: '笔杆贴住指节，像已经熟悉你的握法。',
      },
      {
        text: '问老人这样算不算失败',
        effects: [
          { variable: 'kindness', operation: 'add', value: 4 },
          { variable: 'sanity', operation: 'add', value: 2 },
        ],
        addFlags: ['archive_inherit_failure_asked'],
        nextEvent: 'arch_dc_rule_seven',
        narration: '老人说：“能把失败写给后来的人看，就不全是失败。”',
      },
    ],
  },
  {
    id: 'arch_dc_rule_one',
    phase: 'dawn_choice',
    timeMinute: 0,
    title: '第一条',
    image: ARCHIVE_RULES,
    description: [
      '第一张卡写着：你来这里不是你的选择。',
      '这句话看起来不像警告，更像一次免罪。前三夜所有入口都不是门，而是系统把你推来的方向。',
      '你终于不用再为自己为什么会站在这里找理由。',
    ],
    choices: [
      {
        text: '把第一条压在所有卡片最上面',
        effects: [
          { variable: 'sanity', operation: 'add', value: 3 },
          { variable: 'awareness', operation: 'add', value: 3 },
        ],
        addFlags: ['archive_rule_one_accepted'],
        nextEvent: 'arch_dc_rule_seven',
        narration: '卡片压住其他七张，像给后来的人先留下一口气。',
      },
      {
        text: '在背面补一句：但后面是你的选择',
        effects: [
          { variable: 'awareness', operation: 'add', value: 5 },
          { variable: 'kindness', operation: 'add', value: 3 },
        ],
        addFlags: ['archive_rule_one_amended'],
        nextEvent: 'arch_dc_rule_seven',
        narration: '背面的字没有被抹掉，档案室默认了这句多余的话。',
      },
      {
        text: '把第一条念给走廊另一端的人听',
        effects: [
          { variable: 'kindness', operation: 'add', value: 5 },
        ],
        addFlags: ['archive_rule_one_read_forward'],
        nextEvent: 'arch_dc_final_inherit',
        narration: '脚步声停了一下，像那个人终于知道害怕不是自己的错。',
      },
    ],
  },
  {
    id: 'arch_dc_rule_seven',
    phase: 'dawn_choice',
    timeMinute: 0,
    title: '第七条',
    image: ARCHIVE_RULES,
    description: [
      '第七张卡写着：如果找到了老人告诉他可以走了。',
      '这不是求生规则，而是给一个被系统长期利用的人留下的出口。',
      '老人看着这行字，眼睛里没有泪，只有一种被叫回姓名前的安静。',
    ],
    choices: [
      {
        text: '把第七条递给老人',
        effects: [
          { variable: 'kindness', operation: 'add', value: 5 },
          { variable: 'sanity', operation: 'add', value: 3 },
        ],
        addFlags: ['archive_rule_seven_given'],
        nextEvent: 'arch_dc_final_inherit',
        narration: '老人把卡片放回桌面，像把自己的位置也放回去了。',
      },
      {
        text: '把第七条和第八条并排放好',
        effects: [
          { variable: 'awareness', operation: 'add', value: 4 },
          { variable: 'kindness', operation: 'add', value: 3 },
        ],
        addFlags: ['archive_rule_seven_eight_paired'],
        nextEvent: 'arch_dc_final_inherit',
        narration: '两张卡片贴在一起，一张叫别人离开，一张叫你别留下。',
      },
      {
        text: '在第七条旁边画一把椅子',
        effects: [
          { variable: 'sanity', operation: 'add', value: 2 },
        ],
        addFlags: ['archive_chair_drawn_on_rule'],
        nextEvent: 'arch_dc_final_inherit',
        narration: '椅子画得很歪，老人却满意地点了点头。',
      },
    ],
  },
  {
    id: 'arch_dc_final_inherit',
    phase: 'dawn_choice',
    timeMinute: 0,
    title: '第八条未完',
    image: ARCHIVE_RULES,
    description: [
      '你坐到桌前，档案室安静下来。',
      '前七张卡已经归位，第八张卡只写到一半：把你的名字。',
      '脚步声从走廊另一端靠近。你知道自己还有时间写完，也知道自己未必应该写完。',
    ],
    choices: [
      {
        text: '落下最后一笔',
        effects: [],
        addFlags: ['shift_completed'],
        nextEvent: 'ending_inherit',
        narration: '笔尖碰纸的声音很轻，老人满意地点了点头。',
      },
    ],
  },
  {
    id: 'arch_dc_upload_bundle',
    phase: 'dawn_choice',
    timeMinute: 0,
    title: '打包档案',
    image: ARCHIVE_NETWORK,
    description: [
      '服务器屏幕列出四个目录：store、hospital、funeral、archive。',
      '你把它们拖进同一个压缩包，文件名自动生成：rules_system_full_record。',
      '压缩进度每前进一步，档案室就暗一寸。灯没有灭，只是把光让给屏幕。',
    ],
    choices: [
      {
        text: '把手写规则扫描进去',
        effects: [
          { variable: 'awareness', operation: 'add', value: 6 },
          { variable: 'danger', operation: 'add', value: 3 },
        ],
        addFlags: ['archive_handwriting_scanned'],
        nextEvent: 'arch_dc_three_blackouts',
        narration: '扫描件里能看见很多层笔压，像所有前任都按住了同一张纸。',
      },
      {
        text: '把自己的档案也放进压缩包',
        effects: [
          { variable: 'awareness', operation: 'add', value: 8 },
          { variable: 'sanity', operation: 'add', value: -5 },
        ],
        addFlags: ['archive_self_file_uploaded'],
        nextEvent: 'arch_dc_three_blackouts',
        narration: '你的名字进入压缩包后，屏幕右下角出现了删除倒计时。',
      },
      {
        text: '先校验三地目录完整性',
        effects: [
          { variable: 'awareness', operation: 'add', value: 5 },
        ],
        addFlags: ['archive_directories_verified'],
        nextEvent: 'arch_dc_final_expose',
        narration: '校验通过，系统提示：外传行为不可撤销。',
      },
    ],
  },
  {
    id: 'arch_dc_three_blackouts',
    phase: 'dawn_choice',
    timeMinute: 0,
    title: '三地停电',
    image: ARCHIVE_NETWORK,
    description: [
      '上传窗口打开的瞬间，三地的电力图同时跳红。',
      '便利店冷柜停机，医院走廊灯熄灭，殡仪馆冷藏室温度开始回升。',
      '档案室没有报警。它只是飞快重命名你的档案，像想赶在上传前把你改成不存在的人。',
    ],
    choices: [
      {
        text: '确认停电同步，再继续上传',
        effects: [
          { variable: 'awareness', operation: 'add', value: 7 },
          { variable: 'danger', operation: 'add', value: 4 },
        ],
        addFlags: ['archive_blackouts_confirmed'],
        nextEvent: 'arch_dc_final_expose',
        narration: '三处黑暗重叠到同一秒，系统终于失去伪装成地点的能力。',
      },
      {
        text: '阻止系统重命名你的档案',
        effects: [
          { variable: 'awareness', operation: 'add', value: 8 },
          { variable: 'sanity', operation: 'add', value: -4 },
        ],
        addFlags: ['archive_rename_resisted'],
        nextEvent: 'arch_dc_final_expose',
        narration: '你只拦住了几秒，但几秒已经足够文件离开内网。',
      },
      {
        text: '把压缩包复制到外部地址',
        effects: [
          { variable: 'awareness', operation: 'add', value: 9 },
          { variable: 'trust', operation: 'add', value: -6 },
        ],
        addFlags: ['archive_bundle_copied_out'],
        nextEvent: 'arch_dc_final_expose',
        narration: '外部地址没有域名，只有一串不受档案室管理的空白。',
      },
    ],
  },
  {
    id: 'arch_dc_final_expose',
    phase: 'dawn_choice',
    timeMinute: 0,
    trigger: { type: 'var', variable: 'awareness', op: '>=', value: 70 },
    title: '公开',
    image: ARCHIVE_NETWORK,
    description: [
      '上传按钮只剩最后一次确认。',
      '屏幕提示：确认后，提交者姓名将从所有本地与远程记录中移除。',
      '你看着自己的名字在预览框里闪烁，忽然明白这不是保密措施，是系统最后能收走的代价。',
    ],
    choices: [
      {
        text: '确认上传全部档案',
        when: { type: 'var', variable: 'awareness', op: '>=', value: 70 },
        effects: [],
        addFlags: ['archive_exposed'],
        nextEvent: 'ending_expose',
        narration: '进度条归零又跳到百分之百，三地同时停电。',
      },
    ],
  },
  {
    id: 'arch_dc_outer_door',
    phase: 'dawn_choice',
    timeMinute: 0,
    title: '外面的门',
    image: ARCHIVE_DOOR,
    description: [
      '平面图的门线停在一扇旧木门前。门没有编号，也没有公司封条。',
      '老人站在门边，把手放在铜把手上，却没有替你打开。',
      '他说这一步不能被规则代替。真正的外面不会给你选择提示。',
    ],
    choices: [
      {
        text: '自己握住门把手',
        effects: [
          { variable: 'sanity', operation: 'add', value: 3 },
          { variable: 'awareness', operation: 'add', value: 5 },
        ],
        addFlags: ['archive_outer_handle_held'],
        nextEvent: 'arch_dc_outside_view',
        narration: '铜把手温热，像这扇门一直在等一个活人的手。',
      },
      {
        text: '请老人先过去',
        effects: [
          { variable: 'kindness', operation: 'add', value: 5 },
          { variable: 'awareness', operation: 'add', value: 3 },
        ],
        addFlags: ['archive_old_man_steps_first'],
        nextEvent: 'arch_dc_outside_view',
        narration: '老人跨过门槛时，影子没有留在档案室里。',
      },
      {
        text: '把自己的档案夹在门缝里',
        effects: [
          { variable: 'awareness', operation: 'add', value: 4 },
          { variable: 'trust', operation: 'add', value: -3 },
        ],
        addFlags: ['archive_file_in_door_gap'],
        nextEvent: 'arch_dc_final_escape',
        narration: '门没有夹住档案，反而把封面上的名字还给了你。',
      },
    ],
  },
  {
    id: 'arch_dc_outside_view',
    phase: 'dawn_choice',
    timeMinute: 0,
    title: '系统之外',
    image: ARCHIVE_MAP,
    description: [
      '门后不是街道，也不是医院大门或殡仪馆停车场。',
      '你站在一个更高的位置，低头看见三个夜晚同时展开：便利店收银台、医院走廊、殡仪馆冷藏室，都在同一张平面上发光。',
      '它们是同一个地方的不同面，被规则拆开，又被恐惧命名。',
    ],
    choices: [
      {
        text: '回头看最后一眼档案室',
        effects: [
          { variable: 'awareness', operation: 'add', value: 5 },
          { variable: 'sanity', operation: 'add', value: -2 },
        ],
        addFlags: ['archive_last_look_back'],
        nextEvent: 'arch_dc_final_escape',
        narration: '档案室仍在那里，却再也不像唯一的世界。',
      },
      {
        text: '把笔留在门内',
        effects: [
          { variable: 'trust', operation: 'add', value: -4 },
          { variable: 'sanity', operation: 'add', value: 4 },
        ],
        addFlags: ['archive_pen_left_inside'],
        nextEvent: 'arch_dc_final_escape',
        narration: '笔落地时没有声音，像终于不能再替你写任何东西。',
      },
      {
        text: '带着自己的名字走出去',
        effects: [
          { variable: 'awareness', operation: 'add', value: 3 },
          { variable: 'danger', operation: 'add', value: -5 },
        ],
        addFlags: ['archive_name_carried_out'],
        nextEvent: 'arch_dc_final_escape',
        narration: '你的名字没有发光，只是安静地回到你身上。',
      },
    ],
  },
  {
    id: 'arch_dc_final_escape',
    phase: 'dawn_choice',
    timeMinute: 0,
    trigger: { type: 'flag', flag: 'old_man_freed' },
    title: '真正的外面',
    image: ARCHIVE_DOOR,
    description: [
      '老人站在门外，像第一次不用等待任何人接班。',
      '档案室在你们身后变小，三个夜晚仍在下方同时进行。',
      '你可以离开了。代价是从此以后，没有一句规则会再天然可信。',
    ],
    choices: [
      {
        text: '走出整个系统',
        when: { type: 'flag', flag: 'old_man_freed' },
        effects: [],
        addFlags: ['archive_escaped'],
        nextEvent: 'ending_escape',
        narration: '门在身后关上，声音不像结束，更像世界第一次没有替你解释自己。',
      },
    ],
  },
]
