import type { GameEvent } from '../../engine/types'

export const duskEvents: GameEvent[] = [
  {
    id: 'handoff',
    phase: 'dusk',
    timeMinute: 22 * 60,
    title: '交接班',
    image: 'images/store-interior-warm.webp',
    description: [
      '白班的李姐收拾东西准备走。她把工牌摘下来，动作比正常交接慢了半拍。',
      '她犹豫了一下，从口袋里掏出一张折叠的纸条递给你：“这个……你看看就好。别让经理知道。”',
      '收银台下面压着崭新的《员工手册》，封面干净得像从来没有被人翻过。',
    ],
    choices: [
      {
        text: '接过纸条，仔细阅读',
        effects: [
          { variable: 'trust', operation: 'add', value: -10 },
          { variable: 'awareness', operation: 'add', value: 10 },
          { variable: 'kindness', operation: 'add', value: 3 },
        ],
        addFlags: ['handwritten_rules', 'read_note'],
        nextEvent: 'employee_manual',
        narration: '纸条上的字很急，像是写字的人一直在回头看门。',
      },
      {
        text: '“不用了，我按公司手册来就行”',
        effects: [
          { variable: 'trust', operation: 'add', value: 15 },
          { variable: 'awareness', operation: 'add', value: -3 },
        ],
        addFlags: ['company_only'],
        nextEvent: 'employee_manual',
        narration: '李姐没有坚持，只是把纸条重新塞回口袋，离开前看了后门一眼。',
      },
      {
        text: '“这是什么意思？能说清楚点吗？”',
        effects: [
          { variable: 'awareness', operation: 'add', value: 8 },
          { variable: 'kindness', operation: 'add', value: 8 },
        ],
        addFlags: ['asked_li_warning'],
        nextEvent: 'li_warning',
        narration: '李姐的眼神变得很复杂，像是在判断你能不能承受答案。',
      },
    ],
  },
  {
    id: 'li_warning',
    phase: 'dusk',
    timeMinute: 22 * 60 + 8,
    title: '李姐的提醒',
    image: 'images/store-interior-warm.webp',
    trigger: { type: 'flag', flag: 'asked_li_warning' },
    description: [
      '李姐把卷帘门拉下一半，压低声音：“两份规则都别全信。你只要记住，店里越像正常，越要小心。”',
      '她把纸条放到收银台下面：“如果三点前我给你打电话，别接。那不是我。”',
      '她说完这句，手机屏幕亮了一下。来电显示正是“李姐”。',
    ],
    choices: [
      {
        text: '收下纸条，点头让她离开',
        effects: [
          { variable: 'trust', operation: 'add', value: -10 },
          { variable: 'awareness', operation: 'add', value: 12 },
        ],
        addFlags: ['handwritten_rules', 'li_warning'],
        nextEvent: 'employee_manual',
        narration: '她离开后，门铃没有响，玻璃门却自己晃了一下。',
      },
      {
        text: '保证不会把她的话告诉经理',
        effects: [
          { variable: 'trust', operation: 'add', value: -15 },
          { variable: 'awareness', operation: 'add', value: 10 },
          { variable: 'kindness', operation: 'add', value: 10 },
        ],
        addFlags: ['handwritten_rules', 'li_trust'],
        nextEvent: 'employee_manual',
        narration: '李姐松了口气，却没有笑。她说：“活到天亮再谢我。”',
      },
    ],
  },
  {
    id: 'employee_manual',
    phase: 'dusk',
    timeMinute: 22 * 60 + 14,
    title: '两份规则',
    image: 'images/store-interior-warm.webp',
    description: [
      '你翻开《员工手册》。第一页印着八条夜班规范，字距整齐，语气像任何一家连锁公司的培训文件。',
      '手写便签的纸面很旧，边缘有水渍。它也写了八条，至少有四条和手册正面冲突。',
      '后门、日期、红衣顾客、储藏室声音。它们不像补充说明，更像两个人在争夺你的命。',
    ],
    choices: [
      {
        text: '把员工手册完整读一遍',
        effects: [
          { variable: 'trust', operation: 'add', value: 10 },
          { variable: 'awareness', operation: 'add', value: 2 },
        ],
        addFlags: ['manual_read'],
        nextEvent: 'camera_check',
        narration: '手册最后一页写着：若员工产生幻觉，请继续完成当班工作。',
      },
      {
        text: '把便签夹进手册，逐条对照',
        when: { type: 'flag', flag: 'handwritten_rules' },
        effects: [
          { variable: 'trust', operation: 'add', value: -8 },
          { variable: 'awareness', operation: 'add', value: 12 },
        ],
        addFlags: ['rules_compared', 'truth_fragment'],
        nextEvent: 'camera_check',
        narration: '四条矛盾被你圈出来。圈到储藏室那一条时，笔尖突然断了。',
      },
      {
        text: '只记住手册，把纸条的事放到一边',
        effects: [
          { variable: 'trust', operation: 'add', value: 12 },
          { variable: 'awareness', operation: 'add', value: -4 },
        ],
        addFlags: ['manual_priority'],
        nextEvent: 'camera_check',
        narration: '公司规则至少看起来可靠。你把这句话在心里重复了两遍。',
      },
    ],
  },
  {
    id: 'camera_check',
    phase: 'dusk',
    timeMinute: 22 * 60 + 22,
    title: '监控延迟',
    image: 'images/generated/store_monitor_wall.webp',
    description: [
      '四块监控屏挂在收银台右上角，分别照着前门、货架、储藏室和后门。',
      '你挥了挥手，前门画面里的自己慢了两秒才抬手。储藏室画面则提前两秒出现了你的动作。',
      '手册没有提监控延迟。便签背面却被人划掉了一行字，只剩“不要相信提前发生的画面”。',
    ],
    choices: [
      {
        text: '按巡店流程记录监控异常',
        effects: [
          { variable: 'trust', operation: 'add', value: 8 },
          { variable: 'danger', operation: 'add', value: 4 },
        ],
        addFlags: ['reported_camera_delay'],
        nextEvent: 'red_customer',
        narration: '系统自动把你的记录归类为“员工适应期反应”。',
      },
      {
        text: '记下四个画面的时间差',
        effects: [
          { variable: 'awareness', operation: 'add', value: 10 },
          { variable: 'sanity', operation: 'add', value: -3 },
        ],
        addFlags: ['camera_delay_noted', 'truth_fragment'],
        nextEvent: 'red_customer',
        narration: '储藏室画面提前出现了你低头写字的样子。现实里的你还没有动笔。',
      },
      {
        text: '核对角标：储藏室画面不该显示 ARCH-000',
        effects: [
          { variable: 'awareness', operation: 'add', value: 9 },
          { variable: 'sanity', operation: 'add', value: -2 },
        ],
        addFlags: ['camera_arch_tag_found', 'truth_fragment'],
        nextEvent: 'red_customer',
        narration: '角标闪回 CAM 03 前，你看见储藏室门牌短暂变成一只档案抽屉。',
      },
      {
        text: '关掉储藏室那一路监控',
        effects: [
          { variable: 'danger', operation: 'add', value: -4 },
          { variable: 'awareness', operation: 'add', value: 4 },
        ],
        addFlags: ['storage_camera_off'],
        nextEvent: 'red_customer',
        narration: '黑掉的屏幕里映出你的脸。那张脸比你先笑了一下。',
      },
    ],
  },
  {
    id: 'red_customer',
    phase: 'dusk',
    timeMinute: 22 * 60 + 30,
    title: '第一个顾客',
    image: 'images/generated/store_red_customer_back.webp',
    description: [
      '门铃响了。一个穿红色卫衣的年轻人走进来，直奔饮料货架。',
      '员工手册说，遇到穿红色衣服的顾客，正常服务即可。手写便签却说，不要直视，假装看不见。',
      '他没有抬头，鞋底也没有发出声音。监控屏幕里，他的位置慢了一拍才出现。',
    ],
    soundEffect: 'door-chime',
    choices: [
      {
        text: '正常打招呼：“欢迎光临”',
        effects: [
          { variable: 'trust', operation: 'add', value: 8 },
          { variable: 'danger', operation: 'add', value: 12 },
        ],
        addFlags: ['greeted_red_customer', 'red_customer_conflict_witnessed'],
        nextEvent: 'red_receipt',
        narration: '红衣人停了一下，像是终于确认了你能看见他。',
      },
      {
        text: '低头整理柜台，假装没看见',
        effects: [
          { variable: 'sanity', operation: 'add', value: -5 },
          { variable: 'danger', operation: 'add', value: -10 },
          { variable: 'awareness', operation: 'add', value: 5 },
        ],
        addFlags: ['avoided_red_customer', 'red_customer_conflict_witnessed'],
        nextEvent: 'red_receipt',
        narration: '他在饮料柜前站了很久。冰柜灯闪烁时，你看到玻璃里没有他的倒影。',
      },
      {
        text: '只看监控，观察他的行为',
        effects: [
          { variable: 'awareness', operation: 'add', value: 15 },
          { variable: 'danger', operation: 'add', value: 6 },
        ],
        addFlags: ['observed_red_customer', 'truth_fragment', 'red_customer_conflict_witnessed'],
        nextEvent: 'red_receipt',
        narration: '他拿起一瓶水，标签上的生产日期全是明天。',
      },
    ],
  },
  {
    id: 'red_receipt',
    phase: 'dusk',
    timeMinute: 22 * 60 + 44,
    title: '没有付款的收据',
    image: 'images/generated/store_receipt_closeup.webp',
    description: [
      '红衣人离开后，冰柜门还在轻轻晃。收银机却打印出一张交易完成的小票。',
      '商品名是“昨日饮用水”，金额为零。付款人一栏写着：下一位夜班。',
    ],
    choices: [
      {
        text: '扫描小票背面的条码',
        effects: [
          { variable: 'awareness', operation: 'add', value: 8 },
          { variable: 'sanity', operation: 'add', value: -3 },
        ],
        addFlags: ['red_receipt_scanned', 'truth_fragment'],
        nextEvent: 'storage_sound',
        narration: '屏幕弹出一段监控截图：红衣人站在你身后，而你正在看这张小票。',
      },
      {
        text: '把小票扔进垃圾桶',
        effects: [
          { variable: 'trust', operation: 'add', value: 8 },
          { variable: 'awareness', operation: 'add', value: -3 },
        ],
        addFlags: ['red_receipt_discarded'],
        nextEvent: 'storage_sound',
        narration: '垃圾桶里传出纸张被反复揉开的声音。你没有低头看。',
      },
      {
        text: '追到门口喊住红衣人',
        effects: [
          { variable: 'danger', operation: 'add', value: 20 },
          { variable: 'sanity', operation: 'add', value: -6 },
          { variable: 'awareness', operation: 'add', value: 6 },
        ],
        addFlags: ['called_red_customer_back'],
        nextEvent: 'storage_sound',
        narration: '街上没有人。玻璃门外的倒影却回头看了你。',
      },
    ],
  },
  {
    id: 'storage_sound',
    phase: 'dusk',
    timeMinute: 23 * 60 + 15,
    title: '储藏室的声音',
    image: 'images/store-interior-warm.webp',
    description: [
      '储藏室传来“咚咚”的声响，像是有什么东西从货架上掉下来。',
      '员工手册要求你进去检查。李姐的纸条却写着：储藏室的声音，绝对不要进去。',
      '那声音很有节奏，像有人在门后用额头敲木板。',
    ],
    soundEffect: 'storage-thud',
    choices: [
      {
        text: '推开储藏室的门',
        effects: [
          { variable: 'trust', operation: 'add', value: 12 },
          { variable: 'sanity', operation: 'add', value: -10 },
          { variable: 'danger', operation: 'add', value: 30 },
        ],
        addFlags: ['opened_storage', 'storage_conflict_witnessed'],
        nextEvent: 'storage_aftershock',
        narration: '门后的黑暗贴着你的脸退开。货架没有倒，地上却多了一排湿脚印。',
      },
      {
        text: '站在门口喊一声“有人吗？”',
        effects: [
          { variable: 'sanity', operation: 'add', value: -5 },
          { variable: 'danger', operation: 'add', value: 8 },
          { variable: 'awareness', operation: 'add', value: 5 },
        ],
        addFlags: ['called_storage', 'storage_conflict_witnessed'],
        nextEvent: 'storage_aftershock',
        narration: '里面有人用你的声音回答：“在。”',
      },
      {
        text: '假装没听到，回收银台',
        effects: [
          { variable: 'danger', operation: 'add', value: -12 },
          { variable: 'awareness', operation: 'add', value: -2 },
        ],
        addFlags: ['ignored_storage', 'storage_conflict_witnessed'],
        nextEvent: 'storage_aftershock',
        narration: '响声停了。几秒后，收银台下面传来同样的“咚咚”声。',
      },
      {
        text: '按审计标记，把第5条当成危险源，只隔门记录三次敲击',
        when: { type: 'rule_annotation', ruleId: 5, annotation: 'dangerous' },
        effects: [
          { variable: 'awareness', operation: 'add', value: 10 },
          { variable: 'danger', operation: 'add', value: -8 },
          { variable: 'sanity', operation: 'add', value: -2 },
        ],
        addFlags: ['rule5_danger_audit_applied', 'truth_fragment', 'storage_conflict_witnessed'],
        nextEvent: 'storage_aftershock',
        narration: '第三次敲击落下时，员工手册第5条的墨迹像被水泡开，露出下面一行旧字：不要回应。',
      },
      {
        text: '用手机录像，把镜头伸进门缝',
        when: { type: 'or', children: [{ type: 'flag', flag: 'observed_red_customer' }, { type: 'var', variable: 'awareness', op: '>=', value: 25 }] },
        effects: [
          { variable: 'awareness', operation: 'add', value: 15 },
          { variable: 'sanity', operation: 'add', value: -5 },
        ],
        addFlags: ['recorded_storage', 'truth_fragment', 'storage_conflict_witnessed'],
        nextEvent: 'storage_aftershock',
        narration: '画面里没有货架，只有一条亮着白灯的走廊，尽头站着穿红衣的人。',
      },
    ],
  },
  {
    id: 'storage_aftershock',
    phase: 'dusk',
    timeMinute: 23 * 60 + 22,
    title: '门后的回声',
    image: 'images/store-interior-warm.webp',
    description: [
      '储藏室安静下来后，店里的空气像被拧紧。塑料袋、价签、零钱盒都停止了细小的响动。',
      '你闻到潮湿的水泥味。它不该出现在一间堆满纸箱和泡面箱的储藏室里。',
      '监控画面闪了一下，储藏室门口出现一行字幕：不要把里面的东西带到天亮。',
    ],
    choices: [
      {
        text: '给储藏室门贴上封箱胶带',
        effects: [
          { variable: 'danger', operation: 'add', value: -5 },
          { variable: 'awareness', operation: 'add', value: 6 },
        ],
        addFlags: ['storage_sealed'],
        nextEvent: 'rule_compare',
        narration: '胶带贴上去后，里面有人从另一侧慢慢描你的手指轮廓。',
      },
      {
        text: '把异常写进巡店记录',
        effects: [
          { variable: 'trust', operation: 'add', value: 10 },
          { variable: 'danger', operation: 'add', value: 5 },
        ],
        addFlags: ['storage_logged'],
        nextEvent: 'rule_compare',
        narration: '系统自动补全了后半句：员工已确认无异常。',
      },
      {
        text: '对着门缝轻声说“我不会进去”',
        effects: [
          { variable: 'kindness', operation: 'add', value: 8 },
          { variable: 'danger', operation: 'add', value: -4 },
        ],
        addFlags: ['spoke_to_storage_soul'],
        nextEvent: 'rule_compare',
        narration: '门后传来很轻的哭声。那不是求救，更像是终于有人听懂了。',
      },
    ],
  },
  {
    id: 'rule_compare',
    phase: 'dusk',
    timeMinute: 23 * 60 + 28,
    title: '规则互相咬住',
    image: 'images/store-interior-warm.webp',
    description: [
      '你把手册和便签摊在柜台上。两份规则像两排牙齿，正好咬在同四个地方。',
      '后门：一个要求锁死，一个要求一点到三点打开。日期：一个要求真实，一个要求昨天。红衣顾客和储藏室也一样。',
      '如果有一份是假的，它为什么偏偏写对了另一份没提到的恐惧？',
    ],
    choices: [
      {
        text: '圈出四条直接矛盾，寻找共同点',
        effects: [
          { variable: 'awareness', operation: 'add', value: 15 },
          { variable: 'sanity', operation: 'add', value: -4 },
        ],
        addFlags: ['contradictions_marked', 'truth_fragment'],
        nextEvent: 'manager_message',
        narration: '四个圆圈连起来像一扇门。门的位置，正好在收银台背后。',
      },
      {
        text: '决定今晚优先执行员工手册',
        effects: [
          { variable: 'trust', operation: 'add', value: 15 },
          { variable: 'awareness', operation: 'add', value: -5 },
        ],
        addFlags: ['manual_path_declared'],
        nextEvent: 'manager_message',
        narration: '手册封面的公司标志微微发热，像有人在另一边按住它。',
      },
      {
        text: '决定今晚优先相信手写便签',
        when: { type: 'flag', flag: 'handwritten_rules' },
        effects: [
          { variable: 'trust', operation: 'add', value: -15 },
          { variable: 'kindness', operation: 'add', value: 5 },
        ],
        addFlags: ['note_path_declared'],
        nextEvent: 'manager_message',
        narration: '便签边缘渗出淡淡的水痕，像它也在害怕你做出这个决定。',
      },
    ],
  },
  {
    id: 'manager_message',
    phase: 'dusk',
    timeMinute: 23 * 60 + 33,
    title: '经理的语音',
    image: 'images/store-interior-warm.webp',
    description: [
      '工作群弹出经理的语音：“新来的，拍一张店内照片给我，确认你没有擅自离岗。”',
      '语音后面有一段很低的杂音。你把音量开大，听见杂音里有人重复：“别让他看见第三排。”',
    ],
    soundEffect: 'phone-ring',
    choices: [
      {
        text: '按要求拍照发给经理',
        effects: [
          { variable: 'trust', operation: 'add', value: 15 },
          { variable: 'danger', operation: 'add', value: 8 },
        ],
        addFlags: ['sent_store_photo'],
        nextEvent: 'mirror_customer',
        narration: '照片发送成功。缩略图里，第三排货架前站满了背对镜头的人。',
      },
      {
        text: '只拍收银台，不拍货架',
        effects: [
          { variable: 'awareness', operation: 'add', value: 5 },
          { variable: 'danger', operation: 'add', value: -2 },
        ],
        addFlags: ['sent_counter_photo'],
        nextEvent: 'mirror_customer',
        narration: '经理秒回：别耍小聪明。你抬头时，第三排灯闪了一下。',
      },
      {
        text: '不回复，反复听那段杂音',
        effects: [
          { variable: 'trust', operation: 'add', value: -10 },
          { variable: 'awareness', operation: 'add', value: 10 },
          { variable: 'sanity', operation: 'add', value: -4 },
        ],
        addFlags: ['manager_noise_heard', 'truth_fragment'],
        nextEvent: 'mirror_customer',
        narration: '杂音倒放后是一句完整的话：第三排不是货架，是名单。',
      },
    ],
  },
  {
    id: 'mirror_customer',
    phase: 'dusk',
    timeMinute: 23 * 60 + 38,
    title: '玻璃里的顾客',
    image: 'images/store-interior-warm.webp',
    description: [
      '冰柜玻璃里出现一个顾客的倒影。他站在你身后，手里拿着一瓶红色包装的饮料。',
      '你转身，店里没有人。再看玻璃，倒影还在，而且他比刚才离你更近。',
    ],
    choices: [
      {
        text: '转身对空气说“欢迎光临”',
        effects: [
          { variable: 'trust', operation: 'add', value: 5 },
          { variable: 'danger', operation: 'add', value: 10 },
        ],
        addFlags: ['greeted_mirror_customer'],
        nextEvent: 'receipt_printed',
        narration: '倒影里的顾客露出牙齿。现实里的门铃这时才响。',
      },
      {
        text: '低头擦柜台，不看玻璃',
        effects: [
          { variable: 'danger', operation: 'add', value: -5 },
          { variable: 'sanity', operation: 'add', value: -4 },
        ],
        addFlags: ['ignored_mirror_customer'],
        nextEvent: 'receipt_printed',
        narration: '玻璃上的倒影停在你肩后，像在学习你擦柜台的动作。',
      },
      {
        text: '用监控画面对照玻璃倒影',
        when: { type: 'or', children: [{ type: 'flag', flag: 'camera_delay_noted' }, { type: 'var', variable: 'awareness', op: '>=', value: 35 }] },
        effects: [
          { variable: 'awareness', operation: 'add', value: 12 },
          { variable: 'sanity', operation: 'add', value: -3 },
        ],
        addFlags: ['mirror_delay_proved', 'truth_fragment'],
        nextEvent: 'receipt_printed',
        narration: '监控里倒影比现实慢两秒。玻璃里倒影比现实快两秒。你忽然明白，店里有三种时间。',
      },
    ],
  },
  {
    id: 'receipt_printed',
    phase: 'dusk',
    timeMinute: 23 * 60 + 42,
    title: '自动打印的小票',
    image: 'images/generated/store_receipt_closeup.webp',
    description: [
      '收银机忽然启动，吐出一张没有商品的小票。',
      '抬头是“夜明珠便利店”，底部只有一句话：今晚第一条规则是假的。',
      '你不知道它说的是手册第一条，还是便签第一条。后门在店尾安静得像一只闭上的眼睛。',
    ],
    choices: [
      {
        text: '把小票夹进员工手册',
        effects: [
          { variable: 'awareness', operation: 'add', value: 18 },
          { variable: 'sanity', operation: 'add', value: -5 },
        ],
        addFlags: ['receipt_read', 'truth_fragment'],
        nextEvent: 'freezer_whisper',
        narration: '你把小票压在手册第一页下面。纸面立刻洇出一个湿冷的指印。',
      },
      {
        text: '撕碎小票，继续按公司规则值班',
        effects: [
          { variable: 'trust', operation: 'add', value: 20 },
          { variable: 'awareness', operation: 'add', value: -8 },
          { variable: 'danger', operation: 'add', value: 5 },
        ],
        addFlags: ['shift_company_line'],
        nextEvent: 'freezer_whisper',
        narration: '碎纸落进垃圾桶时，监控画面里所有货架同时暗了一格，又很快恢复正常。',
      },
      {
        text: '拿着小票追进储藏室',
        effects: [
          { variable: 'danger', operation: 'set', value: 100 },
          { variable: 'sanity', operation: 'add', value: -20 },
        ],
        addFlags: ['fatal_event'],
        nextEvent: 'ending_death',
        narration: '你跨过门槛时，身后的便利店声音全部消失。',
      },
    ],
  },
  {
    id: 'freezer_whisper',
    phase: 'dusk',
    timeMinute: 23 * 60 + 48,
    title: '冰柜里的低语',
    image: 'images/generated/store_freezer_whisper.webp',
    description: [
      '饮料冰柜发出一阵异常的制冷声，像有人在厚玻璃后面吸气。',
      '靠近时，你听见一个孩子的声音：“叔叔，别让他们把我盘进去。”',
      '冰柜里没有人，只有一排排矿泉水。每一瓶水的标签后面，都隐约贴着一张小小的员工照。',
    ],
    choices: [
      {
        text: '对冰柜说“我听见了”',
        effects: [
          { variable: 'kindness', operation: 'add', value: 15 },
          { variable: 'sanity', operation: 'add', value: -4 },
        ],
        addFlags: ['heard_freezer_child'],
        nextEvent: 'li_locker',
        narration: '冰柜内侧起了一层白雾，雾里慢慢写出一个姓：李。',
      },
      {
        text: '离开冰柜，维持货架正常',
        effects: [
          { variable: 'trust', operation: 'add', value: 5 },
          { variable: 'awareness', operation: 'add', value: -2 },
        ],
        addFlags: ['ignored_freezer_voice'],
        nextEvent: 'li_locker',
        narration: '制冷声恢复平稳。几秒后，你在身后听见很轻的一声抽泣。',
      },
      {
        text: '问那个声音：“你叫什么？”',
        effects: [
          { variable: 'awareness', operation: 'add', value: 10 },
          { variable: 'kindness', operation: 'add', value: 5 },
          { variable: 'sanity', operation: 'add', value: -4 },
        ],
        addFlags: ['soul_name_clue', 'truth_fragment'],
        nextEvent: 'li_locker',
        narration: '回答不是从冰柜里传来，而是从你胸前临时工牌后面传来：“我也用过这个名字。”',
      },
    ],
  },
  {
    id: 'li_locker',
    phase: 'dusk',
    timeMinute: 23 * 60 + 53,
    title: '更衣柜',
    image: 'images/store-interior-warm.webp',
    description: [
      '收银台后的更衣柜自己弹开一条缝。里面挂着一排旧工牌，塑料壳都发黄了。',
      '最新的一张写着李姐的名字，照片却被刮花。更旧的几张工牌上，职位一栏全写着：夜班交接人。',
    ],
    choices: [
      {
        text: '取下李姐的旧工牌',
        effects: [
          { variable: 'kindness', operation: 'add', value: 10 },
          { variable: 'trust', operation: 'add', value: -8 },
          { variable: 'awareness', operation: 'add', value: 6 },
        ],
        addFlags: ['li_badge_taken'],
        nextEvent: 'almost_midnight',
        narration: '工牌背面刻着一行很浅的字：别让我的名字留在店里。',
      },
      {
        text: '拍下所有旧工牌',
        effects: [
          { variable: 'awareness', operation: 'add', value: 12 },
          { variable: 'sanity', operation: 'add', value: -3 },
        ],
        addFlags: ['badges_photographed', 'truth_fragment'],
        nextEvent: 'almost_midnight',
        narration: '相册里多出一张你没有拍的照片：明天的你站在更衣柜前。',
      },
      {
        text: '关上柜门，继续值班',
        effects: [
          { variable: 'trust', operation: 'add', value: 8 },
          { variable: 'sanity', operation: 'add', value: 2 },
        ],
        addFlags: ['locker_closed'],
        nextEvent: 'almost_midnight',
        narration: '柜门合上时，里面的工牌轻轻碰撞，像一群人同时点头。',
      },
    ],
  },
  {
    id: 'almost_midnight',
    phase: 'dusk',
    timeMinute: 23 * 60 + 59,
    title: '午夜前一分钟',
    image: 'images/store-interior-warm.webp',
    description: [
      '23:59，便利店外的街灯一盏盏熄灭，只剩店内的暖光浮在玻璃里。',
      '电子钟跳秒的声音越来越清楚。每一下都像有人用指甲敲收银台。',
      '午夜之后，规则不再只是纸上的字。你能感觉到它们已经开始选择你。',
    ],
    choices: [
      {
        text: '把手册、便签和小票都留在手边',
        effects: [
          { variable: 'awareness', operation: 'add', value: 5 },
          { variable: 'kindness', operation: 'add', value: 3 },
        ],
        addFlags: ['kept_all_rules'],
        nextEvent: 'date_question',
        narration: '电子钟跳到 00:00 时，门铃再次响了。',
      },
      {
        text: '只把员工手册摆在柜台正中',
        effects: [
          { variable: 'trust', operation: 'add', value: 12 },
          { variable: 'awareness', operation: 'add', value: -3 },
        ],
        addFlags: ['manual_on_counter'],
        nextEvent: 'date_question',
        narration: '手册封面在灯下反光，像一块刚擦干净的白色瓷砖。',
      },
      {
        text: '把手写便签压在键盘下面',
        when: { type: 'flag', flag: 'handwritten_rules' },
        effects: [
          { variable: 'trust', operation: 'add', value: -8 },
          { variable: 'kindness', operation: 'add', value: 5 },
        ],
        addFlags: ['note_under_keyboard'],
        nextEvent: 'date_question',
        narration: '键盘缝隙里传来细微的呼吸声，像纸条终于躲进了安全的地方。',
      },
    ],
  },
]
