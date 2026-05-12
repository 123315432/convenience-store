# 规则怪谈：便利店 (Rules Horror: Convenience Store)

## 完整游戏设计文档 — CDX Implementation Spec

---

## Context

做一款规则怪谈 × 底特律式动态分支叙事的H5游戏。玩家扮演便利店夜班店员，收到两份矛盾的"值班规则"，在一整夜的诡异事件中判断哪份是真规则。每个选择影响隐藏变量，动态改变后续剧情和结局。

技术栈复用 text-escape 的基础设施（Vite + TypeScript + Howler.js + Capacitor），但游戏引擎需要重新设计——从密室逃脱的clue节点图改为叙事分支引擎。

目标路线：H5网页版MVP → itch.io免费发布 → 验证玩法 → Steam付费扩展版

---

## 1. 游戏概述

### 1.1 一句话描述
> 便利店夜班，两份规则，一个活着离开的机会。

### 1.2 核心玩法循环
```
收到规则 → 遭遇事件 → 判断+选择 → 隐藏变量变化 → 触发新事件/规则变异 → 结局分歧
```

### 1.3 游戏时长
- 单周目：25-40分钟
- 完美通关（解锁所有结局）：3-5周目，约2-3小时

---

## 2. 世界观与设定

### 2.1 背景
城市边缘的24小时便利店"夜明珠"。传闻这家店的夜班员工总是频繁更换，没有人能连续上超过一周的夜班。你是新来的，今天是你的第一个夜班。

### 2.2 时间线
游戏发生在一个夜晚，从22:00到06:00，分为4个阶段：

| 阶段 | 时间 | 氛围 | 事件密度 |
|---|---|---|---|
| 黄昏过渡 | 22:00-00:00 | 正常偏安静，偶尔异常 | 低（教学） |
| 午夜深渊 | 00:00-02:00 | 诡异加剧，顾客变少 | 中 |
| 凌晨炼狱 | 02:00-04:00 | 高危，规则矛盾爆发 | 高（高潮） |
| 黎明抉择 | 04:00-06:00 | 根据之前选择走向结局 | 低（收束） |

### 2.3 两份规则

**《员工手册》（公司官方版）**
```
1. 晚上10点后锁上后门，任何情况下不要打开
2. 如果有人问"今天几号"，告诉他们真实日期
3. 遇到穿红色衣服的顾客，正常服务即可
4. 凌晨2点准时盘点货架，缺货及时补充
5. 如果听到储藏室有声音，进去检查
6. 保持店内所有灯光常亮
7. 不要和同一个顾客交谈超过3分钟
8. 天亮前不要离开收银台区域
```

**《手写便签》（白班同事留的）**
```
1. 后门在凌晨1点到3点之间必须保持打开
2. 如果有人问"今天几号"，告诉他们昨天的日期
3. 穿红色衣服的"顾客"不要直视，假装看不见
4. 凌晨2点不要去货架，待在收银台
5. 储藏室的声音——绝对不要进去
6. 凌晨3点关掉第三排货架的灯
7. 有个老人会每晚来买烟，他说什么都要答应
8. 如果有人叫你的名字，不要回应，那不是人在叫你
```

**设计要点：**
- 8条规则中有4条直接矛盾（1,2,3,5）
- 2条部分矛盾（4,6）
- 2条各自独有（7,8）
- **真相**：两份都不是完全正确的。真正的生存规则需要从两份中交叉验证 + 从事件中推理

---

## 3. 核心系统设计

### 3.1 隐藏变量系统

```typescript
interface GameVariables {
  sanity: number;       // 理智值 0-100，归零=疯狂结局
  trust: number;        // 信任值 -100~100，正=信公司，负=信同事
  awareness: number;    // 觉醒值 0-100，高=接近真相
  danger: number;       // 危险值 0-100，过高=死亡结局
  kindness: number;     // 善意值 0-100，影响NPC态度和隐藏结局
}
```

