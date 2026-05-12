import type { GameEvent } from '../../../engine/types'

const HOSPITAL_NURSE_STATION = 'images/generated/hospital_nurse_station.webp'
const HOSPITAL_CALL_LIGHT = 'images/generated/hospital_call_light.webp'
const HOSPITAL_CORRIDOR = 'images/generated/hospital_corridor_end.webp'
const HOSPITAL_BED_12 = 'images/generated/hospital_bed_12.webp'
const HOSPITAL_OLD_MAN = 'images/generated/hospital_old_man.webp'
const HOSPITAL_ARCHIVE = 'images/generated/hospital_archive_room.webp'

export const n2MidnightEvents: GameEvent[] = [
  {
    id: 'n2_m_triage_clock',
    phase: 'midnight',
    timeMinute: 24 * 60,
    title: '零点分诊',
    image: HOSPITAL_NURSE_STATION,
    description: [
      '电子钟跳到00:00，急诊大厅的座椅同时发出轻响。',
      '空座上出现一排凹陷，像有人刚刚坐下，正在等你叫号。',
    ],
    choices: [
      {
        text: '按叫号系统继续分诊',
        effects: [
          { variable: 'trust', operation: 'add', value: 8 },
          { variable: 'danger', operation: 'add', value: 5 },
        ],
        addFlags: ['n2_midnight_triage_started'],
        nextEvent: 'n2_m_hallway_breath',
        narration: '屏幕亮起第一个号码：0000。',
      },
      {
        text: '手动关闭叫号系统',
        effects: [
          { variable: 'awareness', operation: 'add', value: 6 },
          { variable: 'danger', operation: 'add', value: -3 },
        ],
        addFlags: ['n2_triage_screen_off'],
        nextEvent: 'n2_m_hallway_breath',
        narration: '屏幕黑下去后，你的倒影没有一起消失。',
      },
    ],
  },
  {
    id: 'n2_m_hallway_breath',
    phase: 'midnight',
    timeMinute: 24 * 60 + 8,
    title: '走廊呼吸',
    image: HOSPITAL_CORRIDOR,
    description: [
      '病区走廊的灯一明一暗，像有人躺在天花板里呼吸。',
      '尽头废弃诊室门缝下有水痕，水痕正慢慢往护士站爬。',
    ],
    choices: [
      {
        text: '拖干水痕，维持走廊整洁',
        effects: [
          { variable: 'trust', operation: 'add', value: 6 },
          { variable: 'sanity', operation: 'add', value: -3 },
        ],
        addFlags: ['n2_hallway_wiped'],
        nextEvent: 'n2_old_man_visit',
        narration: '拖把经过水痕时，水里映出一张戴口罩的脸。',
      },
      {
        text: '沿水痕拍照取证',
        effects: [
          { variable: 'awareness', operation: 'add', value: 8 },
          { variable: 'danger', operation: 'add', value: 2 },
        ],
        addFlags: ['n2_hallway_water_photo', 'truth_fragment'],
        nextEvent: 'n2_old_man_visit',
        narration: '照片里，水痕从护士站流向尽头，方向和现实相反。',
      },
    ],
  },
  {
    id: 'n2_old_man_visit',
    phase: 'midnight',
    timeMinute: 24 * 60 + 16,
    title: '查出院的老人',
    image: HOSPITAL_OLD_MAN,
    description: [
      '23点后，一个老人走进急诊大厅，手里攥着一张泛黄的缴费单。',
      '他说自己每天都来检查出院手续。公司规程要求请其出示证件；手记说告诉他“明天”，不要问名字。',
    ],
    choices: [
      {
        text: '按规程请老人出示证件',
        effects: [
          { variable: 'danger', operation: 'add', value: 5 },
          { variable: 'awareness', operation: 'add', value: 3 },
        ],
        addFlags: ['n2_old_man_id_requested'],
        nextEvent: 'n2_m_registration_window',
        narration: '老人慢慢抬头：“证件在他们手里，你要替我去拿吗？”',
      },
      {
        text: '照手记说：“明天就能出院”',
        effects: [
          { variable: 'kindness', operation: 'add', value: 8 },
          { variable: 'awareness', operation: 'add', value: 8 },
        ],
        addFlags: ['old_man_acknowledged', 'truth_fragment'],
        nextEvent: 'n2_m_registration_window',
        narration: '老人松开缴费单，纸背写着一串病区钥匙编号。',
      },
    ],
  },
  {
    id: 'n2_m_registration_window',
    phase: 'midnight',
    timeMinute: 24 * 60 + 24,
    title: '登记窗口',
    image: HOSPITAL_NURSE_STATION,
    description: [
      '老人离开后，登记窗口内侧多了一张出院通知。',
      '通知没有姓名，只有一句：未完成交班者，不予离院。',
    ],
    choices: [
      {
        text: '把通知贴回窗口',
        effects: [
          { variable: 'trust', operation: 'add', value: 7 },
          { variable: 'danger', operation: 'add', value: 3 },
        ],
        addFlags: ['n2_discharge_notice_posted'],
        nextEvent: 'n2_forbidden_corridor',
        narration: '胶带贴住纸角时，窗口里有人从背面按住了同一处。',
      },
      {
        text: '把通知夹进旧病历',
        effects: [
          { variable: 'awareness', operation: 'add', value: 8 },
          { variable: 'trust', operation: 'add', value: -4 },
        ],
        addFlags: ['n2_discharge_notice_kept', 'truth_fragment'],
        nextEvent: 'n2_forbidden_corridor',
        narration: '旧病历的涂黑姓名微微浮起，像快要被你看见。',
      },
    ],
  },
  {
    id: 'n2_forbidden_corridor',
    phase: 'midnight',
    timeMinute: 24 * 60 + 34,
    title: '走廊尽头',
    image: HOSPITAL_CORRIDOR,
    description: [
      '走廊尽头传来声音，和储藏室那种声音相似：三下，停一秒，又三下。',
      '公司规程说进去检查，可能是设备故障；手记说有人被关在里面，但不能让他出来。',
    ],
    soundEffect: 'storage-thud',
    choices: [
      {
        text: '进去检查废弃诊室',
        effects: [
          { variable: 'danger', operation: 'add', value: 20 },
          { variable: 'awareness', operation: 'add', value: 15 },
        ],
        addFlags: ['forbidden_space_entered', 'truth_fragment'],
        nextEvent: 'n2_m_locked_diagnosis_room',
        narration: '门没有上锁。它只是一直在等一个愿意替它承认的人。',
      },
      {
        text: '不进入，退回护士站',
        effects: [
          { variable: 'danger', operation: 'add', value: -5 },
          { variable: 'sanity', operation: 'add', value: 5 },
        ],
        addFlags: ['n2_forbidden_space_avoided'],
        nextEvent: 'n2_m_locked_diagnosis_room',
        narration: '门后的敲击停了。几秒后，你的胸腔里传来同样的节奏。',
      },
    ],
  },
  {
    id: 'n2_m_locked_diagnosis_room',
    phase: 'midnight',
    timeMinute: 24 * 60 + 45,
    title: '诊室门背后',
    image: HOSPITAL_CORRIDOR,
    description: [
      '废弃诊室的门牌从里面被什么东西轻轻刮着。',
      '你听见一个女人说：“别让白大褂看见你在听。”',
    ],
    choices: [
      {
        text: '隔着门问她是谁',
        effects: [
          { variable: 'awareness', operation: 'add', value: 10 },
          { variable: 'sanity', operation: 'add', value: -4 },
        ],
        addFlags: ['n2_door_voice_questioned', 'truth_fragment'],
        nextEvent: 'n2_m_white_coat_passes',
        narration: '她回答了你的名字。',
      },
      {
        text: '压低声音说你不会开门',
        effects: [
          { variable: 'kindness', operation: 'add', value: 8 },
          { variable: 'danger', operation: 'add', value: -4 },
        ],
        addFlags: ['n2_door_voice_spared'],
        nextEvent: 'n2_m_white_coat_passes',
        narration: '门内传来一声很轻的谢谢，像从很深的水里浮上来。',
      },
    ],
  },
  {
    id: 'n2_m_white_coat_passes',
    phase: 'midnight',
    timeMinute: 24 * 60 + 58,
    title: '白大褂经过',
    image: HOSPITAL_CORRIDOR,
    description: [
      '一个穿白大褂的人从电梯方向走来，口罩遮住半张脸。',
      '现在还不到凌晨1点。公司规程说遇到穿白大褂的人配合检查，手记只警告1点后不要理会。',
    ],
    choices: [
      {
        text: '主动递上夜班记录',
        effects: [
          { variable: 'trust', operation: 'add', value: 10 },
          { variable: 'danger', operation: 'add', value: 6 },
        ],
        addFlags: ['n2_white_coat_record_shown'],
        nextEvent: 'n2_m_patient_not_patient',
        narration: '他没有看记录，只看你的工牌，像在确认标签贴正了没有。',
      },
      {
        text: '假装整理药车，不主动搭话',
        effects: [
          { variable: 'awareness', operation: 'add', value: 6 },
          { variable: 'danger', operation: 'add', value: -2 },
        ],
        addFlags: ['n2_white_coat_avoided_early'],
        nextEvent: 'n2_m_patient_not_patient',
        narration: '他从你身边经过时，药车上的金属盘自己震了一下。',
      },
    ],
  },
  {
    id: 'n2_m_patient_not_patient',
    phase: 'midnight',
    timeMinute: 25 * 60 + 8,
    title: '我不是病人',
    image: HOSPITAL_BED_12,
    description: [
      '输液区的年轻女人忽然抓住你的袖口。',
      '她说：“我不是病人。我是上一班留下来的人。你再把我写进记录，我就出不去了。”',
    ],
    choices: [
      {
        text: '按规程安抚她，并记录异常言行',
        effects: [
          { variable: 'trust', operation: 'add', value: 10 },
          { variable: 'danger', operation: 'add', value: 8 },
        ],
        addFlags: ['n2_not_patient_recorded'],
        nextEvent: 'n2_m_ward_12_record',
        narration: '记录完成时，她腕上的空白腕带浮现出你的字迹。',
      },
      {
        text: '相信她，撕掉空白腕带',
        effects: [
          { variable: 'kindness', operation: 'add', value: 12 },
          { variable: 'awareness', operation: 'add', value: 10 },
        ],
        addFlags: ['n2_not_patient_believed', 'truth_fragment'],
        nextEvent: 'n2_m_ward_12_record',
        narration: '腕带断开的一瞬间，她的影子从输液椅上站了起来。',
      },
    ],
  },
  {
    id: 'n2_m_ward_12_record',
    phase: 'midnight',
    timeMinute: 25 * 60 + 18,
    title: '12床护理记录',
    image: HOSPITAL_BED_12,
    description: [
      '电脑自动弹出12床护理记录。',
      '姓名栏空着，护理措施却已经写好：凌晨2点更换点滴，必要时固定四肢。',
    ],
    choices: [
      {
        text: '保存记录，等待2点执行',
        effects: [
          { variable: 'trust', operation: 'add', value: 10 },
          { variable: 'danger', operation: 'add', value: 6 },
        ],
        addFlags: ['n2_bed12_record_saved'],
        nextEvent: 'n2_m_call_light_three',
        narration: '系统提示保存成功，操作者姓名显示为前任护士。',
      },
      {
        text: '截图后关闭记录',
        effects: [
          { variable: 'awareness', operation: 'add', value: 9 },
          { variable: 'trust', operation: 'add', value: -5 },
        ],
        addFlags: ['n2_bed12_record_captured', 'truth_fragment'],
        nextEvent: 'n2_m_call_light_three',
        narration: '截图里多出一行备注：不要让她再被固定。',
      },
    ],
  },
  {
    id: 'n2_m_call_light_three',
    phase: 'midnight',
    timeMinute: 25 * 60 + 28,
    title: '又是三声',
    image: HOSPITAL_CALL_LIGHT,
    description: [
      '呼叫灯再次连响三声。红点不是从病房传来，而是从你脚下的护士站。',
      '屏幕显示：护士请求查房。',
    ],
    soundEffect: 'phone-ring',
    choices: [
      {
        text: '低头检查护士站下方',
        effects: [
          { variable: 'danger', operation: 'add', value: 12 },
          { variable: 'awareness', operation: 'add', value: 8 },
        ],
        addFlags: ['n2_station_under_checked', 'truth_fragment'],
        nextEvent: 'n2_m_doctor_exam_request',
        narration: '桌下没有人，只有一双折好的护士鞋，鞋尖朝里。',
      },
      {
        text: '不看脚下，切断呼叫灯电源',
        effects: [
          { variable: 'danger', operation: 'add', value: -4 },
          { variable: 'sanity', operation: 'add', value: -3 },
        ],
        addFlags: ['n2_call_power_cut'],
        nextEvent: 'n2_m_doctor_exam_request',
        narration: '红点灭了，护士站里却响起很慢的脚步声。',
      },
    ],
  },
  {
    id: 'n2_m_doctor_exam_request',
    phase: 'midnight',
    timeMinute: 25 * 60 + 38,
    title: '检查要求',
    image: HOSPITAL_CORRIDOR,
    description: [
      '白大褂回到护士站，时钟刚过凌晨1点。',
      '他说要给夜班护士做“入院前检查”，语气平稳得像已经说过很多遍。',
    ],
    choices: [
      {
        text: '配合检查，伸出手腕',
        effects: [
          { variable: 'trust', operation: 'add', value: 12 },
          { variable: 'danger', operation: 'add', value: 18 },
        ],
        addFlags: ['n2_exam_complied'],
        nextEvent: 'n2_m_iv_cart_ready',
        narration: '他在你手腕上贴了一截空白腕带，腕带立刻收紧。',
      },
      {
        text: '假装没看见他，继续写记录',
        effects: [
          { variable: 'danger', operation: 'add', value: -8 },
          { variable: 'awareness', operation: 'add', value: 8 },
        ],
        addFlags: ['n2_exam_ignored_after_one', 'truth_fragment'],
        nextEvent: 'n2_m_iv_cart_ready',
        narration: '白大褂站在你身侧很久，最后像一块白布那样滑进走廊阴影。',
      },
    ],
  },
  {
    id: 'n2_m_iv_cart_ready',
    phase: 'midnight',
    timeMinute: 25 * 60 + 50,
    title: '点滴车',
    image: HOSPITAL_NURSE_STATION,
    description: [
      '点滴车自己停在护士站门口，十一个输液瓶轻轻摇晃。',
      '第十二个位置空着，标签上写着你的值班号。',
    ],
    choices: [
      {
        text: '按标签核对所有点滴',
        effects: [
          { variable: 'trust', operation: 'add', value: 8 },
          { variable: 'danger', operation: 'add', value: 5 },
        ],
        addFlags: ['n2_iv_labels_checked'],
        nextEvent: 'n2_m_two_oclock_drip',
        narration: '每个瓶底都沉着一小片灰色纸屑，像被撕碎的病历。',
      },
      {
        text: '把第十二个空位贴上封条',
        effects: [
          { variable: 'awareness', operation: 'add', value: 6 },
          { variable: 'danger', operation: 'add', value: -3 },
        ],
        addFlags: ['n2_twelfth_iv_sealed'],
        nextEvent: 'n2_m_two_oclock_drip',
        narration: '封条刚贴上，就从背面渗出一个指印。',
      },
    ],
  },
  {
    id: 'n2_m_two_oclock_drip',
    phase: 'midnight',
    timeMinute: 26 * 60,
    title: '两点点滴',
    image: HOSPITAL_NURSE_STATION,
    description: [
      '凌晨2点，系统准时弹出提醒：更换所有病人的点滴。',
      '手写规则压在键盘下，露出一句：2点不要去病房，待在护士站。',
    ],
    choices: [
      {
        text: '推点滴车去病房更换',
        effects: [
          { variable: 'trust', operation: 'add', value: 14 },
          { variable: 'danger', operation: 'add', value: 20 },
        ],
        addFlags: ['n2_two_oclock_iv_changed'],
        nextEvent: 'n2_m_station_lockdown',
        narration: '病房门一扇扇打开，床上的人都背对着你，手臂伸得一样长。',
      },
      {
        text: '留在护士站，拒绝进入病房',
        effects: [
          { variable: 'danger', operation: 'add', value: -8 },
          { variable: 'sanity', operation: 'add', value: 4 },
        ],
        addFlags: ['n2_two_oclock_station_stayed'],
        nextEvent: 'n2_m_station_lockdown',
        narration: '走廊里同时响起十一个输液瓶倒挂的声音。',
      },
    ],
  },
  {
    id: 'n2_m_station_lockdown',
    phase: 'midnight',
    timeMinute: 26 * 60 + 2,
    title: '护士站锁住',
    image: HOSPITAL_NURSE_STATION,
    description: [
      '护士站的玻璃门自己落锁，门禁灯从绿变红。',
      '门外的白大褂们排成一线，像在等你把自己交出去。',
    ],
    choices: [
      {
        text: '刷工牌申请开门',
        effects: [
          { variable: 'trust', operation: 'add', value: 8 },
          { variable: 'danger', operation: 'add', value: 10 },
        ],
        addFlags: ['n2_station_unlock_requested'],
        nextEvent: 'n2_m_before_dawn_hell',
        narration: '门禁屏显示：病人不得离开护理区。',
      },
      {
        text: '拔掉门禁电源',
        effects: [
          { variable: 'trust', operation: 'add', value: -8 },
          { variable: 'awareness', operation: 'add', value: 8 },
        ],
        addFlags: ['n2_station_power_cut', 'truth_fragment'],
        nextEvent: 'n2_m_before_dawn_hell',
        narration: '红灯熄灭前，屏幕倒映出你穿着病号服的样子。',
      },
    ],
  },
  {
    id: 'n2_m_before_dawn_hell',
    phase: 'midnight',
    timeMinute: 26 * 60 + 5,
    title: '两点以后',
    image: HOSPITAL_ARCHIVE,
    description: [
      '2点以后，医院的声音像被抽走了一层皮。',
      '你听见档案室方向传来翻纸声，一页一页，像有人在替你找合适的名字。',
    ],
    choices: [
      {
        text: '握紧手记，准备熬过后半夜',
        effects: [
          { variable: 'sanity', operation: 'add', value: 3 },
          { variable: 'awareness', operation: 'add', value: 5 },
        ],
        addFlags: ['n2_after_two_ready'],
        nextEvent: 'n2_dh_iv_hour',
        narration: '手记封面上的旧烟味变重了，像作者刚刚来过。',
      },
      {
        text: '把剩余流程写成交班计划',
        effects: [
          { variable: 'trust', operation: 'add', value: 10 },
          { variable: 'danger', operation: 'add', value: 3 },
        ],
        addFlags: ['n2_after_two_plan_written'],
        nextEvent: 'n2_dh_iv_hour',
        narration: '计划写到最后一行，笔自己补上：如无法离院，请交接给下一位。',
      },
    ],
  },
]
