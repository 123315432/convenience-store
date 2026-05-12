import type { GameEvent } from '../../engine/types'

export const midnightEvents: GameEvent[] = [
  {
    id: 'date_question',
    phase: 'midnight',
    timeMinute: 24 * 60 + 6,
    title: '今天几号',
    image: 'images/store-interior-cold.webp',
    description: [
      '午夜刚过，一个穿灰色雨衣的人站到收银台前。他没有买东西，只把一枚硬币放在扫码器上。',
      '他问：“今天几号？”声音很轻，却让电子钟的秒针停了一下。',
      '员工手册要求说真实日期。手写便签要求说昨天的日期。两份规则第一次把你推到同一句话前。',
    ],
    choices: [
      {
        text: '告诉他真实日期',
        effects: [
          { variable: 'trust', operation: 'add', value: 10 },
          { variable: 'danger', operation: 'add', value: 3 },
        ],
        addFlags: ['told_real_date', 'date_conflict_witnessed'],
        nextEvent: 'midnight_log',
        narration: '雨衣人点点头，拿回硬币。硬币经过扫码器时，屏幕显示“明日已付款”。',
      },
      {
        text: '告诉他昨天的日期',
        effects: [
          { variable: 'trust', operation: 'add', value: -12 },
          { variable: 'awareness', operation: 'add', value: 8 },
          { variable: 'danger', operation: 'add', value: -4 },
        ],
        addFlags: ['told_yesterday', 'date_conflict_witnessed'],
        nextEvent: 'midnight_log',
        narration: '他像是终于放松下来，把硬币留在柜台上。硬币背面刻着你的工号。',
      },
      {
        text: '反问他为什么要问日期',
        effects: [
          { variable: 'awareness', operation: 'add', value: 12 },
          { variable: 'sanity', operation: 'add', value: -4 },
        ],
        addFlags: ['questioned_date', 'truth_fragment', 'date_conflict_witnessed'],
        nextEvent: 'midnight_log',
        narration: '雨衣人抬头看了一眼电子钟：“因为这里每天都少一天。”',
      },
    ],
  },
  {
    id: 'midnight_log',
    phase: 'midnight',
    timeMinute: 24 * 60 + 13,
    title: '午夜日志',
    image: 'images/store-interior-cold.webp',
    description: [
      '收银系统自动打开夜班日志。上一条记录的时间是今天 00:13，内容却写着你的名字。',
      '日志备注栏里有一句被删掉又恢复的字：回答日期的人，会被写进那一天。',
      '你伸手去碰鼠标时，屏幕里的光把你的指尖照得发白。',
    ],
    choices: [
      {
        text: '按公司格式填写“无异常”',
        effects: [
          { variable: 'trust', operation: 'add', value: 8 },
          { variable: 'awareness', operation: 'add', value: -3 },
        ],
        addFlags: ['midnight_log_clean'],
        nextEvent: 'rain_customer',
        narration: '系统自动把“无异常”复制了三遍，最后一遍后面多出一句：员工情绪稳定。',
      },
      {
        text: '把日期问题写进日志',
        effects: [
          { variable: 'awareness', operation: 'add', value: 10 },
          { variable: 'trust', operation: 'add', value: -5 },
        ],
        addFlags: ['date_logged', 'truth_fragment'],
        nextEvent: 'rain_customer',
        narration: '保存时，日志编号从 001 跳到 000。像这份记录本来不该存在。',
      },
      {
        text: '删除这条日志，不让系统留下痕迹',
        effects: [
          { variable: 'danger', operation: 'add', value: -3 },
          { variable: 'sanity', operation: 'add', value: -3 },
        ],
        addFlags: ['midnight_log_deleted'],
        nextEvent: 'rain_customer',
        narration: '日志消失后，屏幕黑了一秒。黑屏里，你身后站着一个没有脸的店员。',
      },
    ],
  },
  {
    id: 'rain_customer',
    phase: 'midnight',
    timeMinute: 24 * 60 + 22,
    title: '没有雨声的雨衣',
    image: 'images/store-interior-cold.webp',
    description: [
      '玻璃门外明明没有下雨，门口却出现一串湿脚印。一个雨衣顾客推门进来，袖口一直往地上滴水。',
      '他买了一把伞，问你能不能帮他把伞撑开。他的两只手都藏在袖子里，没有伸出来。',
    ],
    soundEffect: 'door-chime',
    choices: [
      {
        text: '正常收款，把伞递给他',
        effects: [
          { variable: 'trust', operation: 'add', value: 6 },
          { variable: 'danger', operation: 'add', value: 1 },
        ],
        addFlags: ['rain_customer_served'],
        nextEvent: 'duplicate_coin',
        narration: '他没有接伞，伞却自己被收进雨衣里。地上的水迹拼成了一个“开”字。',
      },
      {
        text: '替他撑开伞，放到门口',
        effects: [
          { variable: 'kindness', operation: 'add', value: 8 },
          { variable: 'danger', operation: 'add', value: -3 },
          { variable: 'sanity', operation: 'add', value: -2 },
        ],
        addFlags: ['opened_umbrella_for_raincoat'],
        nextEvent: 'duplicate_coin',
        narration: '伞面打开时，里面不是伞骨，而是一圈细小的手印。门外有人轻轻说了声谢谢。',
      },
      {
        text: '让他自己拿伞，观察袖口里的东西',
        effects: [
          { variable: 'awareness', operation: 'add', value: 10 },
          { variable: 'danger', operation: 'add', value: 2 },
        ],
        addFlags: ['raincoat_sleeve_seen', 'truth_fragment'],
        nextEvent: 'duplicate_coin',
        narration: '袖口里没有手，只有一枚和柜台上一模一样的硬币，在布料深处慢慢转动。',
      },
    ],
  },
  {
    id: 'duplicate_coin',
    phase: 'midnight',
    timeMinute: 24 * 60 + 35,
    title: '两枚硬币',
    image: 'images/store-interior-cold.webp',
    description: [
      '柜台上的硬币没有被任何人碰过，却多出了一枚完全相同的。两枚硬币都刻着你的工号。',
      '扫码器对着它们不停亮红灯，屏幕提示：重复员工，需合并账目。',
    ],
    choices: [
      {
        text: '把硬币收进备用金盒',
        effects: [
          { variable: 'trust', operation: 'add', value: 8 },
          { variable: 'danger', operation: 'add', value: 2 },
        ],
        addFlags: ['coin_in_register'],
        nextEvent: 'back_door_hour',
        narration: '硬币落进钱盒时，里面所有零钱同时翻了个面，像许多只眼睛闭上。',
      },
      {
        text: '把一枚硬币压在手写便签上',
        when: { type: 'flag', flag: 'handwritten_rules' },
        effects: [
          { variable: 'awareness', operation: 'add', value: 8 },
          { variable: 'trust', operation: 'add', value: -4 },
        ],
        addFlags: ['coin_on_note', 'truth_fragment'],
        nextEvent: 'back_door_hour',
        narration: '硬币压住第一条规则时，纸面渗出潮气：后门，一点到三点，必须开。',
      },
      {
        text: '把两枚硬币分别放在前门和后门方向',
        effects: [
          { variable: 'awareness', operation: 'add', value: 6 },
          { variable: 'danger', operation: 'add', value: -4 },
        ],
        addFlags: ['coin_door_test'],
        nextEvent: 'back_door_hour',
        narration: '指向后门的那枚硬币立刻结了一层霜，像那边连着一条很冷的路。',
      },
    ],
  },
  {
    id: 'back_door_hour',
    phase: 'midnight',
    timeMinute: 25 * 60,
    title: '一到三点的后门',
    image: 'images/back-door-night.webp',
    description: [
      '01:00，后门传来锁舌轻轻弹动的声音。门外没有脚步，只有风从门缝里试探。',
      '公司手册说十点后必须锁死后门，任何情况下不要打开。手写便签却说，一点到三点之间后门必须保持打开。',
      '两份规则在同一扇门上互相撕扯，像谁都知道门后有东西必须进来，或者必须出去。',
    ],
    choices: [
      {
        text: '检查门锁，确认后门锁死',
        effects: [
          { variable: 'trust', operation: 'add', value: 12 },
          { variable: 'danger', operation: 'add', value: 3 },
        ],
        addFlags: ['backdoor_locked', 'back_door_conflict_witnessed'],
        nextEvent: 'alley_thanks',
        narration: '锁舌完全扣住。门外很快响起指甲刮过铁皮的声音，持续了整整一分钟。',
      },
      {
        text: '把后门打开一条缝',
        effects: [
          { variable: 'trust', operation: 'add', value: -15 },
          { variable: 'danger', operation: 'add', value: -6 },
          { variable: 'sanity', operation: 'add', value: -3 },
        ],
        addFlags: ['backdoor_open', 'back_door_conflict_witnessed'],
        nextEvent: 'alley_thanks',
        narration: '冷风从门缝挤进来。巷子里有很多人同时吸了一口气，像被闷了很久。',
      },
      {
        text: '用拖把抵住门，只留能通风的缝',
        when: { type: 'or', children: [{ type: 'flag', flag: 'receipt_read' }, { type: 'flag', flag: 'coin_door_test' }, { type: 'var', variable: 'awareness', op: '>=', value: 35 }] },
        effects: [
          { variable: 'awareness', operation: 'add', value: 10 },
          { variable: 'danger', operation: 'add', value: -8 },
        ],
        addFlags: ['backdoor_ajar', 'truth_fragment', 'back_door_conflict_witnessed'],
        nextEvent: 'alley_thanks',
        narration: '门没有完全打开，也没有完全锁上。监控里的后门区域第一次没有雪花。',
      },
    ],
  },
  {
    id: 'alley_thanks',
    phase: 'midnight',
    timeMinute: 25 * 60 + 8,
    title: '巷子里的道谢',
    image: 'images/back-door-night.webp',
    description: [
      '后门的监控画面恢复了几秒。巷子里站着几个模糊的人影，他们都穿着便利店旧制服。',
      '其中一个人影抬起头，嘴型很慢地说：“不是让东西进来，是让我们出去。”',
      '画面再次雪花化之前，你看见巷子尽头贴着一张排班表。最下面那行是你的名字。',
    ],
    choices: [
      {
        text: '把这句话记在便签背面',
        effects: [
          { variable: 'awareness', operation: 'add', value: 8 },
          { variable: 'kindness', operation: 'add', value: 8 },
        ],
        addFlags: ['alley_message_saved', 'truth_fragment'],
        nextEvent: 'old_man_smoke',
        narration: '写完“让我们出去”时，笔迹自动补了一句：但不能让它跟出来。',
      },
      {
        text: '关掉后门监控，继续值班',
        effects: [
          { variable: 'trust', operation: 'add', value: 5 },
          { variable: 'awareness', operation: 'add', value: -2 },
        ],
        addFlags: ['alley_feed_closed'],
        nextEvent: 'old_man_smoke',
        narration: '监控黑掉后，后门那边传来很轻的敲门声。它们没有再求你。',
      },
      {
        text: '对着后门说“我会记住”',
        effects: [
          { variable: 'kindness', operation: 'add', value: 10 },
          { variable: 'sanity', operation: 'add', value: -3 },
        ],
        addFlags: ['promised_alley_souls'],
        nextEvent: 'old_man_smoke',
        narration: '门缝里的冷风短暂变暖。像有人把手掌贴在门外，隔着铁皮向你告别。',
      },
    ],
  },
  {
    id: 'old_man_smoke',
    phase: 'midnight',
    timeMinute: 25 * 60 + 18,
    title: '买烟的老人',
    image: 'images/store-interior-cold.webp',
    description: [
      '一个老人推门进来，准确地停在收银台前三步的位置。他要一包最便宜的烟。',
      '员工手册说，不要和同一个顾客交谈超过三分钟。手写便签却说，有个老人会每晚来买烟，他说什么都要答应。',
      '老人抬起浑浊的眼睛：“先记账到明天。你答应我，我也答应你一件事。”',
    ],
    soundEffect: 'door-chime',
    choices: [
      {
        text: '答应他，把烟递过去',
        effects: [
          { variable: 'kindness', operation: 'add', value: 15 },
          { variable: 'trust', operation: 'add', value: -10 },
          { variable: 'danger', operation: 'add', value: -5 },
        ],
        addFlags: ['old_man_helped'],
        nextEvent: 'smoke_register',
        narration: '老人没有拆烟，只把它放进胸前口袋：“两点别数第三排，第三排会数你。”',
      },
      {
        text: '拒绝赊账，让他按规定付款',
        effects: [
          { variable: 'trust', operation: 'add', value: 8 },
          { variable: 'danger', operation: 'add', value: 3 },
        ],
        addFlags: ['refused_old_man'],
        nextEvent: 'smoke_register',
        narration: '老人慢慢收回手。门铃响了三次，但门没有开。',
      },
      {
        text: '问他能答应你什么事',
        effects: [
          { variable: 'awareness', operation: 'add', value: 12 },
          { variable: 'kindness', operation: 'add', value: 5 },
          { variable: 'sanity', operation: 'add', value: -4 },
        ],
        addFlags: ['old_man_clue', 'truth_fragment'],
        nextEvent: 'smoke_register',
        narration: '老人看向你身后的监控屏：“我能让里面那个你，晚一点出来。”',
      },
    ],
  },
  {
    id: 'smoke_register',
    phase: 'midnight',
    timeMinute: 25 * 60 + 29,
    title: '欠账的小票',
    image: 'images/generated/store_receipt_closeup.webp',
    description: [
      '老人离开后，收银机打印出一张欠账小票。购买人写着“上一任夜班”，担保人写着“下一任夜班”。',
      '小票最下方有一行手写字：烟不是给他抽的，是给货架尽头的东西闻的。',
    ],
    choices: [
      {
        text: '把欠账小票录入系统',
        effects: [
          { variable: 'trust', operation: 'add', value: 10 },
          { variable: 'danger', operation: 'add', value: 1 },
        ],
        addFlags: ['smoke_debt_registered'],
        nextEvent: 'child_at_glass',
        narration: '系统通过了欠账申请，审批人一栏显示：夜明珠便利店。',
      },
      {
        text: '把小票和硬币放在一起',
        effects: [
          { variable: 'awareness', operation: 'add', value: 8 },
          { variable: 'kindness', operation: 'add', value: 8 },
        ],
        addFlags: ['smoke_receipt_kept', 'truth_fragment'],
        nextEvent: 'child_at_glass',
        narration: '硬币压住小票时，你听见货架深处传来一声满足的叹息。',
      },
      {
        text: '撕掉小票，拒绝这笔账',
        effects: [
          { variable: 'trust', operation: 'add', value: 8 },
          { variable: 'danger', operation: 'add', value: 8 },
        ],
        addFlags: ['smoke_receipt_torn'],
        nextEvent: 'child_at_glass',
        narration: '碎纸片落地时没有散开，而是拼成一个爬行的人形。',
      },
    ],
  },
  {
    id: 'child_at_glass',
    phase: 'midnight',
    timeMinute: 25 * 60 + 38,
    title: '玻璃外的孩子',
    image: 'images/store-exterior-night.webp',
    description: [
      '前门玻璃外蹲着一个孩子。他用手指在雾气上画圈，圈里写着“别让姐姐替我”。',
      '门铃没有响，自动门也没有开。孩子的脚下没有影子，只有一张贴在地面的旧员工照。',
    ],
    choices: [
      {
        text: '按流程报警，不打开门',
        effects: [
          { variable: 'trust', operation: 'add', value: 5 },
          { variable: 'danger', operation: 'add', value: 2 },
        ],
        addFlags: ['child_reported'],
        nextEvent: 'rule_seven_timer',
        narration: '报警电话一直无人接听，听筒里只有便利店门铃的回声。',
      },
      {
        text: '隔着玻璃问他“姐姐是谁”',
        effects: [
          { variable: 'kindness', operation: 'add', value: 12 },
          { variable: 'awareness', operation: 'add', value: 8 },
          { variable: 'sanity', operation: 'add', value: -3 },
        ],
        addFlags: ['child_mentions_li', 'truth_fragment'],
        nextEvent: 'rule_seven_timer',
        narration: '孩子没有说话，只把手掌贴在玻璃上。掌心里慢慢浮出李姐的名字。',
      },
      {
        text: '拉下百叶帘，不再看外面',
        effects: [
          { variable: 'danger', operation: 'add', value: -2 },
          { variable: 'awareness', operation: 'add', value: -2 },
        ],
        addFlags: ['child_ignored'],
        nextEvent: 'rule_seven_timer',
        narration: '百叶帘落下后，玻璃另一侧的手指还在继续写字，声音像指甲划过骨头。',
      },
    ],
  },
  {
    id: 'rule_seven_timer',
    phase: 'midnight',
    timeMinute: 25 * 60 + 43,
    title: '三分钟计时',
    image: 'images/store-interior-cold.webp',
    description: [
      '收银台上的倒计时器突然亮起，显示 02:57、02:56、02:55。',
      '员工手册第七条浮现在脑子里：不要和同一个顾客交谈超过三分钟。你忽然意识到，从老人进门到现在，店里好像一直有同一个人在听你说话。',
    ],
    soundEffect: 'heartbeat',
    choices: [
      {
        text: '立刻停止说话，盯着倒计时归零',
        effects: [
          { variable: 'trust', operation: 'add', value: 8 },
          { variable: 'danger', operation: 'add', value: -2 },
        ],
        addFlags: ['three_minute_rule_obeyed'],
        nextEvent: 'manager_video',
        narration: '倒计时归零时，店内广播响了一下，却没有播出任何内容。',
      },
      {
        text: '继续问玻璃外的孩子',
        when: { type: 'flag', flag: 'child_mentions_li' },
        effects: [
          { variable: 'kindness', operation: 'add', value: 10 },
          { variable: 'danger', operation: 'add', value: 6 },
          { variable: 'sanity', operation: 'add', value: -5 },
        ],
        addFlags: ['three_minute_rule_broken'],
        nextEvent: 'manager_video',
        narration: '孩子终于开口：“她不是我姐姐，她是替我留下的人。”倒计时停在 -00:01。',
      },
      {
        text: '把计时器扣在员工手册上',
        effects: [
          { variable: 'awareness', operation: 'add', value: 8 },
          { variable: 'danger', operation: 'add', value: -3 },
        ],
        addFlags: ['timer_on_manual', 'truth_fragment'],
        nextEvent: 'manager_video',
        narration: '计时器的背面渗出一行字：规则也需要被限制。',
      },
    ],
  },
  {
    id: 'manager_video',
    phase: 'midnight',
    timeMinute: 25 * 60 + 49,
    title: '经理的视频通话',
    image: 'images/generated/store_monitor_wall.webp',
    description: [
      '工作手机弹出经理的视频通话。画面里的经理坐在办公室，背后的钟显示 05:49。',
      '他说：“你做得很好。现在把镜头转向第三排，确认没有顾客滞留。”',
      '你看见他身后的玻璃反光里，有一排和店内一模一样的货架。',
    ],
    soundEffect: 'phone-ring',
    choices: [
      {
        text: '照做，把镜头转向第三排',
        effects: [
          { variable: 'trust', operation: 'add', value: 12 },
          { variable: 'danger', operation: 'add', value: 2 },
        ],
        addFlags: ['manager_video_obeyed'],
        nextEvent: 'second_red_customer',
        narration: '经理满意地点头。视频挂断前，他身后的货架上多了一个穿你制服的人。',
      },
      {
        text: '冻结画面，假装信号不好',
        effects: [
          { variable: 'awareness', operation: 'add', value: 12 },
          { variable: 'trust', operation: 'add', value: -6 },
          { variable: 'sanity', operation: 'add', value: -3 },
        ],
        addFlags: ['manager_video_delayed', 'truth_fragment'],
        nextEvent: 'second_red_customer',
        narration: '画面卡住后，经理的嘴还在动。你读出一句话：别让他们知道你知道了。',
      },
      {
        text: '直接挂断视频',
        effects: [
          { variable: 'trust', operation: 'add', value: -12 },
          { variable: 'danger', operation: 'add', value: 4 },
        ],
        addFlags: ['manager_video_refused'],
        nextEvent: 'second_red_customer',
        narration: '通话结束不到一秒，店内广播响起经理的声音：“夜班员工拒绝监管。”',
      },
    ],
  },
  {
    id: 'second_red_customer',
    phase: 'midnight',
    timeMinute: 25 * 60 + 54,
    title: '第二个红衣顾客',
    image: 'images/generated/store_red_customer_back.webp',
    description: [
      '门铃响起，红衣顾客第二次进店。这一次他拿着第一次那瓶“昨日饮用水”，瓶身已经空了。',
      '员工手册仍然要求正常服务。手写便签仍然要求你假装看不见。',
      '他站在柜台前，轻声说：“你刚才看见我了。现在轮到我看见你。”',
    ],
    soundEffect: 'door-chime',
    choices: [
      {
        text: '正常询问是否需要结账',
        effects: [
          { variable: 'trust', operation: 'add', value: 8 },
          { variable: 'danger', operation: 'add', value: 4 },
        ],
        addFlags: ['served_second_red', 'red_customer_conflict_witnessed'],
        nextEvent: 'backdoor_second_knock',
        narration: '红衣顾客把空瓶放到柜台上。瓶底贴着一张员工照，照片里的人闭着眼。',
      },
      {
        text: '继续低头，假装没看见他',
        effects: [
          { variable: 'trust', operation: 'add', value: -8 },
          { variable: 'danger', operation: 'add', value: -6 },
          { variable: 'sanity', operation: 'add', value: -3 },
        ],
        addFlags: ['ignored_second_red', 'red_customer_conflict_witnessed'],
        nextEvent: 'backdoor_second_knock',
        narration: '红衣顾客的呼吸声贴着柜台滑过，最后停在你耳边：“这次你学会了。”',
      },
      {
        text: '只看监控，确认他和前一次的时间差',
        when: { type: 'or', children: [{ type: 'flag', flag: 'mirror_delay_proved' }, { type: 'var', variable: 'awareness', op: '>=', value: 55 }] },
        effects: [
          { variable: 'awareness', operation: 'add', value: 12 },
          { variable: 'danger', operation: 'add', value: 2 },
        ],
        addFlags: ['red_customer_pattern', 'truth_fragment', 'red_customer_conflict_witnessed'],
        nextEvent: 'backdoor_second_knock',
        narration: '监控里他还没进门，现实里他已经离开。你确认了：红衣顾客属于提前发生的画面。',
      },
    ],
  },
  {
    id: 'backdoor_second_knock',
    phase: 'midnight',
    timeMinute: 25 * 60 + 57,
    title: '后门第二次响',
    image: 'images/back-door-night.webp',
    description: [
      '后门又响了。这次不是敲门，而是从内侧传来的轻轻拉门声。',
      '你明明站在店里，却听见门内侧有人说：“别关，我还差一步。”',
    ],
    choices: [
      {
        text: '重新把后门锁紧',
        effects: [
          { variable: 'trust', operation: 'add', value: 10 },
          { variable: 'danger', operation: 'add', value: 3 },
        ],
        addFlags: ['backdoor_relocked'],
        nextEvent: 'two_oclock_warning',
        narration: '门锁扣住后，监控里巷子的人影少了一个。少掉的那个人，站到了第三排货架前。',
      },
      {
        text: '保持门缝，数到十再关',
        effects: [
          { variable: 'kindness', operation: 'add', value: 10 },
          { variable: 'danger', operation: 'add', value: -6 },
          { variable: 'sanity', operation: 'add', value: -3 },
        ],
        addFlags: ['let_one_soul_out'],
        nextEvent: 'two_oclock_warning',
        narration: '第十秒时，有什么东西从你脚边掠过。不是进来，是离开。',
      },
      {
        text: '用硬币卡住门缝',
        when: { type: 'or', children: [{ type: 'flag', flag: 'coin_on_note' }, { type: 'flag', flag: 'coin_door_test' }] },
        effects: [
          { variable: 'awareness', operation: 'add', value: 10 },
          { variable: 'danger', operation: 'add', value: -8 },
        ],
        addFlags: ['coin_holding_backdoor', 'truth_fragment'],
        nextEvent: 'two_oclock_warning',
        narration: '硬币卡进门缝后不再转动。门外那些人影排成一列，安静地从缝隙旁经过。',
      },
    ],
  },
  {
    id: 'two_oclock_warning',
    phase: 'midnight',
    timeMinute: 25 * 60 + 58,
    title: '两点前两分钟',
    image: 'images/store-interior-cold.webp',
    description: [
      '01:58，收银台下方的备用灯亮了。系统弹出盘点提醒：02:00 准时盘点货架。',
      '第三排货架尽头有个影子站着，姿势和你一模一样。它没有靠近，只在等你按下确认。',
    ],
    choices: [
      {
        text: '拿起盘点表，准备按公司流程去货架',
        effects: [
          { variable: 'trust', operation: 'add', value: 8 },
          { variable: 'danger', operation: 'add', value: 1 },
        ],
        addFlags: ['prepared_inventory'],
        nextEvent: 'inventory_prompt',
        narration: '盘点表最下面多出一行字：员工数量，1。',
      },
      {
        text: '把盘点表压住，守在收银台',
        effects: [
          { variable: 'trust', operation: 'add', value: -8 },
          { variable: 'awareness', operation: 'add', value: 5 },
        ],
        addFlags: ['refused_inventory_prompt'],
        nextEvent: 'inventory_prompt',
        narration: '系统提示音变得越来越急，最后和心跳重叠在一起。',
      },
      {
        text: '在盘点表上划掉第三排',
        when: { type: 'or', children: [{ type: 'flag', flag: 'old_man_clue' }, { type: 'flag', flag: 'timer_on_manual' }, { type: 'var', variable: 'awareness', op: '>=', value: 65 }] },
        effects: [
          { variable: 'awareness', operation: 'add', value: 8 },
          { variable: 'danger', operation: 'add', value: -4 },
        ],
        addFlags: ['third_row_crossed_before_2am', 'truth_fragment'],
        nextEvent: 'inventory_prompt',
        narration: '划痕穿过“第三排”三个字时，货架尽头的影子也被切成两半。',
      },
    ],
  },
  {
    id: 'inventory_prompt',
    phase: 'midnight',
    timeMinute: 25 * 60 + 59,
    title: '盘点确认',
    image: 'images/store-interior-cold.webp',
    description: [
      '01:59，收银系统弹出最终确认：是否进入凌晨两点盘点流程。',
      '确认按钮是白色，取消按钮是灰色。屏幕倒影里，第三个按钮写着“不要抬头”。',
    ],
    choices: [
      {
        text: '点击确认，进入盘点流程',
        effects: [
          { variable: 'trust', operation: 'add', value: 8 },
          { variable: 'danger', operation: 'add', value: 1 },
        ],
        addFlags: ['inventory_confirmed'],
        nextEvent: 'inventory_2am',
        narration: '确认音响起。第三排货架的灯比其他地方先亮了一秒。',
      },
      {
        text: '点击取消，但把监控打开',
        effects: [
          { variable: 'awareness', operation: 'add', value: 5 },
          { variable: 'trust', operation: 'add', value: -4 },
        ],
        addFlags: ['inventory_watched_from_counter'],
        nextEvent: 'inventory_2am',
        narration: '取消按钮没有变灰。它像一只眼睛一样，在屏幕上慢慢闭上。',
      },
      {
        text: '不碰屏幕，盯着倒影里的第三个按钮',
        effects: [
          { variable: 'awareness', operation: 'add', value: 10 },
          { variable: 'sanity', operation: 'add', value: -4 },
        ],
        addFlags: ['saw_hidden_inventory_button', 'truth_fragment'],
        nextEvent: 'inventory_2am',
        narration: '倒影里的按钮被一只看不见的手按下。屏幕显示：员工已选择活着。',
      },
    ],
  },
]