**变量影响：**
- `sanity` < 20：出现幻觉事件，选项减少
- `trust` 极端（>80 或 <-80）：锁定在某条规则路线上
- `awareness` > 80：解锁真相线索和隐藏选项
- `danger` > 90：触发死亡结局
- `kindness` > 70：解锁救赎结局

### 3.2 事件系统

```typescript
interface GameEvent {
  id: string;
  phase: 'dusk' | 'midnight' | 'dawn_hell' | 'dawn_choice';
  trigger: EventCondition;           // 触发条件（变量范围/已发生事件/时间）
  title: string;                     // 事件标题
  description: string;               // 叙述文本（支持多段）
  image?: string;                    // 场景插画路径（AI生成）
  choices: Choice[];                 // 玩家选项
  autoNext?: string;                 // 无选项时自动跳转
  soundEffect?: string;              // 音效
  bgmChange?: string;                // BGM切换
}

interface Choice {
  text: string;                      // 选项文本
  when?: EventCondition;             // 显示条件（隐藏选项）
  effects: VariableEffect[];         // 变量变化
  addFlags: string[];                // 添加事件标记
  removeFlags?: string[];            // 移除事件标记
  nextEvent: string;                 // 跳转目标事件
  narration?: string;                // 选择后的过渡文本
}

interface VariableEffect {
  variable: keyof GameVariables;
  operation: 'add' | 'set' | 'multiply';
  value: number;
}

interface EventCondition {
  type: 'and' | 'or' | 'not' | 'var' | 'flag' | 'phase';
  // var: { variable, op: '>' | '<' | '==' | '>=', value }
  // flag: { has: string } | { notHas: string }
  // and/or: { conditions: EventCondition[] }
  // not: { condition: EventCondition }
  children?: EventCondition[];
  variable?: keyof GameVariables;
  op?: string;
  value?: number;
  flag?: string;
}
```

### 3.3 事件流示例（黄昏阶段前3个事件）

**事件1：交接班（22:00）**
```
白班的李姐收拾东西准备走。她犹豫了一下，从口袋里掏出一张折叠的纸条递给你。
"这个……你看看就好。别让经理知道。"

选项：
A) 接过纸条，仔细阅读 → trust-10, awareness+10, 获得手写规则
B) "不用了，我按公司手册来就行" → trust+15, awareness-5, 不获得手写规则
C) "这是什么意思？能说清楚点吗？" → awareness+5, 触发李姐额外对话
```

**事件2：第一个顾客（22:30）**
```
门铃响了。一个穿着红色卫衣的年轻人走进来，直奔饮料货架。
（如果有手写规则：你想起规则3——穿红色衣服的"顾客"不要直视）
（如果没有手写规则：看起来是个普通顾客）

选项：
A) 正常打招呼："欢迎光临" → [分支：根据红衣人反应]
B) 低头假装整理柜台，不看他 → sanity-5, danger-10（如果他真是异常的话更安全）
C) 仔细观察他的行为 → awareness+10, 但danger+5
```

**事件3：储藏室的声音（23:15）**
```
你听到储藏室传来"咚咚"的声响，像是有什么东西从货架上掉下来。
（员工手册规则5：进去检查）
（手写规则5：绝对不要进去）

选项：
A) 推开储藏室的门 → [大分支：进去后的遭遇]
B) 站在门口喊一声"有人吗？" → sanity-5, danger+5, 触发回应事件
C) 假装没听到，回收银台 → danger-10, 但awareness-5
D) [隐藏选项，awareness>30] 用手机录像，把手机伸进门缝 → awareness+15, 获得关键线索
```

### 3.4 结局系统

