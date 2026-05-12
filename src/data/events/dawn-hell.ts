import type { GameEvent } from '../../engine/types'

export const dawnHellEvents: GameEvent[] = [
  {
    id: 'inventory_2am',
    phase: 'dawn_hell',
    timeMinute: 26 * 60,
    title: '凌晨两点盘点',
    image: 'images/store-interior-warm.webp',
    description: [
      '02:00，店内所有灯同时亮到刺眼。货架上的商品标签开始自动翻页，像有无数只手在拨动它们。',
      '公司流程要求你盘点缺货。手写便签要求你待在收银台。',
      '第三排货架尽头的影子抬起头，像一个正在等待被点名的员工。',
    ],
    choices: [
      {
        text: '走向货架，开始盘点',
        effects: [
          { variable: 'trust', operation: 'add', value: 12 },
          { variable: 'danger', operation: 'add', value: 20 },
          { variable: 'sanity', operation: 'add', value: -8 },
        ],
        addFlags: ['went_inventory', 'counted_shelves'],
        nextEvent: 'inventory_backcount',
        narration: '你数到第三排时，发现货架上的数量永远比你刚才数的多一个。',
      },
      {
        text: '留在收银台，关闭盘点提醒',
        effects: [
          { variable: 'trust', operation: 'add', value: -10 },
          { variable: 'danger', operation: 'add', value: -8 },
          { variable: 'awareness', operation: 'add', value: 8 },
        ],
        addFlags: ['stayed_counter_2am'],
        nextEvent: 'inventory_backcount',
        narration: '提醒窗口自己最小化。屏幕倒影里，第三排货架上多了一个收银台。',
      },
      {
        text: '只用监控数货架，不离开柜台',
        when: { type: 'or', children: [{ type: 'flag', flag: 'observed_red_customer' }, { type: 'flag', flag: 'old_man_clue' }, { type: 'flag', flag: 'inventory_watched_from_counter' }, { type: 'flag', flag: 'saw_hidden_inventory_button' }] },
        effects: [
          { variable: 'awareness', operation: 'add', value: 16 },
          { variable: 'sanity', operation: 'add', value: -4 },
        ],
        addFlags: ['monitored_inventory', 'truth_fragment'],
        nextEvent: 'inventory_backcount',
        narration: '监控里第三排不是货架，而是一条通向白天的走廊。走廊门口贴着你的员工照。',
      },
    ],
  },
  {
    id: 'inventory_backcount',
    phase: 'dawn_hell',
    timeMinute: 26 * 60 + 9,
    title: '盘点表回数你',
    image: 'images/counter-view.webp',
    description: [
      '盘点表上的格子开始自己填数。饮料、泡面、香烟、员工，所有栏位都在往下滚动。',
      '最后一行停在“夜班人员”。输入框后面闪着光标，像一只没闭上的眼睛。',
      '你想起两点整系统问过的问题：店里到底有几个员工？',
    ],
    choices: [
      {
        text: '输入员工数量：1',
        effects: [
          { variable: 'trust', operation: 'add', value: 10 },
          { variable: 'danger', operation: 'add', value: 8 },
        ],
        addFlags: ['backcount_one_employee'],
        nextEvent: 'storage_second_knock',
        narration: '系统显示“通过”。第三排尽头的影子也像被你算进库存一样，轻轻点头。',
      },
      {
        text: '输入员工数量：0',
        effects: [
          { variable: 'awareness', operation: 'add', value: 12 },
          { variable: 'danger', operation: 'add', value: -6 },
          { variable: 'sanity', operation: 'add', value: -4 },
        ],
        addFlags: ['denied_employee_count_dawn', 'truth_fragment'],
        nextEvent: 'storage_second_knock',
        narration: '系统卡住了。屏幕里经理头像的笑容掉帧一样闪了一下。',
      },
      {
        text: '输入员工数量：过去所有夜班',
        when: { type: 'or', children: [{ type: 'flag', flag: 'badges_photographed' }, { type: 'flag', flag: 'alley_message_saved' }, { type: 'flag', flag: 'promised_alley_souls' }] },
        effects: [
          { variable: 'awareness', operation: 'add', value: 14 },
          { variable: 'kindness', operation: 'add', value: 10 },
          { variable: 'sanity', operation: 'add', value: -5 },
        ],
        addFlags: ['trapped_staff_acknowledged', 'soul_release_clue', 'truth_fragment'],
        nextEvent: 'storage_second_knock',
        narration: '盘点界面沉默了很久，最后弹出一行小字：其中一名仍在求救。',
      },
    ],
  },
  {
    id: 'storage_second_knock',
    phase: 'dawn_hell',
    timeMinute: 26 * 60 + 18,
    title: '储藏室第二次敲门',
    image: 'images/storage-door.webp',
    description: [
      '储藏室又响了。不是东西倒下，而是很清楚的敲门声：三下，停一秒，再三下。',
      '员工手册的第五条要求立刻进去检查。手写便签的第五条写得更重：绝对不要进去。',
      '这一次，门后有个女人压着哭腔说：“我知道你看见便签了。”',
    ],
    soundEffect: 'storage-thud',
    choices: [
      {
        text: '推门进去检查',
        effects: [
          { variable: 'trust', operation: 'add', value: 10 },
          { variable: 'danger', operation: 'add', value: 28 },
          { variable: 'sanity', operation: 'add', value: -10 },
        ],
        addFlags: ['opened_storage_second'],
        nextEvent: 'third_row_light',
        narration: '你推开门。门后没有储藏室，只有一排排更衣柜，柜门里挂着湿透的员工制服。',
      },
      {
        text: '用封箱胶带重新封住门缝',
        effects: [
          { variable: 'danger', operation: 'add', value: -8 },
          { variable: 'awareness', operation: 'add', value: 6 },
        ],
        addFlags: ['storage_second_ignored'],
        nextEvent: 'third_row_light',
        narration: '胶带贴上去后，门后有人用指甲沿着胶带慢慢划了一遍，像在确认你没有进去。',
      },
      {
        text: '隔着门说：“我不会把你交给今天”',
        when: { type: 'or', children: [{ type: 'flag', flag: 'questioned_date' }, { type: 'flag', flag: 'told_yesterday' }, { type: 'flag', flag: 'date_logged' }] },
        effects: [
          { variable: 'awareness', operation: 'add', value: 12 },
          { variable: 'kindness', operation: 'add', value: 6 },
          { variable: 'danger', operation: 'add', value: -5 },
        ],
        addFlags: ['storage_voice_refused', 'soul_release_clue', 'truth_fragment'],
        nextEvent: 'third_row_light',
        narration: '门后的哭声停了。过了很久，她轻声回答：“那就别让它学会我的名字。”',
      },
    ],
  },
  {
    id: 'third_row_light',
    phase: 'dawn_hell',
    timeMinute: 27 * 60,
    title: '第三排灯',
    image: 'images/store-interior-warm.webp',
    description: [
      '03:00，第三排货架的灯管发出细微的蜂鸣。其他区域暖黄，只有那一排冷得像医院走廊。',
      '公司手册要求所有灯常亮。手写便签要求三点关掉第三排货架的灯。',
      '你看见灯光里有一排背影，它们同时把手搭在货架上，像在等你给出答案。',
    ],
    choices: [
      {
        text: '保持所有灯常亮',
        effects: [
          { variable: 'trust', operation: 'add', value: 14 },
          { variable: 'danger', operation: 'add', value: 18 },
        ],
        addFlags: ['lights_kept_on'],
        nextEvent: 'li_phone',
        narration: '第三排尽头的影子开始变清晰。它也穿着你的制服。',
      },
      {
        text: '关掉第三排货架的灯',
        effects: [
          { variable: 'trust', operation: 'add', value: -15 },
          { variable: 'danger', operation: 'add', value: -12 },
          { variable: 'sanity', operation: 'add', value: -5 },
        ],
        addFlags: ['third_row_dark'],
        nextEvent: 'li_phone',
        narration: '灯灭后，店里安静下来。黑暗里有东西轻轻叹了口气，像从名单上被划掉了一次。',
      },
      {
        text: '把零元小票贴在开关上，再关灯',
        when: { type: 'or', children: [{ type: 'flag', flag: 'receipt_read' }, { type: 'flag', flag: 'coin_holding_backdoor' }, { type: 'flag', flag: 'coin_door_test' }] },
        effects: [
          { variable: 'awareness', operation: 'add', value: 14 },
          { variable: 'danger', operation: 'add', value: -8 },
        ],
        addFlags: ['third_row_pattern', 'truth_fragment'],
        nextEvent: 'li_phone',
        narration: '小票被灯管烤得发黑，显出一行隐字：亮处给公司看，暗处给活人走。',
      },
    ],
  },
  {
    id: 'li_phone',
    phase: 'dawn_hell',
    timeMinute: 27 * 60 + 13,
    title: '李姐来电',
    image: 'images/counter-view.webp',
    description: [
      '03:13，手机震动。来电显示是李姐。',
      '如果她之前的提醒是真的，三点前后的电话都不该接。可屏幕上跳出的短信只有一句：救我。',
      '收银台下面的便签微微翘起，好像也在听那阵铃声。',
    ],
    soundEffect: 'phone-ring',
    choices: [
      {
        text: '接起电话',
        effects: [
          { variable: 'danger', operation: 'add', value: 25 },
          { variable: 'sanity', operation: 'add', value: -12 },
        ],
        addFlags: ['answered_li_call'],
        nextEvent: 'name_call',
        narration: '听筒里先是电流声，然后是你自己的声音：“别让她离开收银台。”',
      },
      {
        text: '挂断电话，把手机扣在桌上',
        effects: [
          { variable: 'awareness', operation: 'add', value: 8 },
          { variable: 'danger', operation: 'add', value: -5 },
        ],
        addFlags: ['ignored_li_call'],
        nextEvent: 'name_call',
        narration: '手机还在桌面震动。屏幕朝下时，柜台玻璃里却映出一串未接来电。',
      },
      {
        text: '把旧工牌压在听筒上，只听不说话',
        when: { type: 'or', children: [{ type: 'flag', flag: 'li_badge_taken' }, { type: 'flag', flag: 'li_trust' }, { type: 'flag', flag: 'soul_release_clue' }] },
        effects: [
          { variable: 'awareness', operation: 'add', value: 12 },
          { variable: 'kindness', operation: 'add', value: 12 },
        ],
        addFlags: ['heard_real_li', 'soul_release_clue', 'truth_fragment'],
        nextEvent: 'name_call',
        narration: '电话另一端传来很多人的呼吸声。真正的李姐只说了两个字：“替我。”',
      },
    ],
  },
  {
    id: 'name_call',
    phase: 'dawn_hell',
    timeMinute: 27 * 60 + 26,
    title: '有人叫你的名字',
    image: 'images/store-interior-warm.webp',
    description: [
      '03:26，第三排、储藏室、后门和手机听筒同时传来你的名字。',
      '那声音很熟，像你白天接起电话时的第一句话。每叫一次，胸前工牌就轻轻震一下。',
      '便签背面浮出一行被汗水泡开的字：不要回答自己的名字。',
    ],
    choices: [
      {
        text: '回应一声“我在”',
        effects: [
          { variable: 'danger', operation: 'set', value: 100 },
          { variable: 'sanity', operation: 'add', value: -25 },
        ],
        addFlags: ['fatal_event'],
        nextEvent: 'ending_death',
        narration: '所有声音同时停下。你听见另一个你从第三排走向收银台。',
      },
      {
        text: '咬住舌尖，不回应任何声音',
        effects: [
          { variable: 'sanity', operation: 'add', value: -8 },
          { variable: 'danger', operation: 'add', value: -8 },
        ],
        addFlags: ['ignored_name_call'],
        nextEvent: 'hands_under_counter',
        narration: '名字被反复叫到失真，最后变成收银机的按键声。',
      },
      {
        text: '把自己的名字写在小票背面，压到柜台下',
        when: { type: 'var', variable: 'awareness', op: '>=', value: 60 },
        effects: [
          { variable: 'awareness', operation: 'add', value: 10 },
          { variable: 'kindness', operation: 'add', value: 8 },
        ],
        addFlags: ['name_bound_to_receipt', 'truth_fragment'],
        nextEvent: 'hands_under_counter',
        narration: '柜台下有人接过那张纸。你的名字没有消失，只是第一次没有被店里念出来。',
      },
    ],
  },
  {
    id: 'hands_under_counter',
    phase: 'dawn_hell',
    timeMinute: 27 * 60 + 35,
    title: '柜台下的手',
    image: 'images/counter-view.webp',
    description: [
      '零钱抽屉自己弹开一厘米。里面没有纸币，只有几只从黑暗里伸出来的手。',
      '那些手很冷，指尖磨得发白，像在收银台底下撑了很多年。',
      '其中一只手心里写着李姐的姓。另一只手心里写着你的工号。',
    ],
    choices: [
      {
        text: '立刻合上抽屉',
        effects: [
          { variable: 'danger', operation: 'add', value: 10 },
          { variable: 'sanity', operation: 'add', value: -6 },
        ],
        addFlags: ['counter_hands_seen'],
        nextEvent: 'red_customer_truth',
        narration: '抽屉夹住了什么东西。你听见很轻的一声疼，但没有人责怪你。',
      },
      {
        text: '把李姐的旧工牌放到那只手里',
        when: { type: 'or', children: [{ type: 'flag', flag: 'li_badge_taken' }, { type: 'flag', flag: 'old_man_helped' }, { type: 'flag', flag: 'spoke_to_storage_soul' }, { type: 'flag', flag: 'child_mentions_li' }] },
        effects: [
          { variable: 'kindness', operation: 'add', value: 18 },
          { variable: 'awareness', operation: 'add', value: 8 },
          { variable: 'danger', operation: 'add', value: -6 },
        ],
        addFlags: ['li_badge_returned', 'soul_release_clue'],
        nextEvent: 'red_customer_truth',
        narration: '那只手握住工牌，指节慢慢放松。抽屉深处传来一声几乎听不见的“谢谢”。',
      },
      {
        text: '把员工手册压进抽屉里',
        effects: [
          { variable: 'trust', operation: 'add', value: 12 },
          { variable: 'danger', operation: 'add', value: 8 },
        ],
        addFlags: ['company_sealed_drawer'],
        nextEvent: 'red_customer_truth',
        narration: '手册被拖进黑暗。几秒后，它又被推回来，封面上多了一枚湿手印。',
      },
    ],
  },
  {
    id: 'red_customer_truth',
    phase: 'dawn_hell',
    timeMinute: 27 * 60 + 43,
    title: '红衣顾客的真相',
    image: 'images/generated/store_red_customer_back.webp',
    description: [
      '红衣顾客又来了。这一次，他没有站在货架前，而是站在监控屏幕下面。',
      '手册说正常服务，便签说假装看不见。两条规则在你脑子里互相撕扯。',
      '他抬起脸。那张脸像被很多张照片叠在一起，有李姐，有老人，也有你。',
    ],
    soundEffect: 'door-chime',
    choices: [
      {
        text: '正常服务，问他需要什么',
        effects: [
          { variable: 'trust', operation: 'add', value: 12 },
          { variable: 'danger', operation: 'add', value: 16 },
        ],
        addFlags: ['served_red_at_3am'],
        nextEvent: 'backdoor_three_oclock',
        narration: '红衣人笑了一下：“你又承认我了。”收银机自动打开，像在准备入账。',
      },
      {
        text: '低头补货，假装看不见他',
        effects: [
          { variable: 'danger', operation: 'add', value: -8 },
          { variable: 'sanity', operation: 'add', value: -4 },
        ],
        addFlags: ['denied_red_at_3am'],
        nextEvent: 'backdoor_three_oclock',
        narration: '他站了很久。久到你的余光里，他终于变回一件挂在门口的红色雨衣。',
      },
      {
        text: '只看监控，问他“你还没学会什么？”',
        when: { type: 'or', children: [{ type: 'flag', flag: 'observed_red_customer' }, { type: 'flag', flag: 'mirror_delay_proved' }, { type: 'flag', flag: 'red_customer_pattern' }] },
        effects: [
          { variable: 'awareness', operation: 'add', value: 18 },
          { variable: 'sanity', operation: 'add', value: -5 },
        ],
        addFlags: ['red_truth_answer', 'truth_fragment'],
        nextEvent: 'backdoor_three_oclock',
        narration: '监控里的红衣人没有嘴，却在字幕栏里打出：我还不会拒绝一个活人替我留下。',
      },
    ],
  },
  {
    id: 'backdoor_three_oclock',
    phase: 'dawn_hell',
    timeMinute: 27 * 60 + 52,
    title: '三点后的后门',
    image: 'images/back-door.webp',
    description: [
      '03:52，后门的安全灯由红变白。门外的巷子像一条退潮后的河，地面上全是湿脚印。',
      '手写便签只说一点到三点必须开门，没有说三点以后该怎么办。员工手册仍旧坚持：后门必须锁上。',
      '门缝外有人轻轻说：“最后一批还没进来。”',
    ],
    choices: [
      {
        text: '立刻锁上后门',
        effects: [
          { variable: 'trust', operation: 'add', value: 12 },
          { variable: 'danger', operation: 'add', value: 10 },
        ],
        addFlags: ['backdoor_locked_at_three'],
        nextEvent: 'manager_enters',
        narration: '锁舌扣住的一瞬间，门外有人把额头贴到铁皮上。那声音像一袋水掉在地上。',
      },
      {
        text: '继续开着，直到脚步声停下',
        effects: [
          { variable: 'trust', operation: 'add', value: -12 },
          { variable: 'kindness', operation: 'add', value: 10 },
          { variable: 'danger', operation: 'add', value: -8 },
        ],
        addFlags: ['backdoor_mercy', 'soul_release_clue'],
        nextEvent: 'manager_enters',
        narration: '一阵冷风贴着你的腿进店。你看不见人，只看见水渍脚印一枚枚绕开收银台。',
      },
      {
        text: '用小票卡住门缝，只留一条能出去的线',
        when: { type: 'or', children: [{ type: 'flag', flag: 'backdoor_ajar' }, { type: 'flag', flag: 'coin_holding_backdoor' }, { type: 'flag', flag: 'third_row_pattern' }] },
        effects: [
          { variable: 'awareness', operation: 'add', value: 14 },
          { variable: 'danger', operation: 'add', value: -10 },
        ],
        addFlags: ['backdoor_rule_resolved', 'truth_fragment'],
        nextEvent: 'manager_enters',
        narration: '小票在门缝里抖了一下。门既没有完全打开，也没有彻底关上，像规则终于露出空隙。',
      },
    ],
  },
  {
    id: 'manager_enters',
    phase: 'dawn_choice',
    timeMinute: 27 * 60 + 61,
    title: '经理提前进店',
    image: 'images/store-interior-warm.webp',
    description: [
      '04:01 前，经理从正门走了进来。卷帘门没有升起，门铃也没有响。',
      '他穿着白天的制服，皮鞋很亮，脸上是培训视频里那种标准笑容。',
      '他说：“辛苦了。把今晚的异常交给公司，剩下的你不用记得。”',
    ],
    choices: [
      {
        text: '按流程向经理汇报异常',
        effects: [
          { variable: 'trust', operation: 'add', value: 20 },
          { variable: 'awareness', operation: 'add', value: -8 },
        ],
        addFlags: ['manager_reported'],
        nextEvent: 'old_employee_photo',
        narration: '经理听得很认真，却没有做记录。他的胸牌背面贴着一张空白小票。',
      },
      {
        text: '把四条矛盾规则摆到他面前',
        effects: [
          { variable: 'awareness', operation: 'add', value: 15 },
          { variable: 'danger', operation: 'add', value: 8 },
          { variable: 'trust', operation: 'add', value: -12 },
        ],
        addFlags: ['challenged_manager', 'truth_fragment'],
        nextEvent: 'old_employee_photo',
        narration: '经理的笑容停在脸上。停得太稳，像那不是表情，而是一张贴上去的纸。',
      },
      {
        text: '跟他去员工休息室签字',
        effects: [
          { variable: 'trust', operation: 'add', value: 10 },
          { variable: 'danger', operation: 'add', value: 20 },
          { variable: 'sanity', operation: 'add', value: -8 },
        ],
        addFlags: ['manager_led_back'],
        nextEvent: 'old_employee_photo',
        narration: '休息室门缝里透出白光。你闻到消毒水味，还有被雨淋湿的纸箱味。',
      },
    ],
  },
  {
    id: 'old_employee_photo',
    phase: 'dawn_choice',
    timeMinute: 27 * 60 + 69,
    title: '旧员工合照',
    image: 'images/counter-view.webp',
    description: [
      '员工休息室墙上挂着一张合照。照片里每个人都穿着夜明珠便利店制服，站位整齐。',
      '你看见李姐站在最后一排，脸被手写便签挡住。再往旁边看，有一个位置空着，胸牌却已经贴好。',
      '胸牌上是你的名字。照片底部印着日期：昨天。',
    ],
    choices: [
      {
        text: '拍下合照作为证据',
        effects: [
          { variable: 'awareness', operation: 'add', value: 12 },
          { variable: 'sanity', operation: 'add', value: -4 },
        ],
        addFlags: ['old_photo_evidence', 'truth_fragment'],
        nextEvent: 'rules_rewrite',
        narration: '相册里照片保存失败，却多出一张明天的合照。你的脸在里面笑得很疲惫。',
      },
      {
        text: '把李姐的工牌贴回她的照片上',
        when: { type: 'or', children: [{ type: 'flag', flag: 'li_badge_taken' }, { type: 'flag', flag: 'li_badge_returned' }, { type: 'flag', flag: 'heard_real_li' }] },
        effects: [
          { variable: 'kindness', operation: 'add', value: 15 },
          { variable: 'awareness', operation: 'add', value: 6 },
        ],
        addFlags: ['li_photo_marked', 'soul_release_clue'],
        nextEvent: 'rules_rewrite',
        narration: '工牌贴上去后，照片里的李姐终于抬起头。她嘴型很慢地说：别签。',
      },
      {
        text: '把合照撕下来交给经理',
        effects: [
          { variable: 'trust', operation: 'add', value: 12 },
          { variable: 'awareness', operation: 'add', value: -5 },
        ],
        addFlags: ['evidence_shredded'],
        nextEvent: 'rules_rewrite',
        narration: '经理接过照片，顺手把你的名字从空位下面撕掉，像这只是普通的人事调动。',
      },
    ],
  },
  {
    id: 'rules_rewrite',
    phase: 'dawn_choice',
    timeMinute: 27 * 60 + 78,
    title: '规则被改写',
    image: 'images/handwritten-note.webp',
    description: [
      '柜台上的员工手册和手写便签同时翻页。字迹像活物一样蠕动，把原来的规则吞进去。',
      '手册把“锁上后门”印得更深。便签把“必须开门”写得更急。两张纸都在逼你站队。',
      '可你已经看到，真正可怕的不是哪一张纸说谎，而是它们都只说了对自己有利的一半。',
    ],
    choices: [
      {
        text: '照抄员工手册的新版本',
        effects: [
          { variable: 'trust', operation: 'add', value: 18 },
          { variable: 'danger', operation: 'add', value: 5 },
        ],
        addFlags: ['final_manual_copy'],
        nextEvent: 'trapped_soul',
        narration: '手册封面变得很暖，像有什么东西在纸后面满意地贴着你的手掌。',
      },
      {
        text: '照抄手写便签的新版本',
        effects: [
          { variable: 'trust', operation: 'add', value: -18 },
          { variable: 'kindness', operation: 'add', value: 8 },
          { variable: 'awareness', operation: 'add', value: 6 },
        ],
        addFlags: ['final_note_copy'],
        nextEvent: 'trapped_soul',
        narration: '你写完最后一笔，便签边缘渗出血一样的水痕。它不是答案，它只是某个人活下来的方式。',
      },
      {
        text: '写下第三份规则：不要让它学会完整答案',
        effects: [
          { variable: 'awareness', operation: 'add', value: 18 },
          { variable: 'sanity', operation: 'add', value: -5 },
        ],
        addFlags: ['rules_rewritten_by_player', 'truth_gate_open', 'truth_fragment'],
        nextEvent: 'trapped_soul',
        narration: '两份规则同时停住。店内所有摄像头转向你，像第一次发现你不是只会照做的员工。',
      },
    ],
  },
  {
    id: 'trapped_soul',
    phase: 'dawn_choice',
    timeMinute: 27 * 60 + 87,
    title: '被困的人',
    image: 'images/store-interior-warm.webp',
    description: [
      '收银台后的玻璃一点点起雾。雾面里出现许多手掌印，最大的那枚停在李姐工牌旁边。',
      '一个女人的声音说：“我不是第一个，也不是最后一个。它让我们把规则留给下一个人，自己才有机会少受一点疼。”',
      '她没有求你立刻救她。她只问：“你能不能记住我不是规则的一部分？”',
    ],
    choices: [
      {
        text: '移开视线，继续守住自己',
        effects: [
          { variable: 'trust', operation: 'add', value: 8 },
          { variable: 'danger', operation: 'add', value: 6 },
        ],
        addFlags: ['soul_ignored'],
        nextEvent: 'truth_puzzle_gate',
        narration: '雾面上的手印慢慢淡下去。最后留下的那枚很小，像孩子的手。',
      },
      {
        text: '答应记住她的名字',
        effects: [
          { variable: 'kindness', operation: 'add', value: 20 },
          { variable: 'awareness', operation: 'add', value: 10 },
          { variable: 'sanity', operation: 'add', value: -5 },
        ],
        addFlags: ['soul_release_ready', 'rescued_name_known'],
        nextEvent: 'truth_puzzle_gate',
        narration: '雾面上显出一个名字，又立刻被水珠冲散。你没有看清，却牢牢记住了那种疼。',
      },
      {
        text: '问她公司到底拿走了什么',
        when: { type: 'or', children: [{ type: 'flag', flag: 'truth_gate_open' }, { type: 'var', variable: 'awareness', op: '>=', value: 70 }] },
        effects: [
          { variable: 'awareness', operation: 'add', value: 18 },
          { variable: 'kindness', operation: 'add', value: 12 },
          { variable: 'sanity', operation: 'add', value: -6 },
        ],
        addFlags: ['soul_contract_seen', 'truth_gate_open', 'soul_release_ready', 'truth_fragment'],
        nextEvent: 'truth_puzzle_gate',
        narration: '她说：“不是命。是交班权。谁签下最后一张单，谁就要替公司证明这一夜正常。”',
      },
    ],
  },
  {
    id: 'truth_puzzle_gate',
    phase: 'dawn_choice',
    timeMinute: 27 * 60 + 96,
    title: '四条矛盾拼成门',
    image: 'images/counter-view.webp',
    description: [
      '后门、日期、红衣顾客、储藏室。四条互相矛盾的规则被你写在小票背面。',
      '连起来以后，它们不像守则，更像一张把人留在夜里的流程图：承认、学习、替换、交班。',
      '你终于看见那扇门。它不在墙上，而在每一次你照着错误规则做出回答的瞬间。',
    ],
    choices: [
      {
        text: '认定员工手册是真的',
        effects: [
          { variable: 'trust', operation: 'add', value: 15 },
          { variable: 'awareness', operation: 'add', value: -5 },
        ],
        addFlags: ['company_truth_denied'],
        nextEvent: 'pre_dawn_transition',
        narration: '手册上的字恢复整齐。它从不需要你理解，只需要你签字。',
      },
      {
        text: '认定手写便签是真的',
        effects: [
          { variable: 'trust', operation: 'add', value: -15 },
          { variable: 'kindness', operation: 'add', value: 10 },
          { variable: 'danger', operation: 'add', value: -5 },
        ],
        addFlags: ['note_truth_accepted'],
        nextEvent: 'pre_dawn_transition',
        narration: '便签安静下来。你知道它救过人，也害怕它已经学会了把恐惧传给下一个人。',
      },
      {
        text: '把四条矛盾合成第三份答案',
        effects: [
          { variable: 'awareness', operation: 'add', value: 20 },
          { variable: 'sanity', operation: 'add', value: -5 },
        ],
        addFlags: ['truth_gate_open', 'final_pattern_solved', 'truth_fragment'],
        nextEvent: 'pre_dawn_transition',
        narration: '你写下：规则不是用来服从的，是用来判断谁正在说谎的。卷帘门外传来第一辆车经过的声音。',
      },
    ],
  },
  {
    id: 'pre_dawn_transition',
    phase: 'dawn_choice',
    timeMinute: 28 * 60 + 37,
    title: '黎明以前',
    image: 'images/store-interior-warm.webp',
    description: [
      '04:37，店里恢复成一间普通便利店的样子。越普通，越像某种伪装。',
      '卷帘门外的黑色开始变薄。经理站在门口，李姐站在收银台倒影里，红衣顾客站在监控延迟的两秒之后。',
      '你把这一夜留下的东西收拢到手边，知道最后的选择已经不是“信哪份规则”。',
    ],
    choices: [
      {
        text: '把证据和第三份规则留到黎明',
        when: { type: 'or', children: [{ type: 'flag', flag: 'truth_gate_open' }, { type: 'flag', flag: 'final_pattern_solved' }, { type: 'var', variable: 'awareness', op: '>=', value: 75 }] },
        effects: [
          { variable: 'awareness', operation: 'add', value: 8 },
          { variable: 'sanity', operation: 'add', value: 2 },
        ],
        addFlags: ['truth_ready'],
        nextEvent: 'pre_dawn_counter',
        narration: '小票、便签、照片和硬币叠在一起，重量比你想象中更沉。',
      },
      {
        text: '把那些名字带到门口',
        when: { type: 'or', children: [{ type: 'flag', flag: 'soul_release_ready' }, { type: 'flag', flag: 'soul_release_clue' }, { type: 'var', variable: 'kindness', op: '>=', value: 45 }] },
        effects: [
          { variable: 'kindness', operation: 'add', value: 15 },
          { variable: 'awareness', operation: 'add', value: 5 },
        ],
        addFlags: ['redemption_ready'],
        nextEvent: 'pre_dawn_counter',
        narration: '你听见柜台、储藏室、冷柜和后门同时传来很轻的脚步声。它们没有逼近你，而是在跟着你。',
      },
      {
        text: '清理现场，准备向公司交班',
        effects: [
          { variable: 'trust', operation: 'add', value: 25 },
          { variable: 'sanity', operation: 'add', value: 5 },
        ],
        addFlags: ['corporate_ready'],
        nextEvent: 'pre_dawn_counter',
        narration: '你把异常都归进“夜班压力”。这个解释很方便，也很干净。',
      },
      {
        text: '给下一任写一张更完整的便签',
        effects: [
          { variable: 'trust', operation: 'add', value: -25 },
          { variable: 'kindness', operation: 'add', value: 5 },
        ],
        addFlags: ['insider_ready'],
        nextEvent: 'pre_dawn_counter',
        narration: '你写下第一句：两份规则都别全信。写完后，纸面自己洇出第二行字。',
      },
      {
        text: '什么都不带，只记住不要回头',
        effects: [
          { variable: 'danger', operation: 'add', value: -10 },
          { variable: 'sanity', operation: 'add', value: 5 },
        ],
        addFlags: ['survival_ready'],
        nextEvent: 'pre_dawn_counter',
        narration: '你把手放在玻璃门把手上。门外没有太阳，但已经有了天亮前的灰。',
      },
    ],
  },
]