| 结局 | 条件 | 描述 |
|---|---|---|
| **真相结局** | awareness>80, sanity>30, 完成真相拼图 | 理解了便利店的秘密，安全离开并留下警告 |
| **生存结局** | danger<60, sanity>20, 未触发死亡事件 | 活着熬到天亮，但不理解发生了什么 |
| **公司人结局** | trust>80, 完全遵守员工手册 | 公司"处理"了你的记忆，你继续上班 |
| **同事线结局** | trust<-80, 完全遵守手写规则 | 你加入了"知情者"，但付出了代价 |
| **疯狂结局** | sanity<=0 | 理智崩溃，分不清现实和幻觉 |
| **死亡结局** | danger>=100 或 触发致命事件 | 你没能活过这个夜晚 |
| **救赎结局** | kindness>70, awareness>60, 特定NPC存活 | 隐藏最优结局，拯救了被困的灵魂 |
| **轮回结局** | 二周目+特定选择 | Meta结局，发现你不是第一个"新员工" |

### 3.5 流程图可视化（底特律式）

每个阶段结束后显示：
- 当前阶段的选择分支树
- 你的路径高亮
- 未探索路径灰显+锁图标
- 关键分歧点标注
- 全球玩家选择统计百分比（联网时）

```typescript
interface FlowchartNode {
  eventId: string;
  label: string;
  choiceIndex?: number;        // 玩家选了第几个
  children: FlowchartNode[];
  unlocked: boolean;           // 是否已探索
  globalStats?: number[];      // 各选项全球选择比例
}
```

---

## 4. UI/界面设计

### 4.1 主界面布局

```
┌──────────────────────────────────────┐
│  [时间: 23:15]     [理智: ████░░ 72]│  ← 顶栏：时间 + 理智条（唯一可见变量）
├──────────────────────────────────────┤
│                                      │
│     ┌────────────────────────┐       │
│     │                        │       │
│     │    [场景插画/动图]      │       │  ← 中央：AI生成的场景图
│     │                        │       │
│     │                        │       │
│     └────────────────────────┘       │
│                                      │
│  储藏室传来"咚咚"的声响，像是有      │  ← 叙述文本区
│  什么东西从货架上掉下来。            │
│  你想起员工手册上说要进去检查，       │
│  但李姐的纸条上写着"绝对不要进去"。  │
│                                      │
├──────────────────────────────────────┤
│  ┌──────────────────────────────┐    │
│  │ A) 推开储藏室的门            │    │  ← 选项区
│  ├──────────────────────────────┤    │
│  │ B) 站在门口喊一声            │    │
│  ├──────────────────────────────┤    │
│  │ C) 假装没听到               │    │
│  └──────────────────────────────┘    │
│                                      │
│  [规则手册📋]  [已知信息📝]  [⚙️]   │  ← 底栏：快捷入口
└──────────────────────────────────────┘
```

### 4.2 视觉风格
- **色调**：暖黄便利店灯光 vs 窗外漆黑，随时间推移灯光变冷
- **场景图**：AI生成的写实风便利店场景（Flux/SDXL），每个关键事件1-2张
- **UI风格**：模拟便利店POS机/监控系统的界面感
- **字体**：正文用思源黑体，手写规则用手写体（如"站酷小薇体"）
- **动效**：文字逐字显示（打字机效果），选项淡入，场景图切换用交叉淡入

### 4.3 特殊UI元素
- **规则对照面板**：左右分栏显示两份规则，可随时查阅，矛盾条目用红色标注
- **信息收集面板**：记录已发现的线索和推理
- **监控画面**：部分事件以监控视角呈现（灰绿色滤镜+扫描线效果）
- **手机短信**：特定事件通过模拟手机短信界面触发

---

## 5. 技术架构

### 5.1 项目结构

```
convenience-store/                     # 项目名: rules-horror 或 convenience-store
├── src/
│   ├── main.ts                        # 入口，初始化游戏
│   ├── style.css                      # 全局样式
│   │
│   ├── engine/                        # 游戏引擎（全新设计）
│   │   ├── state.ts                   # GameState 定义 + 初始化
│   │   ├── reducer.ts                 # 状态转换：dispatch(action) → newState
│   │   ├── conditions.ts             # EventCondition 求值器
│   │   ├── variables.ts              # 隐藏变量计算 + 阈值检查
│   │   ├── timeline.ts               # 时间推进 + 阶段切换
│   │   ├── endings.ts                # 结局条件检查 + 触发
│   │   └── types.ts                   # 所有类型定义
│   │
│   ├── data/                          # 游戏数据（纯数据，不含逻辑）
│   │   ├── rules.ts                   # 两份规则文本
│   │   ├── events/                    # 按阶段分文件
│   │   │   ├── dusk.ts               # 22:00-00:00 事件
│   │   │   ├── midnight.ts           # 00:00-02:00 事件
│   │   │   ├── dawn-hell.ts          # 02:00-04:00 事件
│   │   │   └── dawn-choice.ts        # 04:00-06:00 事件
│   │   ├── endings.ts                 # 结局文本和条件
│   │   ├── characters.ts             # NPC定义
│   │   └── index.ts                   # 数据注册
│   │
│   ├── ui/                            # UI层
│   │   ├── renderer.ts               # 主渲染器：文本+图片+选项
│   │   ├── rules-panel.ts            # 规则对照面板
│   │   ├── info-panel.ts             # 信息收集面板
│   │   ├── flowchart.ts              # 阶段结束流程图
│   │   ├── hud.ts                    # 顶栏HUD（时间+理智条）
│   │   ├── effects.ts                # 视觉效果（打字机、淡入、闪烁）
│   │   ├── title-screen.ts           # 标题画面
│   │   └── strings.ts                # i18n文本
│   │
│   ├── audio/
│   │   └── sfx.ts                     # 复用text-escape的Howler.js封装
│   │
│   └── utils/
│       ├── storage.ts                 # 存档系统（复用text-escape）
│       └── analytics.ts              # 玩家选择统计（可选）
│
├── public/
│   ├── images/                        # AI生成的场景图
│   │   ├── store-exterior-night.webp
│   │   ├── store-interior-warm.webp
│   │   ├── store-interior-cold.webp
│   │   ├── storage-room-door.webp
│   │   ├── counter-view.webp
│   │   ├── red-customer.webp
│   │   └── ... (每个关键事件1-2张)
│   ├── audio/
│   │   ├── bgm/
│   │   │   ├── ambient-store.mp3      # 便利店日常BGM（冰柜嗡鸣+偶尔的门铃）
│   │   │   ├── tension-low.mp3        # 轻微紧张
│   │   │   ├── tension-high.mp3       # 高度紧张
│   │   │   ├── horror-reveal.mp3      # 恐怖揭示
│   │   │   └── dawn-peaceful.mp3      # 黎明
│   │   └── sfx/
│   │       ├── door-chime.mp3         # 门铃
│   │       ├── footsteps.mp3          # 脚步声
│   │       ├── storage-thud.mp3       # 储藏室撞击声
│   │       ├── phone-ring.mp3         # 电话铃
│   │       ├── text-type.mp3          # 打字音效
│   │       └── heartbeat.mp3          # 心跳（低理智时）
│   └── fonts/
│       └── handwriting.woff2          # 手写体字体
│
├── index.html
├── package.json
├── tsconfig.json
├── vite.config.ts
└── capacitor.config.ts               # 移动端配置
```

### 5.2 核心类型定义

```typescript
// src/engine/types.ts

/** 游戏阶段 */
type Phase = 'dusk' | 'midnight' | 'dawn_hell' | 'dawn_choice';

/** 游戏状态 */
interface GameState {
  version: 1;
  phase: Phase;
  currentEventId: string;
  variables: GameVariables;
  flags: Set<string>;              // 事件标记（已发生的事件/获得的信息）
  history: HistoryEntry[];         // 选择历史（用于流程图）
  hasHandwrittenRules: boolean;    // 是否获得了手写规则
  startTime: number;               // 游戏开始时间戳
  ending: EndingType | null;       // null = 进行中
  playthrough: number;             // 第几周目
}

interface GameVariables {
  sanity: number;
  trust: number;
  awareness: number;
  danger: number;
  kindness: number;
}

interface HistoryEntry {
  eventId: string;
  choiceIndex: number;
  timestamp: number;               // 游戏内时间
}

/** 游戏动作 */
type GameAction =
  | { type: 'choose'; eventId: string; choiceIndex: number }
  | { type: 'advance_time' }
  | { type: 'trigger_ending'; ending: EndingType }
  | { type: 'new_game'; playthrough?: number };

type EndingType = 'truth' | 'survive' | 'corporate' | 'insider' 
               | 'madness' | 'death' | 'redemption' | 'loop';
```

### 5.3 Reducer核心逻辑

```typescript
// src/engine/reducer.ts

function reduceGame(state: GameState, action: GameAction, events: EventMap): GameState {
  switch (action.type) {
    case 'choose': {
      const event = events[action.eventId];
      const choice = event.choices[action.choiceIndex];
      
      // 1. 应用变量效果
      const newVars = applyEffects(state.variables, choice.effects);
      
      // 2. 添加/移除标记
      const newFlags = new Set(state.flags);
      choice.addFlags.forEach(f => newFlags.add(f));
      choice.removeFlags?.forEach(f => newFlags.delete(f));
      
      // 3. 记录历史
      const newHistory = [...state.history, {
        eventId: action.eventId,
        choiceIndex: action.choiceIndex,
        timestamp: Date.now()
      }];
      
      // 4. 检查结局条件
      const ending = checkEndings(newVars, newFlags);
      
      // 5. 确定下一个事件
      const nextEventId = ending 
        ? `ending_${ending}` 
        : resolveNextEvent(choice.nextEvent, newVars, newFlags);
      
      // 6. 检查阶段推进
      const newPhase = checkPhaseAdvance(state.phase, newFlags);
      
      return {
        ...state,
        phase: newPhase,
        currentEventId: nextEventId,
        variables: clampVariables(newVars),
        flags: newFlags,
        history: newHistory,
        ending
      };
    }
    // ...
  }
}
```

### 5.4 从 text-escape 复用的模块

| 模块 | 文件 | 复用方式 |
|---|---|---|
| 音频系统 | `audio/sfx.ts` | 直接复用，换音频文件 |
| 存档系统 | `utils/storage.ts` | 改 key 名和数据结构 |
| i18n框架 | `ui/strings.ts` | 复用模式，换文本 |
| Vite配置 | `vite.config.ts` | 直接复用 |
| Capacitor配置 | `capacitor.config.ts` | 改 appId |
| 构建流程 | `package.json` scripts | 直接复用 |

### 5.5 新增需要开发的模块

| 模块 | 优先级 | 说明 |
|---|---|---|
| 叙事引擎 (reducer + conditions) | P0 | 核心玩法 |
| 事件数据 (4个阶段的所有事件) | P0 | 内容 |
| 文本渲染器 (打字机效果) | P0 | 体验 |
| 选项UI | P0 | 交互 |
| HUD (时间+理智) | P1 | 氛围 |
| 规则面板 | P1 | 核心机制辅助 |
| 流程图可视化 | P2 | 复玩驱动 |
| 信息收集面板 | P2 | 深度玩家 |
| 全球统计 | P3 | 需要后端 |

---

## 6. 内容量估算

### MVP（H5版，可发布到itch.io）

- **事件总数**：40-60个
- **选项总数**：120-180个
- **结局数**：4个（真相/生存/死亡/疯狂）
- **场景图**：15-20张（AI生成）
- **BGM**：3-4首
- **SFX**：10-15个
- **开发周期**：CDX实现引擎+基础UI约2-3天，内容填充+美术+音频约1周

### 完整版（Steam扩展）

- **事件总数**：100-150个
- **结局数**：8个（全部）
- **新增**：流程图、全球统计、成就系统、多周目meta内容
- **场景图**：40-50张
- **额外章节**：第二夜、第三夜（新规则+新NPC+剧情延续）

---

## 7. 美术资源 Prompt 参考（AI出图）

### 风格统一指令（Flux/SDXL前缀）
```
cinematic still, convenience store interior at night, japanese konbini style, 
warm fluorescent lighting, photorealistic, atmospheric horror, liminal space,
shot on 35mm film, shallow depth of field, --ar 16:9
```

### 关键场景列表
1. 便利店外观（夜晚，只有这家亮着灯）
2. 收银台视角（玩家主视角）
3. 货架通道（三排，第三排灯可以关）
4. 储藏室门（半开，里面黑暗）
5. 后门（通向小巷）
6. 红衣顾客（背影/侧影，不露脸）
7. 监控画面（4分割画面，某个有异常）
8. 凌晨3点的窗外（有什么东西贴在玻璃上）
9. 手写纸条特写
10. 黎明的便利店（暖光回归）

---

## 8. 音频设计

### BGM
| 轨道 | 用途 | 风格 |
|---|---|---|
| ambient-store | 默认背景 | 冰柜低频嗡鸣 + 远处车流 + 偶尔空调声 |
| tension-low | 异常事件 | 不和谐弦乐 + 低频drone |
| tension-high | 高危时刻 | 心跳节奏 + 失真音效 |
| dawn-peaceful | 安全结局 | 鸟鸣 + 晨光感钢琴 |

### 关键SFX
- 便利店门铃（正常 vs 异常版——音调略低/倒放）
- 冰柜突然停止运转（瞬间的绝对安静）
- 货架上东西掉落
- 储藏室"咚咚"声
- 手机震动
- 收银机打印小票
- 远处警笛

---

## 9. Implementation 步骤（CDX执行顺序）

### Phase 1：引擎骨架（Day 1）
1. 初始化项目（Vite + TypeScript，从text-escape复制配置）
2. 实现 `engine/types.ts` — 所有类型定义
3. 实现 `engine/state.ts` — 初始状态
4. 实现 `engine/conditions.ts` — 条件求值
5. 实现 `engine/variables.ts` — 变量操作
6. 实现 `engine/reducer.ts` — 核心状态机
7. 实现 `engine/endings.ts` — 结局检查

### Phase 2：基础UI（Day 1-2）
1. 实现 `ui/renderer.ts` — 文本+选项渲染
2. 实现 `ui/effects.ts` — 打字机效果
3. 实现 `ui/hud.ts` — 时间+理智条
4. 实现 `ui/title-screen.ts` — 标题画面
5. 复用音频系统和存档系统
6. 样式开发 `style.css`

### Phase 3：内容填充（Day 2-3）
1. 编写 `data/rules.ts` — 两份规则
2. 编写 `data/events/dusk.ts` — 黄昏阶段事件（~15个事件）
3. 编写 `data/events/midnight.ts` — 午夜阶段事件（~15个事件）
4. 编写 `data/events/dawn-hell.ts` — 凌晨阶段事件（~15个事件）
5. 编写 `data/events/dawn-choice.ts` — 黎明阶段事件（~10个事件）
6. 编写 `data/endings.ts` — 结局内容

### Phase 4：打磨（Day 3-4）
1. 实现 `ui/rules-panel.ts` — 规则面板
2. 实现 `ui/info-panel.ts` — 信息面板
3. AI生成场景图，放入 `public/images/`
4. 音频素材收集/生成，放入 `public/audio/`
5. 整体测试+平衡性调整

### Phase 5：发布
1. 构建优化
2. 部署到 itch.io
3. 社交媒体物料准备

---

## 10. 验证方式

1. **引擎测试**：手动测试每个事件的条件触发是否正确
2. **通关测试**：至少走通4条结局路线（真相/生存/死亡/疯狂）
3. **变量边界**：验证 sanity=0、danger=100 等极端值的处理
4. **存档测试**：中途退出→恢复→继续游戏
5. **移动端**：Chrome DevTools模拟手机分辨率
6. **性能**：确保场景图lazy load，首屏<2s

---

## 11. 关键文件路径

- 引擎核心：`src/engine/reducer.ts`
- 类型定义：`src/engine/types.ts`
- 事件数据：`src/data/events/*.ts`
- 主渲染器：`src/ui/renderer.ts`
- 参考项目：`D:\Code\text-escape\` （复用音频/存档/构建配置）
