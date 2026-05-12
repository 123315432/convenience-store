(function() {
	//#region src/minigame/mini-adapter.ts
	function resolveMiniGameApi() {
		const runtime = globalThis;
		const platformApi = runtime.wx ?? runtime.tt ?? runtime.qq ?? null;
		if (!platformApi) throw new Error("Missing mini-game platform API");
		return platformApi;
	}
	function resolveMiniGameStorage() {
		const runtime = globalThis;
		const candidates = [
			runtime.wx,
			runtime.tt,
			runtime.qq
		];
		for (const candidate of candidates) if (typeof candidate?.getStorageSync === "function" && typeof candidate.setStorageSync === "function" && typeof candidate.removeStorageSync === "function") return candidate;
		return null;
	}
	function createCanvasViewport(platformApi) {
		const canvas = platformApi.createCanvas();
		const ctx = canvas.getContext("2d");
		const systemInfo = platformApi.getSystemInfoSync ? platformApi.getSystemInfoSync() : {
			windowWidth: 390,
			windowHeight: 844,
			pixelRatio: 1
		};
		const width = systemInfo.windowWidth || 390;
		const height = systemInfo.windowHeight || 844;
		const dpr = systemInfo.pixelRatio || 1;
		canvas.width = Math.floor(width * dpr);
		canvas.height = Math.floor(height * dpr);
		canvas.style = canvas.style || {};
		canvas.style.width = `${width}px`;
		canvas.style.height = `${height}px`;
		ctx.scale(dpr, dpr);
		return {
			canvas,
			ctx,
			width,
			height,
			dpr
		};
	}
	function readViewportSize(platformApi, viewport) {
		const systemInfo = platformApi.getSystemInfoSync ? platformApi.getSystemInfoSync() : null;
		return {
			width: systemInfo?.windowWidth || viewport.width,
			height: systemInfo?.windowHeight || viewport.height
		};
	}
	function hitButton(buttons, x, y) {
		return buttons.find((button) => x >= button.x && x <= button.x + button.w && y >= button.y && y <= button.y + button.h);
	}
	function bindTouchButtons(platformApi, actions) {
		platformApi.onTouchStart((event) => {
			const touch = event.touches?.[0];
			if (!touch) return;
			actions.setActiveAction(hitButton(actions.currentButtons(), touch.clientX, touch.clientY)?.action ?? null);
			actions.redraw();
		});
		platformApi.onTouchEnd((event) => {
			const touch = event.changedTouches?.[0];
			if (!touch) return;
			const action = hitButton(actions.currentButtons(), touch.clientX, touch.clientY)?.action ?? null;
			const selected = actions.getActiveAction();
			actions.setActiveAction(null);
			if (selected && selected === action) actions.perform(selected);
			else actions.redraw();
		});
	}
	//#endregion
	//#region src/minigame/platform-runtime.ts
	function getRuntimeStorageItem(key) {
		try {
			const value = resolveMiniGameStorage()?.getStorageSync(key);
			if (typeof value === "string") return value;
			if (value === void 0 || value === null || value === "") return null;
			return String(value);
		} catch {
			return null;
		}
	}
	function setRuntimeStorageItem(key, value) {
		resolveMiniGameStorage()?.setStorageSync(key, value);
	}
	function removeRuntimeStorageItem(key) {
		try {
			resolveMiniGameStorage()?.removeStorageSync(key);
		} catch {}
	}
	//#endregion
	//#region src/utils/cross-scenario.ts
	var CROSS_SCENARIO_KEY = "convenience-store.cross-scenario.v1";
	function loadCrossScenario() {
		try {
			return JSON.parse(getRuntimeStorageItem(CROSS_SCENARIO_KEY) ?? "{}");
		} catch {
			return {};
		}
	}
	function getScenarioSummary(scenario) {
		return loadCrossScenario()[scenario];
	}
	//#endregion
	//#region src/engine/conditions.ts
	function compare(left, op, right) {
		switch (op) {
			case ">": return left > right;
			case "<": return left < right;
			case "==": return left === right;
			case ">=": return left >= right;
			case "<=": return left <= right;
			case "!=": return left !== right;
		}
	}
	function evaluateFlagCondition(flag, state) {
		if (typeof flag === "string") return state.flags.has(flag);
		if (!flag) return false;
		if (flag.has) return state.flags.has(flag.has);
		if (flag.notHas) return !state.flags.has(flag.notHas);
		return false;
	}
	function evaluateCondition(condition, state) {
		switch (condition.type) {
			case "and": return (condition.children ?? []).every((child) => evaluateCondition(child, state));
			case "or": return (condition.children ?? []).some((child) => evaluateCondition(child, state));
			case "not": return condition.condition ? !evaluateCondition(condition.condition, state) : true;
			case "var": return compare(state.variables[condition.variable ?? "sanity"], condition.op ?? "==", condition.value ?? 0);
			case "flag": return evaluateFlagCondition(condition.flag, state);
			case "phase": return state.phase === condition.phase;
			case "rule_annotation": return !!condition.ruleId && state.ruleAnnotations[state.scenario]?.[condition.ruleId] === condition.annotation;
			case "cross_scenario": {
				const summary = loadCrossScenario()[condition.crossScenario ?? "night1_store"];
				if (!summary) return false;
				if (condition.crossCheck === "ending") return summary.ending === condition.crossValue;
				if (condition.crossCheck === "flag") return summary.flags.includes(condition.crossValue);
				if (condition.crossCheck === "min_awareness") return summary.awareness >= condition.crossValue;
				return false;
			}
		}
	}
	function getVisibleChoices(choices, state) {
		return choices.filter((choice) => !choice.when || evaluateCondition(choice.when, state));
	}
	//#endregion
	//#region src/engine/endings.ts
	var REQUIRED_TRUTH_FRAGMENTS = 12;
	var ENDING_TYPES = [
		"truth",
		"survive",
		"corporate",
		"insider",
		"madness",
		"death",
		"redemption",
		"loop",
		"inherit",
		"expose",
		"escape"
	];
	function checkEndings(variables, flags) {
		if (variables.danger >= 100 || flags.has("fatal_event")) return "death";
		if (variables.sanity <= 0) return "madness";
		if (flags.has("loop_marker")) return "loop";
		if (variables.kindness > 70 && variables.awareness > 60 && flags.has("trapped_soul_saved")) return "redemption";
		if (variables.awareness > 80 && variables.sanity > 30 && variables.truthFragments >= REQUIRED_TRUTH_FRAGMENTS) return "truth";
		if (variables.trust > 80 && flags.has("shift_completed")) return "corporate";
		if (variables.trust < -80 && flags.has("shift_completed")) return "insider";
		if (flags.has("dawn_survived") && variables.danger < 60 && variables.sanity > 20) return "survive";
		return null;
	}
	function endingFromEventId(eventId) {
		if (!eventId.startsWith("ending_")) return null;
		const id = eventId.replace("ending_", "");
		if (!ENDING_TYPES.includes(id)) return null;
		return id;
	}
	//#endregion
	//#region src/engine/state.ts
	var START_EVENT_ID = "handoff";
	var DEFAULT_SCENARIO = "night1_store";
	var START_MINUTE = 1320;
	var INITIAL_VARIABLES = {
		sanity: 82,
		trust: 0,
		awareness: 0,
		danger: 8,
		kindness: 0,
		truthFragments: 0
	};
	function createInitialState(playthrough = 1, scenario = DEFAULT_SCENARIO, startEventId = START_EVENT_ID) {
		return {
			version: 1,
			scenario,
			phase: "dusk",
			currentEventId: startEventId,
			currentMinute: START_MINUTE,
			variables: { ...INITIAL_VARIABLES },
			flags: new Set(["shift_started"]),
			history: [],
			ruleAnnotations: {},
			hasHandwrittenRules: false,
			startTime: Date.now(),
			ending: null,
			playthrough,
			lastNarration: null
		};
	}
	//#endregion
	//#region src/engine/timeline.ts
	var PHASE_START_MINUTE = {
		dusk: 1320,
		midnight: 1440,
		dawn_hell: 1560,
		dawn_choice: 1680
	};
	var DAWN_END_MINUTE = 1800;
	function getPhaseForMinute(minute) {
		if (minute >= PHASE_START_MINUTE.dawn_choice) return "dawn_choice";
		if (minute >= PHASE_START_MINUTE.dawn_hell) return "dawn_hell";
		if (minute >= PHASE_START_MINUTE.midnight) return "midnight";
		return "dusk";
	}
	function advanceGameTime(currentMinute, minutes = 35) {
		return Math.min(DAWN_END_MINUTE, currentMinute + minutes);
	}
	//#endregion
	//#region src/engine/variables.ts
	var VARIABLE_LIMITS = {
		sanity: {
			min: 0,
			max: 100
		},
		trust: {
			min: -100,
			max: 100
		},
		awareness: {
			min: 0,
			max: 100
		},
		danger: {
			min: 0,
			max: 100
		},
		kindness: {
			min: 0,
			max: 100
		},
		truthFragments: {
			min: 0,
			max: 999
		}
	};
	function clampVariable(variable, value) {
		const limit = VARIABLE_LIMITS[variable];
		return Math.min(limit.max, Math.max(limit.min, Math.round(value)));
	}
	function clampVariables(variables) {
		return {
			sanity: clampVariable("sanity", variables.sanity),
			trust: clampVariable("trust", variables.trust),
			awareness: clampVariable("awareness", variables.awareness),
			danger: clampVariable("danger", variables.danger),
			kindness: clampVariable("kindness", variables.kindness),
			truthFragments: clampVariable("truthFragments", variables.truthFragments)
		};
	}
	function applyEffect(variables, effect) {
		const current = variables[effect.variable];
		const nextValue = effect.operation === "add" ? current + effect.value : effect.operation === "set" ? effect.value : current * effect.value;
		return clampVariables({
			...variables,
			[effect.variable]: nextValue
		});
	}
	function applyEffects(variables, effects) {
		return effects.reduce((next, effect) => applyEffect(next, effect), variables);
	}
	//#endregion
	//#region src/engine/reducer.ts
	function resolveNextEventId(eventId, fallbackEventId, events) {
		if (eventId.startsWith("ending_")) return eventId;
		if (events[eventId]) return eventId;
		return events[fallbackEventId]?.autoNext ?? fallbackEventId;
	}
	function reduceGame(state, action, scenario) {
		const events = scenario.events;
		switch (action.type) {
			case "new_game": return createInitialState(action.playthrough ?? 1, scenario.id, scenario.startEventId);
			case "advance_time": {
				const currentMinute = advanceGameTime(state.currentMinute, action.minutes);
				return {
					...state,
					currentMinute,
					phase: getPhaseForMinute(currentMinute)
				};
			}
			case "trigger_ending": return {
				...state,
				ending: action.ending,
				currentEventId: `ending_${action.ending}`
			};
			case "annotate_rule": {
				const scenarioAnnotations = { ...state.ruleAnnotations[state.scenario] ?? {} };
				const ruleAnnotations = { ...state.ruleAnnotations };
				if (scenarioAnnotations[action.ruleId] === action.annotation) delete scenarioAnnotations[action.ruleId];
				else scenarioAnnotations[action.ruleId] = action.annotation;
				if (Object.keys(scenarioAnnotations).length === 0) delete ruleAnnotations[state.scenario];
				else ruleAnnotations[state.scenario] = scenarioAnnotations;
				return {
					...state,
					ruleAnnotations
				};
			}
			case "choose": {
				const event = events[action.eventId];
				const choice = getVisibleChoices(event.choices, state)[action.choiceIndex];
				let variables = clampVariables(applyEffects(state.variables, choice.effects));
				const flags = new Set(state.flags);
				for (const flag of choice.addFlags) {
					if (flag === "truth_fragment") variables = {
						...variables,
						truthFragments: variables.truthFragments + 1
					};
					flags.add(flag);
				}
				variables = clampVariables(variables);
				for (const flag of choice.removeFlags ?? []) flags.delete(flag);
				const thresholdEnding = checkEndings(variables, flags);
				const directEnding = endingFromEventId(choice.nextEvent);
				const ending = thresholdEnding ?? directEnding;
				const currentEventId = ending ? `ending_${ending}` : resolveNextEventId(choice.nextEvent, action.eventId, events);
				const nextEvent = ending ? void 0 : events[currentEventId];
				const currentMinute = nextEvent?.timeMinute ?? advanceGameTime(state.currentMinute);
				const phase = nextEvent?.phase ?? getPhaseForMinute(currentMinute);
				return {
					...state,
					phase,
					currentEventId,
					currentMinute,
					variables,
					flags,
					history: [...state.history, {
						eventId: action.eventId,
						choiceIndex: action.choiceIndex,
						timestamp: state.currentMinute,
						narration: choice.narration
					}],
					hasHandwrittenRules: flags.has("handwritten_rules"),
					ending,
					lastNarration: choice.narration ?? null
				};
			}
		}
	}
	//#endregion
	//#region src/data/endings.ts
	var ENDINGS = {
		truth: {
			type: "truth",
			title: "真相结局",
			body: [
				"你把第三份规则贴在玻璃门内侧。后门、日期、红衣顾客、储藏室，四条矛盾不再互相撕扯，而是像四根钉子，把夜明珠便利店真正的形状钉在黎明里。它不是一家店，它是一套交班系统，用规则筛选、模仿、替换每一个在夜里独自工作的人。",
				"经理站在门外，第一次没有笑。他身后的晨光很薄，照不穿他的影子。你告诉他，员工手册不是保护条例，而是把活人交给公司的签收单；手写便签也不是答案，只是上一批幸存者留下的伤口。所有人都只知道一半，所以所有人都在害下一个人。",
				"卷帘门升起时，街上的第一辆车经过。你听见店里有无数张纸同时翻页，像有什么东西急着改写自己。可已经太迟了，第三份规则被贴在门口，任何后来的人只要读到它，就会知道该怀疑谁。",
				"你走进天光里，手机里多出一张没有拍过的照片：便利店门口贴着你的字，照片角落站着李姐。她没有笑，只是看着镜头，像终于确认这个夜晚被人完整记住。"
			]
		},
		survive: {
			type: "survive",
			title: "生存结局",
			body: [
				"你低着头走出夜明珠便利店，没有回头。门铃没有响，卷帘门没有落下，身后那些叫你名字的声音也没有追出来。清晨的空气带着灰尘和油烟味，普通得让你几乎站不稳。",
				"你活下来了。这个事实很轻，又很重。你没有弄清公司到底是什么，也没有救出柜台下那些手，更没有证明哪份规则真正可信。你只是把每一次想回头、想回答、想确认的冲动按了下去。",
				"回家路上，你发现工牌还挂在胸前，背面多了一行水渍一样的字：本夜无异常。你用指甲把它刮掉，刮到塑料发白，还是能看见淡淡的痕迹。",
				"几天后，便利店门口贴出新的招聘启事。你从街对面经过，看见一个年轻人站在门口看手机，像在确认上班时间。你停了很久，最后只敢发出一条匿名短信：夜班不要回头。"
			]
		},
		corporate: {
			type: "corporate",
			title: "公司人结局",
			body: [
				"经理准时来到店里，接过你的交班单。他读到“本夜无异常”时，眼角的笑意终于像活人一样自然了一点。热咖啡递到你手里，杯壁很暖，暖得足够盖过你指尖残留的冷。",
				"你升职很快。公司说你抗压能力强，流程意识好，适合带新人夜班培训。你学会把所有尖叫写成设备杂音，把所有脚印写成地面积水，把所有失踪写成人员流动。报表干净，门店稳定，区域经理很满意。",
				"有时你会在凌晨三点醒来，想起一个姓李的女人。但这个念头总是很快消失，像收银系统自动清除的错误缓存。你只记得自己曾经很害怕，却想不起害怕的对象。",
				"后来，你把一本崭新的员工手册交给新人，语气温和地提醒他：遇到矛盾内容，以公司版本为准。新人低头签收时，你看见他胸前工牌背面贴着一张湿透的小票。你没有提醒，因为流程里没有这一项。"
			]
		},
		insider: {
			type: "insider",
			title: "同事线结局",
			body: [
				"李姐把另一枚工牌别到你胸前。那枚工牌没有名字，只有一个磨损严重的夜班编号。你忽然明白，所谓同事不是一起上班的人，而是一起知道某些话不能完整说出口的人。",
				"从那天起，你开始在不同门店之间轮班。你会提前半小时到店，把员工手册翻到错误最重的那几页，再把手写便签藏进新人最可能发现、又不会立刻被店里学走的位置。你写得越来越短，也越来越狠。",
				"你见过新人活到天亮，也见过他们在三分钟的聊天里被红衣顾客带走。每一次失败后，纸条都会变得更厚一点，而你的名字会从自己的记忆里淡一点。李姐说这是代价，不是惩罚。",
				"某个雨夜，你在柜台下摸到一张陌生便签，上面是你很久以前写过的第一句话：两份规则都别全信。字迹已经不像你了，但你还是把它压平，补上第二句：也别全信我。"
			]
		},
		madness: {
			type: "madness",
			title: "疯狂结局",
			body: [
				"你回头了，或者只是多看了一眼倒影。那一瞬间，便利店的空间像被翻过来的纸盒，天花板挂在脚下，货架从墙里长出，所有监控画面同时对准你的眼睛。你终于看清每一个叫你的人都有同一张脸。",
				"天亮以后，警察在店门口找到你。你坐在收银台后面，反复给空气扫码，嘴里念着昨天的日期。没有人能让你松开那本员工手册，你把第五条规则用指甲抠得血迹斑斑，却始终说不清储藏室里有什么。",
				"医院的白灯让你安静了一阵。可每到凌晨一点，病房门锁都会在你耳边轻轻响一下。护士问你要不要喝水，你盯着她红色的值班服，努力假装没有看见。",
				"你没有死，也没有真正离开。你的世界被永远停在监控延迟的两秒里。两秒前你还活着，两秒后你已经回头，而现在的你只能一遍遍站在中间，等下一次门铃响起。"
			]
		},
		death: {
			type: "death",
			title: "死亡结局",
			body: [
				"你回应了名字，推开了不该推开的门，或在最后一步转身拿回那张便签。便利店安静得很快，快到像早就排练过无数次。收银机自动弹开，打印出一张零元小票，上面写着你的工号和交班时间。",
				"第二天早上，经理向警方解释你擅自离岗，监控设备恰好故障。店内没有血迹，没有打斗，没有任何异常。只有储藏室门口的地面比别处潮一点，像刚拖过。",
				"你的照片被贴进员工休息室那张旧合照里。位置在最后一排，脸被一角手写便签挡住。新来的夜班偶尔会问那是谁，经理会笑着说是以前的同事，已经调走了。",
				"午夜以后，柜台下多了一只手。它还记得推开门前最后一秒的温度，所以每当新人靠近储藏室，你都会拼命敲三下，再停一秒，再敲三下。可你发出的声音，在员工手册里只会被写成：听到异响，请立刻检查。"
			]
		},
		redemption: {
			type: "redemption",
			title: "救赎结局",
			body: [
				"你念出那些名字时，店里的灯一盏盏暗下去。不是停电，而是有什么东西终于不必再被照亮。零钱抽屉、冷柜玻璃、储藏室门缝和后门水迹里，许多模糊的人影慢慢站起来。",
				"李姐最后一个走到门口。她的手依旧很冷，却不再像从水底伸出来。她看着你，像有很多话要说，最后只说了一句：下次别接夜班。说完她笑了一下，那笑意很疲惫，也很真实。",
				"经理试图让你签字，交班单却被晨光烧出一个洞。库存表上的“夜班人员”一栏开始清空，那些被困在公司流程里的名字一个接一个消失。便利店第一次显得空旷，空得像终于能呼吸。",
				"你没有救出所有人，也没有毁掉这套系统。但这一夜之后，夜明珠便利店少了一批替它承受规则的人。离开前，你在门口贴下最后一张便签：如果你听见有人求救，先确认那是不是一个人，而不是一条规则。"
			]
		},
		loop: {
			type: "loop",
			title: "轮回结局",
			body: [
				"你输入昨天的日期，或者把昨天的密码留在门缝里。收银机显示登录成功的瞬间，卷帘门外的天色向后退去，清晨被揉成深夜，街上的车灯一盏盏倒回路口。",
				"你重新站在 22:00 的收银台后。经理递来员工手册，李姐发来第一条提醒，门口雨水还没有干。不同的是，你口袋里多了一枚冷硬的硬币，背面刻着你还没来得及做出的选择。",
				"这不是单纯的失败。你带回了一点东西：某个名字、某条规则的漏洞、某次死亡前的疼。便利店也知道这一点，所以它比上一夜更安静，更耐心，像在等你暴露自己记得多少。",
				"门铃响起，第一位顾客走进来。你看见手写便签压在柜台下，边角露出一行新字：如果这是第二次，别急着赢。先找出是谁把你送回来。"
			]
		}
	};
	//#endregion
	//#region src/data/events/dawn-choice.ts
	var dawnChoiceEvents = [
		{
			id: "pre_dawn_counter",
			phase: "dawn_choice",
			timeMinute: 1723,
			title: "黎明前的收银台",
			image: "images/store-interior-warm.webp",
			description: [
				"04:43，夜明珠便利店重新变得像一家普通便利店。冰柜嗡鸣、空调滴水、扫码器待机灯，一切都太正常。",
				"你把员工手册、手写便签、零元小票、旧工牌和那张合照摊在柜台上。每一样东西都沾着夜里的潮气。",
				"天快亮了。可你知道真正危险的不是黑夜，而是交班前那几分钟。只要签错一次，你就会成为下一份规则的一部分。"
			],
			choices: [
				{
					text: "把四条矛盾规则重新拼起来",
					when: {
						type: "or",
						children: [
							{
								type: "flag",
								flag: "truth_ready"
							},
							{
								type: "flag",
								flag: "final_pattern_solved"
							},
							{
								type: "var",
								variable: "awareness",
								op: ">=",
								value: 70
							}
						]
					},
					effects: [{
						variable: "awareness",
						operation: "add",
						value: 10
					}, {
						variable: "sanity",
						operation: "add",
						value: -3
					}],
					addFlags: ["truth_focus"],
					nextEvent: "assemble_truth",
					narration: "你把后门、日期、红衣顾客和储藏室写成四个箭头。它们指向的不是出口，而是替换员工的流程。"
				},
				{
					text: "把那些名字带到门口",
					when: {
						type: "or",
						children: [
							{
								type: "flag",
								flag: "redemption_ready"
							},
							{
								type: "flag",
								flag: "soul_release_ready"
							},
							{
								type: "var",
								variable: "kindness",
								op: ">=",
								value: 45
							}
						]
					},
					effects: [
						{
							variable: "kindness",
							operation: "add",
							value: 15
						},
						{
							variable: "awareness",
							operation: "add",
							value: 6
						},
						{
							variable: "sanity",
							operation: "add",
							value: -2
						}
					],
					addFlags: ["redemption_focus"],
					nextEvent: "redemption_pull",
					narration: "柜台下面传来很轻的脚步声。它们没有逼近你，而是在跟着你走向黎明。"
				},
				{
					text: "清理现场，准备向公司交班",
					when: {
						type: "or",
						children: [{
							type: "flag",
							flag: "corporate_ready"
						}, {
							type: "var",
							variable: "trust",
							op: ">=",
							value: 45
						}]
					},
					effects: [
						{
							variable: "trust",
							operation: "add",
							value: 18
						},
						{
							variable: "sanity",
							operation: "add",
							value: 4
						},
						{
							variable: "awareness",
							operation: "add",
							value: -6
						}
					],
					addFlags: ["company_handover_ready"],
					nextEvent: "company_handover_prep",
					narration: "你把异常都归进夜班记录的空白栏。这个解释很方便，也很干净，干净得像刚擦过的玻璃。"
				},
				{
					text: "给下一任夜班写更完整的便签",
					when: {
						type: "or",
						children: [{
							type: "flag",
							flag: "insider_ready"
						}, {
							type: "var",
							variable: "trust",
							op: "<=",
							value: -35
						}]
					},
					effects: [
						{
							variable: "trust",
							operation: "add",
							value: -18
						},
						{
							variable: "kindness",
							operation: "add",
							value: 8
						},
						{
							variable: "awareness",
							operation: "add",
							value: 5
						}
					],
					addFlags: ["insider_handover_ready"],
					nextEvent: "insider_note_prep",
					narration: "你写下第一句：两份规则都别全信。纸面自己洇出第二句：但一定要让新人活到能怀疑它们。"
				},
				{
					text: "什么都不带，只记住不要回头",
					effects: [{
						variable: "danger",
						operation: "add",
						value: -12
					}, {
						variable: "sanity",
						operation: "add",
						value: 5
					}],
					addFlags: ["survival_ready"],
					nextEvent: "last_exit",
					narration: "你把手放在玻璃门把手上。门外没有太阳，但已经有了天亮前那种灰白的光。"
				}
			]
		},
		{
			id: "assemble_truth",
			phase: "dawn_choice",
			timeMinute: 1730,
			title: "第三份规则",
			image: "images/handwritten-note.webp",
			description: [
				"你把两份规则并排摊开。员工手册的字规整、油墨新鲜，手写便签的字歪斜、像从疼痛里挤出来。",
				"后门一条要求锁死，一条要求一点到三点必须开。日期一条要求真实，一条要求说昨天。红衣顾客一条要求服务，一条要求无视。储藏室一条要求检查，一条要求绝不进去。",
				"它们不是简单的真与假。它们分别在喂给店里不同的答案，让它一点点学会怎样把活人接进交班表。"
			],
			choices: [
				{
					text: "写下第三份规则：别让它学会完整答案",
					effects: [
						{
							variable: "awareness",
							operation: "add",
							value: 25
						},
						{
							variable: "sanity",
							operation: "add",
							value: -4
						},
						{
							variable: "danger",
							operation: "add",
							value: -8
						}
					],
					addFlags: ["truth_final_key", "third_rule_written"],
					nextEvent: "final_signature",
					narration: "收银台上方的摄像头同时转向你。你第一次感觉它们不是在监视，而是在害怕你继续写下去。"
				},
				{
					text: "只相信员工手册，把便签收进抽屉",
					effects: [
						{
							variable: "trust",
							operation: "add",
							value: 25
						},
						{
							variable: "awareness",
							operation: "add",
							value: -12
						},
						{
							variable: "sanity",
							operation: "add",
							value: 3
						}
					],
					addFlags: ["company_handover_ready"],
					nextEvent: "company_handover_prep",
					narration: "便签被抽屉吞进去。几秒后，抽屉缝里传出一声很轻的叹息，像有人终于放弃提醒你。"
				},
				{
					text: "只相信手写便签，把手册撕掉",
					effects: [
						{
							variable: "trust",
							operation: "add",
							value: -25
						},
						{
							variable: "kindness",
							operation: "add",
							value: 8
						},
						{
							variable: "danger",
							operation: "add",
							value: -5
						}
					],
					addFlags: ["insider_handover_ready"],
					nextEvent: "insider_note_prep",
					narration: "手册纸页落进垃圾桶，却没有落到底。黑暗里有东西把碎纸一张张接住，像在保存证据。"
				},
				{
					text: "烧掉所有证据，只求别再想起这一夜",
					effects: [
						{
							variable: "sanity",
							operation: "add",
							value: -35
						},
						{
							variable: "awareness",
							operation: "add",
							value: -25
						},
						{
							variable: "danger",
							operation: "add",
							value: 12
						}
					],
					addFlags: ["evidence_burned_at_dawn"],
					nextEvent: "look_back_exit",
					narration: "火苗没有变亮，反而把柜台照得更暗。灰烬里浮出一排小字：你忘得越快，它学得越快。"
				}
			]
		},
		{
			id: "company_handover_prep",
			phase: "dawn_choice",
			timeMinute: 1735,
			title: "交班模板",
			image: "images/counter-view.webp",
			description: [
				"电脑自动打开交班模板。异常记录、设备故障、人员情况，每一栏都已经填好了“无”。",
				"经理的头像停在屏幕右上角，笑容标准得没有一丝疲惫。他发来一句话：照这个交，今天就结束了。",
				"你闻到热咖啡的味道。那味道从屏幕里飘出来，盖过了储藏室门缝里的潮湿和血腥。"
			],
			choices: [
				{
					text: "按模板清空所有异常记录",
					effects: [
						{
							variable: "trust",
							operation: "add",
							value: 35
						},
						{
							variable: "sanity",
							operation: "add",
							value: 5
						},
						{
							variable: "awareness",
							operation: "add",
							value: -15
						}
					],
					addFlags: ["company_final_key"],
					nextEvent: "final_signature",
					narration: "异常栏被清空的一刻，店里所有声音都温顺下来。温顺得像被训练过。"
				},
				{
					text: "把关键证据藏进备注栏最后一行",
					effects: [
						{
							variable: "awareness",
							operation: "add",
							value: 10
						},
						{
							variable: "trust",
							operation: "add",
							value: -12
						},
						{
							variable: "danger",
							operation: "add",
							value: 5
						}
					],
					addFlags: ["truth_focus"],
					nextEvent: "final_signature",
					narration: "备注栏闪了一下，把你的字吞进去。随后它又吐出一串编号，像在告诉你还有别人试过。"
				},
				{
					text: "复制模板，改成给下一任看的便签",
					effects: [
						{
							variable: "trust",
							operation: "add",
							value: -28
						},
						{
							variable: "kindness",
							operation: "add",
							value: 10
						},
						{
							variable: "awareness",
							operation: "add",
							value: 5
						}
					],
					addFlags: ["insider_handover_ready"],
					nextEvent: "insider_note_prep",
					narration: "公司模板的每个“无”后面，都被你补上一句“如果你看见了，就说明它在撒谎”。"
				}
			]
		},
		{
			id: "insider_note_prep",
			phase: "dawn_choice",
			timeMinute: 1740,
			title: "下一任的纸条",
			image: "images/handwritten-note.webp",
			description: [
				"你撕下一张收银小票，在背面写给下一任夜班。笔尖每划一下，柜台下就有人跟着呼吸一次。",
				"你终于理解李姐为什么没有把所有话写完。纸条越完整，店里越容易学会活人的恐惧。可纸条太残缺，下一个人又会死得太快。",
				"黎明把玻璃门照成一面浅灰色的镜子。镜子里有一个新员工正低头读你写下的第一行。"
			],
			choices: [
				{
					text: "写下足够救命、但不够被模仿的便签",
					effects: [
						{
							variable: "trust",
							operation: "add",
							value: -35
						},
						{
							variable: "kindness",
							operation: "add",
							value: 12
						},
						{
							variable: "awareness",
							operation: "add",
							value: 8
						}
					],
					addFlags: ["insider_final_key"],
					nextEvent: "final_signature",
					narration: "纸条最后一行没有写完。你把空白留给下一个活人，也留给自己还没放弃的部分。"
				},
				{
					text: "拨打排班表上自己的号码",
					effects: [{
						variable: "awareness",
						operation: "add",
						value: 10
					}, {
						variable: "sanity",
						operation: "add",
						value: -8
					}],
					addFlags: ["loop_phone_ready"],
					nextEvent: "loop_password",
					narration: "电话接通了。另一端的你声音沙哑，说出的第一句话是：别急着相信我。"
				},
				{
					text: "把便签交给柜台下的手",
					when: {
						type: "or",
						children: [
							{
								type: "flag",
								flag: "soul_release_clue"
							},
							{
								type: "flag",
								flag: "redemption_focus"
							},
							{
								type: "var",
								variable: "kindness",
								op: ">=",
								value: 50
							}
						]
					},
					effects: [
						{
							variable: "kindness",
							operation: "add",
							value: 18
						},
						{
							variable: "awareness",
							operation: "add",
							value: 8
						},
						{
							variable: "trust",
							operation: "add",
							value: -12
						}
					],
					addFlags: ["redemption_final_key"],
					nextEvent: "redemption_pull",
					narration: "一只冰冷的手接过纸条，指尖在“别回答名字”那一行停了很久。"
				},
				{
					text: "撕掉便签，低头离开",
					effects: [{
						variable: "danger",
						operation: "add",
						value: -8
					}, {
						variable: "sanity",
						operation: "add",
						value: 4
					}],
					addFlags: ["survival_ready"],
					nextEvent: "last_exit",
					narration: "碎纸落进垃圾桶，桶底传来翻纸声。你没有再看，只把手伸向玻璃门。"
				}
			]
		},
		{
			id: "redemption_pull",
			phase: "dawn_choice",
			timeMinute: 1745,
			title: "把名字带出来",
			image: "images/storage-door.webp",
			description: [
				"储藏室门缝、零钱抽屉、冷柜玻璃、后门脚印，所有被困在夜班里的东西都在变淡。天亮会让它们安静，也会让它们重新被压回规则里。",
				"李姐的声音从柜台下传来，很轻，很近：“不要为了救我把自己也签进去。”",
				"可你已经明白，救赎不是把门踹开，而是在交班之前证明这些名字不是公司的库存。"
			],
			choices: [
				{
					text: "念出那些人的名字，让他们离开库存表",
					effects: [
						{
							variable: "kindness",
							operation: "add",
							value: 28
						},
						{
							variable: "awareness",
							operation: "add",
							value: 18
						},
						{
							variable: "sanity",
							operation: "add",
							value: -5
						}
					],
					addFlags: ["redemption_final_key", "names_recalled_at_dawn"],
					nextEvent: "final_signature",
					narration: "每念出一个名字，货架上就少一枚湿手印。念到李姐时，收银机发出短促的错误提示。"
				},
				{
					text: "把自己的工号留给它们当路标",
					effects: [
						{
							variable: "kindness",
							operation: "set",
							value: 100
						},
						{
							variable: "awareness",
							operation: "add",
							value: 12
						},
						{
							variable: "trust",
							operation: "add",
							value: -15
						},
						{
							variable: "sanity",
							operation: "add",
							value: -8
						}
					],
					addFlags: ["redemption_final_key", "own_badge_offered"],
					nextEvent: "final_signature",
					narration: "你的工牌从胸口脱落。柜台下很多只手托住它，没有争抢，只像托住一盏快熄的灯。"
				},
				{
					text: "告诉李姐你只能把警告传下去",
					effects: [
						{
							variable: "trust",
							operation: "add",
							value: -22
						},
						{
							variable: "kindness",
							operation: "add",
							value: 8
						},
						{
							variable: "sanity",
							operation: "add",
							value: 3
						}
					],
					addFlags: ["insider_final_key"],
					nextEvent: "final_signature",
					narration: "李姐沉默很久，最后说：“那就写清楚一点。别让下一个人觉得自己孤单。”"
				},
				{
					text: "装作没有听见，直接走向门口",
					effects: [
						{
							variable: "danger",
							operation: "add",
							value: -10
						},
						{
							variable: "kindness",
							operation: "add",
							value: -8
						},
						{
							variable: "sanity",
							operation: "add",
							value: 4
						}
					],
					addFlags: ["survival_ready"],
					nextEvent: "last_exit",
					narration: "那些脚步声停在你身后，没有追上来。你宁愿相信那是原谅，而不是没有力气。"
				}
			]
		},
		{
			id: "loop_password",
			phase: "dawn_choice",
			timeMinute: 1750,
			title: "昨天的密码",
			image: "images/counter-view.webp",
			description: [
				"收银机弹出管理员登录框。账号已经填好，是你的工号。密码提示只有两个字：昨天。",
				"你忽然想起手写便签对日期的坚持。不是迷信，也不是口误。它在提醒你，便利店真正害怕的是今天被重新定义。",
				"屏幕倒影里，另一个你站在柜台后，嘴唇无声地重复着同一串数字。"
			],
			choices: [
				{
					text: "输入昨天的日期",
					effects: [{
						variable: "awareness",
						operation: "add",
						value: 12
					}, {
						variable: "sanity",
						operation: "add",
						value: -6
					}],
					addFlags: ["loop_marker"],
					nextEvent: "ending_loop",
					narration: "系统提示登录成功。卷帘门外的天色倒退回深夜，收银台上出现一杯还冒着热气的咖啡。"
				},
				{
					text: "删除账号，把密码提示改成“别回来”",
					effects: [
						{
							variable: "awareness",
							operation: "add",
							value: 8
						},
						{
							variable: "sanity",
							operation: "add",
							value: -4
						},
						{
							variable: "danger",
							operation: "add",
							value: -5
						}
					],
					addFlags: ["loop_refused"],
					nextEvent: "final_signature",
					narration: "屏幕里的你抬起头，像被这句话刺痛。登录框闪烁两次，终于黑了下去。"
				},
				{
					text: "把密码写进下一任便签的背面",
					effects: [
						{
							variable: "trust",
							operation: "add",
							value: -20
						},
						{
							variable: "awareness",
							operation: "add",
							value: 8
						},
						{
							variable: "kindness",
							operation: "add",
							value: 6
						}
					],
					addFlags: ["insider_final_key", "loop_password_hidden"],
					nextEvent: "final_signature",
					narration: "你没有写明用途，只在旁边画了一道门缝。有人会懂，也有人会因此更害怕。"
				}
			]
		},
		{
			id: "final_signature",
			phase: "dawn_choice",
			timeMinute: 1756,
			title: "最后一张交班单",
			image: "images/counter-view.webp",
			description: [
				"05:16，打印机吐出最后一张交班单。纸很薄，却像刚从冷水里捞出来，边缘不断往下滴水。",
				"签名栏上没有你的名字，只有一条空线。日期栏在今天和昨天之间来回闪烁，像等你亲手把时间钉死。",
				"经理站在门外，李姐站在门内，红衣顾客站在监控画面里。三边都在看你手里的笔。"
			],
			choices: [
				{
					text: "签下自己的名字，按今天交班",
					effects: [
						{
							variable: "trust",
							operation: "add",
							value: 18
						},
						{
							variable: "awareness",
							operation: "add",
							value: -8
						},
						{
							variable: "danger",
							operation: "add",
							value: 5
						}
					],
					addFlags: ["signed_shift_sheet"],
					nextEvent: "final_door",
					narration: "签名墨迹迅速干透。经理满意地点头，像终于拿到一份可以归档的证明。"
				},
				{
					text: "签下昨天的日期，不把夜晚交给今天",
					effects: [
						{
							variable: "awareness",
							operation: "add",
							value: 12
						},
						{
							variable: "kindness",
							operation: "add",
							value: 6
						},
						{
							variable: "danger",
							operation: "add",
							value: -6
						}
					],
					addFlags: ["yesterday_signature"],
					nextEvent: "final_door",
					narration: "日期栏停止闪烁。门外经理的笑容裂开一条细缝，里面没有牙齿，只有更多纸页。"
				},
				{
					text: "让李姐把自己的名字从交班单上划掉",
					when: {
						type: "or",
						children: [
							{
								type: "flag",
								flag: "redemption_final_key"
							},
							{
								type: "flag",
								flag: "names_recalled_at_dawn"
							},
							{
								type: "flag",
								flag: "own_badge_offered"
							}
						]
					},
					effects: [
						{
							variable: "kindness",
							operation: "add",
							value: 18
						},
						{
							variable: "awareness",
							operation: "add",
							value: 8
						},
						{
							variable: "sanity",
							operation: "add",
							value: -3
						}
					],
					addFlags: ["soul_release_seal"],
					nextEvent: "final_door",
					narration: "李姐的手穿过纸面，划掉了一个你看不清的名字。那一笔很慢，却像把整夜切开了一道口。"
				},
				{
					text: "拒绝签字，直接走向出口",
					effects: [
						{
							variable: "trust",
							operation: "add",
							value: -10
						},
						{
							variable: "danger",
							operation: "add",
							value: -6
						},
						{
							variable: "awareness",
							operation: "add",
							value: 4
						}
					],
					addFlags: ["refused_final_signature"],
					nextEvent: "look_back_exit",
					narration: "笔从你指间滚落。交班单在柜台上蜷起来，像一张失去猎物的舌头。"
				}
			]
		},
		{
			id: "look_back_exit",
			phase: "dawn_choice",
			timeMinute: 1758,
			title: "不要回头",
			image: "images/store-interior-warm.webp",
			description: [
				"05:18，玻璃门就在你面前。外面的街道湿漉漉的，路灯一盏接一盏熄灭。",
				"身后传来你自己的声音、李姐的声音、经理的声音，还有一个小孩在冷柜旁边抽泣。它们轮流叫你，像轮流试钥匙。",
				"你记得便签最后的空白。空白不是什么都没写，而是把最后一条规则留给还活着的人：不要回头。"
			],
			choices: [
				{
					text: "回头看清到底是谁在叫你",
					effects: [{
						variable: "sanity",
						operation: "set",
						value: 0
					}, {
						variable: "danger",
						operation: "add",
						value: 20
					}],
					addFlags: ["looked_back_at_dawn"],
					nextEvent: "ending_madness",
					narration: "你看见整间便利店挂在天花板上，所有人都站在地板的另一面，对你露出同一张脸。"
				},
				{
					text: "回答身后的声音：“我在这里”",
					effects: [{
						variable: "danger",
						operation: "set",
						value: 100
					}, {
						variable: "sanity",
						operation: "add",
						value: -25
					}],
					addFlags: ["fatal_event"],
					nextEvent: "ending_death",
					narration: "你刚说完，身后所有声音都安静了。接着，门外出现了另一个刚来上夜班的你。"
				},
				{
					text: "闭上眼，数三步，推门出去",
					effects: [{
						variable: "danger",
						operation: "set",
						value: 35
					}, {
						variable: "sanity",
						operation: "add",
						value: 8
					}],
					addFlags: ["dawn_survived"],
					nextEvent: "last_exit",
					narration: "第三步落下时，冷风从背后断开。你没有胜利，只是终于不再被店里的灯照着。"
				},
				{
					text: "把那枚硬币留在门缝里，再离开",
					when: {
						type: "or",
						children: [
							{
								type: "flag",
								flag: "loop_refused"
							},
							{
								type: "flag",
								flag: "loop_password_hidden"
							},
							{
								type: "flag",
								flag: "loop_phone_ready"
							}
						]
					},
					effects: [{
						variable: "awareness",
						operation: "add",
						value: 8
					}, {
						variable: "sanity",
						operation: "add",
						value: -4
					}],
					addFlags: ["loop_marker"],
					nextEvent: "ending_loop",
					narration: "硬币立在门缝里，没有倒下。你走出去时，听见它在身后轻轻转了一圈。"
				}
			]
		},
		{
			id: "final_door",
			phase: "dawn_choice",
			timeMinute: 1782,
			title: "卷帘门升起",
			image: "images/store-interior-warm.webp",
			description: [
				"05:42，卷帘门电机发出沉重的声音，像把整夜从地面上剥开。灰蓝色天光压进店里，所有影子同时缩到货架下面。",
				"门外站着经理，门内站着李姐，监控里站着红衣顾客。还有一个穿着你制服的人站在玻璃倒影里，等你把最后的身份交出去。",
				"你明白了：天亮不会自动救人。真正的出口，是你此刻愿意承认哪一部分是真的。"
			],
			choices: [
				{
					text: "公布第三份规则，把真相留在门口",
					when: {
						type: "or",
						children: [
							{
								type: "flag",
								flag: "truth_final_key"
							},
							{
								type: "flag",
								flag: "third_rule_written"
							},
							{
								type: "flag",
								flag: "final_pattern_solved"
							}
						]
					},
					effects: [
						{
							variable: "awareness",
							operation: "set",
							value: 100
						},
						{
							variable: "sanity",
							operation: "set",
							value: 55
						},
						{
							variable: "danger",
							operation: "add",
							value: -25
						}
					],
					addFlags: ["truth_puzzle_complete", "dawn_survived"],
					nextEvent: "ending_truth",
					narration: "你把四条矛盾规则贴在门口，让它们彼此作证。倒影里的店员退回黑暗里，它第一次不像你了。"
				},
				{
					text: "牵住李姐，把被困的人带进天光里",
					when: {
						type: "or",
						children: [
							{
								type: "flag",
								flag: "redemption_final_key"
							},
							{
								type: "flag",
								flag: "soul_release_seal"
							},
							{
								type: "flag",
								flag: "redemption_ready"
							}
						]
					},
					effects: [
						{
							variable: "kindness",
							operation: "set",
							value: 100
						},
						{
							variable: "awareness",
							operation: "set",
							value: 85
						},
						{
							variable: "sanity",
							operation: "set",
							value: 50
						},
						{
							variable: "danger",
							operation: "add",
							value: -20
						}
					],
					addFlags: ["trapped_soul_saved", "dawn_survived"],
					nextEvent: "ending_redemption",
					narration: "李姐的手很冷，但这一次她没有被柜台拽回去。许多脚步声越过你，轻得像终于不用再害怕。"
				},
				{
					text: "向经理交班，签下“本夜无异常”",
					when: {
						type: "or",
						children: [
							{
								type: "flag",
								flag: "company_final_key"
							},
							{
								type: "flag",
								flag: "company_handover_ready"
							},
							{
								type: "var",
								variable: "trust",
								op: ">=",
								value: 55
							}
						]
					},
					effects: [
						{
							variable: "trust",
							operation: "set",
							value: 100
						},
						{
							variable: "sanity",
							operation: "add",
							value: 8
						},
						{
							variable: "awareness",
							operation: "add",
							value: -25
						}
					],
					addFlags: ["shift_completed"],
					nextEvent: "ending_corporate",
					narration: "经理递给你一杯热咖啡。你喝下第一口时，昨晚的记忆开始变浅，浅得像从未属于你。"
				},
				{
					text: "把便签交给李姐，加入知情者的轮班表",
					when: {
						type: "or",
						children: [
							{
								type: "flag",
								flag: "insider_final_key"
							},
							{
								type: "flag",
								flag: "insider_handover_ready"
							},
							{
								type: "var",
								variable: "trust",
								op: "<=",
								value: -55
							}
						]
					},
					effects: [
						{
							variable: "trust",
							operation: "set",
							value: -100
						},
						{
							variable: "kindness",
							operation: "add",
							value: 12
						},
						{
							variable: "awareness",
							operation: "add",
							value: 8
						}
					],
					addFlags: ["shift_completed"],
					nextEvent: "ending_insider",
					narration: "李姐接过便签，没有问你代价。她只是把另一枚工牌别到你胸前，上面没有名字，只有夜班编号。"
				},
				{
					text: "低头穿过门缝，不签字，不回头",
					effects: [{
						variable: "danger",
						operation: "set",
						value: 35
					}, {
						variable: "sanity",
						operation: "add",
						value: 8
					}],
					addFlags: ["dawn_survived"],
					nextEvent: "last_exit",
					narration: "天亮了。你活着离开，但玻璃门倒影里的店员没有跟出来。"
				}
			]
		},
		{
			id: "last_exit",
			phase: "dawn_choice",
			timeMinute: 1795,
			title: "最后一步",
			image: "images/store-interior-warm.webp",
			description: [
				"05:55，离换班只剩五分钟。便利店亮得像白天，所有异常都被压进细节里：冷柜的雾、货架的影子、收银台下不肯松开的手。",
				"你没有足够的证据，也没有足够的勇气去救所有人。你只剩最后一步可以走。",
				"门铃没有响。它在等你先决定，自己到底还算不算这家店的员工。"
			],
			choices: [
				{
					text: "不看任何倒影，直接离开",
					effects: [{
						variable: "danger",
						operation: "set",
						value: 30
					}, {
						variable: "sanity",
						operation: "add",
						value: 10
					}],
					addFlags: ["dawn_survived"],
					nextEvent: "last_exit",
					narration: "门外空气带着清晨的尘土味。你第一次觉得普通街道也能锋利得让人想哭。"
				},
				{
					text: "看一眼玻璃里的自己",
					effects: [{
						variable: "sanity",
						operation: "set",
						value: 0
					}, {
						variable: "danger",
						operation: "add",
						value: 15
					}],
					addFlags: ["saw_self_at_exit"],
					nextEvent: "ending_madness",
					narration: "玻璃里没有你，只有一整排穿着制服的人。他们同时抬头，用你的声音问：今晚几点上班？"
				},
				{
					text: "回去拿柜台下的那张便签",
					effects: [{
						variable: "danger",
						operation: "set",
						value: 100
					}, {
						variable: "sanity",
						operation: "add",
						value: -20
					}],
					addFlags: ["fatal_event"],
					nextEvent: "ending_death",
					narration: "你转身的一刻，卷帘门轰然落下。门外的天光被切断，店里重新响起二十二点的门铃。"
				},
				{
					text: "把昨天的密码留在门把手上",
					when: {
						type: "or",
						children: [
							{
								type: "flag",
								flag: "loop_phone_ready"
							},
							{
								type: "flag",
								flag: "loop_password_hidden"
							},
							{
								type: "flag",
								flag: "loop_refused"
							}
						]
					},
					effects: [{
						variable: "awareness",
						operation: "add",
						value: 8
					}, {
						variable: "sanity",
						operation: "add",
						value: -4
					}],
					addFlags: ["loop_marker"],
					nextEvent: "ending_loop",
					narration: "你把数字写得很浅，浅到只有经历过这一夜的人才会停下来看。门把手在你掌心里冷得像另一个凌晨。"
				}
			]
		}
	];
	//#endregion
	//#region src/data/events/dawn-hell.ts
	var dawnHellEvents = [
		{
			id: "inventory_2am",
			phase: "dawn_hell",
			timeMinute: 1560,
			title: "凌晨两点盘点",
			image: "images/store-interior-warm.webp",
			description: [
				"02:00，店内所有灯同时亮到刺眼。货架上的商品标签开始自动翻页，像有无数只手在拨动它们。",
				"公司流程要求你盘点缺货。手写便签要求你待在收银台。",
				"第三排货架尽头的影子抬起头，像一个正在等待被点名的员工。"
			],
			choices: [
				{
					text: "走向货架，开始盘点",
					effects: [
						{
							variable: "trust",
							operation: "add",
							value: 12
						},
						{
							variable: "danger",
							operation: "add",
							value: 20
						},
						{
							variable: "sanity",
							operation: "add",
							value: -8
						}
					],
					addFlags: ["went_inventory", "counted_shelves"],
					nextEvent: "inventory_backcount",
					narration: "你数到第三排时，发现货架上的数量永远比你刚才数的多一个。"
				},
				{
					text: "留在收银台，关闭盘点提醒",
					effects: [
						{
							variable: "trust",
							operation: "add",
							value: -10
						},
						{
							variable: "danger",
							operation: "add",
							value: -8
						},
						{
							variable: "awareness",
							operation: "add",
							value: 8
						}
					],
					addFlags: ["stayed_counter_2am"],
					nextEvent: "inventory_backcount",
					narration: "提醒窗口自己最小化。屏幕倒影里，第三排货架上多了一个收银台。"
				},
				{
					text: "只用监控数货架，不离开柜台",
					when: {
						type: "or",
						children: [
							{
								type: "flag",
								flag: "observed_red_customer"
							},
							{
								type: "flag",
								flag: "old_man_clue"
							},
							{
								type: "flag",
								flag: "inventory_watched_from_counter"
							},
							{
								type: "flag",
								flag: "saw_hidden_inventory_button"
							}
						]
					},
					effects: [{
						variable: "awareness",
						operation: "add",
						value: 16
					}, {
						variable: "sanity",
						operation: "add",
						value: -4
					}],
					addFlags: ["monitored_inventory", "truth_fragment"],
					nextEvent: "inventory_backcount",
					narration: "监控里第三排不是货架，而是一条通向白天的走廊。走廊门口贴着你的员工照。"
				}
			]
		},
		{
			id: "inventory_backcount",
			phase: "dawn_hell",
			timeMinute: 1569,
			title: "盘点表回数你",
			image: "images/counter-view.webp",
			description: [
				"盘点表上的格子开始自己填数。饮料、泡面、香烟、员工，所有栏位都在往下滚动。",
				"最后一行停在“夜班人员”。输入框后面闪着光标，像一只没闭上的眼睛。",
				"你想起两点整系统问过的问题：店里到底有几个员工？"
			],
			choices: [
				{
					text: "输入员工数量：1",
					effects: [{
						variable: "trust",
						operation: "add",
						value: 10
					}, {
						variable: "danger",
						operation: "add",
						value: 8
					}],
					addFlags: ["backcount_one_employee"],
					nextEvent: "storage_second_knock",
					narration: "系统显示“通过”。第三排尽头的影子也像被你算进库存一样，轻轻点头。"
				},
				{
					text: "输入员工数量：0",
					effects: [
						{
							variable: "awareness",
							operation: "add",
							value: 12
						},
						{
							variable: "danger",
							operation: "add",
							value: -6
						},
						{
							variable: "sanity",
							operation: "add",
							value: -4
						}
					],
					addFlags: ["denied_employee_count_dawn", "truth_fragment"],
					nextEvent: "storage_second_knock",
					narration: "系统卡住了。屏幕里经理头像的笑容掉帧一样闪了一下。"
				},
				{
					text: "输入员工数量：过去所有夜班",
					when: {
						type: "or",
						children: [
							{
								type: "flag",
								flag: "badges_photographed"
							},
							{
								type: "flag",
								flag: "alley_message_saved"
							},
							{
								type: "flag",
								flag: "promised_alley_souls"
							}
						]
					},
					effects: [
						{
							variable: "awareness",
							operation: "add",
							value: 14
						},
						{
							variable: "kindness",
							operation: "add",
							value: 10
						},
						{
							variable: "sanity",
							operation: "add",
							value: -5
						}
					],
					addFlags: [
						"trapped_staff_acknowledged",
						"soul_release_clue",
						"truth_fragment"
					],
					nextEvent: "storage_second_knock",
					narration: "盘点界面沉默了很久，最后弹出一行小字：其中一名仍在求救。"
				}
			]
		},
		{
			id: "storage_second_knock",
			phase: "dawn_hell",
			timeMinute: 1578,
			title: "储藏室第二次敲门",
			image: "images/storage-door.webp",
			description: [
				"储藏室又响了。不是东西倒下，而是很清楚的敲门声：三下，停一秒，再三下。",
				"员工手册的第五条要求立刻进去检查。手写便签的第五条写得更重：绝对不要进去。",
				"这一次，门后有个女人压着哭腔说：“我知道你看见便签了。”"
			],
			soundEffect: "storage-thud",
			choices: [
				{
					text: "推门进去检查",
					effects: [
						{
							variable: "trust",
							operation: "add",
							value: 10
						},
						{
							variable: "danger",
							operation: "add",
							value: 28
						},
						{
							variable: "sanity",
							operation: "add",
							value: -10
						}
					],
					addFlags: ["opened_storage_second"],
					nextEvent: "third_row_light",
					narration: "你推开门。门后没有储藏室，只有一排排更衣柜，柜门里挂着湿透的员工制服。"
				},
				{
					text: "用封箱胶带重新封住门缝",
					effects: [{
						variable: "danger",
						operation: "add",
						value: -8
					}, {
						variable: "awareness",
						operation: "add",
						value: 6
					}],
					addFlags: ["storage_second_ignored"],
					nextEvent: "third_row_light",
					narration: "胶带贴上去后，门后有人用指甲沿着胶带慢慢划了一遍，像在确认你没有进去。"
				},
				{
					text: "隔着门说：“我不会把你交给今天”",
					when: {
						type: "or",
						children: [
							{
								type: "flag",
								flag: "questioned_date"
							},
							{
								type: "flag",
								flag: "told_yesterday"
							},
							{
								type: "flag",
								flag: "date_logged"
							}
						]
					},
					effects: [
						{
							variable: "awareness",
							operation: "add",
							value: 12
						},
						{
							variable: "kindness",
							operation: "add",
							value: 6
						},
						{
							variable: "danger",
							operation: "add",
							value: -5
						}
					],
					addFlags: [
						"storage_voice_refused",
						"soul_release_clue",
						"truth_fragment"
					],
					nextEvent: "third_row_light",
					narration: "门后的哭声停了。过了很久，她轻声回答：“那就别让它学会我的名字。”"
				}
			]
		},
		{
			id: "third_row_light",
			phase: "dawn_hell",
			timeMinute: 1620,
			title: "第三排灯",
			image: "images/store-interior-warm.webp",
			description: [
				"03:00，第三排货架的灯管发出细微的蜂鸣。其他区域暖黄，只有那一排冷得像医院走廊。",
				"公司手册要求所有灯常亮。手写便签要求三点关掉第三排货架的灯。",
				"你看见灯光里有一排背影，它们同时把手搭在货架上，像在等你给出答案。"
			],
			choices: [
				{
					text: "保持所有灯常亮",
					effects: [{
						variable: "trust",
						operation: "add",
						value: 14
					}, {
						variable: "danger",
						operation: "add",
						value: 18
					}],
					addFlags: ["lights_kept_on"],
					nextEvent: "li_phone",
					narration: "第三排尽头的影子开始变清晰。它也穿着你的制服。"
				},
				{
					text: "关掉第三排货架的灯",
					effects: [
						{
							variable: "trust",
							operation: "add",
							value: -15
						},
						{
							variable: "danger",
							operation: "add",
							value: -12
						},
						{
							variable: "sanity",
							operation: "add",
							value: -5
						}
					],
					addFlags: ["third_row_dark"],
					nextEvent: "li_phone",
					narration: "灯灭后，店里安静下来。黑暗里有东西轻轻叹了口气，像从名单上被划掉了一次。"
				},
				{
					text: "把零元小票贴在开关上，再关灯",
					when: {
						type: "or",
						children: [
							{
								type: "flag",
								flag: "receipt_read"
							},
							{
								type: "flag",
								flag: "coin_holding_backdoor"
							},
							{
								type: "flag",
								flag: "coin_door_test"
							}
						]
					},
					effects: [{
						variable: "awareness",
						operation: "add",
						value: 14
					}, {
						variable: "danger",
						operation: "add",
						value: -8
					}],
					addFlags: ["third_row_pattern", "truth_fragment"],
					nextEvent: "li_phone",
					narration: "小票被灯管烤得发黑，显出一行隐字：亮处给公司看，暗处给活人走。"
				}
			]
		},
		{
			id: "li_phone",
			phase: "dawn_hell",
			timeMinute: 1633,
			title: "李姐来电",
			image: "images/counter-view.webp",
			description: [
				"03:13，手机震动。来电显示是李姐。",
				"如果她之前的提醒是真的，三点前后的电话都不该接。可屏幕上跳出的短信只有一句：救我。",
				"收银台下面的便签微微翘起，好像也在听那阵铃声。"
			],
			soundEffect: "phone-ring",
			choices: [
				{
					text: "接起电话",
					effects: [{
						variable: "danger",
						operation: "add",
						value: 25
					}, {
						variable: "sanity",
						operation: "add",
						value: -12
					}],
					addFlags: ["answered_li_call"],
					nextEvent: "name_call",
					narration: "听筒里先是电流声，然后是你自己的声音：“别让她离开收银台。”"
				},
				{
					text: "挂断电话，把手机扣在桌上",
					effects: [{
						variable: "awareness",
						operation: "add",
						value: 8
					}, {
						variable: "danger",
						operation: "add",
						value: -5
					}],
					addFlags: ["ignored_li_call"],
					nextEvent: "name_call",
					narration: "手机还在桌面震动。屏幕朝下时，柜台玻璃里却映出一串未接来电。"
				},
				{
					text: "把旧工牌压在听筒上，只听不说话",
					when: {
						type: "or",
						children: [
							{
								type: "flag",
								flag: "li_badge_taken"
							},
							{
								type: "flag",
								flag: "li_trust"
							},
							{
								type: "flag",
								flag: "soul_release_clue"
							}
						]
					},
					effects: [{
						variable: "awareness",
						operation: "add",
						value: 12
					}, {
						variable: "kindness",
						operation: "add",
						value: 12
					}],
					addFlags: [
						"heard_real_li",
						"soul_release_clue",
						"truth_fragment"
					],
					nextEvent: "name_call",
					narration: "电话另一端传来很多人的呼吸声。真正的李姐只说了两个字：“替我。”"
				}
			]
		},
		{
			id: "name_call",
			phase: "dawn_hell",
			timeMinute: 1646,
			title: "有人叫你的名字",
			image: "images/store-interior-warm.webp",
			description: [
				"03:26，第三排、储藏室、后门和手机听筒同时传来你的名字。",
				"那声音很熟，像你白天接起电话时的第一句话。每叫一次，胸前工牌就轻轻震一下。",
				"便签背面浮出一行被汗水泡开的字：不要回答自己的名字。"
			],
			choices: [
				{
					text: "回应一声“我在”",
					effects: [{
						variable: "danger",
						operation: "set",
						value: 100
					}, {
						variable: "sanity",
						operation: "add",
						value: -25
					}],
					addFlags: ["fatal_event"],
					nextEvent: "ending_death",
					narration: "所有声音同时停下。你听见另一个你从第三排走向收银台。"
				},
				{
					text: "咬住舌尖，不回应任何声音",
					effects: [{
						variable: "sanity",
						operation: "add",
						value: -8
					}, {
						variable: "danger",
						operation: "add",
						value: -8
					}],
					addFlags: ["ignored_name_call"],
					nextEvent: "hands_under_counter",
					narration: "名字被反复叫到失真，最后变成收银机的按键声。"
				},
				{
					text: "把自己的名字写在小票背面，压到柜台下",
					when: {
						type: "var",
						variable: "awareness",
						op: ">=",
						value: 60
					},
					effects: [{
						variable: "awareness",
						operation: "add",
						value: 10
					}, {
						variable: "kindness",
						operation: "add",
						value: 8
					}],
					addFlags: ["name_bound_to_receipt", "truth_fragment"],
					nextEvent: "hands_under_counter",
					narration: "柜台下有人接过那张纸。你的名字没有消失，只是第一次没有被店里念出来。"
				}
			]
		},
		{
			id: "hands_under_counter",
			phase: "dawn_hell",
			timeMinute: 1655,
			title: "柜台下的手",
			image: "images/counter-view.webp",
			description: [
				"零钱抽屉自己弹开一厘米。里面没有纸币，只有几只从黑暗里伸出来的手。",
				"那些手很冷，指尖磨得发白，像在收银台底下撑了很多年。",
				"其中一只手心里写着李姐的姓。另一只手心里写着你的工号。"
			],
			choices: [
				{
					text: "立刻合上抽屉",
					effects: [{
						variable: "danger",
						operation: "add",
						value: 10
					}, {
						variable: "sanity",
						operation: "add",
						value: -6
					}],
					addFlags: ["counter_hands_seen"],
					nextEvent: "red_customer_truth",
					narration: "抽屉夹住了什么东西。你听见很轻的一声疼，但没有人责怪你。"
				},
				{
					text: "把李姐的旧工牌放到那只手里",
					when: {
						type: "or",
						children: [
							{
								type: "flag",
								flag: "li_badge_taken"
							},
							{
								type: "flag",
								flag: "old_man_helped"
							},
							{
								type: "flag",
								flag: "spoke_to_storage_soul"
							},
							{
								type: "flag",
								flag: "child_mentions_li"
							}
						]
					},
					effects: [
						{
							variable: "kindness",
							operation: "add",
							value: 18
						},
						{
							variable: "awareness",
							operation: "add",
							value: 8
						},
						{
							variable: "danger",
							operation: "add",
							value: -6
						}
					],
					addFlags: ["li_badge_returned", "soul_release_clue"],
					nextEvent: "red_customer_truth",
					narration: "那只手握住工牌，指节慢慢放松。抽屉深处传来一声几乎听不见的“谢谢”。"
				},
				{
					text: "把员工手册压进抽屉里",
					effects: [{
						variable: "trust",
						operation: "add",
						value: 12
					}, {
						variable: "danger",
						operation: "add",
						value: 8
					}],
					addFlags: ["company_sealed_drawer"],
					nextEvent: "red_customer_truth",
					narration: "手册被拖进黑暗。几秒后，它又被推回来，封面上多了一枚湿手印。"
				}
			]
		},
		{
			id: "red_customer_truth",
			phase: "dawn_hell",
			timeMinute: 1663,
			title: "红衣顾客的真相",
			image: "images/generated/store_red_customer_back.webp",
			description: [
				"红衣顾客又来了。这一次，他没有站在货架前，而是站在监控屏幕下面。",
				"手册说正常服务，便签说假装看不见。两条规则在你脑子里互相撕扯。",
				"他抬起脸。那张脸像被很多张照片叠在一起，有李姐，有老人，也有你。"
			],
			soundEffect: "door-chime",
			choices: [
				{
					text: "正常服务，问他需要什么",
					effects: [{
						variable: "trust",
						operation: "add",
						value: 12
					}, {
						variable: "danger",
						operation: "add",
						value: 16
					}],
					addFlags: ["served_red_at_3am"],
					nextEvent: "backdoor_three_oclock",
					narration: "红衣人笑了一下：“你又承认我了。”收银机自动打开，像在准备入账。"
				},
				{
					text: "低头补货，假装看不见他",
					effects: [{
						variable: "danger",
						operation: "add",
						value: -8
					}, {
						variable: "sanity",
						operation: "add",
						value: -4
					}],
					addFlags: ["denied_red_at_3am"],
					nextEvent: "backdoor_three_oclock",
					narration: "他站了很久。久到你的余光里，他终于变回一件挂在门口的红色雨衣。"
				},
				{
					text: "只看监控，问他“你还没学会什么？”",
					when: {
						type: "or",
						children: [
							{
								type: "flag",
								flag: "observed_red_customer"
							},
							{
								type: "flag",
								flag: "mirror_delay_proved"
							},
							{
								type: "flag",
								flag: "red_customer_pattern"
							}
						]
					},
					effects: [{
						variable: "awareness",
						operation: "add",
						value: 18
					}, {
						variable: "sanity",
						operation: "add",
						value: -5
					}],
					addFlags: ["red_truth_answer", "truth_fragment"],
					nextEvent: "backdoor_three_oclock",
					narration: "监控里的红衣人没有嘴，却在字幕栏里打出：我还不会拒绝一个活人替我留下。"
				}
			]
		},
		{
			id: "backdoor_three_oclock",
			phase: "dawn_hell",
			timeMinute: 1672,
			title: "三点后的后门",
			image: "images/back-door.webp",
			description: [
				"03:52，后门的安全灯由红变白。门外的巷子像一条退潮后的河，地面上全是湿脚印。",
				"手写便签只说一点到三点必须开门，没有说三点以后该怎么办。员工手册仍旧坚持：后门必须锁上。",
				"门缝外有人轻轻说：“最后一批还没进来。”"
			],
			choices: [
				{
					text: "立刻锁上后门",
					effects: [{
						variable: "trust",
						operation: "add",
						value: 12
					}, {
						variable: "danger",
						operation: "add",
						value: 10
					}],
					addFlags: ["backdoor_locked_at_three"],
					nextEvent: "manager_enters",
					narration: "锁舌扣住的一瞬间，门外有人把额头贴到铁皮上。那声音像一袋水掉在地上。"
				},
				{
					text: "继续开着，直到脚步声停下",
					effects: [
						{
							variable: "trust",
							operation: "add",
							value: -12
						},
						{
							variable: "kindness",
							operation: "add",
							value: 10
						},
						{
							variable: "danger",
							operation: "add",
							value: -8
						}
					],
					addFlags: ["backdoor_mercy", "soul_release_clue"],
					nextEvent: "manager_enters",
					narration: "一阵冷风贴着你的腿进店。你看不见人，只看见水渍脚印一枚枚绕开收银台。"
				},
				{
					text: "用小票卡住门缝，只留一条能出去的线",
					when: {
						type: "or",
						children: [
							{
								type: "flag",
								flag: "backdoor_ajar"
							},
							{
								type: "flag",
								flag: "coin_holding_backdoor"
							},
							{
								type: "flag",
								flag: "third_row_pattern"
							}
						]
					},
					effects: [{
						variable: "awareness",
						operation: "add",
						value: 14
					}, {
						variable: "danger",
						operation: "add",
						value: -10
					}],
					addFlags: ["backdoor_rule_resolved", "truth_fragment"],
					nextEvent: "manager_enters",
					narration: "小票在门缝里抖了一下。门既没有完全打开，也没有彻底关上，像规则终于露出空隙。"
				}
			]
		},
		{
			id: "manager_enters",
			phase: "dawn_choice",
			timeMinute: 1681,
			title: "经理提前进店",
			image: "images/store-interior-warm.webp",
			description: [
				"04:01 前，经理从正门走了进来。卷帘门没有升起，门铃也没有响。",
				"他穿着白天的制服，皮鞋很亮，脸上是培训视频里那种标准笑容。",
				"他说：“辛苦了。把今晚的异常交给公司，剩下的你不用记得。”"
			],
			choices: [
				{
					text: "按流程向经理汇报异常",
					effects: [{
						variable: "trust",
						operation: "add",
						value: 20
					}, {
						variable: "awareness",
						operation: "add",
						value: -8
					}],
					addFlags: ["manager_reported"],
					nextEvent: "old_employee_photo",
					narration: "经理听得很认真，却没有做记录。他的胸牌背面贴着一张空白小票。"
				},
				{
					text: "把四条矛盾规则摆到他面前",
					effects: [
						{
							variable: "awareness",
							operation: "add",
							value: 15
						},
						{
							variable: "danger",
							operation: "add",
							value: 8
						},
						{
							variable: "trust",
							operation: "add",
							value: -12
						}
					],
					addFlags: ["challenged_manager", "truth_fragment"],
					nextEvent: "old_employee_photo",
					narration: "经理的笑容停在脸上。停得太稳，像那不是表情，而是一张贴上去的纸。"
				},
				{
					text: "跟他去员工休息室签字",
					effects: [
						{
							variable: "trust",
							operation: "add",
							value: 10
						},
						{
							variable: "danger",
							operation: "add",
							value: 20
						},
						{
							variable: "sanity",
							operation: "add",
							value: -8
						}
					],
					addFlags: ["manager_led_back"],
					nextEvent: "old_employee_photo",
					narration: "休息室门缝里透出白光。你闻到消毒水味，还有被雨淋湿的纸箱味。"
				}
			]
		},
		{
			id: "old_employee_photo",
			phase: "dawn_choice",
			timeMinute: 1689,
			title: "旧员工合照",
			image: "images/counter-view.webp",
			description: [
				"员工休息室墙上挂着一张合照。照片里每个人都穿着夜明珠便利店制服，站位整齐。",
				"你看见李姐站在最后一排，脸被手写便签挡住。再往旁边看，有一个位置空着，胸牌却已经贴好。",
				"胸牌上是你的名字。照片底部印着日期：昨天。"
			],
			choices: [
				{
					text: "拍下合照作为证据",
					effects: [{
						variable: "awareness",
						operation: "add",
						value: 12
					}, {
						variable: "sanity",
						operation: "add",
						value: -4
					}],
					addFlags: ["old_photo_evidence", "truth_fragment"],
					nextEvent: "rules_rewrite",
					narration: "相册里照片保存失败，却多出一张明天的合照。你的脸在里面笑得很疲惫。"
				},
				{
					text: "把李姐的工牌贴回她的照片上",
					when: {
						type: "or",
						children: [
							{
								type: "flag",
								flag: "li_badge_taken"
							},
							{
								type: "flag",
								flag: "li_badge_returned"
							},
							{
								type: "flag",
								flag: "heard_real_li"
							}
						]
					},
					effects: [{
						variable: "kindness",
						operation: "add",
						value: 15
					}, {
						variable: "awareness",
						operation: "add",
						value: 6
					}],
					addFlags: ["li_photo_marked", "soul_release_clue"],
					nextEvent: "rules_rewrite",
					narration: "工牌贴上去后，照片里的李姐终于抬起头。她嘴型很慢地说：别签。"
				},
				{
					text: "把合照撕下来交给经理",
					effects: [{
						variable: "trust",
						operation: "add",
						value: 12
					}, {
						variable: "awareness",
						operation: "add",
						value: -5
					}],
					addFlags: ["evidence_shredded"],
					nextEvent: "rules_rewrite",
					narration: "经理接过照片，顺手把你的名字从空位下面撕掉，像这只是普通的人事调动。"
				}
			]
		},
		{
			id: "rules_rewrite",
			phase: "dawn_choice",
			timeMinute: 1698,
			title: "规则被改写",
			image: "images/handwritten-note.webp",
			description: [
				"柜台上的员工手册和手写便签同时翻页。字迹像活物一样蠕动，把原来的规则吞进去。",
				"手册把“锁上后门”印得更深。便签把“必须开门”写得更急。两张纸都在逼你站队。",
				"可你已经看到，真正可怕的不是哪一张纸说谎，而是它们都只说了对自己有利的一半。"
			],
			choices: [
				{
					text: "照抄员工手册的新版本",
					effects: [{
						variable: "trust",
						operation: "add",
						value: 18
					}, {
						variable: "danger",
						operation: "add",
						value: 5
					}],
					addFlags: ["final_manual_copy"],
					nextEvent: "trapped_soul",
					narration: "手册封面变得很暖，像有什么东西在纸后面满意地贴着你的手掌。"
				},
				{
					text: "照抄手写便签的新版本",
					effects: [
						{
							variable: "trust",
							operation: "add",
							value: -18
						},
						{
							variable: "kindness",
							operation: "add",
							value: 8
						},
						{
							variable: "awareness",
							operation: "add",
							value: 6
						}
					],
					addFlags: ["final_note_copy"],
					nextEvent: "trapped_soul",
					narration: "你写完最后一笔，便签边缘渗出血一样的水痕。它不是答案，它只是某个人活下来的方式。"
				},
				{
					text: "写下第三份规则：不要让它学会完整答案",
					effects: [{
						variable: "awareness",
						operation: "add",
						value: 18
					}, {
						variable: "sanity",
						operation: "add",
						value: -5
					}],
					addFlags: [
						"rules_rewritten_by_player",
						"truth_gate_open",
						"truth_fragment"
					],
					nextEvent: "trapped_soul",
					narration: "两份规则同时停住。店内所有摄像头转向你，像第一次发现你不是只会照做的员工。"
				}
			]
		},
		{
			id: "trapped_soul",
			phase: "dawn_choice",
			timeMinute: 1707,
			title: "被困的人",
			image: "images/store-interior-warm.webp",
			description: [
				"收银台后的玻璃一点点起雾。雾面里出现许多手掌印，最大的那枚停在李姐工牌旁边。",
				"一个女人的声音说：“我不是第一个，也不是最后一个。它让我们把规则留给下一个人，自己才有机会少受一点疼。”",
				"她没有求你立刻救她。她只问：“你能不能记住我不是规则的一部分？”"
			],
			choices: [
				{
					text: "移开视线，继续守住自己",
					effects: [{
						variable: "trust",
						operation: "add",
						value: 8
					}, {
						variable: "danger",
						operation: "add",
						value: 6
					}],
					addFlags: ["soul_ignored"],
					nextEvent: "truth_puzzle_gate",
					narration: "雾面上的手印慢慢淡下去。最后留下的那枚很小，像孩子的手。"
				},
				{
					text: "答应记住她的名字",
					effects: [
						{
							variable: "kindness",
							operation: "add",
							value: 20
						},
						{
							variable: "awareness",
							operation: "add",
							value: 10
						},
						{
							variable: "sanity",
							operation: "add",
							value: -5
						}
					],
					addFlags: ["soul_release_ready", "rescued_name_known"],
					nextEvent: "truth_puzzle_gate",
					narration: "雾面上显出一个名字，又立刻被水珠冲散。你没有看清，却牢牢记住了那种疼。"
				},
				{
					text: "问她公司到底拿走了什么",
					when: {
						type: "or",
						children: [{
							type: "flag",
							flag: "truth_gate_open"
						}, {
							type: "var",
							variable: "awareness",
							op: ">=",
							value: 70
						}]
					},
					effects: [
						{
							variable: "awareness",
							operation: "add",
							value: 18
						},
						{
							variable: "kindness",
							operation: "add",
							value: 12
						},
						{
							variable: "sanity",
							operation: "add",
							value: -6
						}
					],
					addFlags: [
						"soul_contract_seen",
						"truth_gate_open",
						"soul_release_ready",
						"truth_fragment"
					],
					nextEvent: "truth_puzzle_gate",
					narration: "她说：“不是命。是交班权。谁签下最后一张单，谁就要替公司证明这一夜正常。”"
				}
			]
		},
		{
			id: "truth_puzzle_gate",
			phase: "dawn_choice",
			timeMinute: 1716,
			title: "四条矛盾拼成门",
			image: "images/counter-view.webp",
			description: [
				"后门、日期、红衣顾客、储藏室。四条互相矛盾的规则被你写在小票背面。",
				"连起来以后，它们不像守则，更像一张把人留在夜里的流程图：承认、学习、替换、交班。",
				"你终于看见那扇门。它不在墙上，而在每一次你照着错误规则做出回答的瞬间。"
			],
			choices: [
				{
					text: "认定员工手册是真的",
					effects: [{
						variable: "trust",
						operation: "add",
						value: 15
					}, {
						variable: "awareness",
						operation: "add",
						value: -5
					}],
					addFlags: ["company_truth_denied"],
					nextEvent: "pre_dawn_transition",
					narration: "手册上的字恢复整齐。它从不需要你理解，只需要你签字。"
				},
				{
					text: "认定手写便签是真的",
					effects: [
						{
							variable: "trust",
							operation: "add",
							value: -15
						},
						{
							variable: "kindness",
							operation: "add",
							value: 10
						},
						{
							variable: "danger",
							operation: "add",
							value: -5
						}
					],
					addFlags: ["note_truth_accepted"],
					nextEvent: "pre_dawn_transition",
					narration: "便签安静下来。你知道它救过人，也害怕它已经学会了把恐惧传给下一个人。"
				},
				{
					text: "把四条矛盾合成第三份答案",
					effects: [{
						variable: "awareness",
						operation: "add",
						value: 20
					}, {
						variable: "sanity",
						operation: "add",
						value: -5
					}],
					addFlags: [
						"truth_gate_open",
						"final_pattern_solved",
						"truth_fragment"
					],
					nextEvent: "pre_dawn_transition",
					narration: "你写下：规则不是用来服从的，是用来判断谁正在说谎的。卷帘门外传来第一辆车经过的声音。"
				}
			]
		},
		{
			id: "pre_dawn_transition",
			phase: "dawn_choice",
			timeMinute: 1717,
			title: "黎明以前",
			image: "images/store-interior-warm.webp",
			description: [
				"04:37，店里恢复成一间普通便利店的样子。越普通，越像某种伪装。",
				"卷帘门外的黑色开始变薄。经理站在门口，李姐站在收银台倒影里，红衣顾客站在监控延迟的两秒之后。",
				"你把这一夜留下的东西收拢到手边，知道最后的选择已经不是“信哪份规则”。"
			],
			choices: [
				{
					text: "把证据和第三份规则留到黎明",
					when: {
						type: "or",
						children: [
							{
								type: "flag",
								flag: "truth_gate_open"
							},
							{
								type: "flag",
								flag: "final_pattern_solved"
							},
							{
								type: "var",
								variable: "awareness",
								op: ">=",
								value: 75
							}
						]
					},
					effects: [{
						variable: "awareness",
						operation: "add",
						value: 8
					}, {
						variable: "sanity",
						operation: "add",
						value: 2
					}],
					addFlags: ["truth_ready"],
					nextEvent: "pre_dawn_counter",
					narration: "小票、便签、照片和硬币叠在一起，重量比你想象中更沉。"
				},
				{
					text: "把那些名字带到门口",
					when: {
						type: "or",
						children: [
							{
								type: "flag",
								flag: "soul_release_ready"
							},
							{
								type: "flag",
								flag: "soul_release_clue"
							},
							{
								type: "var",
								variable: "kindness",
								op: ">=",
								value: 45
							}
						]
					},
					effects: [{
						variable: "kindness",
						operation: "add",
						value: 15
					}, {
						variable: "awareness",
						operation: "add",
						value: 5
					}],
					addFlags: ["redemption_ready"],
					nextEvent: "pre_dawn_counter",
					narration: "你听见柜台、储藏室、冷柜和后门同时传来很轻的脚步声。它们没有逼近你，而是在跟着你。"
				},
				{
					text: "清理现场，准备向公司交班",
					effects: [{
						variable: "trust",
						operation: "add",
						value: 25
					}, {
						variable: "sanity",
						operation: "add",
						value: 5
					}],
					addFlags: ["corporate_ready"],
					nextEvent: "pre_dawn_counter",
					narration: "你把异常都归进“夜班压力”。这个解释很方便，也很干净。"
				},
				{
					text: "给下一任写一张更完整的便签",
					effects: [{
						variable: "trust",
						operation: "add",
						value: -25
					}, {
						variable: "kindness",
						operation: "add",
						value: 5
					}],
					addFlags: ["insider_ready"],
					nextEvent: "pre_dawn_counter",
					narration: "你写下第一句：两份规则都别全信。写完后，纸面自己洇出第二行字。"
				},
				{
					text: "什么都不带，只记住不要回头",
					effects: [{
						variable: "danger",
						operation: "add",
						value: -10
					}, {
						variable: "sanity",
						operation: "add",
						value: 5
					}],
					addFlags: ["survival_ready"],
					nextEvent: "pre_dawn_counter",
					narration: "你把手放在玻璃门把手上。门外没有太阳，但已经有了天亮前的灰。"
				}
			]
		}
	];
	//#endregion
	//#region src/data/events/dusk.ts
	var duskEvents = [
		{
			id: "handoff",
			phase: "dusk",
			timeMinute: 1320,
			title: "交接班",
			image: "images/store-interior-warm.webp",
			description: [
				"白班的李姐收拾东西准备走。她把工牌摘下来，动作比正常交接慢了半拍。",
				"她犹豫了一下，从口袋里掏出一张折叠的纸条递给你：“这个……你看看就好。别让经理知道。”",
				"收银台下面压着崭新的《员工手册》，封面干净得像从来没有被人翻过。"
			],
			choices: [
				{
					text: "接过纸条，仔细阅读",
					effects: [
						{
							variable: "trust",
							operation: "add",
							value: -10
						},
						{
							variable: "awareness",
							operation: "add",
							value: 10
						},
						{
							variable: "kindness",
							operation: "add",
							value: 3
						}
					],
					addFlags: ["handwritten_rules", "read_note"],
					nextEvent: "employee_manual",
					narration: "纸条上的字很急，像是写字的人一直在回头看门。"
				},
				{
					text: "“不用了，我按公司手册来就行”",
					effects: [{
						variable: "trust",
						operation: "add",
						value: 15
					}, {
						variable: "awareness",
						operation: "add",
						value: -3
					}],
					addFlags: ["company_only"],
					nextEvent: "employee_manual",
					narration: "李姐没有坚持，只是把纸条重新塞回口袋，离开前看了后门一眼。"
				},
				{
					text: "“这是什么意思？能说清楚点吗？”",
					effects: [{
						variable: "awareness",
						operation: "add",
						value: 8
					}, {
						variable: "kindness",
						operation: "add",
						value: 8
					}],
					addFlags: ["asked_li_warning"],
					nextEvent: "li_warning",
					narration: "李姐的眼神变得很复杂，像是在判断你能不能承受答案。"
				}
			]
		},
		{
			id: "li_warning",
			phase: "dusk",
			timeMinute: 1328,
			title: "李姐的提醒",
			image: "images/store-interior-warm.webp",
			trigger: {
				type: "flag",
				flag: "asked_li_warning"
			},
			description: [
				"李姐把卷帘门拉下一半，压低声音：“两份规则都别全信。你只要记住，店里越像正常，越要小心。”",
				"她把纸条放到收银台下面：“如果三点前我给你打电话，别接。那不是我。”",
				"她说完这句，手机屏幕亮了一下。来电显示正是“李姐”。"
			],
			choices: [{
				text: "收下纸条，点头让她离开",
				effects: [{
					variable: "trust",
					operation: "add",
					value: -10
				}, {
					variable: "awareness",
					operation: "add",
					value: 12
				}],
				addFlags: ["handwritten_rules", "li_warning"],
				nextEvent: "employee_manual",
				narration: "她离开后，门铃没有响，玻璃门却自己晃了一下。"
			}, {
				text: "保证不会把她的话告诉经理",
				effects: [
					{
						variable: "trust",
						operation: "add",
						value: -15
					},
					{
						variable: "awareness",
						operation: "add",
						value: 10
					},
					{
						variable: "kindness",
						operation: "add",
						value: 10
					}
				],
				addFlags: ["handwritten_rules", "li_trust"],
				nextEvent: "employee_manual",
				narration: "李姐松了口气，却没有笑。她说：“活到天亮再谢我。”"
			}]
		},
		{
			id: "employee_manual",
			phase: "dusk",
			timeMinute: 1334,
			title: "两份规则",
			image: "images/store-interior-warm.webp",
			description: [
				"你翻开《员工手册》。第一页印着八条夜班规范，字距整齐，语气像任何一家连锁公司的培训文件。",
				"手写便签的纸面很旧，边缘有水渍。它也写了八条，至少有四条和手册正面冲突。",
				"后门、日期、红衣顾客、储藏室声音。它们不像补充说明，更像两个人在争夺你的命。"
			],
			choices: [
				{
					text: "把员工手册完整读一遍",
					effects: [{
						variable: "trust",
						operation: "add",
						value: 10
					}, {
						variable: "awareness",
						operation: "add",
						value: 2
					}],
					addFlags: ["manual_read"],
					nextEvent: "camera_check",
					narration: "手册最后一页写着：若员工产生幻觉，请继续完成当班工作。"
				},
				{
					text: "把便签夹进手册，逐条对照",
					when: {
						type: "flag",
						flag: "handwritten_rules"
					},
					effects: [{
						variable: "trust",
						operation: "add",
						value: -8
					}, {
						variable: "awareness",
						operation: "add",
						value: 12
					}],
					addFlags: ["rules_compared", "truth_fragment"],
					nextEvent: "camera_check",
					narration: "四条矛盾被你圈出来。圈到储藏室那一条时，笔尖突然断了。"
				},
				{
					text: "只记住手册，把纸条的事放到一边",
					effects: [{
						variable: "trust",
						operation: "add",
						value: 12
					}, {
						variable: "awareness",
						operation: "add",
						value: -4
					}],
					addFlags: ["manual_priority"],
					nextEvent: "camera_check",
					narration: "公司规则至少看起来可靠。你把这句话在心里重复了两遍。"
				}
			]
		},
		{
			id: "camera_check",
			phase: "dusk",
			timeMinute: 1342,
			title: "监控延迟",
			image: "images/generated/store_monitor_wall.webp",
			description: [
				"四块监控屏挂在收银台右上角，分别照着前门、货架、储藏室和后门。",
				"你挥了挥手，前门画面里的自己慢了两秒才抬手。储藏室画面则提前两秒出现了你的动作。",
				"手册没有提监控延迟。便签背面却被人划掉了一行字，只剩“不要相信提前发生的画面”。"
			],
			choices: [
				{
					text: "按巡店流程记录监控异常",
					effects: [{
						variable: "trust",
						operation: "add",
						value: 8
					}, {
						variable: "danger",
						operation: "add",
						value: 4
					}],
					addFlags: ["reported_camera_delay"],
					nextEvent: "red_customer",
					narration: "系统自动把你的记录归类为“员工适应期反应”。"
				},
				{
					text: "记下四个画面的时间差",
					effects: [{
						variable: "awareness",
						operation: "add",
						value: 10
					}, {
						variable: "sanity",
						operation: "add",
						value: -3
					}],
					addFlags: ["camera_delay_noted", "truth_fragment"],
					nextEvent: "red_customer",
					narration: "储藏室画面提前出现了你低头写字的样子。现实里的你还没有动笔。"
				},
				{
					text: "核对角标：储藏室画面不该显示 ARCH-000",
					effects: [{
						variable: "awareness",
						operation: "add",
						value: 9
					}, {
						variable: "sanity",
						operation: "add",
						value: -2
					}],
					addFlags: ["camera_arch_tag_found", "truth_fragment"],
					nextEvent: "red_customer",
					narration: "角标闪回 CAM 03 前，你看见储藏室门牌短暂变成一只档案抽屉。"
				},
				{
					text: "关掉储藏室那一路监控",
					effects: [{
						variable: "danger",
						operation: "add",
						value: -4
					}, {
						variable: "awareness",
						operation: "add",
						value: 4
					}],
					addFlags: ["storage_camera_off"],
					nextEvent: "red_customer",
					narration: "黑掉的屏幕里映出你的脸。那张脸比你先笑了一下。"
				}
			]
		},
		{
			id: "red_customer",
			phase: "dusk",
			timeMinute: 1350,
			title: "第一个顾客",
			image: "images/generated/store_red_customer_back.webp",
			description: [
				"门铃响了。一个穿红色卫衣的年轻人走进来，直奔饮料货架。",
				"员工手册说，遇到穿红色衣服的顾客，正常服务即可。手写便签却说，不要直视，假装看不见。",
				"他没有抬头，鞋底也没有发出声音。监控屏幕里，他的位置慢了一拍才出现。"
			],
			soundEffect: "door-chime",
			choices: [
				{
					text: "正常打招呼：“欢迎光临”",
					effects: [{
						variable: "trust",
						operation: "add",
						value: 8
					}, {
						variable: "danger",
						operation: "add",
						value: 12
					}],
					addFlags: ["greeted_red_customer", "red_customer_conflict_witnessed"],
					nextEvent: "red_receipt",
					narration: "红衣人停了一下，像是终于确认了你能看见他。"
				},
				{
					text: "低头整理柜台，假装没看见",
					effects: [
						{
							variable: "sanity",
							operation: "add",
							value: -5
						},
						{
							variable: "danger",
							operation: "add",
							value: -10
						},
						{
							variable: "awareness",
							operation: "add",
							value: 5
						}
					],
					addFlags: ["avoided_red_customer", "red_customer_conflict_witnessed"],
					nextEvent: "red_receipt",
					narration: "他在饮料柜前站了很久。冰柜灯闪烁时，你看到玻璃里没有他的倒影。"
				},
				{
					text: "只看监控，观察他的行为",
					effects: [{
						variable: "awareness",
						operation: "add",
						value: 15
					}, {
						variable: "danger",
						operation: "add",
						value: 6
					}],
					addFlags: [
						"observed_red_customer",
						"truth_fragment",
						"red_customer_conflict_witnessed"
					],
					nextEvent: "red_receipt",
					narration: "他拿起一瓶水，标签上的生产日期全是明天。"
				}
			]
		},
		{
			id: "red_receipt",
			phase: "dusk",
			timeMinute: 1364,
			title: "没有付款的收据",
			image: "images/generated/store_receipt_closeup.webp",
			description: ["红衣人离开后，冰柜门还在轻轻晃。收银机却打印出一张交易完成的小票。", "商品名是“昨日饮用水”，金额为零。付款人一栏写着：下一位夜班。"],
			choices: [
				{
					text: "扫描小票背面的条码",
					effects: [{
						variable: "awareness",
						operation: "add",
						value: 8
					}, {
						variable: "sanity",
						operation: "add",
						value: -3
					}],
					addFlags: ["red_receipt_scanned", "truth_fragment"],
					nextEvent: "storage_sound",
					narration: "屏幕弹出一段监控截图：红衣人站在你身后，而你正在看这张小票。"
				},
				{
					text: "把小票扔进垃圾桶",
					effects: [{
						variable: "trust",
						operation: "add",
						value: 8
					}, {
						variable: "awareness",
						operation: "add",
						value: -3
					}],
					addFlags: ["red_receipt_discarded"],
					nextEvent: "storage_sound",
					narration: "垃圾桶里传出纸张被反复揉开的声音。你没有低头看。"
				},
				{
					text: "追到门口喊住红衣人",
					effects: [
						{
							variable: "danger",
							operation: "add",
							value: 20
						},
						{
							variable: "sanity",
							operation: "add",
							value: -6
						},
						{
							variable: "awareness",
							operation: "add",
							value: 6
						}
					],
					addFlags: ["called_red_customer_back"],
					nextEvent: "storage_sound",
					narration: "街上没有人。玻璃门外的倒影却回头看了你。"
				}
			]
		},
		{
			id: "storage_sound",
			phase: "dusk",
			timeMinute: 1395,
			title: "储藏室的声音",
			image: "images/store-interior-warm.webp",
			description: [
				"储藏室传来“咚咚”的声响，像是有什么东西从货架上掉下来。",
				"员工手册要求你进去检查。李姐的纸条却写着：储藏室的声音，绝对不要进去。",
				"那声音很有节奏，像有人在门后用额头敲木板。"
			],
			soundEffect: "storage-thud",
			choices: [
				{
					text: "推开储藏室的门",
					effects: [
						{
							variable: "trust",
							operation: "add",
							value: 12
						},
						{
							variable: "sanity",
							operation: "add",
							value: -10
						},
						{
							variable: "danger",
							operation: "add",
							value: 30
						}
					],
					addFlags: ["opened_storage", "storage_conflict_witnessed"],
					nextEvent: "storage_aftershock",
					narration: "门后的黑暗贴着你的脸退开。货架没有倒，地上却多了一排湿脚印。"
				},
				{
					text: "站在门口喊一声“有人吗？”",
					effects: [
						{
							variable: "sanity",
							operation: "add",
							value: -5
						},
						{
							variable: "danger",
							operation: "add",
							value: 8
						},
						{
							variable: "awareness",
							operation: "add",
							value: 5
						}
					],
					addFlags: ["called_storage", "storage_conflict_witnessed"],
					nextEvent: "storage_aftershock",
					narration: "里面有人用你的声音回答：“在。”"
				},
				{
					text: "假装没听到，回收银台",
					effects: [{
						variable: "danger",
						operation: "add",
						value: -12
					}, {
						variable: "awareness",
						operation: "add",
						value: -2
					}],
					addFlags: ["ignored_storage", "storage_conflict_witnessed"],
					nextEvent: "storage_aftershock",
					narration: "响声停了。几秒后，收银台下面传来同样的“咚咚”声。"
				},
				{
					text: "按审计标记，把第5条当成危险源，只隔门记录三次敲击",
					when: {
						type: "rule_annotation",
						ruleId: 5,
						annotation: "dangerous"
					},
					effects: [
						{
							variable: "awareness",
							operation: "add",
							value: 10
						},
						{
							variable: "danger",
							operation: "add",
							value: -8
						},
						{
							variable: "sanity",
							operation: "add",
							value: -2
						}
					],
					addFlags: [
						"rule5_danger_audit_applied",
						"truth_fragment",
						"storage_conflict_witnessed"
					],
					nextEvent: "storage_aftershock",
					narration: "第三次敲击落下时，员工手册第5条的墨迹像被水泡开，露出下面一行旧字：不要回应。"
				},
				{
					text: "用手机录像，把镜头伸进门缝",
					when: {
						type: "or",
						children: [{
							type: "flag",
							flag: "observed_red_customer"
						}, {
							type: "var",
							variable: "awareness",
							op: ">=",
							value: 25
						}]
					},
					effects: [{
						variable: "awareness",
						operation: "add",
						value: 15
					}, {
						variable: "sanity",
						operation: "add",
						value: -5
					}],
					addFlags: [
						"recorded_storage",
						"truth_fragment",
						"storage_conflict_witnessed"
					],
					nextEvent: "storage_aftershock",
					narration: "画面里没有货架，只有一条亮着白灯的走廊，尽头站着穿红衣的人。"
				}
			]
		},
		{
			id: "storage_aftershock",
			phase: "dusk",
			timeMinute: 1402,
			title: "门后的回声",
			image: "images/store-interior-warm.webp",
			description: [
				"储藏室安静下来后，店里的空气像被拧紧。塑料袋、价签、零钱盒都停止了细小的响动。",
				"你闻到潮湿的水泥味。它不该出现在一间堆满纸箱和泡面箱的储藏室里。",
				"监控画面闪了一下，储藏室门口出现一行字幕：不要把里面的东西带到天亮。"
			],
			choices: [
				{
					text: "给储藏室门贴上封箱胶带",
					effects: [{
						variable: "danger",
						operation: "add",
						value: -5
					}, {
						variable: "awareness",
						operation: "add",
						value: 6
					}],
					addFlags: ["storage_sealed"],
					nextEvent: "rule_compare",
					narration: "胶带贴上去后，里面有人从另一侧慢慢描你的手指轮廓。"
				},
				{
					text: "把异常写进巡店记录",
					effects: [{
						variable: "trust",
						operation: "add",
						value: 10
					}, {
						variable: "danger",
						operation: "add",
						value: 5
					}],
					addFlags: ["storage_logged"],
					nextEvent: "rule_compare",
					narration: "系统自动补全了后半句：员工已确认无异常。"
				},
				{
					text: "对着门缝轻声说“我不会进去”",
					effects: [{
						variable: "kindness",
						operation: "add",
						value: 8
					}, {
						variable: "danger",
						operation: "add",
						value: -4
					}],
					addFlags: ["spoke_to_storage_soul"],
					nextEvent: "rule_compare",
					narration: "门后传来很轻的哭声。那不是求救，更像是终于有人听懂了。"
				}
			]
		},
		{
			id: "rule_compare",
			phase: "dusk",
			timeMinute: 1408,
			title: "规则互相咬住",
			image: "images/store-interior-warm.webp",
			description: [
				"你把手册和便签摊在柜台上。两份规则像两排牙齿，正好咬在同四个地方。",
				"后门：一个要求锁死，一个要求一点到三点打开。日期：一个要求真实，一个要求昨天。红衣顾客和储藏室也一样。",
				"如果有一份是假的，它为什么偏偏写对了另一份没提到的恐惧？"
			],
			choices: [
				{
					text: "圈出四条直接矛盾，寻找共同点",
					effects: [{
						variable: "awareness",
						operation: "add",
						value: 15
					}, {
						variable: "sanity",
						operation: "add",
						value: -4
					}],
					addFlags: ["contradictions_marked", "truth_fragment"],
					nextEvent: "manager_message",
					narration: "四个圆圈连起来像一扇门。门的位置，正好在收银台背后。"
				},
				{
					text: "决定今晚优先执行员工手册",
					effects: [{
						variable: "trust",
						operation: "add",
						value: 15
					}, {
						variable: "awareness",
						operation: "add",
						value: -5
					}],
					addFlags: ["manual_path_declared"],
					nextEvent: "manager_message",
					narration: "手册封面的公司标志微微发热，像有人在另一边按住它。"
				},
				{
					text: "决定今晚优先相信手写便签",
					when: {
						type: "flag",
						flag: "handwritten_rules"
					},
					effects: [{
						variable: "trust",
						operation: "add",
						value: -15
					}, {
						variable: "kindness",
						operation: "add",
						value: 5
					}],
					addFlags: ["note_path_declared"],
					nextEvent: "manager_message",
					narration: "便签边缘渗出淡淡的水痕，像它也在害怕你做出这个决定。"
				}
			]
		},
		{
			id: "manager_message",
			phase: "dusk",
			timeMinute: 1413,
			title: "经理的语音",
			image: "images/store-interior-warm.webp",
			description: ["工作群弹出经理的语音：“新来的，拍一张店内照片给我，确认你没有擅自离岗。”", "语音后面有一段很低的杂音。你把音量开大，听见杂音里有人重复：“别让他看见第三排。”"],
			soundEffect: "phone-ring",
			choices: [
				{
					text: "按要求拍照发给经理",
					effects: [{
						variable: "trust",
						operation: "add",
						value: 15
					}, {
						variable: "danger",
						operation: "add",
						value: 8
					}],
					addFlags: ["sent_store_photo"],
					nextEvent: "mirror_customer",
					narration: "照片发送成功。缩略图里，第三排货架前站满了背对镜头的人。"
				},
				{
					text: "只拍收银台，不拍货架",
					effects: [{
						variable: "awareness",
						operation: "add",
						value: 5
					}, {
						variable: "danger",
						operation: "add",
						value: -2
					}],
					addFlags: ["sent_counter_photo"],
					nextEvent: "mirror_customer",
					narration: "经理秒回：别耍小聪明。你抬头时，第三排灯闪了一下。"
				},
				{
					text: "不回复，反复听那段杂音",
					effects: [
						{
							variable: "trust",
							operation: "add",
							value: -10
						},
						{
							variable: "awareness",
							operation: "add",
							value: 10
						},
						{
							variable: "sanity",
							operation: "add",
							value: -4
						}
					],
					addFlags: ["manager_noise_heard", "truth_fragment"],
					nextEvent: "mirror_customer",
					narration: "杂音倒放后是一句完整的话：第三排不是货架，是名单。"
				}
			]
		},
		{
			id: "mirror_customer",
			phase: "dusk",
			timeMinute: 1418,
			title: "玻璃里的顾客",
			image: "images/store-interior-warm.webp",
			description: ["冰柜玻璃里出现一个顾客的倒影。他站在你身后，手里拿着一瓶红色包装的饮料。", "你转身，店里没有人。再看玻璃，倒影还在，而且他比刚才离你更近。"],
			choices: [
				{
					text: "转身对空气说“欢迎光临”",
					effects: [{
						variable: "trust",
						operation: "add",
						value: 5
					}, {
						variable: "danger",
						operation: "add",
						value: 10
					}],
					addFlags: ["greeted_mirror_customer"],
					nextEvent: "receipt_printed",
					narration: "倒影里的顾客露出牙齿。现实里的门铃这时才响。"
				},
				{
					text: "低头擦柜台，不看玻璃",
					effects: [{
						variable: "danger",
						operation: "add",
						value: -5
					}, {
						variable: "sanity",
						operation: "add",
						value: -4
					}],
					addFlags: ["ignored_mirror_customer"],
					nextEvent: "receipt_printed",
					narration: "玻璃上的倒影停在你肩后，像在学习你擦柜台的动作。"
				},
				{
					text: "用监控画面对照玻璃倒影",
					when: {
						type: "or",
						children: [{
							type: "flag",
							flag: "camera_delay_noted"
						}, {
							type: "var",
							variable: "awareness",
							op: ">=",
							value: 35
						}]
					},
					effects: [{
						variable: "awareness",
						operation: "add",
						value: 12
					}, {
						variable: "sanity",
						operation: "add",
						value: -3
					}],
					addFlags: ["mirror_delay_proved", "truth_fragment"],
					nextEvent: "receipt_printed",
					narration: "监控里倒影比现实慢两秒。玻璃里倒影比现实快两秒。你忽然明白，店里有三种时间。"
				}
			]
		},
		{
			id: "receipt_printed",
			phase: "dusk",
			timeMinute: 1422,
			title: "自动打印的小票",
			image: "images/generated/store_receipt_closeup.webp",
			description: [
				"收银机忽然启动，吐出一张没有商品的小票。",
				"抬头是“夜明珠便利店”，底部只有一句话：今晚第一条规则是假的。",
				"你不知道它说的是手册第一条，还是便签第一条。后门在店尾安静得像一只闭上的眼睛。"
			],
			choices: [
				{
					text: "把小票夹进员工手册",
					effects: [{
						variable: "awareness",
						operation: "add",
						value: 18
					}, {
						variable: "sanity",
						operation: "add",
						value: -5
					}],
					addFlags: ["receipt_read", "truth_fragment"],
					nextEvent: "freezer_whisper",
					narration: "你把小票压在手册第一页下面。纸面立刻洇出一个湿冷的指印。"
				},
				{
					text: "撕碎小票，继续按公司规则值班",
					effects: [
						{
							variable: "trust",
							operation: "add",
							value: 20
						},
						{
							variable: "awareness",
							operation: "add",
							value: -8
						},
						{
							variable: "danger",
							operation: "add",
							value: 5
						}
					],
					addFlags: ["shift_company_line"],
					nextEvent: "freezer_whisper",
					narration: "碎纸落进垃圾桶时，监控画面里所有货架同时暗了一格，又很快恢复正常。"
				},
				{
					text: "拿着小票追进储藏室",
					effects: [{
						variable: "danger",
						operation: "set",
						value: 100
					}, {
						variable: "sanity",
						operation: "add",
						value: -20
					}],
					addFlags: ["fatal_event"],
					nextEvent: "ending_death",
					narration: "你跨过门槛时，身后的便利店声音全部消失。"
				}
			]
		},
		{
			id: "freezer_whisper",
			phase: "dusk",
			timeMinute: 1428,
			title: "冰柜里的低语",
			image: "images/generated/store_freezer_whisper.webp",
			description: [
				"饮料冰柜发出一阵异常的制冷声，像有人在厚玻璃后面吸气。",
				"靠近时，你听见一个孩子的声音：“叔叔，别让他们把我盘进去。”",
				"冰柜里没有人，只有一排排矿泉水。每一瓶水的标签后面，都隐约贴着一张小小的员工照。"
			],
			choices: [
				{
					text: "对冰柜说“我听见了”",
					effects: [{
						variable: "kindness",
						operation: "add",
						value: 15
					}, {
						variable: "sanity",
						operation: "add",
						value: -4
					}],
					addFlags: ["heard_freezer_child"],
					nextEvent: "li_locker",
					narration: "冰柜内侧起了一层白雾，雾里慢慢写出一个姓：李。"
				},
				{
					text: "离开冰柜，维持货架正常",
					effects: [{
						variable: "trust",
						operation: "add",
						value: 5
					}, {
						variable: "awareness",
						operation: "add",
						value: -2
					}],
					addFlags: ["ignored_freezer_voice"],
					nextEvent: "li_locker",
					narration: "制冷声恢复平稳。几秒后，你在身后听见很轻的一声抽泣。"
				},
				{
					text: "问那个声音：“你叫什么？”",
					effects: [
						{
							variable: "awareness",
							operation: "add",
							value: 10
						},
						{
							variable: "kindness",
							operation: "add",
							value: 5
						},
						{
							variable: "sanity",
							operation: "add",
							value: -4
						}
					],
					addFlags: ["soul_name_clue", "truth_fragment"],
					nextEvent: "li_locker",
					narration: "回答不是从冰柜里传来，而是从你胸前临时工牌后面传来：“我也用过这个名字。”"
				}
			]
		},
		{
			id: "li_locker",
			phase: "dusk",
			timeMinute: 1433,
			title: "更衣柜",
			image: "images/store-interior-warm.webp",
			description: ["收银台后的更衣柜自己弹开一条缝。里面挂着一排旧工牌，塑料壳都发黄了。", "最新的一张写着李姐的名字，照片却被刮花。更旧的几张工牌上，职位一栏全写着：夜班交接人。"],
			choices: [
				{
					text: "取下李姐的旧工牌",
					effects: [
						{
							variable: "kindness",
							operation: "add",
							value: 10
						},
						{
							variable: "trust",
							operation: "add",
							value: -8
						},
						{
							variable: "awareness",
							operation: "add",
							value: 6
						}
					],
					addFlags: ["li_badge_taken"],
					nextEvent: "almost_midnight",
					narration: "工牌背面刻着一行很浅的字：别让我的名字留在店里。"
				},
				{
					text: "拍下所有旧工牌",
					effects: [{
						variable: "awareness",
						operation: "add",
						value: 12
					}, {
						variable: "sanity",
						operation: "add",
						value: -3
					}],
					addFlags: ["badges_photographed", "truth_fragment"],
					nextEvent: "almost_midnight",
					narration: "相册里多出一张你没有拍的照片：明天的你站在更衣柜前。"
				},
				{
					text: "关上柜门，继续值班",
					effects: [{
						variable: "trust",
						operation: "add",
						value: 8
					}, {
						variable: "sanity",
						operation: "add",
						value: 2
					}],
					addFlags: ["locker_closed"],
					nextEvent: "almost_midnight",
					narration: "柜门合上时，里面的工牌轻轻碰撞，像一群人同时点头。"
				}
			]
		},
		{
			id: "almost_midnight",
			phase: "dusk",
			timeMinute: 1439,
			title: "午夜前一分钟",
			image: "images/store-interior-warm.webp",
			description: [
				"23:59，便利店外的街灯一盏盏熄灭，只剩店内的暖光浮在玻璃里。",
				"电子钟跳秒的声音越来越清楚。每一下都像有人用指甲敲收银台。",
				"午夜之后，规则不再只是纸上的字。你能感觉到它们已经开始选择你。"
			],
			choices: [
				{
					text: "把手册、便签和小票都留在手边",
					effects: [{
						variable: "awareness",
						operation: "add",
						value: 5
					}, {
						variable: "kindness",
						operation: "add",
						value: 3
					}],
					addFlags: ["kept_all_rules"],
					nextEvent: "date_question",
					narration: "电子钟跳到 00:00 时，门铃再次响了。"
				},
				{
					text: "只把员工手册摆在柜台正中",
					effects: [{
						variable: "trust",
						operation: "add",
						value: 12
					}, {
						variable: "awareness",
						operation: "add",
						value: -3
					}],
					addFlags: ["manual_on_counter"],
					nextEvent: "date_question",
					narration: "手册封面在灯下反光，像一块刚擦干净的白色瓷砖。"
				},
				{
					text: "把手写便签压在键盘下面",
					when: {
						type: "flag",
						flag: "handwritten_rules"
					},
					effects: [{
						variable: "trust",
						operation: "add",
						value: -8
					}, {
						variable: "kindness",
						operation: "add",
						value: 5
					}],
					addFlags: ["note_under_keyboard"],
					nextEvent: "date_question",
					narration: "键盘缝隙里传来细微的呼吸声，像纸条终于躲进了安全的地方。"
				}
			]
		}
	];
	//#endregion
	//#region src/data/events/midnight.ts
	var midnightEvents = [
		{
			id: "date_question",
			phase: "midnight",
			timeMinute: 1446,
			title: "今天几号",
			image: "images/store-interior-cold.webp",
			description: [
				"午夜刚过，一个穿灰色雨衣的人站到收银台前。他没有买东西，只把一枚硬币放在扫码器上。",
				"他问：“今天几号？”声音很轻，却让电子钟的秒针停了一下。",
				"员工手册要求说真实日期。手写便签要求说昨天的日期。两份规则第一次把你推到同一句话前。"
			],
			choices: [
				{
					text: "告诉他真实日期",
					effects: [{
						variable: "trust",
						operation: "add",
						value: 10
					}, {
						variable: "danger",
						operation: "add",
						value: 3
					}],
					addFlags: ["told_real_date", "date_conflict_witnessed"],
					nextEvent: "midnight_log",
					narration: "雨衣人点点头，拿回硬币。硬币经过扫码器时，屏幕显示“明日已付款”。"
				},
				{
					text: "告诉他昨天的日期",
					effects: [
						{
							variable: "trust",
							operation: "add",
							value: -12
						},
						{
							variable: "awareness",
							operation: "add",
							value: 8
						},
						{
							variable: "danger",
							operation: "add",
							value: -4
						}
					],
					addFlags: ["told_yesterday", "date_conflict_witnessed"],
					nextEvent: "midnight_log",
					narration: "他像是终于放松下来，把硬币留在柜台上。硬币背面刻着你的工号。"
				},
				{
					text: "反问他为什么要问日期",
					effects: [{
						variable: "awareness",
						operation: "add",
						value: 12
					}, {
						variable: "sanity",
						operation: "add",
						value: -4
					}],
					addFlags: [
						"questioned_date",
						"truth_fragment",
						"date_conflict_witnessed"
					],
					nextEvent: "midnight_log",
					narration: "雨衣人抬头看了一眼电子钟：“因为这里每天都少一天。”"
				}
			]
		},
		{
			id: "midnight_log",
			phase: "midnight",
			timeMinute: 1453,
			title: "午夜日志",
			image: "images/store-interior-cold.webp",
			description: [
				"收银系统自动打开夜班日志。上一条记录的时间是今天 00:13，内容却写着你的名字。",
				"日志备注栏里有一句被删掉又恢复的字：回答日期的人，会被写进那一天。",
				"你伸手去碰鼠标时，屏幕里的光把你的指尖照得发白。"
			],
			choices: [
				{
					text: "按公司格式填写“无异常”",
					effects: [{
						variable: "trust",
						operation: "add",
						value: 8
					}, {
						variable: "awareness",
						operation: "add",
						value: -3
					}],
					addFlags: ["midnight_log_clean"],
					nextEvent: "rain_customer",
					narration: "系统自动把“无异常”复制了三遍，最后一遍后面多出一句：员工情绪稳定。"
				},
				{
					text: "把日期问题写进日志",
					effects: [{
						variable: "awareness",
						operation: "add",
						value: 10
					}, {
						variable: "trust",
						operation: "add",
						value: -5
					}],
					addFlags: ["date_logged", "truth_fragment"],
					nextEvent: "rain_customer",
					narration: "保存时，日志编号从 001 跳到 000。像这份记录本来不该存在。"
				},
				{
					text: "删除这条日志，不让系统留下痕迹",
					effects: [{
						variable: "danger",
						operation: "add",
						value: -3
					}, {
						variable: "sanity",
						operation: "add",
						value: -3
					}],
					addFlags: ["midnight_log_deleted"],
					nextEvent: "rain_customer",
					narration: "日志消失后，屏幕黑了一秒。黑屏里，你身后站着一个没有脸的店员。"
				}
			]
		},
		{
			id: "rain_customer",
			phase: "midnight",
			timeMinute: 1462,
			title: "没有雨声的雨衣",
			image: "images/store-interior-cold.webp",
			description: ["玻璃门外明明没有下雨，门口却出现一串湿脚印。一个雨衣顾客推门进来，袖口一直往地上滴水。", "他买了一把伞，问你能不能帮他把伞撑开。他的两只手都藏在袖子里，没有伸出来。"],
			soundEffect: "door-chime",
			choices: [
				{
					text: "正常收款，把伞递给他",
					effects: [{
						variable: "trust",
						operation: "add",
						value: 6
					}, {
						variable: "danger",
						operation: "add",
						value: 1
					}],
					addFlags: ["rain_customer_served"],
					nextEvent: "duplicate_coin",
					narration: "他没有接伞，伞却自己被收进雨衣里。地上的水迹拼成了一个“开”字。"
				},
				{
					text: "替他撑开伞，放到门口",
					effects: [
						{
							variable: "kindness",
							operation: "add",
							value: 8
						},
						{
							variable: "danger",
							operation: "add",
							value: -3
						},
						{
							variable: "sanity",
							operation: "add",
							value: -2
						}
					],
					addFlags: ["opened_umbrella_for_raincoat"],
					nextEvent: "duplicate_coin",
					narration: "伞面打开时，里面不是伞骨，而是一圈细小的手印。门外有人轻轻说了声谢谢。"
				},
				{
					text: "让他自己拿伞，观察袖口里的东西",
					effects: [{
						variable: "awareness",
						operation: "add",
						value: 10
					}, {
						variable: "danger",
						operation: "add",
						value: 2
					}],
					addFlags: ["raincoat_sleeve_seen", "truth_fragment"],
					nextEvent: "duplicate_coin",
					narration: "袖口里没有手，只有一枚和柜台上一模一样的硬币，在布料深处慢慢转动。"
				}
			]
		},
		{
			id: "duplicate_coin",
			phase: "midnight",
			timeMinute: 1475,
			title: "两枚硬币",
			image: "images/store-interior-cold.webp",
			description: ["柜台上的硬币没有被任何人碰过，却多出了一枚完全相同的。两枚硬币都刻着你的工号。", "扫码器对着它们不停亮红灯，屏幕提示：重复员工，需合并账目。"],
			choices: [
				{
					text: "把硬币收进备用金盒",
					effects: [{
						variable: "trust",
						operation: "add",
						value: 8
					}, {
						variable: "danger",
						operation: "add",
						value: 2
					}],
					addFlags: ["coin_in_register"],
					nextEvent: "back_door_hour",
					narration: "硬币落进钱盒时，里面所有零钱同时翻了个面，像许多只眼睛闭上。"
				},
				{
					text: "把一枚硬币压在手写便签上",
					when: {
						type: "flag",
						flag: "handwritten_rules"
					},
					effects: [{
						variable: "awareness",
						operation: "add",
						value: 8
					}, {
						variable: "trust",
						operation: "add",
						value: -4
					}],
					addFlags: ["coin_on_note", "truth_fragment"],
					nextEvent: "back_door_hour",
					narration: "硬币压住第一条规则时，纸面渗出潮气：后门，一点到三点，必须开。"
				},
				{
					text: "把两枚硬币分别放在前门和后门方向",
					effects: [{
						variable: "awareness",
						operation: "add",
						value: 6
					}, {
						variable: "danger",
						operation: "add",
						value: -4
					}],
					addFlags: ["coin_door_test"],
					nextEvent: "back_door_hour",
					narration: "指向后门的那枚硬币立刻结了一层霜，像那边连着一条很冷的路。"
				}
			]
		},
		{
			id: "back_door_hour",
			phase: "midnight",
			timeMinute: 1500,
			title: "一到三点的后门",
			image: "images/back-door-night.webp",
			description: [
				"01:00，后门传来锁舌轻轻弹动的声音。门外没有脚步，只有风从门缝里试探。",
				"公司手册说十点后必须锁死后门，任何情况下不要打开。手写便签却说，一点到三点之间后门必须保持打开。",
				"两份规则在同一扇门上互相撕扯，像谁都知道门后有东西必须进来，或者必须出去。"
			],
			choices: [
				{
					text: "检查门锁，确认后门锁死",
					effects: [{
						variable: "trust",
						operation: "add",
						value: 12
					}, {
						variable: "danger",
						operation: "add",
						value: 3
					}],
					addFlags: ["backdoor_locked", "back_door_conflict_witnessed"],
					nextEvent: "alley_thanks",
					narration: "锁舌完全扣住。门外很快响起指甲刮过铁皮的声音，持续了整整一分钟。"
				},
				{
					text: "把后门打开一条缝",
					effects: [
						{
							variable: "trust",
							operation: "add",
							value: -15
						},
						{
							variable: "danger",
							operation: "add",
							value: -6
						},
						{
							variable: "sanity",
							operation: "add",
							value: -3
						}
					],
					addFlags: ["backdoor_open", "back_door_conflict_witnessed"],
					nextEvent: "alley_thanks",
					narration: "冷风从门缝挤进来。巷子里有很多人同时吸了一口气，像被闷了很久。"
				},
				{
					text: "用拖把抵住门，只留能通风的缝",
					when: {
						type: "or",
						children: [
							{
								type: "flag",
								flag: "receipt_read"
							},
							{
								type: "flag",
								flag: "coin_door_test"
							},
							{
								type: "var",
								variable: "awareness",
								op: ">=",
								value: 35
							}
						]
					},
					effects: [{
						variable: "awareness",
						operation: "add",
						value: 10
					}, {
						variable: "danger",
						operation: "add",
						value: -8
					}],
					addFlags: [
						"backdoor_ajar",
						"truth_fragment",
						"back_door_conflict_witnessed"
					],
					nextEvent: "alley_thanks",
					narration: "门没有完全打开，也没有完全锁上。监控里的后门区域第一次没有雪花。"
				}
			]
		},
		{
			id: "alley_thanks",
			phase: "midnight",
			timeMinute: 1508,
			title: "巷子里的道谢",
			image: "images/back-door-night.webp",
			description: [
				"后门的监控画面恢复了几秒。巷子里站着几个模糊的人影，他们都穿着便利店旧制服。",
				"其中一个人影抬起头，嘴型很慢地说：“不是让东西进来，是让我们出去。”",
				"画面再次雪花化之前，你看见巷子尽头贴着一张排班表。最下面那行是你的名字。"
			],
			choices: [
				{
					text: "把这句话记在便签背面",
					effects: [{
						variable: "awareness",
						operation: "add",
						value: 8
					}, {
						variable: "kindness",
						operation: "add",
						value: 8
					}],
					addFlags: ["alley_message_saved", "truth_fragment"],
					nextEvent: "old_man_smoke",
					narration: "写完“让我们出去”时，笔迹自动补了一句：但不能让它跟出来。"
				},
				{
					text: "关掉后门监控，继续值班",
					effects: [{
						variable: "trust",
						operation: "add",
						value: 5
					}, {
						variable: "awareness",
						operation: "add",
						value: -2
					}],
					addFlags: ["alley_feed_closed"],
					nextEvent: "old_man_smoke",
					narration: "监控黑掉后，后门那边传来很轻的敲门声。它们没有再求你。"
				},
				{
					text: "对着后门说“我会记住”",
					effects: [{
						variable: "kindness",
						operation: "add",
						value: 10
					}, {
						variable: "sanity",
						operation: "add",
						value: -3
					}],
					addFlags: ["promised_alley_souls"],
					nextEvent: "old_man_smoke",
					narration: "门缝里的冷风短暂变暖。像有人把手掌贴在门外，隔着铁皮向你告别。"
				}
			]
		},
		{
			id: "old_man_smoke",
			phase: "midnight",
			timeMinute: 1518,
			title: "买烟的老人",
			image: "images/store-interior-cold.webp",
			description: [
				"一个老人推门进来，准确地停在收银台前三步的位置。他要一包最便宜的烟。",
				"员工手册说，不要和同一个顾客交谈超过三分钟。手写便签却说，有个老人会每晚来买烟，他说什么都要答应。",
				"老人抬起浑浊的眼睛：“先记账到明天。你答应我，我也答应你一件事。”"
			],
			soundEffect: "door-chime",
			choices: [
				{
					text: "答应他，把烟递过去",
					effects: [
						{
							variable: "kindness",
							operation: "add",
							value: 15
						},
						{
							variable: "trust",
							operation: "add",
							value: -10
						},
						{
							variable: "danger",
							operation: "add",
							value: -5
						}
					],
					addFlags: ["old_man_helped"],
					nextEvent: "smoke_register",
					narration: "老人没有拆烟，只把它放进胸前口袋：“两点别数第三排，第三排会数你。”"
				},
				{
					text: "拒绝赊账，让他按规定付款",
					effects: [{
						variable: "trust",
						operation: "add",
						value: 8
					}, {
						variable: "danger",
						operation: "add",
						value: 3
					}],
					addFlags: ["refused_old_man"],
					nextEvent: "smoke_register",
					narration: "老人慢慢收回手。门铃响了三次，但门没有开。"
				},
				{
					text: "问他能答应你什么事",
					effects: [
						{
							variable: "awareness",
							operation: "add",
							value: 12
						},
						{
							variable: "kindness",
							operation: "add",
							value: 5
						},
						{
							variable: "sanity",
							operation: "add",
							value: -4
						}
					],
					addFlags: ["old_man_clue", "truth_fragment"],
					nextEvent: "smoke_register",
					narration: "老人看向你身后的监控屏：“我能让里面那个你，晚一点出来。”"
				}
			]
		},
		{
			id: "smoke_register",
			phase: "midnight",
			timeMinute: 1529,
			title: "欠账的小票",
			image: "images/generated/store_receipt_closeup.webp",
			description: ["老人离开后，收银机打印出一张欠账小票。购买人写着“上一任夜班”，担保人写着“下一任夜班”。", "小票最下方有一行手写字：烟不是给他抽的，是给货架尽头的东西闻的。"],
			choices: [
				{
					text: "把欠账小票录入系统",
					effects: [{
						variable: "trust",
						operation: "add",
						value: 10
					}, {
						variable: "danger",
						operation: "add",
						value: 1
					}],
					addFlags: ["smoke_debt_registered"],
					nextEvent: "child_at_glass",
					narration: "系统通过了欠账申请，审批人一栏显示：夜明珠便利店。"
				},
				{
					text: "把小票和硬币放在一起",
					effects: [{
						variable: "awareness",
						operation: "add",
						value: 8
					}, {
						variable: "kindness",
						operation: "add",
						value: 8
					}],
					addFlags: ["smoke_receipt_kept", "truth_fragment"],
					nextEvent: "child_at_glass",
					narration: "硬币压住小票时，你听见货架深处传来一声满足的叹息。"
				},
				{
					text: "撕掉小票，拒绝这笔账",
					effects: [{
						variable: "trust",
						operation: "add",
						value: 8
					}, {
						variable: "danger",
						operation: "add",
						value: 8
					}],
					addFlags: ["smoke_receipt_torn"],
					nextEvent: "child_at_glass",
					narration: "碎纸片落地时没有散开，而是拼成一个爬行的人形。"
				}
			]
		},
		{
			id: "child_at_glass",
			phase: "midnight",
			timeMinute: 1538,
			title: "玻璃外的孩子",
			image: "images/store-exterior-night.webp",
			description: ["前门玻璃外蹲着一个孩子。他用手指在雾气上画圈，圈里写着“别让姐姐替我”。", "门铃没有响，自动门也没有开。孩子的脚下没有影子，只有一张贴在地面的旧员工照。"],
			choices: [
				{
					text: "按流程报警，不打开门",
					effects: [{
						variable: "trust",
						operation: "add",
						value: 5
					}, {
						variable: "danger",
						operation: "add",
						value: 2
					}],
					addFlags: ["child_reported"],
					nextEvent: "rule_seven_timer",
					narration: "报警电话一直无人接听，听筒里只有便利店门铃的回声。"
				},
				{
					text: "隔着玻璃问他“姐姐是谁”",
					effects: [
						{
							variable: "kindness",
							operation: "add",
							value: 12
						},
						{
							variable: "awareness",
							operation: "add",
							value: 8
						},
						{
							variable: "sanity",
							operation: "add",
							value: -3
						}
					],
					addFlags: ["child_mentions_li", "truth_fragment"],
					nextEvent: "rule_seven_timer",
					narration: "孩子没有说话，只把手掌贴在玻璃上。掌心里慢慢浮出李姐的名字。"
				},
				{
					text: "拉下百叶帘，不再看外面",
					effects: [{
						variable: "danger",
						operation: "add",
						value: -2
					}, {
						variable: "awareness",
						operation: "add",
						value: -2
					}],
					addFlags: ["child_ignored"],
					nextEvent: "rule_seven_timer",
					narration: "百叶帘落下后，玻璃另一侧的手指还在继续写字，声音像指甲划过骨头。"
				}
			]
		},
		{
			id: "rule_seven_timer",
			phase: "midnight",
			timeMinute: 1543,
			title: "三分钟计时",
			image: "images/store-interior-cold.webp",
			description: ["收银台上的倒计时器突然亮起，显示 02:57、02:56、02:55。", "员工手册第七条浮现在脑子里：不要和同一个顾客交谈超过三分钟。你忽然意识到，从老人进门到现在，店里好像一直有同一个人在听你说话。"],
			soundEffect: "heartbeat",
			choices: [
				{
					text: "立刻停止说话，盯着倒计时归零",
					effects: [{
						variable: "trust",
						operation: "add",
						value: 8
					}, {
						variable: "danger",
						operation: "add",
						value: -2
					}],
					addFlags: ["three_minute_rule_obeyed"],
					nextEvent: "manager_video",
					narration: "倒计时归零时，店内广播响了一下，却没有播出任何内容。"
				},
				{
					text: "继续问玻璃外的孩子",
					when: {
						type: "flag",
						flag: "child_mentions_li"
					},
					effects: [
						{
							variable: "kindness",
							operation: "add",
							value: 10
						},
						{
							variable: "danger",
							operation: "add",
							value: 6
						},
						{
							variable: "sanity",
							operation: "add",
							value: -5
						}
					],
					addFlags: ["three_minute_rule_broken"],
					nextEvent: "manager_video",
					narration: "孩子终于开口：“她不是我姐姐，她是替我留下的人。”倒计时停在 -00:01。"
				},
				{
					text: "把计时器扣在员工手册上",
					effects: [{
						variable: "awareness",
						operation: "add",
						value: 8
					}, {
						variable: "danger",
						operation: "add",
						value: -3
					}],
					addFlags: ["timer_on_manual", "truth_fragment"],
					nextEvent: "manager_video",
					narration: "计时器的背面渗出一行字：规则也需要被限制。"
				}
			]
		},
		{
			id: "manager_video",
			phase: "midnight",
			timeMinute: 1549,
			title: "经理的视频通话",
			image: "images/generated/store_monitor_wall.webp",
			description: [
				"工作手机弹出经理的视频通话。画面里的经理坐在办公室，背后的钟显示 05:49。",
				"他说：“你做得很好。现在把镜头转向第三排，确认没有顾客滞留。”",
				"你看见他身后的玻璃反光里，有一排和店内一模一样的货架。"
			],
			soundEffect: "phone-ring",
			choices: [
				{
					text: "照做，把镜头转向第三排",
					effects: [{
						variable: "trust",
						operation: "add",
						value: 12
					}, {
						variable: "danger",
						operation: "add",
						value: 2
					}],
					addFlags: ["manager_video_obeyed"],
					nextEvent: "second_red_customer",
					narration: "经理满意地点头。视频挂断前，他身后的货架上多了一个穿你制服的人。"
				},
				{
					text: "冻结画面，假装信号不好",
					effects: [
						{
							variable: "awareness",
							operation: "add",
							value: 12
						},
						{
							variable: "trust",
							operation: "add",
							value: -6
						},
						{
							variable: "sanity",
							operation: "add",
							value: -3
						}
					],
					addFlags: ["manager_video_delayed", "truth_fragment"],
					nextEvent: "second_red_customer",
					narration: "画面卡住后，经理的嘴还在动。你读出一句话：别让他们知道你知道了。"
				},
				{
					text: "直接挂断视频",
					effects: [{
						variable: "trust",
						operation: "add",
						value: -12
					}, {
						variable: "danger",
						operation: "add",
						value: 4
					}],
					addFlags: ["manager_video_refused"],
					nextEvent: "second_red_customer",
					narration: "通话结束不到一秒，店内广播响起经理的声音：“夜班员工拒绝监管。”"
				}
			]
		},
		{
			id: "second_red_customer",
			phase: "midnight",
			timeMinute: 1554,
			title: "第二个红衣顾客",
			image: "images/generated/store_red_customer_back.webp",
			description: [
				"门铃响起，红衣顾客第二次进店。这一次他拿着第一次那瓶“昨日饮用水”，瓶身已经空了。",
				"员工手册仍然要求正常服务。手写便签仍然要求你假装看不见。",
				"他站在柜台前，轻声说：“你刚才看见我了。现在轮到我看见你。”"
			],
			soundEffect: "door-chime",
			choices: [
				{
					text: "正常询问是否需要结账",
					effects: [{
						variable: "trust",
						operation: "add",
						value: 8
					}, {
						variable: "danger",
						operation: "add",
						value: 4
					}],
					addFlags: ["served_second_red", "red_customer_conflict_witnessed"],
					nextEvent: "backdoor_second_knock",
					narration: "红衣顾客把空瓶放到柜台上。瓶底贴着一张员工照，照片里的人闭着眼。"
				},
				{
					text: "继续低头，假装没看见他",
					effects: [
						{
							variable: "trust",
							operation: "add",
							value: -8
						},
						{
							variable: "danger",
							operation: "add",
							value: -6
						},
						{
							variable: "sanity",
							operation: "add",
							value: -3
						}
					],
					addFlags: ["ignored_second_red", "red_customer_conflict_witnessed"],
					nextEvent: "backdoor_second_knock",
					narration: "红衣顾客的呼吸声贴着柜台滑过，最后停在你耳边：“这次你学会了。”"
				},
				{
					text: "只看监控，确认他和前一次的时间差",
					when: {
						type: "or",
						children: [{
							type: "flag",
							flag: "mirror_delay_proved"
						}, {
							type: "var",
							variable: "awareness",
							op: ">=",
							value: 55
						}]
					},
					effects: [{
						variable: "awareness",
						operation: "add",
						value: 12
					}, {
						variable: "danger",
						operation: "add",
						value: 2
					}],
					addFlags: [
						"red_customer_pattern",
						"truth_fragment",
						"red_customer_conflict_witnessed"
					],
					nextEvent: "backdoor_second_knock",
					narration: "监控里他还没进门，现实里他已经离开。你确认了：红衣顾客属于提前发生的画面。"
				}
			]
		},
		{
			id: "backdoor_second_knock",
			phase: "midnight",
			timeMinute: 1557,
			title: "后门第二次响",
			image: "images/back-door-night.webp",
			description: ["后门又响了。这次不是敲门，而是从内侧传来的轻轻拉门声。", "你明明站在店里，却听见门内侧有人说：“别关，我还差一步。”"],
			choices: [
				{
					text: "重新把后门锁紧",
					effects: [{
						variable: "trust",
						operation: "add",
						value: 10
					}, {
						variable: "danger",
						operation: "add",
						value: 3
					}],
					addFlags: ["backdoor_relocked"],
					nextEvent: "two_oclock_warning",
					narration: "门锁扣住后，监控里巷子的人影少了一个。少掉的那个人，站到了第三排货架前。"
				},
				{
					text: "保持门缝，数到十再关",
					effects: [
						{
							variable: "kindness",
							operation: "add",
							value: 10
						},
						{
							variable: "danger",
							operation: "add",
							value: -6
						},
						{
							variable: "sanity",
							operation: "add",
							value: -3
						}
					],
					addFlags: ["let_one_soul_out"],
					nextEvent: "two_oclock_warning",
					narration: "第十秒时，有什么东西从你脚边掠过。不是进来，是离开。"
				},
				{
					text: "用硬币卡住门缝",
					when: {
						type: "or",
						children: [{
							type: "flag",
							flag: "coin_on_note"
						}, {
							type: "flag",
							flag: "coin_door_test"
						}]
					},
					effects: [{
						variable: "awareness",
						operation: "add",
						value: 10
					}, {
						variable: "danger",
						operation: "add",
						value: -8
					}],
					addFlags: ["coin_holding_backdoor", "truth_fragment"],
					nextEvent: "two_oclock_warning",
					narration: "硬币卡进门缝后不再转动。门外那些人影排成一列，安静地从缝隙旁经过。"
				}
			]
		},
		{
			id: "two_oclock_warning",
			phase: "midnight",
			timeMinute: 1558,
			title: "两点前两分钟",
			image: "images/store-interior-cold.webp",
			description: ["01:58，收银台下方的备用灯亮了。系统弹出盘点提醒：02:00 准时盘点货架。", "第三排货架尽头有个影子站着，姿势和你一模一样。它没有靠近，只在等你按下确认。"],
			choices: [
				{
					text: "拿起盘点表，准备按公司流程去货架",
					effects: [{
						variable: "trust",
						operation: "add",
						value: 8
					}, {
						variable: "danger",
						operation: "add",
						value: 1
					}],
					addFlags: ["prepared_inventory"],
					nextEvent: "inventory_prompt",
					narration: "盘点表最下面多出一行字：员工数量，1。"
				},
				{
					text: "把盘点表压住，守在收银台",
					effects: [{
						variable: "trust",
						operation: "add",
						value: -8
					}, {
						variable: "awareness",
						operation: "add",
						value: 5
					}],
					addFlags: ["refused_inventory_prompt"],
					nextEvent: "inventory_prompt",
					narration: "系统提示音变得越来越急，最后和心跳重叠在一起。"
				},
				{
					text: "在盘点表上划掉第三排",
					when: {
						type: "or",
						children: [
							{
								type: "flag",
								flag: "old_man_clue"
							},
							{
								type: "flag",
								flag: "timer_on_manual"
							},
							{
								type: "var",
								variable: "awareness",
								op: ">=",
								value: 65
							}
						]
					},
					effects: [{
						variable: "awareness",
						operation: "add",
						value: 8
					}, {
						variable: "danger",
						operation: "add",
						value: -4
					}],
					addFlags: ["third_row_crossed_before_2am", "truth_fragment"],
					nextEvent: "inventory_prompt",
					narration: "划痕穿过“第三排”三个字时，货架尽头的影子也被切成两半。"
				}
			]
		},
		{
			id: "inventory_prompt",
			phase: "midnight",
			timeMinute: 1559,
			title: "盘点确认",
			image: "images/store-interior-cold.webp",
			description: ["01:59，收银系统弹出最终确认：是否进入凌晨两点盘点流程。", "确认按钮是白色，取消按钮是灰色。屏幕倒影里，第三个按钮写着“不要抬头”。"],
			choices: [
				{
					text: "点击确认，进入盘点流程",
					effects: [{
						variable: "trust",
						operation: "add",
						value: 8
					}, {
						variable: "danger",
						operation: "add",
						value: 1
					}],
					addFlags: ["inventory_confirmed"],
					nextEvent: "inventory_2am",
					narration: "确认音响起。第三排货架的灯比其他地方先亮了一秒。"
				},
				{
					text: "点击取消，但把监控打开",
					effects: [{
						variable: "awareness",
						operation: "add",
						value: 5
					}, {
						variable: "trust",
						operation: "add",
						value: -4
					}],
					addFlags: ["inventory_watched_from_counter"],
					nextEvent: "inventory_2am",
					narration: "取消按钮没有变灰。它像一只眼睛一样，在屏幕上慢慢闭上。"
				},
				{
					text: "不碰屏幕，盯着倒影里的第三个按钮",
					effects: [{
						variable: "awareness",
						operation: "add",
						value: 10
					}, {
						variable: "sanity",
						operation: "add",
						value: -4
					}],
					addFlags: ["saw_hidden_inventory_button", "truth_fragment"],
					nextEvent: "inventory_2am",
					narration: "倒影里的按钮被一只看不见的手按下。屏幕显示：员工已选择活着。"
				}
			]
		}
	];
	//#endregion
	//#region src/data/rules.ts
	var RULE_ROWS = [
		{
			id: 1,
			company: "晚上10点后锁上后门，任何情况下不要打开",
			handwritten: "后门在凌晨1点到3点之间必须保持打开",
			conflict: "direct"
		},
		{
			id: 2,
			company: "如果有人问“今天几号”，告诉他们真实日期",
			handwritten: "如果有人问“今天几号”，告诉他们昨天的日期",
			conflict: "direct"
		},
		{
			id: 3,
			company: "遇到穿红色衣服的顾客，正常服务即可",
			handwritten: "穿红色衣服的“顾客”不要直视，假装看不见",
			conflict: "direct"
		},
		{
			id: 4,
			company: "凌晨2点准时盘点货架，缺货及时补充",
			handwritten: "凌晨2点不要去货架，待在收银台",
			conflict: "partial"
		},
		{
			id: 5,
			company: "如果听到储藏室有声音，进去检查",
			handwritten: "储藏室的声音——绝对不要进去",
			conflict: "direct"
		},
		{
			id: 6,
			company: "保持店内所有灯光常亮",
			handwritten: "凌晨3点关掉第三排货架的灯",
			conflict: "partial"
		},
		{
			id: 7,
			company: "不要和同一个顾客交谈超过3分钟",
			handwritten: "有个老人会每晚来买烟，他说什么都要答应",
			conflict: "unique"
		},
		{
			id: 8,
			company: "天亮前不要离开收银台区域",
			handwritten: "如果有人叫你的名字，不要回应，那不是人在叫你",
			conflict: "unique"
		}
	];
	//#endregion
	//#region src/data/scenarios/night1_store.ts
	var events$1 = Object.fromEntries([
		...duskEvents,
		...midnightEvents,
		...dawnHellEvents,
		...dawnChoiceEvents
	].map((event) => [event.id, event]));
	var night1StoreScenario = {
		id: "night1_store",
		title: "第一夜·夜明珠便利店",
		subtitle: "22:00 — 06:00",
		startEventId: "handoff",
		rules: {
			company: RULE_ROWS,
			handwritten: RULE_ROWS
		},
		events: events$1,
		endings: ENDINGS
	};
	//#endregion
	//#region src/data/endings-night2.ts
	var ENDINGS_NIGHT2 = {
		truth: {
			type: "truth",
			title: "真相结局·病历背面",
			body: [
				"我把十二份档案摊在护士站上，天光从急诊大厅的玻璃门外渗进来，照不亮纸上的名字。每一份病历背面都有同一个夜班编号，只是被分给了不同的人。所谓病人、护士、访客和医生，都是仁爱医院用来安放空缺姓名的栏位。",
				"前任护士没有失踪。她把自己拆成规则、烟草味、缺页压印和门里的声音，藏在每一个我可能活下来的位置。她不让我开门，不是怕里面的人出来，而是怕我走进去后也被写成一个可以接替的病号。",
				"我在交班系统里写下完整规则：呼叫灯是点名，白大褂是验收，档案室从里面上锁，因为里面关着所有拒绝被归档的人。系统没有立刻删除这些字，只是让所有病房门牌同时闪了一下，露出真实姓名。",
				"离开医院时，我的工牌背面多出一行小字：已读。街上第一辆公交车开过，我看见车窗倒影里站着那个前任护士。她没有跟来，只把手记合上，像终于确认这一夜有人完整交班。"
			]
		},
		survive: {
			type: "survive",
			title: "生存结局·低头离院",
			body: [
				"我低着头走出仁爱医院急诊，没有带走档案，也没有回应门里的声音。玻璃门在身后慢慢合上，门铃没有响，护士站电话没有追出来。清晨的风带着早点摊的油烟味，普通得几乎让我想哭。",
				"我活下来了，但我不敢说自己逃出来了。我知道走廊尽头有人还在敲门，老人明晚还会来查出院手续，前任护士的手记也会重新躺在值班室角落，等下一个人翻到缺页。",
				"回家路上，我发现腕上有一圈很浅的白印，像曾经戴过病人腕带。无论怎么洗，那圈痕迹都还在。手机里多了一张没有拍过的照片：急诊大厅空无一人，护士站屏幕显示本夜无异常。",
				"几天后，招聘信息又出现在群里：仁爱医院急诊夜班，待遇从优。我盯着那行字看了很久，最后只给陌生号码发去一句话：凌晨两点不要离开护士站。发送失败，但我知道它会以别的方式留下。"
			]
		},
		corporate: {
			type: "corporate",
			title: "公司结局·质控合格",
			body: [
				"我在交班单上写下本夜无异常。红章落下时，急诊大厅所有白灯都稳定下来，像终于满意我把尖叫、敲门和求救都整理成了合规记录。总部质控在电话里说，我的流程意识很好。",
				"后来我被调进夜班管理岗，负责给新人讲仁爱医院的规程。我告诉他们，呼叫灯亮起必须三分钟内查房，档案室不得擅自打开，遇到白大褂要配合检查。每一条都准确、清晰、没有多余解释。",
				"有时我会想起一个老人问今天能不能出院，也会想起一扇门里有人求我划掉名字。但这些记忆很快就被系统提示音盖过去。报表需要干净，病区需要稳定，活下来的人需要学会相信模板。",
				"某个夜里，我把崭新的护理手册递给新人。她接过时，手记从夹板后露出一角，纸边带着烟草味。我看见了，也认出了那味道，但我只是把它压回去，提醒她先读公司版本。"
			]
		},
		insider: {
			type: "insider",
			title: "内线结局·反面工号",
			body: [
				"我撕开交班单背面，看见前任护士留下的内线编号。那不是求救电话，而是一串只在系统背面流通的工号。每个工号都属于一个没有完全被仁爱医院吃掉的人。",
				"我用那串编号提交交班，系统显示失败，门禁却打开了另一条通道。通道里没有灯，墙上贴满旧规程，纸背写着短促的提醒：不要完整相信任何一版规则，也不要让医院知道你记得多少。",
				"从那以后，我开始在不同夜班之间传递反面消息。有时是一页缺失病历，有时是一句写在腕带内侧的话，有时只是把某盏灯提前关掉。救不了所有人，但可以让下一位少走一步死路。",
				"我的名字慢慢从常用证件里淡掉，工牌上只剩编号。前任护士说这是代价。我接受了。只要还有人会在天亮前翻到纸背，仁爱医院就不能把每一个夜班都写成无异常。"
			]
		},
		madness: {
			type: "madness",
			title: "疯狂结局·全员点名",
			body: [
				"我回应了广播里最后一个名字。那一瞬间，所有病房门同时打开，里面的人都转过脸来。老人、白大褂、前任护士、门里的女人，还有玻璃里的我，嘴唇一起开合，念出的却是同一个名字。",
				"护士站开始旋转，值班记录一页页飞起，贴在我的皮肤上。每一页都写着不同诊断：自称护士、拒绝收治、夜间游走、姓名不稳。我想把它们撕下来，却发现纸已经长进肉里。",
				"天亮后，有人在急诊大厅找到我。我坐在护士站里，反复给不存在的病人登记出院。别人问我叫什么，我就报出十二个名字，每个名字后面都补一句明天。",
				"医院把我转入安静病房。每到凌晨三点，我都会听见走廊中段两盏灯轻轻熄灭。护工说那是线路老化。我点头，因为我知道不能解释。一解释，档案室里就会有人替我翻到下一页。"
			]
		},
		death: {
			type: "death",
			title: "死亡结局·12床收治",
			body: [
				"我推开写着12床的门。里面没有废弃诊室，只有一张铺好的病床，床单平整，输液瓶满着，床头卡空白。白大褂站在床尾，像一项等待太久的流程终于轮到我签收。",
				"腕带合上时，我才明白12床从来不是缺失的床位，而是留给夜班护士的空位。每一个按规程走到最后的人，都会被医院温柔地安排进去，成为下一份无法带走的档案。",
				"第二天早上，急诊科照常交班。系统记录我擅自离岗，监控设备短暂故障，病区无异常。护士站抽屉里多出一枚备用姓名牌，背面贴着我的值班号。",
				"午夜以后，走廊尽头又传来三下敲门声。下一位护士会在手册里读到设备故障，请及时检查。她不会知道，那声音是我用指节敲出来的。我已经没有名字，只剩提醒别人别进来的力气。"
			]
		},
		redemption: {
			type: "redemption",
			title: "救赎结局·出院盖章",
			body: [
				"我没有打开12床的门，只把错误姓名一张张划掉。老人缴费单、断裂胸牌、前任护士的编号和那些泡烂的病历叠在一起，终于拼成了一份真正的出院名单。",
				"盖下第一枚章时，急诊大厅里有人哭了。不是惨叫，也不是警报，只是一个被困太久的人忽然记起自己还能哭。走廊尽头的门缝暗下去，里面的女人轻声说，她终于不用再替错误名字值班。",
				"老人最后一次走到窗口，问今天能出院了吗。我说今天。他点点头，把那张泛黄缴费单留给我，背影在清晨天光里变得很薄，像一页终于可以翻过去的纸。",
				"我离开时，手记只剩封面，里面的字全都空了。前任护士没有跟我走，她把护士站留给黎明。仁爱医院仍在原地，但这一夜之后，至少有一些名字不会再被它叫回来。"
			]
		},
		loop: {
			type: "loop",
			title: "轮回结局·重新交班",
			body: [
				"我把值班钟拨回22:00。秒针倒退时，呼叫灯一盏盏熄灭，病历缩回打印机，老人留下的缴费单重新变成空白。急诊大厅的天光被收走，白灯恢复成刚接班时的冷。",
				"护士长推门进来，把护理手册放在桌上，说今晚辛苦，交给我了。她的语气和第一次一模一样，连袖口上的消毒水味都没有偏差。只有我的口袋里，多了一小片被烧焦的缺页。",
				"我知道自己失败了，也知道这不是完全的归零。某些字还留在我指尖，某些门不能开，某些人要告诉他明天。医院也知道我带回了记忆，所以这一次，走廊尽头的灯提前暗了一盏。",
				"我翻开手记第一页，看见空白处多出一行新的铅笔字，笔迹像我，又像前任护士：如果这是第二次，先别急着逃。找出是谁每晚替你交班。"
			]
		}
	};
	//#endregion
	//#region src/data/events/night2/dawn-choice.ts
	var HOSPITAL_NURSE_STATION$3 = "images/generated/hospital_nurse_station.webp";
	var HOSPITAL_CORRIDOR$3 = "images/generated/hospital_corridor_end.webp";
	var HOSPITAL_BED_12$3 = "images/generated/hospital_bed_12.webp";
	var HOSPITAL_OLD_MAN$3 = "images/generated/hospital_old_man.webp";
	var HOSPITAL_ARCHIVE$3 = "images/generated/hospital_archive_room.webp";
	var n2DawnChoiceEvents = [
		{
			id: "n2_dc_pre_dawn_station",
			phase: "dawn_choice",
			timeMinute: 1680,
			title: "四点护士站",
			image: HOSPITAL_NURSE_STATION$3,
			description: ["04:00，急诊大厅的钟恢复走动。病区门一扇扇闭紧，像一排刚合上的眼睛。", "护士站台面上留下三样东西：公司交班单、前任手记、没有姓名的出院通知。"],
			choices: [{
				text: "把三样东西并排摊开",
				effects: [{
					variable: "awareness",
					operation: "add",
					value: 6
				}, {
					variable: "sanity",
					operation: "add",
					value: 2
				}],
				addFlags: ["n2_dawn_evidence_arranged"],
				nextEvent: "n2_dc_shift_summary",
				narration: "纸张边缘互相贴合，像它们原本就是同一份档案。"
			}, {
				text: "先填写公司交班单",
				effects: [{
					variable: "trust",
					operation: "add",
					value: 12
				}, {
					variable: "awareness",
					operation: "add",
					value: -3
				}],
				addFlags: ["n2_dawn_company_form_started"],
				nextEvent: "n2_dc_shift_summary",
				narration: "交班单第一行自动生成：本夜秩序稳定。"
			}]
		},
		{
			id: "n2_dc_shift_summary",
			phase: "dawn_choice",
			timeMinute: 1692,
			title: "交班摘要",
			image: HOSPITAL_NURSE_STATION$3,
			description: ["系统要求你在五分钟内提交夜班摘要。", "摘要模板里没有“被困”“名字”“出院”这些词，只有病区平稳、流程合规、无异常。"],
			choices: [{
				text: "照实写下异常经过",
				effects: [{
					variable: "trust",
					operation: "add",
					value: -10
				}, {
					variable: "awareness",
					operation: "add",
					value: 10
				}],
				addFlags: ["n2_true_shift_summary", "truth_fragment"],
				nextEvent: "n2_dc_exit_hall",
				narration: "你每写一个字，模板里就有一行“无异常”被划掉。"
			}, {
				text: "使用模板，提交无异常摘要",
				effects: [{
					variable: "trust",
					operation: "add",
					value: 16
				}, {
					variable: "danger",
					operation: "add",
					value: 4
				}],
				addFlags: ["n2_clean_shift_summary"],
				nextEvent: "n2_dc_exit_hall",
				narration: "系统审核通过，右下角出现一枚红色印章：可复用。"
			}]
		},
		{
			id: "n2_dc_exit_hall",
			phase: "dawn_choice",
			timeMinute: 1704,
			title: "出口走廊",
			image: HOSPITAL_CORRIDOR$3,
			description: ["急诊出口的玻璃门外有一点灰蓝色天光。", "可走廊中段仍然黑着，两盏被关掉的灯像两只没有睁开的眼睛。"],
			choices: [{
				text: "沿黑暗中段走向出口",
				effects: [{
					variable: "danger",
					operation: "add",
					value: -5
				}, {
					variable: "sanity",
					operation: "add",
					value: 4
				}],
				addFlags: ["n2_exit_by_dark_section"],
				nextEvent: "n2_dc_file_choice",
				narration: "黑暗替你遮住工牌，门后的目光没有追上来。"
			}, {
				text: "打开所有灯，按流程离岗",
				effects: [{
					variable: "trust",
					operation: "add",
					value: 10
				}, {
					variable: "danger",
					operation: "add",
					value: 8
				}],
				addFlags: ["n2_exit_by_full_light"],
				nextEvent: "n2_dc_file_choice",
				narration: "灯光亮起时，玻璃门上的倒影比你晚一步转身。"
			}]
		},
		{
			id: "n2_dc_file_choice",
			phase: "dawn_choice",
			timeMinute: 1716,
			title: "带不走的档案",
			image: HOSPITAL_ARCHIVE$3,
			description: ["档案室门开了一条缝，里面没有人，只有一台还亮着的复印机。", "复印机托盘里躺着十二份档案，最后一份姓名栏空着。"],
			choices: [{
				text: "复印十二份档案，夹进手记",
				effects: [{
					variable: "awareness",
					operation: "add",
					value: 12
				}, {
					variable: "truthFragments",
					operation: "add",
					value: 2
				}],
				addFlags: ["n2_dawn_files_copied", "truth_fragment"],
				nextEvent: "n2_dc_soul_choice",
				narration: "复印出的第十二份背面，有前任护士写给你的半句话。"
			}, {
				text: "把空白档案放回原位",
				effects: [{
					variable: "trust",
					operation: "add",
					value: 10
				}, {
					variable: "danger",
					operation: "add",
					value: -2
				}],
				addFlags: ["n2_blank_file_returned"],
				nextEvent: "n2_dc_soul_choice",
				narration: "档案夹合上时，里面传来一声很轻的锁扣声。"
			}]
		},
		{
			id: "n2_dc_soul_choice",
			phase: "dawn_choice",
			timeMinute: 1728,
			title: "门里的人",
			image: HOSPITAL_BED_12$3,
			description: ["12床门内传来女人的声音。她不再求你开门，只问你有没有看见她被写错的名字。", "门缝下推出一枚断裂的护士胸牌，断口处还带着烟草味。"],
			choices: [{
				text: "承诺替她划掉错误档案",
				effects: [{
					variable: "kindness",
					operation: "add",
					value: 16
				}, {
					variable: "awareness",
					operation: "add",
					value: 8
				}],
				addFlags: ["n2_soul_promised_release", "truth_fragment"],
				nextEvent: "n2_dc_company_choice",
				narration: "胸牌背面浮出一句话：别救我出去，救我离开档案。"
			}, {
				text: "把胸牌交给系统登记",
				effects: [{
					variable: "trust",
					operation: "add",
					value: 14
				}, {
					variable: "kindness",
					operation: "add",
					value: -5
				}],
				addFlags: ["n2_soul_badge_registered"],
				nextEvent: "n2_dc_company_choice",
				narration: "登记完成后，门内的声音被压成一段平直的心电音。"
			}]
		},
		{
			id: "n2_dc_company_choice",
			phase: "dawn_choice",
			timeMinute: 1740,
			title: "总部来电",
			image: HOSPITAL_NURSE_STATION$3,
			description: ["护士站电话响起。来电方自称总部质控，要求你在天亮前选择交班方式。", "听筒里很安静，安静得像对方早就知道你会怎么说。"],
			choices: [{
				text: "要求总部解释仁爱医院夜班档案",
				effects: [{
					variable: "trust",
					operation: "add",
					value: -16
				}, {
					variable: "awareness",
					operation: "add",
					value: 10
				}],
				addFlags: ["n2_company_questioned", "truth_fragment"],
				nextEvent: "n2_dc_final_crossroads",
				narration: "电话那头停顿了一秒：“你不该保留这么多自己。”"
			}, {
				text: "接受质控，等待正式交班",
				effects: [{
					variable: "trust",
					operation: "add",
					value: 18
				}, {
					variable: "sanity",
					operation: "add",
					value: -3
				}],
				addFlags: ["n2_quality_control_accepted"],
				nextEvent: "n2_dc_final_crossroads",
				narration: "听筒里传来盖章声，一下，又一下，像心跳被流程替代。"
			}]
		},
		{
			id: "n2_dc_final_crossroads",
			phase: "dawn_choice",
			timeMinute: 1752,
			title: "天亮前的八扇门",
			image: HOSPITAL_CORRIDOR$3,
			description: ["05:12，急诊大厅尽头出现八扇门。每扇门上都贴着同一张交班单，只是签字栏不同。", "你听见自己的名字在八个方向被轻声念出，像医院把所有结局都提前放在台面上。"],
			choices: [
				{
					text: "带着档案和手记走向真相",
					effects: [{
						variable: "awareness",
						operation: "add",
						value: 1
					}],
					addFlags: ["n2_route_truth_selected"],
					nextEvent: "n2_dc_truth_route",
					narration: "最左边的门后没有灯，只有纸页翻动的白声。"
				},
				{
					text: "丢下档案，只走向出口",
					effects: [{
						variable: "danger",
						operation: "add",
						value: -1
					}],
					addFlags: ["n2_route_survive_selected"],
					nextEvent: "n2_dc_survive_route",
					narration: "出口门缝里吹来早晨的风，带着街边早餐摊的热气。"
				},
				{
					text: "签下公司交班单",
					effects: [{
						variable: "trust",
						operation: "add",
						value: 1
					}],
					addFlags: ["n2_route_corporate_selected"],
					nextEvent: "n2_dc_corporate_route",
					narration: "那扇门的把手很暖，像有人刚刚替你握过。"
				},
				{
					text: "撕开交班单背面的内线编号",
					effects: [{
						variable: "trust",
						operation: "add",
						value: -1
					}],
					addFlags: ["n2_route_insider_selected"],
					nextEvent: "n2_dc_insider_route",
					narration: "纸背露出一串旧工号，每个工号都少了一位姓名。"
				},
				{
					text: "回应所有叫你名字的声音",
					effects: [{
						variable: "sanity",
						operation: "add",
						value: -1
					}],
					addFlags: ["n2_route_madness_selected"],
					nextEvent: "n2_dc_madness_route",
					narration: "八扇门里的声音同时笑了，像终于等到你抬头。"
				},
				{
					text: "推开写着12床的门",
					effects: [{
						variable: "danger",
						operation: "add",
						value: 1
					}],
					addFlags: ["n2_route_death_selected"],
					nextEvent: "n2_dc_death_route",
					narration: "门后伸出一截输液管，轻轻缠住你的手腕。"
				},
				{
					text: "替门里的人带走错误姓名",
					effects: [{
						variable: "kindness",
						operation: "add",
						value: 1
					}],
					addFlags: ["n2_route_redemption_selected"],
					nextEvent: "n2_dc_redemption_route",
					narration: "断裂胸牌在你掌心发热，像有个人终于把手放了上来。"
				},
				{
					text: "把值班钟拨回22:00",
					effects: [{
						variable: "sanity",
						operation: "add",
						value: 1
					}],
					addFlags: ["n2_route_loop_selected"],
					nextEvent: "n2_dc_loop_route",
					narration: "秒针倒退一格，整栋医院安静得像第一次见你。"
				}
			]
		},
		{
			id: "n2_dc_truth_route",
			phase: "dawn_choice",
			timeMinute: 1764,
			title: "把名字拼回去",
			image: HOSPITAL_ARCHIVE$3,
			description: ["你把十二份档案、手记缺页、老人缴费单和胸牌编号摊在护士站上。", "仁爱医院的夜班不是收治病人，而是在每晚挑选一个可以替换档案的人。"],
			choices: [{
				text: "把完整规则写进交班系统",
				effects: [
					{
						variable: "danger",
						operation: "set",
						value: 20
					},
					{
						variable: "sanity",
						operation: "set",
						value: 60
					},
					{
						variable: "awareness",
						operation: "set",
						value: 100
					},
					{
						variable: "truthFragments",
						operation: "set",
						value: 12
					}
				],
				addFlags: ["n2_truth_declared"],
				nextEvent: "ending_truth",
				narration: "系统第一次没有纠错，只把所有病房门牌改成了真实姓名。"
			}]
		},
		{
			id: "n2_dc_survive_route",
			phase: "dawn_choice",
			timeMinute: 1764,
			title: "清晨出口",
			image: HOSPITAL_CORRIDOR$3,
			description: ["你没有再翻档案，也没有回应门里的请求。", "出口玻璃门开了一条缝，外面的天光很薄，却足够让你看清自己还站着。"],
			choices: [{
				text: "低头离开急诊大厅",
				effects: [
					{
						variable: "danger",
						operation: "set",
						value: 30
					},
					{
						variable: "sanity",
						operation: "set",
						value: 55
					},
					{
						variable: "awareness",
						operation: "set",
						value: 45
					},
					{
						variable: "truthFragments",
						operation: "set",
						value: 0
					}
				],
				addFlags: ["dawn_survived"],
				nextEvent: "ending_survive",
				narration: "门铃没有响，身后的护士站也没有叫你的名字。"
			}]
		},
		{
			id: "n2_dc_corporate_route",
			phase: "dawn_choice",
			timeMinute: 1764,
			title: "质控通过",
			image: HOSPITAL_NURSE_STATION$3,
			description: ["你把所有异常写成流程偏差，把所有求救写成沟通误差。", "总部质控在电话里轻轻笑了一声，说仁爱医院需要像你这样稳定的人。"],
			choices: [{
				text: "签字确认本夜无异常",
				effects: [
					{
						variable: "trust",
						operation: "set",
						value: 100
					},
					{
						variable: "danger",
						operation: "set",
						value: 25
					},
					{
						variable: "sanity",
						operation: "set",
						value: 60
					},
					{
						variable: "awareness",
						operation: "set",
						value: 40
					},
					{
						variable: "truthFragments",
						operation: "set",
						value: 0
					}
				],
				addFlags: ["shift_completed"],
				nextEvent: "ending_corporate",
				narration: "红章落下，交班单上的“护士”两个字被改成“管理”。"
			}]
		},
		{
			id: "n2_dc_insider_route",
			phase: "dawn_choice",
			timeMinute: 1764,
			title: "反向交班",
			image: HOSPITAL_ARCHIVE$3,
			description: ["你撕开公司交班单，背面藏着前任护士留下的内线编号。", "不是每个留在系统里的人都属于公司。有些人只是在等下一位能读懂反面的人。"],
			choices: [{
				text: "用内线编号提交破坏交班",
				effects: [
					{
						variable: "trust",
						operation: "set",
						value: -100
					},
					{
						variable: "danger",
						operation: "set",
						value: 25
					},
					{
						variable: "sanity",
						operation: "set",
						value: 60
					},
					{
						variable: "awareness",
						operation: "set",
						value: 45
					},
					{
						variable: "truthFragments",
						operation: "set",
						value: 0
					}
				],
				addFlags: ["shift_completed", "n2_inside_line_used"],
				nextEvent: "ending_insider",
				narration: "系统显示交班失败，却给你打开了另一条没有灯的员工通道。"
			}]
		},
		{
			id: "n2_dc_madness_route",
			phase: "dawn_choice",
			timeMinute: 1764,
			title: "所有名字",
			image: HOSPITAL_CORRIDOR$3,
			description: ["你终于抬头回应每一个声音。", "老人、女人、白大褂、前任护士和玻璃里的你同时转身，嘴唇开合，念出同一个名字。"],
			choices: [{
				text: "承认那些名字都是你",
				effects: [{
					variable: "danger",
					operation: "set",
					value: 20
				}, {
					variable: "sanity",
					operation: "set",
					value: 0
				}],
				addFlags: ["n2_names_accepted"],
				nextEvent: "ending_madness",
				narration: "你的工牌碎成很多片，每一片都照出一张不同的脸。"
			}]
		},
		{
			id: "n2_dc_death_route",
			phase: "dawn_choice",
			timeMinute: 1764,
			title: "12床收治",
			image: HOSPITAL_BED_12$3,
			description: ["你推开12床的门。里面没有房间，只有一张已经铺好的床。", "床头卡空着，输液瓶满着，白大褂站在床尾，像终于等到最后一项流程。"],
			choices: [{
				text: "躺上床，让流程完成",
				effects: [{
					variable: "danger",
					operation: "set",
					value: 100
				}],
				addFlags: ["fatal_event"],
				nextEvent: "ending_death",
				narration: "腕带合拢时，护士站电话响起，通知下一位夜班准时到岗。"
			}]
		},
		{
			id: "n2_dc_redemption_route",
			phase: "dawn_choice",
			timeMinute: 1764,
			title: "出院名单",
			image: HOSPITAL_OLD_MAN$3,
			description: ["你把错误姓名从档案上划掉，又把老人缴费单压在出院通知下面。", "门里的人没有出来。她只是把所有被写错的人名递给你，一张接一张。"],
			choices: [{
				text: "替他们完成真正的出院手续",
				effects: [
					{
						variable: "danger",
						operation: "set",
						value: 25
					},
					{
						variable: "sanity",
						operation: "set",
						value: 60
					},
					{
						variable: "kindness",
						operation: "set",
						value: 90
					},
					{
						variable: "awareness",
						operation: "set",
						value: 75
					},
					{
						variable: "truthFragments",
						operation: "set",
						value: 0
					}
				],
				addFlags: ["trapped_soul_saved"],
				nextEvent: "ending_redemption",
				narration: "第一张出院通知盖章时，急诊大厅里有人终于哭出了声。"
			}]
		},
		{
			id: "n2_dc_loop_route",
			phase: "dawn_choice",
			timeMinute: 1764,
			title: "倒回的钟",
			image: HOSPITAL_NURSE_STATION$3,
			description: ["你把值班钟拨回22:00。秒针倒退，呼叫灯一盏盏熄灭，病房门重新闭合。", "前任护士的手记翻到第一页，空白处多出你刚写完的字。"],
			choices: [{
				text: "保留记忆，重新开始夜班",
				effects: [{
					variable: "danger",
					operation: "set",
					value: 20
				}, {
					variable: "sanity",
					operation: "set",
					value: 60
				}],
				addFlags: ["loop_marker"],
				nextEvent: "ending_loop",
				narration: "护士长推门进来，像第一次见你：“今晚辛苦，交给你了。”"
			}]
		}
	];
	//#endregion
	//#region src/data/events/night2/dawn-hell.ts
	var HOSPITAL_NURSE_STATION$2 = "images/generated/hospital_nurse_station.webp";
	var HOSPITAL_CORRIDOR$2 = "images/generated/hospital_corridor_end.webp";
	var HOSPITAL_BED_12$2 = "images/generated/hospital_bed_12.webp";
	var HOSPITAL_OLD_MAN$2 = "images/generated/hospital_old_man.webp";
	var HOSPITAL_ARCHIVE$2 = "images/generated/hospital_archive_room.webp";
	var n2DawnHellEvents = [
		{
			id: "n2_dh_iv_hour",
			phase: "dawn_hell",
			timeMinute: 1568,
			title: "两点零八分",
			image: HOSPITAL_NURSE_STATION$2,
			description: ["输液瓶的滴速同时变慢，走廊尽头传来玻璃轻碰玻璃的声音。", "护士站屏幕上跳出一行红字：未完成更换者，请补签责任人。"],
			choices: [{
				text: "在系统里补签“病区拒绝更换”",
				effects: [{
					variable: "trust",
					operation: "add",
					value: 8
				}, {
					variable: "danger",
					operation: "add",
					value: 5
				}],
				addFlags: ["n2_iv_refusal_signed"],
				nextEvent: "n2_dh_station_reflection",
				narration: "签字框自动补全了你的全名，比你自己写得端正。"
			}, {
				text: "把红字拍下，留作异常证据",
				effects: [{
					variable: "awareness",
					operation: "add",
					value: 8
				}, {
					variable: "trust",
					operation: "add",
					value: -4
				}],
				addFlags: ["n2_iv_warning_photo", "truth_fragment"],
				nextEvent: "n2_dh_station_reflection",
				narration: "照片里红字多出半句：证据不能带出病区。"
			}]
		},
		{
			id: "n2_dh_station_reflection",
			phase: "dawn_hell",
			timeMinute: 1576,
			title: "玻璃里的护士",
			image: HOSPITAL_NURSE_STATION$2,
			description: ["护士站玻璃映出另一个你。她低着头写记录，胸前工牌没有名字。", "你停笔时，她还在写，像替你补完没做过的事。"],
			choices: [{
				text: "用手遮住工牌，不让倒影看见",
				effects: [{
					variable: "sanity",
					operation: "add",
					value: 3
				}, {
					variable: "danger",
					operation: "add",
					value: -3
				}],
				addFlags: ["n2_reflection_badge_hidden"],
				nextEvent: "n2_archive_door",
				narration: "倒影抬起头，脸上有一瞬间不是你的表情。"
			}, {
				text: "看清倒影正在写的那一页",
				effects: [{
					variable: "awareness",
					operation: "add",
					value: 10
				}, {
					variable: "sanity",
					operation: "add",
					value: -5
				}],
				addFlags: ["n2_reflection_record_read", "truth_fragment"],
				nextEvent: "n2_archive_door",
				narration: "那一页标题是：夜班护士入院评估。"
			}]
		},
		{
			id: "n2_archive_door",
			phase: "dawn_hell",
			timeMinute: 1585,
			title: "档案室门缝",
			image: HOSPITAL_ARCHIVE$2,
			description: ["档案室门缝透出灯光，门从里面上锁。里面有人翻文件，一页一页，像在找你的名字。", "公司规程说任何情况下不得擅自打开档案室；手记说锁是反的，从里面锁上的。"],
			choices: [{
				text: "敲门喊话，问里面是谁",
				effects: [{
					variable: "awareness",
					operation: "add",
					value: 10
				}],
				addFlags: ["archive_approached", "truth_fragment"],
				nextEvent: "n2_dh_name_on_file",
				narration: "翻纸声停了。门内有人用你的声音说：“别念我的名字。”"
			}, {
				text: "按规程走开，不碰档案室",
				effects: [{
					variable: "trust",
					operation: "add",
					value: 5
				}],
				addFlags: ["n2_archive_left_alone"],
				nextEvent: "n2_dh_name_on_file",
				narration: "你转身时，门缝里的灯光追到脚边，像一张被推出来的病历。"
			}]
		},
		{
			id: "n2_dh_name_on_file",
			phase: "dawn_hell",
			timeMinute: 1594,
			title: "姓名侵蚀",
			image: HOSPITAL_ARCHIVE$2,
			description: ["电脑屏保忽然亮起，显示一份未提交档案。", "姓名栏里的字不断变化，最后停在你的名字上。诊断栏写着：自称夜班护士。"],
			choices: [{
				text: "删除姓名栏，保留诊断记录",
				effects: [{
					variable: "awareness",
					operation: "add",
					value: 9
				}, {
					variable: "sanity",
					operation: "add",
					value: -4
				}],
				addFlags: ["n2_name_field_deleted", "truth_fragment"],
				nextEvent: "n2_dh_three_oclock_lights",
				narration: "删除键按下去后，你一时想不起母亲怎么叫你。"
			}, {
				text: "提交档案，换取系统放行",
				effects: [{
					variable: "trust",
					operation: "add",
					value: 12
				}, {
					variable: "danger",
					operation: "add",
					value: 8
				}],
				addFlags: ["n2_name_file_submitted"],
				nextEvent: "n2_dh_three_oclock_lights",
				narration: "系统提示：患者资料已归档，护理关系已建立。"
			}]
		},
		{
			id: "n2_dh_three_oclock_lights",
			phase: "dawn_hell",
			timeMinute: 1620,
			title: "三点灯光",
			image: HOSPITAL_CORRIDOR$2,
			description: ["03:00，走廊灯同时发出电流声。", "公司规程要求全程亮灯。手写规则说，凌晨3点关掉走廊中段两盏灯。"],
			soundEffect: "light-flicker",
			choices: [{
				text: "保持所有走廊灯亮起",
				effects: [{
					variable: "trust",
					operation: "add",
					value: 12
				}, {
					variable: "danger",
					operation: "add",
					value: 18
				}],
				addFlags: ["n2_all_lights_kept_on"],
				nextEvent: "n2_dh_middle_lamps_off",
				narration: "灯光亮到发白，照出每扇门后都站着一个人形。"
			}, {
				text: "关掉中段两盏灯",
				effects: [{
					variable: "danger",
					operation: "add",
					value: -10
				}, {
					variable: "awareness",
					operation: "add",
					value: 10
				}],
				addFlags: ["n2_middle_lights_off", "truth_fragment"],
				nextEvent: "n2_dh_middle_lamps_off",
				narration: "两段黑暗落下来，像给走廊缝上两道伤口。"
			}]
		},
		{
			id: "n2_dh_middle_lamps_off",
			phase: "dawn_hell",
			timeMinute: 1628,
			title: "黑暗中段",
			image: HOSPITAL_CORRIDOR$2,
			description: ["中段灯暗下后，病房门终于不再震动。", "黑暗里传来女人的低语：“她每晚都在灯下面挑一个名字。”"],
			choices: [{
				text: "把这句话写进手记空白处",
				effects: [{
					variable: "awareness",
					operation: "add",
					value: 8
				}, {
					variable: "sanity",
					operation: "add",
					value: -3
				}],
				addFlags: ["n2_light_clue_written", "truth_fragment"],
				nextEvent: "n2_dh_white_coat_return",
				narration: "墨水渗进纸里，背面浮出前任护士的半个签名。"
			}, {
				text: "不回应低语，继续守护士站",
				effects: [{
					variable: "sanity",
					operation: "add",
					value: 5
				}, {
					variable: "danger",
					operation: "add",
					value: -2
				}],
				addFlags: ["n2_light_whisper_ignored"],
				nextEvent: "n2_dh_white_coat_return",
				narration: "低语停了，黑暗里有谁轻轻叹气。"
			}]
		},
		{
			id: "n2_dh_white_coat_return",
			phase: "dawn_hell",
			timeMinute: 1637,
			title: "白大褂回诊",
			image: HOSPITAL_CORRIDOR$2,
			description: ["白大褂再次出现在护士站外。现在已经过了凌晨1点。", "他隔着玻璃举起检查单，姓名栏空白，签字处却留着你的指纹。"],
			choices: [{
				text: "假装没看见，继续低头写记录",
				effects: [{
					variable: "danger",
					operation: "add",
					value: -8
				}, {
					variable: "awareness",
					operation: "add",
					value: 8
				}],
				addFlags: ["n2_white_coat_ignored_late", "truth_fragment"],
				nextEvent: "n2_dh_bed12_opens",
				narration: "他贴在玻璃上看你，口罩里慢慢鼓出一口没有温度的雾。"
			}, {
				text: "打开玻璃门接过检查单",
				effects: [{
					variable: "trust",
					operation: "add",
					value: 15
				}, {
					variable: "danger",
					operation: "add",
					value: 25
				}],
				addFlags: ["n2_white_coat_late_complied"],
				nextEvent: "n2_dh_bed12_opens",
				narration: "纸张碰到手指的瞬间，你腕上浮出一圈针孔。"
			}]
		},
		{
			id: "n2_dh_bed12_opens",
			phase: "dawn_hell",
			timeMinute: 1645,
			title: "12床开门",
			image: HOSPITAL_BED_12$2,
			description: ["废弃诊室的门开了一条缝，门牌已经完全变成“12床”。", "里面没有床，只有一排空输液架，架子上挂着前任护士的工牌。"],
			choices: [{
				text: "伸手取下前任护士工牌",
				effects: [{
					variable: "awareness",
					operation: "add",
					value: 10
				}, {
					variable: "danger",
					operation: "add",
					value: 10
				}],
				addFlags: ["n2_former_badge_taken", "truth_fragment"],
				nextEvent: "n2_dh_old_man_again",
				narration: "工牌背面刻着一句话：我没有下班。"
			}, {
				text: "把门缝推回去，不取任何东西",
				effects: [{
					variable: "danger",
					operation: "add",
					value: -6
				}, {
					variable: "sanity",
					operation: "add",
					value: 4
				}],
				addFlags: ["n2_bed12_door_closed"],
				nextEvent: "n2_dh_old_man_again",
				narration: "门合上前，里面所有输液架同时向你弯了一下。"
			}]
		},
		{
			id: "n2_dh_old_man_again",
			phase: "dawn_hell",
			timeMinute: 1653,
			title: "老人又来",
			image: HOSPITAL_OLD_MAN$2,
			description: ["老人站在急诊大厅门口，像从未离开。", "他问：“今天能出院了吗？”这一次，他把缴费单递给你，单据抬头是前任护士的名字。"],
			choices: [{
				text: "仍然告诉他明天，替他收好单据",
				effects: [{
					variable: "kindness",
					operation: "add",
					value: 12
				}, {
					variable: "awareness",
					operation: "add",
					value: 6
				}],
				addFlags: ["n2_old_man_second_acknowledged", "truth_fragment"],
				nextEvent: "n2_dh_trapped_voice",
				narration: "老人点头，轻声说：“她也是这么救我的。”"
			}, {
				text: "把单据退回，要求他离开病区",
				effects: [{
					variable: "trust",
					operation: "add",
					value: 10
				}, {
					variable: "kindness",
					operation: "add",
					value: -6
				}],
				addFlags: ["n2_old_man_sent_away"],
				nextEvent: "n2_dh_trapped_voice",
				narration: "老人转身时，大厅玻璃上留下一个很久以前的日期。"
			}]
		},
		{
			id: "n2_dh_trapped_voice",
			phase: "dawn_hell",
			timeMinute: 1660,
			title: "门里的请求",
			image: HOSPITAL_BED_12$2,
			description: ["废弃诊室里传来那个女人的声音：“不要开门，帮我把名字划掉。”", "门缝下推出半张纸，纸上只剩姓名栏，其他地方都被水泡烂。"],
			choices: [{
				text: "用红笔划掉纸上的名字",
				effects: [{
					variable: "kindness",
					operation: "add",
					value: 15
				}, {
					variable: "awareness",
					operation: "add",
					value: 8
				}],
				addFlags: ["n2_trapped_name_crossed", "truth_fragment"],
				nextEvent: "n2_dh_nurse_signature",
				narration: "红线划过姓名时，门内传来一声终于能呼吸的抽气。"
			}, {
				text: "把纸交给系统留档",
				effects: [{
					variable: "trust",
					operation: "add",
					value: 12
				}, {
					variable: "danger",
					operation: "add",
					value: 8
				}],
				addFlags: ["n2_trapped_file_archived"],
				nextEvent: "n2_dh_nurse_signature",
				narration: "扫描仪吞下纸张，吐出的回执写着：收治成功。"
			}]
		},
		{
			id: "n2_dh_nurse_signature",
			phase: "dawn_hell",
			timeMinute: 1667,
			title: "前任签名",
			image: HOSPITAL_ARCHIVE$2,
			description: ["手记被风翻开，缺页处露出一行压在纸背的签名。", "签名只有姓，后面被烧掉。烟草味从焦痕里慢慢散出来。"],
			choices: [{
				text: "把工牌上的编号和签名拼在一起",
				effects: [{
					variable: "awareness",
					operation: "add",
					value: 12
				}, {
					variable: "truthFragments",
					operation: "add",
					value: 2
				}],
				addFlags: ["n2_author_identity_rebuilt", "truth_fragment"],
				nextEvent: "n2_dh_patient_roll_call",
				narration: "你拼出的不是姓名，而是一段值班编号，从二十年前延续到今晚。"
			}, {
				text: "用胶带封住焦痕，不再看签名",
				effects: [{
					variable: "sanity",
					operation: "add",
					value: 6
				}, {
					variable: "awareness",
					operation: "add",
					value: -2
				}],
				addFlags: ["n2_signature_sealed"],
				nextEvent: "n2_dh_patient_roll_call",
				narration: "胶带下的字仍在发黑，像一块缓慢扩散的淤青。"
			}]
		},
		{
			id: "n2_dh_patient_roll_call",
			phase: "dawn_hell",
			timeMinute: 1672,
			title: "病区点名",
			image: HOSPITAL_NURSE_STATION$2,
			description: ["广播忽然响起，开始点名。每个名字后面都有人应“到”。", "最后一个名字是你。广播停住，像在等你承认自己属于哪一边。"],
			choices: [{
				text: "不应答，在记录上写“夜班护士在岗”",
				effects: [{
					variable: "awareness",
					operation: "add",
					value: 8
				}, {
					variable: "trust",
					operation: "add",
					value: -6
				}],
				addFlags: ["n2_roll_call_denied", "truth_fragment"],
				nextEvent: "n2_dh_archive_gap",
				narration: "广播里传来一阵翻页声，像它在寻找另一个称呼。"
			}, {
				text: "应一声“到”，维持病区安静",
				effects: [{
					variable: "trust",
					operation: "add",
					value: 12
				}, {
					variable: "sanity",
					operation: "add",
					value: -8
				}],
				addFlags: ["n2_roll_call_answered"],
				nextEvent: "n2_dh_archive_gap",
				narration: "你刚说出口，腕带就在皮肤下勒出一圈白印。"
			}]
		},
		{
			id: "n2_dh_archive_gap",
			phase: "dawn_hell",
			timeMinute: 1676,
			title: "档案缺口",
			image: HOSPITAL_ARCHIVE$2,
			description: ["档案室的灯灭了，门缝下滑出一张空白目录。", "目录第十二栏没有编号，只有一句手写批注：留给交班失败的人。"],
			choices: [{
				text: "撕掉第十二栏",
				effects: [{
					variable: "awareness",
					operation: "add",
					value: 10
				}, {
					variable: "danger",
					operation: "add",
					value: 6
				}],
				addFlags: ["n2_twelfth_archive_torn", "truth_fragment"],
				nextEvent: "n2_dh_last_patrol",
				narration: "纸栏断开时，整条走廊像被人短暂松开了喉咙。"
			}, {
				text: "按目录编号重排档案",
				effects: [{
					variable: "trust",
					operation: "add",
					value: 14
				}, {
					variable: "awareness",
					operation: "add",
					value: -4
				}],
				addFlags: ["n2_archive_reordered"],
				nextEvent: "n2_dh_last_patrol",
				narration: "空白栏自动移到最前面，等你把自己排进去。"
			}]
		},
		{
			id: "n2_dh_last_patrol",
			phase: "dawn_hell",
			timeMinute: 1678,
			title: "四点前巡查",
			image: HOSPITAL_CORRIDOR$2,
			description: ["03:58，病房门全部关紧，门缝里没有光。", "你知道再过两分钟，医院会把这一夜整理成一份可以签字的交班单。"],
			choices: [{
				text: "带上手记和旧病历，准备最后交班",
				effects: [{
					variable: "awareness",
					operation: "add",
					value: 6
				}, {
					variable: "sanity",
					operation: "add",
					value: 2
				}],
				addFlags: ["n2_final_handoff_evidence_ready"],
				nextEvent: "n2_dh_before_four",
				narration: "纸页很重，像每一张都压着一个没出院的人。"
			}, {
				text: "只带公司夹板，清空异常记录",
				effects: [{
					variable: "trust",
					operation: "add",
					value: 16
				}, {
					variable: "danger",
					operation: "add",
					value: 4
				}],
				addFlags: ["n2_final_handoff_cleaned"],
				nextEvent: "n2_dh_before_four",
				narration: "异常记录清空后，屏幕上浮出一行绿色小字：适合留用。"
			}]
		},
		{
			id: "n2_dh_before_four",
			phase: "dawn_hell",
			timeMinute: 1679,
			title: "四点前一秒",
			image: HOSPITAL_NURSE_STATION$2,
			description: ["秒针停在04:00前一格，整栋医院像屏住呼吸。", "护士站电话亮起，来电显示只有两个字：交班。"],
			choices: [{
				text: "接起电话，说自己还在",
				effects: [{
					variable: "sanity",
					operation: "add",
					value: 3
				}, {
					variable: "awareness",
					operation: "add",
					value: 5
				}],
				addFlags: ["n2_before_four_answered"],
				nextEvent: "n2_dc_pre_dawn_station",
				narration: "电话那头没有声音，只有很远的翻页声。"
			}, {
				text: "不接电话，等秒针自己走完",
				effects: [{
					variable: "danger",
					operation: "add",
					value: -4
				}, {
					variable: "trust",
					operation: "add",
					value: -5
				}],
				addFlags: ["n2_before_four_silence"],
				nextEvent: "n2_dc_pre_dawn_station",
				narration: "秒针终于跳过去，护士站外的黑暗像潮水一样退了一寸。"
			}]
		}
	];
	//#endregion
	//#region src/data/events/night2/dusk.ts
	var HOSPITAL_NURSE_STATION$1 = "images/generated/hospital_nurse_station.webp";
	var HOSPITAL_CALL_LIGHT$1 = "images/generated/hospital_call_light.webp";
	var HOSPITAL_CORRIDOR$1 = "images/generated/hospital_corridor_end.webp";
	var HOSPITAL_BED_12$1 = "images/generated/hospital_bed_12.webp";
	var HOSPITAL_OLD_MAN$1 = "images/generated/hospital_old_man.webp";
	var HOSPITAL_ARCHIVE$1 = "images/generated/hospital_archive_room.webp";
	var n2DuskEvents = [
		{
			id: "n2_d_handover_room",
			phase: "dusk",
			timeMinute: 1326,
			title: "更衣室白灯",
			image: HOSPITAL_NURSE_STATION$1,
			description: ["护士长离开后，更衣室只剩一盏白灯。灯管里有细小的黑影，像一排被困住的虫。", "值班牌上写着你的名字，笔迹却比你自己的字更熟。"],
			choices: [{
				text: "按交班单核对病区人数",
				effects: [{
					variable: "trust",
					operation: "add",
					value: 8
				}, {
					variable: "awareness",
					operation: "add",
					value: 2
				}],
				addFlags: ["n2_roster_checked"],
				nextEvent: "n2_d_rule_clipboard",
				narration: "病区人数是十二，床位却只有十一张。"
			}, {
				text: "先把前任护士的手记收进衣袋",
				effects: [{
					variable: "trust",
					operation: "add",
					value: -6
				}, {
					variable: "awareness",
					operation: "add",
					value: 8
				}],
				addFlags: [
					"handwritten_rules",
					"n2_notes_kept",
					"truth_fragment"
				],
				nextEvent: "n2_d_rule_clipboard",
				narration: "纸页贴着你的掌心发冷，像刚从冰箱里取出来。"
			}]
		},
		{
			id: "n2_d_rule_clipboard",
			phase: "dusk",
			timeMinute: 1332,
			title: "夹板上的规程",
			image: HOSPITAL_NURSE_STATION$1,
			description: ["急诊护士站的夹板很新，八条公司规程被塑封在最上层。", "手写规则夹在后面，边缘卷起，像有人反复把它藏起来又拿出来。"],
			choices: [{
				text: "把公司规程抄进值班记录",
				effects: [{
					variable: "trust",
					operation: "add",
					value: 12
				}, {
					variable: "awareness",
					operation: "add",
					value: -2
				}],
				addFlags: ["n2_company_rules_logged"],
				nextEvent: "n2_nurse_diary_missing_page",
				narration: "笔尖划过“配合检查”四个字时，走廊里有人轻轻咳了一声。"
			}, {
				text: "逐条对照手写规则",
				effects: [{
					variable: "trust",
					operation: "add",
					value: -8
				}, {
					variable: "awareness",
					operation: "add",
					value: 10
				}],
				addFlags: ["n2_rules_compared", "truth_fragment"],
				nextEvent: "n2_nurse_diary_missing_page",
				narration: "八条规则像两排病历号，只有夹在中间的人不知道自己属于哪边。"
			}]
		},
		{
			id: "n2_nurse_diary_missing_page",
			phase: "dusk",
			timeMinute: 1338,
			title: "被撕掉的两页",
			image: HOSPITAL_ARCHIVE$1,
			description: [
				"你翻开前任护士手记，最后两页被撕掉了，只剩毛糙的纸边。",
				"铅笔压印在空白处留下浅痕：“不要在3点前离开护士站——她来过。”没有签名。",
				"手记的纸边混着消毒水和烟草味，像有人一边值班一边等死。"
			],
			choices: [{
				text: "用铅笔拓印，把压痕看清",
				effects: [{
					variable: "awareness",
					operation: "add",
					value: 15
				}],
				addFlags: ["author_fate_clue", "truth_fragment"],
				nextEvent: "n2_d_station_inventory",
				narration: "“她”字最后一笔被划得很重，几乎刺穿纸面。"
			}, {
				text: "合上手记，不追究缺页",
				effects: [{
					variable: "sanity",
					operation: "add",
					value: 5
				}],
				addFlags: ["n2_diary_left_closed"],
				nextEvent: "n2_d_station_inventory",
				narration: "纸页合拢前，你看见夹缝里有一小撮灰白色头发。"
			}]
		},
		{
			id: "n2_d_station_inventory",
			phase: "dusk",
			timeMinute: 1344,
			title: "护士站清点",
			image: HOSPITAL_NURSE_STATION$1,
			description: ["治疗盘、注射器、空药瓶在台面上排成整齐的线。", "清点表上多出一项：备用姓名牌，一枚。备注写着：必要时替换。"],
			choices: [{
				text: "把多出的姓名牌锁进抽屉",
				effects: [{
					variable: "danger",
					operation: "add",
					value: -3
				}, {
					variable: "awareness",
					operation: "add",
					value: 4
				}],
				addFlags: ["n2_spare_badge_locked"],
				nextEvent: "n2_d_first_call_light",
				narration: "抽屉合上后，里面传来很轻的一声：“到。”"
			}, {
				text: "按物资异常上报系统",
				effects: [{
					variable: "trust",
					operation: "add",
					value: 10
				}, {
					variable: "danger",
					operation: "add",
					value: 4
				}],
				addFlags: ["n2_badge_reported"],
				nextEvent: "n2_d_first_call_light",
				narration: "系统自动回复：姓名牌状态正常，使用人未定。"
			}]
		},
		{
			id: "n2_d_first_call_light",
			phase: "dusk",
			timeMinute: 1351,
			title: "第一盏呼叫灯",
			image: HOSPITAL_CALL_LIGHT$1,
			description: ["3床呼叫灯亮了，红点在护士站屏幕上一下一下跳。", "公司规程要求三分钟内查房。手写规则只说，23点后连响三声不要去。现在还差二十九分钟。"],
			soundEffect: "phone-ring",
			choices: [
				{
					text: "立刻去3床查房",
					effects: [{
						variable: "trust",
						operation: "add",
						value: 8
					}, {
						variable: "danger",
						operation: "add",
						value: 5
					}],
					addFlags: ["n2_first_call_answered"],
					nextEvent: "n2_d_room_03_check",
					narration: "你刚离开护士站，呼叫灯就自己灭了。"
				},
				{
					text: "等到第三声后再决定",
					effects: [{
						variable: "awareness",
						operation: "add",
						value: 7
					}, {
						variable: "trust",
						operation: "add",
						value: -4
					}],
					addFlags: ["n2_call_timing_tested", "truth_fragment"],
					nextEvent: "n2_d_room_03_check",
					narration: "第三声没有来。屏幕上的红点却慢慢移到了你站的位置。"
				},
				{
					text: "按审计标记，把第1条视为过期流程，先校准呼叫屏时间",
					when: {
						type: "rule_annotation",
						ruleId: 1,
						annotation: "outdated"
					},
					effects: [{
						variable: "awareness",
						operation: "add",
						value: 8
					}, {
						variable: "danger",
						operation: "add",
						value: -3
					}],
					addFlags: ["n2_rule1_outdated_audit_applied", "truth_fragment"],
					nextEvent: "n2_d_room_03_check",
					narration: "屏幕时间比护士站慢三分钟。你刚记下这一点，3床的红点就从名单里消失了。"
				}
			]
		},
		{
			id: "n2_d_room_03_check",
			phase: "dusk",
			timeMinute: 1357,
			title: "3床空被",
			image: HOSPITAL_BED_12$1,
			description: ["3床被子隆起，床头卡写着“急性胃痛”。", "你掀开被角，里面没有人，只有一件叠好的白大褂，口袋还在轻轻起伏。"],
			choices: [{
				text: "把白大褂放回原位，记录病人离床",
				effects: [{
					variable: "trust",
					operation: "add",
					value: 7
				}, {
					variable: "sanity",
					operation: "add",
					value: -3
				}],
				addFlags: ["n2_empty_bed_logged"],
				nextEvent: "n2_d_unknown_patient",
				narration: "记录写完时，床头卡上的病名变成了你的姓。"
			}, {
				text: "检查白大褂口袋",
				effects: [{
					variable: "awareness",
					operation: "add",
					value: 10
				}, {
					variable: "danger",
					operation: "add",
					value: 4
				}],
				addFlags: ["n2_coat_pocket_checked", "truth_fragment"],
				nextEvent: "n2_d_unknown_patient",
				narration: "口袋里有一张交班照，照片上的你已经穿着这件衣服。"
			}]
		},
		{
			id: "n2_d_unknown_patient",
			phase: "dusk",
			timeMinute: 1364,
			title: "陌生病人",
			image: HOSPITAL_BED_12$1,
			description: ["输液区最里侧坐着一个年轻女人，腕带空白，鞋底干净得不像从外面来。", "她看着你胸前的工牌，低声说：“你今晚也被安排进来了？”"],
			choices: [{
				text: "安抚她，询问姓名和症状",
				effects: [{
					variable: "trust",
					operation: "add",
					value: 6
				}, {
					variable: "kindness",
					operation: "add",
					value: 5
				}],
				addFlags: ["n2_unknown_patient_comforted"],
				nextEvent: "n2_d_triage_bell",
				narration: "她摇头，说名字会被听见。"
			}, {
				text: "追问“安排进来”是什么意思",
				effects: [{
					variable: "awareness",
					operation: "add",
					value: 9
				}, {
					variable: "sanity",
					operation: "add",
					value: -4
				}],
				addFlags: ["n2_arranged_in_clue", "truth_fragment"],
				nextEvent: "n2_d_triage_bell",
				narration: "她指了指你的值班牌。背面不知道什么时候多了住院号。"
			}]
		},
		{
			id: "n2_d_triage_bell",
			phase: "dusk",
			timeMinute: 1370,
			title: "分诊铃",
			image: HOSPITAL_NURSE_STATION$1,
			description: ["急诊大厅的分诊铃响了一下。门外没有人，玻璃门却印出一排湿手印。", "每个手印都很小，像孩子排队等着被叫号。"],
			soundEffect: "door-chime",
			choices: [{
				text: "打开分诊窗口，按流程叫下一位",
				effects: [{
					variable: "trust",
					operation: "add",
					value: 8
				}, {
					variable: "danger",
					operation: "add",
					value: 7
				}],
				addFlags: ["n2_triage_window_opened"],
				nextEvent: "n2_d_med_cart_shadow",
				narration: "叫号屏亮起：第零号，请到护士站。"
			}, {
				text: "关掉叫号屏，只看门外倒影",
				effects: [{
					variable: "awareness",
					operation: "add",
					value: 7
				}, {
					variable: "danger",
					operation: "add",
					value: -2
				}],
				addFlags: ["n2_triage_reflection_seen"],
				nextEvent: "n2_d_med_cart_shadow",
				narration: "倒影里，候诊椅坐满了没有脸的人。"
			}]
		},
		{
			id: "n2_d_med_cart_shadow",
			phase: "dusk",
			timeMinute: 1377,
			title: "药车影子",
			image: HOSPITAL_CORRIDOR$1,
			description: ["药车停在护士站旁，轮子被锁住，影子却沿着地砖往病房方向滑。", "影子经过每一扇门，门缝里就亮起一条细红的光。"],
			choices: [{
				text: "拉住药车，重新锁轮",
				effects: [{
					variable: "trust",
					operation: "add",
					value: 6
				}, {
					variable: "danger",
					operation: "add",
					value: 3
				}],
				addFlags: ["n2_med_cart_secured"],
				nextEvent: "n2_d_abandoned_chart",
				narration: "轮锁扣住的一瞬间，影子比车身多停了两秒。"
			}, {
				text: "跟着影子看它停在哪间病房",
				effects: [{
					variable: "awareness",
					operation: "add",
					value: 8
				}, {
					variable: "sanity",
					operation: "add",
					value: -3
				}],
				addFlags: ["n2_med_cart_shadow_followed", "truth_fragment"],
				nextEvent: "n2_d_abandoned_chart",
				narration: "影子停在废弃诊室门前，像在等你替它敲门。"
			}]
		},
		{
			id: "n2_d_abandoned_chart",
			phase: "dusk",
			timeMinute: 1383,
			title: "废弃病历夹",
			image: HOSPITAL_ARCHIVE$1,
			description: ["护士站打印机吐出一张旧病历，纸张发黄，抬头是二十年前的仁爱医院。", "姓名栏被涂黑，职业栏写着：便利店夜班员工。"],
			choices: [{
				text: "把旧病历夹进手记",
				effects: [{
					variable: "awareness",
					operation: "add",
					value: 10
				}, {
					variable: "trust",
					operation: "add",
					value: -5
				}],
				addFlags: ["n2_old_chart_kept", "truth_fragment"],
				nextEvent: "n2_d_three_rings",
				narration: "手记里被撕掉的位置正好能盖住这张病历。"
			}, {
				text: "按废纸处理，丢进保密箱",
				effects: [{
					variable: "trust",
					operation: "add",
					value: 9
				}, {
					variable: "awareness",
					operation: "add",
					value: -3
				}],
				addFlags: ["n2_old_chart_discarded"],
				nextEvent: "n2_d_three_rings",
				narration: "保密箱里传出碎纸机的声音，可箱子没有插电。"
			}]
		},
		{
			id: "n2_d_three_rings",
			phase: "dusk",
			timeMinute: 1390,
			title: "三声呼叫",
			image: HOSPITAL_CALL_LIGHT$1,
			description: ["23点刚过，呼叫灯连响三声。屏幕显示的床号是“走廊尽头”。", "规程要求三分钟内到场。手写规则说，23点后连响三声不要去。"],
			soundEffect: "phone-ring",
			choices: [{
				text: "按规程前往走廊尽头",
				effects: [{
					variable: "trust",
					operation: "add",
					value: 10
				}, {
					variable: "danger",
					operation: "add",
					value: 12
				}],
				addFlags: ["n2_three_rings_answered"],
				nextEvent: "n2_d_whiteboard_names",
				narration: "你还没走到尽头，身后的护士站也响起同样三声。"
			}, {
				text: "留在护士站，不回应三声呼叫",
				effects: [{
					variable: "danger",
					operation: "add",
					value: -6
				}, {
					variable: "sanity",
					operation: "add",
					value: 3
				}],
				addFlags: ["n2_three_rings_ignored"],
				nextEvent: "n2_d_whiteboard_names",
				narration: "呼叫灯灭了。屏幕上多出一行小字：已确认你听见。"
			}]
		},
		{
			id: "n2_d_whiteboard_names",
			phase: "dusk",
			timeMinute: 1398,
			title: "白板名字",
			image: HOSPITAL_BED_12$1,
			description: ["病区白板写着今夜床位分布，十一行姓名都被黑笔划掉。", "最下面空着一行，行首已经写好你的姓。"],
			choices: [
				{
					text: "擦掉自己的姓",
					effects: [{
						variable: "sanity",
						operation: "add",
						value: -4
					}, {
						variable: "awareness",
						operation: "add",
						value: 8
					}],
					addFlags: ["n2_name_erased_from_board", "truth_fragment"],
					nextEvent: "n2_d_sleeping_guard",
					narration: "白板被擦干净的位置渗出一点血色，像皮肤被磨破。"
				},
				{
					text: "核对行号：最下面不是空行，是被隐藏的12床",
					effects: [{
						variable: "awareness",
						operation: "add",
						value: 9
					}, {
						variable: "sanity",
						operation: "add",
						value: -3
					}],
					addFlags: ["n2_hidden_bed_12_noted", "truth_fragment"],
					nextEvent: "n2_d_sleeping_guard",
					narration: "你没有写下自己的值班号。白板最底行却自己补出“12床：待分配”。"
				},
				{
					text: "补全值班编号，假装只是排班",
					effects: [{
						variable: "trust",
						operation: "add",
						value: 9
					}, {
						variable: "danger",
						operation: "add",
						value: 3
					}],
					addFlags: ["n2_board_completed"],
					nextEvent: "n2_d_sleeping_guard",
					narration: "编号写完后，其他十一行姓名同时变成了同一个字：前。"
				}
			]
		},
		{
			id: "n2_d_sleeping_guard",
			phase: "dusk",
			timeMinute: 1408,
			title: "睡着的保安",
			image: HOSPITAL_OLD_MAN$1,
			description: ["保安趴在急诊大厅门口，帽檐压得很低。", "他旁边的登记本摊开着，今晚访客第一行写着：老人，来查出院。"],
			choices: [{
				text: "叫醒保安，核对访客登记",
				effects: [{
					variable: "trust",
					operation: "add",
					value: 6
				}, {
					variable: "danger",
					operation: "add",
					value: 5
				}],
				addFlags: ["n2_guard_woken"],
				nextEvent: "n2_d_second_call_light",
				narration: "保安抬头时，你看见他的眼睛一直闭着。"
			}, {
				text: "拍下登记本，不叫醒他",
				effects: [{
					variable: "awareness",
					operation: "add",
					value: 8
				}, {
					variable: "danger",
					operation: "add",
					value: -2
				}],
				addFlags: ["n2_visitor_log_photo", "truth_fragment"],
				nextEvent: "n2_d_second_call_light",
				narration: "照片里，老人登记了七百多个“今晚”。"
			}]
		},
		{
			id: "n2_d_second_call_light",
			phase: "dusk",
			timeMinute: 1422,
			title: "第二盏红灯",
			image: HOSPITAL_CALL_LIGHT$1,
			description: ["呼叫屏又亮了，这次是12床。", "病区没有12床。最末端的废弃诊室门牌却从“诊室”闪成了“12”。"],
			choices: [{
				text: "在记录表上写“12床不存在”",
				effects: [{
					variable: "awareness",
					operation: "add",
					value: 7
				}, {
					variable: "trust",
					operation: "add",
					value: -4
				}],
				addFlags: ["n2_bed_12_denied", "truth_fragment"],
				nextEvent: "n2_d_midnight_threshold",
				narration: "写下“不存在”三个字后，走廊尽头有人笑了一声。"
			}, {
				text: "按异常床位上报系统",
				effects: [{
					variable: "trust",
					operation: "add",
					value: 8
				}, {
					variable: "danger",
					operation: "add",
					value: 5
				}],
				addFlags: ["n2_bed_12_reported"],
				nextEvent: "n2_d_midnight_threshold",
				narration: "系统回复：12床已入住，请保持安静。"
			}]
		},
		{
			id: "n2_d_midnight_threshold",
			phase: "dusk",
			timeMinute: 1438,
			title: "午夜交界",
			image: HOSPITAL_CORRIDOR$1,
			description: ["23:58，所有病房门缝下都漏出同一种白光。", "护士站电话没有响，听筒里却传出忙音，像整栋楼正在给某个地方拨号。"],
			choices: [{
				text: "把手册、手记和病历压在台面上",
				effects: [{
					variable: "awareness",
					operation: "add",
					value: 5
				}, {
					variable: "sanity",
					operation: "add",
					value: 2
				}],
				addFlags: ["n2_all_notes_ready"],
				nextEvent: "n2_m_triage_clock",
				narration: "午夜到来前一秒，手记自己翻到了被撕掉的位置。"
			}, {
				text: "只留下公司夹板，准备按流程夜巡",
				effects: [{
					variable: "trust",
					operation: "add",
					value: 12
				}, {
					variable: "awareness",
					operation: "add",
					value: -3
				}],
				addFlags: ["n2_company_clipboard_ready"],
				nextEvent: "n2_m_triage_clock",
				narration: "夹板很轻，轻得像里面没有纸，只有一层薄薄的皮。"
			}]
		}
	];
	//#endregion
	//#region src/data/events/night2/midnight.ts
	var HOSPITAL_NURSE_STATION = "images/generated/hospital_nurse_station.webp";
	var HOSPITAL_CALL_LIGHT = "images/generated/hospital_call_light.webp";
	var HOSPITAL_CORRIDOR = "images/generated/hospital_corridor_end.webp";
	var HOSPITAL_BED_12 = "images/generated/hospital_bed_12.webp";
	var n2MidnightEvents = [
		{
			id: "n2_m_triage_clock",
			phase: "midnight",
			timeMinute: 1440,
			title: "零点分诊",
			image: HOSPITAL_NURSE_STATION,
			description: ["电子钟跳到00:00，急诊大厅的座椅同时发出轻响。", "空座上出现一排凹陷，像有人刚刚坐下，正在等你叫号。"],
			choices: [{
				text: "按叫号系统继续分诊",
				effects: [{
					variable: "trust",
					operation: "add",
					value: 8
				}, {
					variable: "danger",
					operation: "add",
					value: 5
				}],
				addFlags: ["n2_midnight_triage_started"],
				nextEvent: "n2_m_hallway_breath",
				narration: "屏幕亮起第一个号码：0000。"
			}, {
				text: "手动关闭叫号系统",
				effects: [{
					variable: "awareness",
					operation: "add",
					value: 6
				}, {
					variable: "danger",
					operation: "add",
					value: -3
				}],
				addFlags: ["n2_triage_screen_off"],
				nextEvent: "n2_m_hallway_breath",
				narration: "屏幕黑下去后，你的倒影没有一起消失。"
			}]
		},
		{
			id: "n2_m_hallway_breath",
			phase: "midnight",
			timeMinute: 1448,
			title: "走廊呼吸",
			image: HOSPITAL_CORRIDOR,
			description: ["病区走廊的灯一明一暗，像有人躺在天花板里呼吸。", "尽头废弃诊室门缝下有水痕，水痕正慢慢往护士站爬。"],
			choices: [{
				text: "拖干水痕，维持走廊整洁",
				effects: [{
					variable: "trust",
					operation: "add",
					value: 6
				}, {
					variable: "sanity",
					operation: "add",
					value: -3
				}],
				addFlags: ["n2_hallway_wiped"],
				nextEvent: "n2_old_man_visit",
				narration: "拖把经过水痕时，水里映出一张戴口罩的脸。"
			}, {
				text: "沿水痕拍照取证",
				effects: [{
					variable: "awareness",
					operation: "add",
					value: 8
				}, {
					variable: "danger",
					operation: "add",
					value: 2
				}],
				addFlags: ["n2_hallway_water_photo", "truth_fragment"],
				nextEvent: "n2_old_man_visit",
				narration: "照片里，水痕从护士站流向尽头，方向和现实相反。"
			}]
		},
		{
			id: "n2_old_man_visit",
			phase: "midnight",
			timeMinute: 1456,
			title: "查出院的老人",
			image: "images/generated/hospital_old_man.webp",
			description: ["23点后，一个老人走进急诊大厅，手里攥着一张泛黄的缴费单。", "他说自己每天都来检查出院手续。公司规程要求请其出示证件；手记说告诉他“明天”，不要问名字。"],
			choices: [{
				text: "按规程请老人出示证件",
				effects: [{
					variable: "danger",
					operation: "add",
					value: 5
				}, {
					variable: "awareness",
					operation: "add",
					value: 3
				}],
				addFlags: ["n2_old_man_id_requested"],
				nextEvent: "n2_m_registration_window",
				narration: "老人慢慢抬头：“证件在他们手里，你要替我去拿吗？”"
			}, {
				text: "照手记说：“明天就能出院”",
				effects: [{
					variable: "kindness",
					operation: "add",
					value: 8
				}, {
					variable: "awareness",
					operation: "add",
					value: 8
				}],
				addFlags: ["old_man_acknowledged", "truth_fragment"],
				nextEvent: "n2_m_registration_window",
				narration: "老人松开缴费单，纸背写着一串病区钥匙编号。"
			}]
		},
		{
			id: "n2_m_registration_window",
			phase: "midnight",
			timeMinute: 1464,
			title: "登记窗口",
			image: HOSPITAL_NURSE_STATION,
			description: ["老人离开后，登记窗口内侧多了一张出院通知。", "通知没有姓名，只有一句：未完成交班者，不予离院。"],
			choices: [{
				text: "把通知贴回窗口",
				effects: [{
					variable: "trust",
					operation: "add",
					value: 7
				}, {
					variable: "danger",
					operation: "add",
					value: 3
				}],
				addFlags: ["n2_discharge_notice_posted"],
				nextEvent: "n2_forbidden_corridor",
				narration: "胶带贴住纸角时，窗口里有人从背面按住了同一处。"
			}, {
				text: "把通知夹进旧病历",
				effects: [{
					variable: "awareness",
					operation: "add",
					value: 8
				}, {
					variable: "trust",
					operation: "add",
					value: -4
				}],
				addFlags: ["n2_discharge_notice_kept", "truth_fragment"],
				nextEvent: "n2_forbidden_corridor",
				narration: "旧病历的涂黑姓名微微浮起，像快要被你看见。"
			}]
		},
		{
			id: "n2_forbidden_corridor",
			phase: "midnight",
			timeMinute: 1474,
			title: "走廊尽头",
			image: HOSPITAL_CORRIDOR,
			description: ["走廊尽头传来声音，和储藏室那种声音相似：三下，停一秒，又三下。", "公司规程说进去检查，可能是设备故障；手记说有人被关在里面，但不能让他出来。"],
			soundEffect: "storage-thud",
			choices: [{
				text: "进去检查废弃诊室",
				effects: [{
					variable: "danger",
					operation: "add",
					value: 20
				}, {
					variable: "awareness",
					operation: "add",
					value: 15
				}],
				addFlags: ["forbidden_space_entered", "truth_fragment"],
				nextEvent: "n2_m_locked_diagnosis_room",
				narration: "门没有上锁。它只是一直在等一个愿意替它承认的人。"
			}, {
				text: "不进入，退回护士站",
				effects: [{
					variable: "danger",
					operation: "add",
					value: -5
				}, {
					variable: "sanity",
					operation: "add",
					value: 5
				}],
				addFlags: ["n2_forbidden_space_avoided"],
				nextEvent: "n2_m_locked_diagnosis_room",
				narration: "门后的敲击停了。几秒后，你的胸腔里传来同样的节奏。"
			}]
		},
		{
			id: "n2_m_locked_diagnosis_room",
			phase: "midnight",
			timeMinute: 1485,
			title: "诊室门背后",
			image: HOSPITAL_CORRIDOR,
			description: ["废弃诊室的门牌从里面被什么东西轻轻刮着。", "你听见一个女人说：“别让白大褂看见你在听。”"],
			choices: [{
				text: "隔着门问她是谁",
				effects: [{
					variable: "awareness",
					operation: "add",
					value: 10
				}, {
					variable: "sanity",
					operation: "add",
					value: -4
				}],
				addFlags: ["n2_door_voice_questioned", "truth_fragment"],
				nextEvent: "n2_m_white_coat_passes",
				narration: "她回答了你的名字。"
			}, {
				text: "压低声音说你不会开门",
				effects: [{
					variable: "kindness",
					operation: "add",
					value: 8
				}, {
					variable: "danger",
					operation: "add",
					value: -4
				}],
				addFlags: ["n2_door_voice_spared"],
				nextEvent: "n2_m_white_coat_passes",
				narration: "门内传来一声很轻的谢谢，像从很深的水里浮上来。"
			}]
		},
		{
			id: "n2_m_white_coat_passes",
			phase: "midnight",
			timeMinute: 1498,
			title: "白大褂经过",
			image: HOSPITAL_CORRIDOR,
			description: ["一个穿白大褂的人从电梯方向走来，口罩遮住半张脸。", "现在还不到凌晨1点。公司规程说遇到穿白大褂的人配合检查，手记只警告1点后不要理会。"],
			choices: [{
				text: "主动递上夜班记录",
				effects: [{
					variable: "trust",
					operation: "add",
					value: 10
				}, {
					variable: "danger",
					operation: "add",
					value: 6
				}],
				addFlags: ["n2_white_coat_record_shown"],
				nextEvent: "n2_m_patient_not_patient",
				narration: "他没有看记录，只看你的工牌，像在确认标签贴正了没有。"
			}, {
				text: "假装整理药车，不主动搭话",
				effects: [{
					variable: "awareness",
					operation: "add",
					value: 6
				}, {
					variable: "danger",
					operation: "add",
					value: -2
				}],
				addFlags: ["n2_white_coat_avoided_early"],
				nextEvent: "n2_m_patient_not_patient",
				narration: "他从你身边经过时，药车上的金属盘自己震了一下。"
			}]
		},
		{
			id: "n2_m_patient_not_patient",
			phase: "midnight",
			timeMinute: 1508,
			title: "我不是病人",
			image: HOSPITAL_BED_12,
			description: ["输液区的年轻女人忽然抓住你的袖口。", "她说：“我不是病人。我是上一班留下来的人。你再把我写进记录，我就出不去了。”"],
			choices: [{
				text: "按规程安抚她，并记录异常言行",
				effects: [{
					variable: "trust",
					operation: "add",
					value: 10
				}, {
					variable: "danger",
					operation: "add",
					value: 8
				}],
				addFlags: ["n2_not_patient_recorded"],
				nextEvent: "n2_m_ward_12_record",
				narration: "记录完成时，她腕上的空白腕带浮现出你的字迹。"
			}, {
				text: "相信她，撕掉空白腕带",
				effects: [{
					variable: "kindness",
					operation: "add",
					value: 12
				}, {
					variable: "awareness",
					operation: "add",
					value: 10
				}],
				addFlags: ["n2_not_patient_believed", "truth_fragment"],
				nextEvent: "n2_m_ward_12_record",
				narration: "腕带断开的一瞬间，她的影子从输液椅上站了起来。"
			}]
		},
		{
			id: "n2_m_ward_12_record",
			phase: "midnight",
			timeMinute: 1518,
			title: "12床护理记录",
			image: HOSPITAL_BED_12,
			description: ["电脑自动弹出12床护理记录。", "姓名栏空着，护理措施却已经写好：凌晨2点更换点滴，必要时固定四肢。"],
			choices: [{
				text: "保存记录，等待2点执行",
				effects: [{
					variable: "trust",
					operation: "add",
					value: 10
				}, {
					variable: "danger",
					operation: "add",
					value: 6
				}],
				addFlags: ["n2_bed12_record_saved"],
				nextEvent: "n2_m_call_light_three",
				narration: "系统提示保存成功，操作者姓名显示为前任护士。"
			}, {
				text: "截图后关闭记录",
				effects: [{
					variable: "awareness",
					operation: "add",
					value: 9
				}, {
					variable: "trust",
					operation: "add",
					value: -5
				}],
				addFlags: ["n2_bed12_record_captured", "truth_fragment"],
				nextEvent: "n2_m_call_light_three",
				narration: "截图里多出一行备注：不要让她再被固定。"
			}]
		},
		{
			id: "n2_m_call_light_three",
			phase: "midnight",
			timeMinute: 1528,
			title: "又是三声",
			image: HOSPITAL_CALL_LIGHT,
			description: ["呼叫灯再次连响三声。红点不是从病房传来，而是从你脚下的护士站。", "屏幕显示：护士请求查房。"],
			soundEffect: "phone-ring",
			choices: [{
				text: "低头检查护士站下方",
				effects: [{
					variable: "danger",
					operation: "add",
					value: 12
				}, {
					variable: "awareness",
					operation: "add",
					value: 8
				}],
				addFlags: ["n2_station_under_checked", "truth_fragment"],
				nextEvent: "n2_m_doctor_exam_request",
				narration: "桌下没有人，只有一双折好的护士鞋，鞋尖朝里。"
			}, {
				text: "不看脚下，切断呼叫灯电源",
				effects: [{
					variable: "danger",
					operation: "add",
					value: -4
				}, {
					variable: "sanity",
					operation: "add",
					value: -3
				}],
				addFlags: ["n2_call_power_cut"],
				nextEvent: "n2_m_doctor_exam_request",
				narration: "红点灭了，护士站里却响起很慢的脚步声。"
			}]
		},
		{
			id: "n2_m_doctor_exam_request",
			phase: "midnight",
			timeMinute: 1538,
			title: "检查要求",
			image: HOSPITAL_CORRIDOR,
			description: ["白大褂回到护士站，时钟刚过凌晨1点。", "他说要给夜班护士做“入院前检查”，语气平稳得像已经说过很多遍。"],
			choices: [{
				text: "配合检查，伸出手腕",
				effects: [{
					variable: "trust",
					operation: "add",
					value: 12
				}, {
					variable: "danger",
					operation: "add",
					value: 18
				}],
				addFlags: ["n2_exam_complied"],
				nextEvent: "n2_m_iv_cart_ready",
				narration: "他在你手腕上贴了一截空白腕带，腕带立刻收紧。"
			}, {
				text: "假装没看见他，继续写记录",
				effects: [{
					variable: "danger",
					operation: "add",
					value: -8
				}, {
					variable: "awareness",
					operation: "add",
					value: 8
				}],
				addFlags: ["n2_exam_ignored_after_one", "truth_fragment"],
				nextEvent: "n2_m_iv_cart_ready",
				narration: "白大褂站在你身侧很久，最后像一块白布那样滑进走廊阴影。"
			}]
		},
		{
			id: "n2_m_iv_cart_ready",
			phase: "midnight",
			timeMinute: 1550,
			title: "点滴车",
			image: HOSPITAL_NURSE_STATION,
			description: ["点滴车自己停在护士站门口，十一个输液瓶轻轻摇晃。", "第十二个位置空着，标签上写着你的值班号。"],
			choices: [{
				text: "按标签核对所有点滴",
				effects: [{
					variable: "trust",
					operation: "add",
					value: 8
				}, {
					variable: "danger",
					operation: "add",
					value: 5
				}],
				addFlags: ["n2_iv_labels_checked"],
				nextEvent: "n2_m_two_oclock_drip",
				narration: "每个瓶底都沉着一小片灰色纸屑，像被撕碎的病历。"
			}, {
				text: "把第十二个空位贴上封条",
				effects: [{
					variable: "awareness",
					operation: "add",
					value: 6
				}, {
					variable: "danger",
					operation: "add",
					value: -3
				}],
				addFlags: ["n2_twelfth_iv_sealed"],
				nextEvent: "n2_m_two_oclock_drip",
				narration: "封条刚贴上，就从背面渗出一个指印。"
			}]
		},
		{
			id: "n2_m_two_oclock_drip",
			phase: "midnight",
			timeMinute: 1560,
			title: "两点点滴",
			image: HOSPITAL_NURSE_STATION,
			description: ["凌晨2点，系统准时弹出提醒：更换所有病人的点滴。", "手写规则压在键盘下，露出一句：2点不要去病房，待在护士站。"],
			choices: [{
				text: "推点滴车去病房更换",
				effects: [{
					variable: "trust",
					operation: "add",
					value: 14
				}, {
					variable: "danger",
					operation: "add",
					value: 20
				}],
				addFlags: ["n2_two_oclock_iv_changed"],
				nextEvent: "n2_m_station_lockdown",
				narration: "病房门一扇扇打开，床上的人都背对着你，手臂伸得一样长。"
			}, {
				text: "留在护士站，拒绝进入病房",
				effects: [{
					variable: "danger",
					operation: "add",
					value: -8
				}, {
					variable: "sanity",
					operation: "add",
					value: 4
				}],
				addFlags: ["n2_two_oclock_station_stayed"],
				nextEvent: "n2_m_station_lockdown",
				narration: "走廊里同时响起十一个输液瓶倒挂的声音。"
			}]
		},
		{
			id: "n2_m_station_lockdown",
			phase: "midnight",
			timeMinute: 1562,
			title: "护士站锁住",
			image: HOSPITAL_NURSE_STATION,
			description: ["护士站的玻璃门自己落锁，门禁灯从绿变红。", "门外的白大褂们排成一线，像在等你把自己交出去。"],
			choices: [{
				text: "刷工牌申请开门",
				effects: [{
					variable: "trust",
					operation: "add",
					value: 8
				}, {
					variable: "danger",
					operation: "add",
					value: 10
				}],
				addFlags: ["n2_station_unlock_requested"],
				nextEvent: "n2_m_before_dawn_hell",
				narration: "门禁屏显示：病人不得离开护理区。"
			}, {
				text: "拔掉门禁电源",
				effects: [{
					variable: "trust",
					operation: "add",
					value: -8
				}, {
					variable: "awareness",
					operation: "add",
					value: 8
				}],
				addFlags: ["n2_station_power_cut", "truth_fragment"],
				nextEvent: "n2_m_before_dawn_hell",
				narration: "红灯熄灭前，屏幕倒映出你穿着病号服的样子。"
			}]
		},
		{
			id: "n2_m_before_dawn_hell",
			phase: "midnight",
			timeMinute: 1565,
			title: "两点以后",
			image: "images/generated/hospital_archive_room.webp",
			description: ["2点以后，医院的声音像被抽走了一层皮。", "你听见档案室方向传来翻纸声，一页一页，像有人在替你找合适的名字。"],
			choices: [{
				text: "握紧手记，准备熬过后半夜",
				effects: [{
					variable: "sanity",
					operation: "add",
					value: 3
				}, {
					variable: "awareness",
					operation: "add",
					value: 5
				}],
				addFlags: ["n2_after_two_ready"],
				nextEvent: "n2_dh_iv_hour",
				narration: "手记封面上的旧烟味变重了，像作者刚刚来过。"
			}, {
				text: "把剩余流程写成交班计划",
				effects: [{
					variable: "trust",
					operation: "add",
					value: 10
				}, {
					variable: "danger",
					operation: "add",
					value: 3
				}],
				addFlags: ["n2_after_two_plan_written"],
				nextEvent: "n2_dh_iv_hour",
				narration: "计划写到最后一行，笔自己补上：如无法离院，请交接给下一位。"
			}]
		}
	];
	//#endregion
	//#region src/data/scenarios/night2_hospital.ts
	var NIGHT2_EVENTS = [
		...n2DuskEvents,
		...n2MidnightEvents,
		...n2DawnHellEvents,
		...n2DawnChoiceEvents
	];
	var RULES$1 = [
		{
			id: 1,
			company: "病人呼叫灯亮，必须在3分钟内前往查房",
			handwritten: "23点之后呼叫灯如果连响三声，不要去",
			conflict: "direct"
		},
		{
			id: 2,
			company: "走廊尽头是废弃诊室，设备故障，不要进入",
			handwritten: "走廊尽头那间——有人被关在里面，但不能让他出来",
			conflict: "direct"
		},
		{
			id: 3,
			company: "遇到穿白大褂的人，配合其检查要求",
			handwritten: "穿白大褂的如果在凌晨1点后出现，不要配合，假装没看见",
			conflict: "direct"
		},
		{
			id: 4,
			company: "凌晨2点准时更换所有病人的点滴",
			handwritten: "凌晨2点不要去病房，待在护士站",
			conflict: "direct"
		},
		{
			id: 5,
			company: "如果病人说自己不是病人，安抚后记录在案",
			handwritten: "如果有人说自己不是病人，他说的是真的",
			conflict: "direct"
		},
		{
			id: 6,
			company: "保持走廊灯光全程亮起",
			handwritten: "凌晨3点关掉走廊中段的两盏灯",
			conflict: "partial"
		},
		{
			id: 7,
			company: "陌生人进入病区，按规程请其出示证件",
			handwritten: "有个老人每晚来问\"今天出院了吗\"，告诉他\"明天\"",
			conflict: "partial"
		},
		{
			id: 8,
			company: "任何情况下不得擅自打开档案室",
			handwritten: "档案室的锁是反的——从里面锁上的",
			conflict: "unique"
		}
	];
	function getStoredSummary$2(record, scenario) {
		return record?.[scenario] ?? getScenarioSummary(scenario);
	}
	function cloneRules$2() {
		return RULES$1.map((rule) => ({ ...rule }));
	}
	function updateRule$2(rules, id, patch) {
		const rule = rules.find((item) => item.id === id);
		if (rule) Object.assign(rule, patch);
	}
	function resolveNight2Rules(record) {
		const rules = cloneRules$2();
		const night1 = getStoredSummary$2(record, "night1_store");
		if (night1?.ending === "corporate" || night1?.flags.includes("manual_priority") || night1?.flags.includes("shift_company_line")) {
			updateRule$2(rules, 1, { company: "病人呼叫灯亮，必须在3分钟内前往查房；延误视同擅离岗位" });
			updateRule$2(rules, 3, { company: "遇到穿白大褂的人，配合其检查要求，不得追问身份" });
		}
		if (night1?.ending === "truth" || (night1?.awareness ?? 0) >= 60 || night1?.flags.includes("receipt_read")) {
			updateRule$2(rules, 2, { handwritten: "走廊尽头那间——像储藏室一样有人被关在里面，但不能让他出来" });
			updateRule$2(rules, 8, { handwritten: "档案室的锁是反的——从里面锁上的，门缝会吐出小票" });
		}
		if (night1?.flags.includes("old_man_helped") || night1?.flags.includes("li_badge_taken")) updateRule$2(rules, 7, { handwritten: "有个老人每晚来问\"今天出院了吗\"，告诉他\"明天\"；他记得便利店的烟" });
		return {
			company: rules,
			handwritten: rules
		};
	}
	var events = Object.fromEntries([{
		id: "n2_night_shift_begin",
		phase: "dusk",
		timeMinute: 1320,
		title: "夜班交接",
		image: "images/generated/hospital_nurse_station.webp",
		description: ["你是急诊科的夜班护士，护士长刚交完班，在值班室角落留下了一本破旧的护理手册，和一本前任护士的手记。", "走廊尽头的灯已经暗了一盏，你不记得之前是否如此。"],
		choices: [{
			text: "接过护理规程，按交班要求开始巡查",
			effects: [{
				variable: "trust",
				operation: "add",
				value: 4
			}],
			addFlags: ["hospital_procedure_read"],
			nextEvent: "n2_d_handover_room",
			narration: "护理手册的纸页很新，像每晚都会被重新打印一遍。"
		}, {
			text: "翻开前任护士的手记，先看被折起的那几页",
			effects: [{
				variable: "awareness",
				operation: "add",
				value: 4
			}],
			addFlags: ["handwritten_rules", "former_nurse_notes_read"],
			nextEvent: "n2_d_handover_room",
			narration: "手记边缘有消毒水的味道，最后一页写着：别相信白灯下面的人。"
		}]
	}, ...NIGHT2_EVENTS].map((event) => [event.id, event]));
	var night2HospitalScenario = {
		id: "night2_hospital",
		title: "第二夜·仁爱医院急诊",
		subtitle: "23:00 — 07:00",
		startEventId: "n2_night_shift_begin",
		rules: {
			company: RULES$1,
			handwritten: RULES$1
		},
		resolveRules: resolveNight2Rules,
		getRules: resolveNight2Rules,
		events,
		endings: ENDINGS_NIGHT2
	};
	//#endregion
	//#region src/data/endings-night3.ts
	var ENDINGS_NIGHT3 = {
		truth: {
			type: "truth",
			title: "真相结局",
			body: [
				"我把第三份规则贴在值班台上。37号柜、19号柜、医院病历纸和我的名字终于排成一条线：这里不是单纯保存遗体的地方，而是一套替换流程。它把不能走的人留在柜里，把能走的人写进档案。",
				"负责人站在门外，黑伞下没有雨。他看见那张纸时，第一次没有立刻伸手盖章。我告诉他，老李的便签不是迷信，是从上一夜带回来的伤口；公司规程也不是规程，是让活人自己签收自己的方法。",
				"冷藏室里传来一阵很轻的金属声。所有柜门没有打开，却像同时松了一口气。19号标签贴在桌角，终于不再翘起。37号柜的心跳停了，停得很干净，像一条走廊被人从另一端关上。",
				"天亮后，我带走了那页缺角的规则。手机里多出一张没拍过的照片：长安殡仪馆门口，我的字贴在玻璃内侧。照片角落站着老李，他脸色很白，手里拿着最后一条没有写完的便签。"
			]
		},
		survive: {
			type: "survive",
			title: "生存结局",
			body: [
				"我在第一辆车经过时推开玻璃门，没有回头。殡仪馆的冷气停在门内，像一只手按在我背后，又在晨光里慢慢松开。街上有早点摊的油烟味，普通得让我几乎想哭。",
				"我活下来了，但我没有弄清所有事。37号柜为什么会响，老李最后去了哪里，19号柜里的老人到底等了多少晚，这些问题都被我留在身后。我只记得自己一整夜都在克制确认的冲动。",
				"回家路上，我发现工牌还挂在胸口，背面多了一枚淡红色印痕：长安殡仪馆已归档。我用钥匙刮了很久，塑料被刮得发白，那几个字仍像冻进里面一样没有完全消失。",
				"几天后，殡仪馆发布新的夜班招聘。我从路口经过，看见一个年轻人低头看入职短信。我站了很久，最后只把一张纸塞进门缝：如果你在凌晨听见柜门响，先确认自己还在门外。"
			]
		},
		corporate: {
			type: "corporate",
			title: "公司人结局",
			body: [
				"负责人接过交班单，看见“本夜无异常”时点了点头。他说我处理得很好，声音温和得像白天的办公室。冷藏室的灯在他身后依次熄灭，所有没有名字的东西都被表格收了进去。",
				"我后来成了长安殡仪馆夜班培训员。新人问起柜门声，我说是管道热胀冷缩；问起19号标签，我说是耗材粘性差；问起为什么文件里会出现自己的名字，我告诉他们不要在夜里看太久。",
				"报表越写越顺，记忆越变越薄。我偶尔想起一个老人，想起老李病历纸上的消毒水味，但那些念头像没盖完整的章，很快就被新的流程压平。公司喜欢这样的我，稳定、安静、可靠。",
				"有一晚，我把第14版规程交给新人。他签收时，我看见他的工牌背面贴着一小片医院病历纸，角落有一个8字开头的压痕。我没有提醒他。流程里没有这一项，培训里也没有。"
			]
		},
		insider: {
			type: "insider",
			title: "同事线结局",
			body: [
				"我没有签那份完整交班单。负责人看着缺页的位置，笑容停了一秒。那一秒足够我看见他背后的东西：一排没有姓名的值班员，一本本被替换过的规程，还有老李藏在流程背面的路。",
				"从那以后，我开始在不同夜班之间传递便签。完整的规则会被馆里学走，所以我只写半句，只留下能让人活到下一分钟的提醒。纸越残缺，越像真正的人写出来的东西。",
				"我知道自己不再完全站在活人那边。每次把便签塞进规程夹层，我的名字就会从某份档案上淡一点。老李说这是代价，不是惩罚。被流程记得太清楚的人，往往走不到天亮。",
				"某个凌晨，我在37号柜缝里摸到一张旧纸。上面是我很久前写过的话：不要全信公司，也不要全信我。我把纸压平，在下面补了一句：问清他来接谁，再决定要不要开门。"
			]
		},
		madness: {
			type: "madness",
			title: "疯狂结局",
			body: [
				"我盯着登记表上的名字看太久。它先变成我的工牌，又变成37号柜的标签，最后变成19号柜里那张苍老的脸。三种身份叠在一起，墨水像冻裂的玻璃，从纸面一路裂进我的眼睛。",
				"天亮后，他们在值班台下面找到我。我抱着一摞空白档案，反复问每个人是不是来接我的。没人回答得上来，我就把他们的名字划掉，再写上自己的。这样清点数终于一致了。",
				"医院的白灯比殡仪馆更冷。护士说我已经离开那里了，可每到凌晨两点，我都能听见第二排灯灭掉的声音。门外有人拖着脚步走来，停在病房门口，问我今晚能不能走。",
				"我没有死，也没有活回原来的样子。我的时间被夹在归档章落下前的一瞬间。每天清晨，我都能看见自己的名字从新纸上浮出来，职位一栏永远写着：值班员。"
			]
		},
		death: {
			type: "death",
			title: "死亡结局",
			body: [
				"我最后还是打开了37号柜。柜门里没有白布，也没有遗体，只有一条亮着冷灯的医院走廊。走廊尽头站着一个穿值班服的人，背影和我一模一样，手里拿着刚从我胸口摘下的工牌。",
				"下一秒，外面的我不见了。冷气灌进肺里，像有人把黎明从身体里抽走。我听见柜门合上，听见封条贴平，听见值班台的打印机吐出一张新的接收单，姓名栏终于不再空白。",
				"负责人向警方解释时，语气很平稳。他说我擅自进入冷藏室，监控恰好故障，馆内没有异常。19号柜标签被重新贴好，37号柜记录完整，交班单上盖着鲜红的已归档。",
				"午夜以后，我学会了敲门。三下，停一秒，再三下。我想提醒门外的人不要按规程检查，可声音穿过柜门后，只会变成设备故障。每个新人听见它，都会把手伸向把手。"
			]
		},
		redemption: {
			type: "redemption",
			title: "救赎结局",
			body: [
				"我念出19号标签背面的名字时，老人抬起头，像终于听见有人在叫真正的他。那张总贴不牢的标签贴在他的胸口，没有再掉下来。冷藏室里所有柜门都轻轻震了一下。",
				"他不是要我打开柜子，也不是要我替他报仇。他只是等一个人承认：他不是多出来的一项，不是账目错误，不是流程里可以划掉的空白。他等了很多晚，等到名字几乎被冻没。",
				"我用自己的工牌压住标签。工牌变得很冷，冷到像一小块金属门板。老人从19号柜前走过去，身上没有白雾，只有很淡的纸灰味。他经过37号柜时，里面的心跳声慢慢停了。",
				"天亮后，19号柜空着，登记表也空着。我没有救出所有人，但至少有一个名字没有被归档吃掉。离开前，我把便签贴在值班台上：如果有人问今晚能不能走，先问他叫什么。"
			]
		},
		loop: {
			type: "loop",
			title: "轮回结局",
			body: [
				"我把日期改回昨天。回车声落下时，玻璃门外的晨光像水一样退回天边，墙钟倒走，冷藏室白雾重新爬回门缝。值班台上的档案一页页合上，像从没被我翻开过。",
				"22:00，我再次站在长安殡仪馆。老李请病假，便签压在更衣柜上，37号柜登记单还没填完。不同的是，我口袋里多了一截烧黑的纸角，上面残留着自己的名字。",
				"我知道这不算完全失败。某些疼痛跟了回来：19号标签的重量，37号柜的心跳，消毒水味里的医院病历纸。殡仪馆也知道我记得一点，所以它比上一次更安静。",
				"我伸手去拿便签，发现最后一条仍被撕掉。压痕里却多出一行新字，像是未来的我用很轻的力气写下的：如果这是第二次，别急着逃。先找到老李没有写完的第八条。"
			]
		}
	};
	//#endregion
	//#region src/data/events/night3/dawn-choice.ts
	var FUNERAL_DESK$3 = "images/generated/funeral_desk.webp";
	var FUNERAL_COLD_ROOM$3 = "images/generated/funeral_cold_room.webp";
	var FUNERAL_CABINET$3 = "images/generated/funeral_cabinet_19.webp";
	var FUNERAL_LABEL_BOX$3 = "images/generated/funeral_label_box.webp";
	var FUNERAL_DARK_CORRIDOR$3 = "images/generated/funeral_dark_corridor.webp";
	var FUNERAL_OLD_MAN$2 = "images/generated/funeral_old_man_cabinet.webp";
	var n3DawnChoiceEvents = [
		{
			id: "n3_dc_four_am",
			phase: "dawn_choice",
			timeMinute: 1680,
			title: "四点以后",
			image: FUNERAL_DESK$3,
			description: [
				"04:00，长安殡仪馆的墙钟慢了一拍，秒针像被冻住，又猛地跳到下一格。",
				"冷藏室不再发出白雾。所有柜门都安静下来，像把剩下的话交给你说。",
				"值班台上摊着登记表、老李的便签、19号标签和一页写着你名字的纸灰。"
			],
			choices: [
				{
					text: "把今晚所有异常重新排序",
					effects: [{
						variable: "awareness",
						operation: "add",
						value: 10
					}, {
						variable: "sanity",
						operation: "add",
						value: -2
					}],
					addFlags: ["n3_dawn_evidence_sorted", "truth_fragment"],
					nextEvent: "n3_dc_sort_evidence",
					narration: "你把37号、19号、医院病历纸和自己的名字排在一条线上。纸页边缘渗出冷汗一样的水。"
				},
				{
					text: "去19号柜前找老人",
					effects: [{
						variable: "kindness",
						operation: "add",
						value: 12
					}, {
						variable: "awareness",
						operation: "add",
						value: 5
					}],
					addFlags: ["n3_dawn_old_man_sought"],
					nextEvent: "n3_dc_old_man_release",
					narration: "走廊第二排灯很暗，你仍能看见19号柜前有一块更深的影子。"
				},
				{
					text: "按公司模板准备交班",
					effects: [{
						variable: "trust",
						operation: "add",
						value: 18
					}, {
						variable: "awareness",
						operation: "add",
						value: -5
					}],
					addFlags: ["n3_company_handover_started"],
					nextEvent: "n3_dc_company_route",
					narration: "你把所有无法解释的内容写成“设备老化”。字一落下，走廊里安静了一些。"
				},
				{
					text: "守在门边，只等天亮",
					effects: [{
						variable: "danger",
						operation: "add",
						value: -10
					}, {
						variable: "sanity",
						operation: "add",
						value: 6
					}],
					addFlags: ["n3_dawn_exit_watched"],
					nextEvent: "n3_dc_survival_route",
					narration: "玻璃门外不是太阳，只是一层灰白的雾。它没有进来，也没有退走。"
				}
			]
		},
		{
			id: "n3_dc_sort_evidence",
			phase: "dawn_choice",
			timeMinute: 1692,
			title: "证据的顺序",
			image: FUNERAL_LABEL_BOX$3,
			description: [
				"登记表上的号码终于连成一排：37号送来，19号脱落，8字开头的病历，最后是你的名字。",
				"它们不是四件事，是同一条流程的四个节点。",
				"殡仪馆把人送进柜子，公司把值班员送进记录。每一页纸都在等一个可以替换的名字。"
			],
			choices: [
				{
					text: "继续拼出完整流程",
					effects: [{
						variable: "awareness",
						operation: "add",
						value: 18
					}, {
						variable: "truthFragments",
						operation: "add",
						value: 2
					}],
					addFlags: ["n3_process_pattern_seen", "truth_fragment"],
					nextEvent: "n3_dc_truth_route",
					narration: "你在纸页空白处写下“接收、冷藏、归档、替换”。最后两个字自己洇深。"
				},
				{
					text: "把证据收进交班袋",
					effects: [{
						variable: "trust",
						operation: "add",
						value: 22
					}, {
						variable: "danger",
						operation: "add",
						value: 4
					}],
					addFlags: ["n3_evidence_bagged_for_company"],
					nextEvent: "n3_dc_manager_arrives",
					narration: "交班袋合上时鼓起一瞬，像里面装的不只是纸。"
				},
				{
					text: "拿着19号标签回冷藏室",
					effects: [{
						variable: "kindness",
						operation: "add",
						value: 15
					}, {
						variable: "awareness",
						operation: "add",
						value: 6
					}],
					addFlags: ["n3_19_tag_carried_to_dawn"],
					nextEvent: "n3_dc_old_man_release",
					narration: "标签贴在你掌心，编号下方还有一行快要消失的小字：有人在等。"
				},
				{
					text: "把结论写进老李便签背面",
					effects: [{
						variable: "trust",
						operation: "add",
						value: -18
					}, {
						variable: "awareness",
						operation: "add",
						value: 10
					}],
					addFlags: ["n3_li_note_completed", "truth_fragment"],
					nextEvent: "n3_dc_insider_route",
					narration: "便签背面的病历格线慢慢浮出，像在给你留最后一栏。"
				}
			]
		},
		{
			id: "n3_dc_truth_route",
			phase: "dawn_choice",
			timeMinute: 1704,
			title: "殡仪馆的流程",
			image: FUNERAL_LABEL_BOX$3,
			description: [
				"你终于看懂了：37号柜不是遗体柜，是入口；19号柜不是禁忌，是被困者自己选择的暂避处。",
				"老李的便签从医院病历纸上裁下，因为上一夜的答案没有留在上一夜。",
				"你的名字被写进归档页，是流程发现了新的值班员。"
			],
			choices: [
				{
					text: "把真相写成第三份规则",
					effects: [
						{
							variable: "awareness",
							operation: "set",
							value: 92
						},
						{
							variable: "truthFragments",
							operation: "set",
							value: 12
						},
						{
							variable: "kindness",
							operation: "set",
							value: 40
						},
						{
							variable: "danger",
							operation: "set",
							value: 32
						}
					],
					addFlags: ["n3_truth_rule_written", "truth_fragment"],
					nextEvent: "n3_dc_final_archive",
					narration: "你写下第一句：不要让流程同时得到活人的名字和死者的位置。灯管闪了一下，没有再响。"
				},
				{
					text: "把真相装进公司交班袋",
					effects: [{
						variable: "trust",
						operation: "add",
						value: 28
					}, {
						variable: "awareness",
						operation: "add",
						value: -12
					}],
					addFlags: ["n3_truth_surrendered_to_company"],
					nextEvent: "n3_dc_company_route",
					narration: "交班袋的封口自动粘紧，像一张合上的嘴。"
				},
				{
					text: "把真相拆成便签，留给下一个人",
					effects: [{
						variable: "trust",
						operation: "add",
						value: -28
					}, {
						variable: "kindness",
						operation: "add",
						value: 10
					}],
					addFlags: ["n3_truth_split_into_notes", "truth_fragment"],
					nextEvent: "n3_dc_insider_route",
					narration: "你把长句删短，只留下能救命的部分。每删一字，纸上就多一道指痕。"
				}
			]
		},
		{
			id: "n3_dc_redemption_route",
			phase: "dawn_choice",
			timeMinute: 1718,
			title: "走出19号",
			image: FUNERAL_OLD_MAN$2,
			description: [
				"老人站在冷藏室门口，没有影子，只有一枚贴不牢的标签。",
				"他说自己等了很多晚，等一个人问他要接谁，也等一个人敢承认这里不该只剩流程。",
				"19号柜里没有遗体，只有很多张被退回的接收单。"
			],
			choices: [
				{
					text: "用你的工牌替他压住标签",
					effects: [
						{
							variable: "kindness",
							operation: "set",
							value: 86
						},
						{
							variable: "awareness",
							operation: "set",
							value: 72
						},
						{
							variable: "sanity",
							operation: "set",
							value: 48
						},
						{
							variable: "danger",
							operation: "set",
							value: 28
						}
					],
					addFlags: [
						"trapped_soul_saved",
						"dawn_survived",
						"n3_old_man_released"
					],
					nextEvent: "ending_redemption",
					narration: "工牌贴上去的一刻，19号柜门轻轻弹开，里面吹出的不是冷气，是清晨的风。"
				},
				{
					text: "只送他到接待室门口",
					effects: [{
						variable: "kindness",
						operation: "add",
						value: 12
					}, {
						variable: "danger",
						operation: "add",
						value: -6
					}],
					addFlags: ["n3_old_man_escorted_to_reception"],
					nextEvent: "n3_dc_survival_route",
					narration: "老人没有责怪你，只把标签叠好，放回你手里。标签比刚才轻了。"
				},
				{
					text: "把19号按档案重新封存",
					effects: [{
						variable: "trust",
						operation: "add",
						value: 24
					}, {
						variable: "kindness",
						operation: "add",
						value: -12
					}],
					addFlags: ["n3_19_finally_resealed"],
					nextEvent: "n3_dc_company_route",
					narration: "封条贴平了。老人也变平了，像被压进柜门内侧的一张旧照片。"
				}
			]
		},
		{
			id: "n3_dc_company_route",
			phase: "dawn_choice",
			timeMinute: 1728,
			title: "干净报表",
			image: FUNERAL_DESK$3,
			description: [
				"公司交班模板只有三栏：异常说明、处理结果、值班员签名。",
				"今晚所有声音、标签、升温和名字都能被塞进第一栏。",
				"表格越整齐，馆内越像什么都没有发生过。"
			],
			choices: [
				{
					text: "补齐所有流程，等负责人验收",
					effects: [{
						variable: "trust",
						operation: "add",
						value: 28
					}, {
						variable: "awareness",
						operation: "add",
						value: -8
					}],
					addFlags: ["n3_report_cleaned"],
					nextEvent: "n3_dc_manager_arrives",
					narration: "你把“19号标签脱落”改成“耗材更换”。柜门里传出很轻的一声笑。"
				},
				{
					text: "把异常全部写成设备故障",
					effects: [{
						variable: "trust",
						operation: "add",
						value: 22
					}, {
						variable: "sanity",
						operation: "add",
						value: 4
					}],
					addFlags: ["n3_abnormalities_as_failure"],
					nextEvent: "n3_dc_final_archive",
					narration: "设备故障四个字很省事，省到连死者都不用再有名字。"
				},
				{
					text: "故意留下一处无法解释的空白",
					effects: [{
						variable: "trust",
						operation: "add",
						value: -12
					}, {
						variable: "awareness",
						operation: "add",
						value: 12
					}],
					addFlags: ["n3_blank_left_for_next_shift", "truth_fragment"],
					nextEvent: "n3_dc_insider_route",
					narration: "空白栏像一扇没关严的门。你听见纸后面有人吸了一口气。"
				}
			]
		},
		{
			id: "n3_dc_insider_route",
			phase: "dawn_choice",
			timeMinute: 1738,
			title: "写给下一任",
			image: FUNERAL_DESK$3,
			description: [
				"老李的便签剩下最后一小块空白，大小刚好够写一句话。",
				"你忽然明白便签为什么总是不完整：完整的规则会被流程学走，残缺的提醒才能传下去。",
				"门外的天色发白，值班台下却仍旧很黑。"
			],
			choices: [
				{
					text: "写下“问清他来接谁”",
					effects: [
						{
							variable: "trust",
							operation: "add",
							value: -30
						},
						{
							variable: "kindness",
							operation: "add",
							value: 14
						},
						{
							variable: "awareness",
							operation: "add",
							value: 8
						}
					],
					addFlags: ["n3_next_shift_note_written", "truth_fragment"],
					nextEvent: "n3_dc_final_archive",
					narration: "字迹刚干，便签角落就多出一枚陌生指纹，像下一个人已经碰过它。"
				},
				{
					text: "把公司规程撕掉，塞进37号柜缝",
					effects: [{
						variable: "trust",
						operation: "add",
						value: -34
					}, {
						variable: "danger",
						operation: "add",
						value: 12
					}],
					addFlags: ["n3_manual_hidden_in_37"],
					nextEvent: "n3_dc_loop_route",
					narration: "纸页塞进去后没有落地。柜内传来翻阅声，像有人从昨天读到今天。"
				},
				{
					text: "做一份假交班单误导流程",
					effects: [{
						variable: "trust",
						operation: "add",
						value: -24
					}, {
						variable: "awareness",
						operation: "add",
						value: 14
					}],
					addFlags: ["n3_false_handover_made", "truth_fragment"],
					nextEvent: "n3_dc_dawn_door",
					narration: "你把值班员姓名写成老李。墨水停了一下，像在判断这个人还算不算活着。"
				}
			]
		},
		{
			id: "n3_dc_survival_route",
			phase: "dawn_choice",
			timeMinute: 1748,
			title: "门边的椅子",
			image: FUNERAL_DARK_CORRIDOR$3,
			description: [
				"你把椅子拖到玻璃门旁，背对走廊坐下。",
				"身后有柜门开合的声音，有纸页翻动的声音，还有老人很轻的咳嗽。",
				"每一种声音都像在等你回头。"
			],
			choices: [
				{
					text: "关掉手机，盯住门外的灰光",
					effects: [
						{
							variable: "danger",
							operation: "set",
							value: 35
						},
						{
							variable: "sanity",
							operation: "set",
							value: 62
						},
						{
							variable: "truthFragments",
							operation: "set",
							value: 0
						}
					],
					addFlags: ["dawn_survived", "n3_exit_without_turning"],
					nextEvent: "ending_survive",
					narration: "你把所有声音留在背后。门外第一辆车经过时，玻璃门终于能被推开。"
				},
				{
					text: "带走便签和那页残缺档案",
					effects: [{
						variable: "awareness",
						operation: "add",
						value: 10
					}, {
						variable: "danger",
						operation: "add",
						value: 6
					}],
					addFlags: ["n3_note_and_file_taken", "truth_fragment"],
					nextEvent: "n3_dc_final_archive",
					narration: "档案贴在胸口，隔着衣服发冷，像一块还没融化的冰。"
				},
				{
					text: "回头确认走廊是否真的没人",
					effects: [{
						variable: "sanity",
						operation: "add",
						value: -22
					}, {
						variable: "danger",
						operation: "add",
						value: 20
					}],
					addFlags: ["n3_looked_back_before_dawn"],
					nextEvent: "n3_dc_madness_route",
					narration: "走廊里站满了值班员。他们都没有脸，工牌上却都是你的名字。"
				}
			]
		},
		{
			id: "n3_dc_loop_route",
			phase: "dawn_choice",
			timeMinute: 1756,
			title: "昨天的日期",
			image: FUNERAL_DESK$3,
			description: [
				"电脑屏幕自己亮起，交班系统停在日期栏。",
				"今天的日期被一层水痕盖住，下面露出昨天的数字。",
				"只要按下回车，这一夜就会被改成一次还没发生的值班。"
			],
			choices: [
				{
					text: "把今天改成昨天",
					effects: [{
						variable: "sanity",
						operation: "add",
						value: -8
					}],
					addFlags: ["loop_marker", "n3_yesterday_date_entered"],
					nextEvent: "ending_loop",
					narration: "回车声落下，窗外的灰光往回缩，像有人把黎明折回信封里。"
				},
				{
					text: "删除日期栏里的水痕",
					effects: [{
						variable: "awareness",
						operation: "add",
						value: 12
					}, {
						variable: "sanity",
						operation: "add",
						value: -4
					}],
					addFlags: ["n3_loop_trace_erased", "truth_fragment"],
					nextEvent: "n3_dc_truth_route",
					narration: "水痕被擦开，底下不是日期，是一串柜号：37、19、37、19。"
				},
				{
					text: "让系统记住你的工号",
					effects: [{
						variable: "trust",
						operation: "add",
						value: 12
					}, {
						variable: "danger",
						operation: "add",
						value: 24
					}],
					addFlags: ["n3_badge_number_registered"],
					nextEvent: "n3_dc_death_route",
					narration: "工号录入成功。冷藏室深处立刻有一只柜门弹开。"
				}
			]
		},
		{
			id: "n3_dc_madness_route",
			phase: "dawn_choice",
			timeMinute: 1764,
			title: "名字重影",
			image: FUNERAL_LABEL_BOX$3,
			description: [
				"你在每一张登记表上都看见自己的名字。",
				"有些写着值班员，有些写着遗体接收，有些写着家属签收。",
				"三种身份叠在一起，墨水像冻裂的玻璃。"
			],
			choices: [
				{
					text: "盯着名字，直到它不再像字",
					effects: [{
						variable: "sanity",
						operation: "set",
						value: 0
					}],
					addFlags: ["n3_name_overlap_broke_mind"],
					nextEvent: "ending_madness",
					narration: "名字散成一把黑色的针，扎进你能记住的每一件事里。"
				},
				{
					text: "闭眼数冷柜编号",
					effects: [{
						variable: "sanity",
						operation: "add",
						value: 12
					}, {
						variable: "danger",
						operation: "add",
						value: -6
					}],
					addFlags: ["n3_cabinet_numbers_counted"],
					nextEvent: "n3_dc_survival_route",
					narration: "你数到19时停住，没有继续往下数。停住救了你一次。"
				},
				{
					text: "把名字页撕碎再拼回去",
					effects: [{
						variable: "awareness",
						operation: "add",
						value: 10
					}, {
						variable: "sanity",
						operation: "add",
						value: -12
					}],
					addFlags: ["n3_name_page_reassembled", "truth_fragment"],
					nextEvent: "n3_dc_loop_route",
					narration: "碎片拼回去后，入职日期变成了昨天。你听见墙钟倒走了一秒。"
				}
			]
		},
		{
			id: "n3_dc_death_route",
			phase: "dawn_choice",
			timeMinute: 1772,
			title: "最后一次开柜",
			image: FUNERAL_CABINET$3,
			description: [
				"37号柜又响了。",
				"这次不是心跳，而是有人在柜内用指节敲门，三下，然后停一秒。",
				"声音很熟，像你自己在里面提醒外面的人别开。"
			],
			choices: [
				{
					text: "打开37号柜确认里面是谁",
					effects: [{
						variable: "danger",
						operation: "set",
						value: 100
					}],
					addFlags: ["fatal_event", "n3_37_opened_at_dawn"],
					nextEvent: "ending_death",
					narration: "柜门拉开的瞬间，你看见自己的后背。下一秒，外面的你不见了。"
				},
				{
					text: "后退，不让声音知道你听见了",
					effects: [{
						variable: "danger",
						operation: "add",
						value: -12
					}, {
						variable: "awareness",
						operation: "add",
						value: 6
					}],
					addFlags: ["n3_37_refused_at_dawn"],
					nextEvent: "n3_dc_survival_route",
					narration: "敲门声停了。柜内有人笑了一下，很轻，很失望。"
				},
				{
					text: "把耳朵贴到19号柜上",
					effects: [{
						variable: "kindness",
						operation: "add",
						value: 10
					}, {
						variable: "danger",
						operation: "add",
						value: 10
					}],
					addFlags: ["n3_19_listened_at_dawn"],
					nextEvent: "n3_dc_old_man_release",
					narration: "19号柜里没有心跳，只有老人问：“你还记得我来接谁吗？”"
				}
			]
		},
		{
			id: "n3_dc_final_archive",
			phase: "dawn_choice",
			timeMinute: 1780,
			title: "最后一盒档案",
			image: FUNERAL_LABEL_BOX$3,
			description: [
				"档案柜只剩最后一个空位，标签写着“夜班临时人员”。",
				"你可以把今晚塞进去，也可以让它缺一块。",
				"缺口会留下危险，也会留下后来者能看见的光。"
			],
			choices: [
				{
					text: "盖下“未完成”章",
					effects: [
						{
							variable: "awareness",
							operation: "set",
							value: 90
						},
						{
							variable: "truthFragments",
							operation: "set",
							value: 12
						},
						{
							variable: "kindness",
							operation: "set",
							value: 42
						},
						{
							variable: "danger",
							operation: "set",
							value: 30
						}
					],
					addFlags: ["n3_archive_marked_unfinished", "truth_fragment"],
					nextEvent: "n3_dc_last_choice",
					narration: "红章缺了一半。档案柜里所有纸页同时松了一口气。"
				},
				{
					text: "盖下“已完成”章",
					effects: [{
						variable: "trust",
						operation: "add",
						value: 26
					}, {
						variable: "awareness",
						operation: "add",
						value: -8
					}],
					addFlags: ["n3_archive_marked_complete"],
					nextEvent: "n3_dc_manager_arrives",
					narration: "完整的红章像一块封死的伤口，盖住了你所有犹豫。"
				},
				{
					text: "不盖章，把档案藏进便签夹层",
					effects: [{
						variable: "trust",
						operation: "add",
						value: -24
					}, {
						variable: "kindness",
						operation: "add",
						value: 8
					}],
					addFlags: ["n3_archive_hidden_in_note"],
					nextEvent: "n3_dc_insider_route",
					narration: "便签变厚了一点，像藏住了一枚还没烧完的骨灰。"
				},
				{
					text: "烧掉名字页，只留下灰",
					effects: [{
						variable: "sanity",
						operation: "add",
						value: 6
					}, {
						variable: "danger",
						operation: "add",
						value: -8
					}],
					addFlags: ["n3_name_page_burned_at_dawn"],
					nextEvent: "n3_dc_dawn_door",
					narration: "灰落进烟灰缸，拼出一个很淡的李字，很快又散了。"
				}
			]
		},
		{
			id: "n3_dc_dawn_door",
			phase: "dawn_choice",
			timeMinute: 1788,
			title: "玻璃门",
			image: FUNERAL_DARK_CORRIDOR$3,
			description: [
				"05:48，玻璃门外出现第一道真正的晨光。",
				"门把手冰冷，但已经能转动。",
				"你身后还有许多没处理完的声音。活下去，有时只是先不回答它们。"
			],
			choices: [
				{
					text: "推门离开，不回头",
					effects: [
						{
							variable: "danger",
							operation: "set",
							value: 34
						},
						{
							variable: "sanity",
							operation: "set",
							value: 64
						},
						{
							variable: "truthFragments",
							operation: "set",
							value: 0
						}
					],
					addFlags: ["dawn_survived", "n3_left_without_looking_back"],
					nextEvent: "ending_survive",
					narration: "门轴响了一声。你没有回头，所以不知道馆里的灯是不是全灭了。"
				},
				{
					text: "等负责人来接班",
					effects: [{
						variable: "trust",
						operation: "add",
						value: 18
					}, {
						variable: "sanity",
						operation: "add",
						value: 3
					}],
					addFlags: ["n3_waited_for_manager"],
					nextEvent: "n3_dc_manager_arrives",
					narration: "晨光停在门外，不进来。它像也在等那个人签字。"
				},
				{
					text: "看向门外那个和你一样的人",
					effects: [{
						variable: "awareness",
						operation: "add",
						value: 12
					}, {
						variable: "sanity",
						operation: "add",
						value: -18
					}],
					addFlags: ["n3_saw_self_outside"],
					nextEvent: "n3_dc_loop_route",
					narration: "门外的你抬手，按在玻璃上。掌心正好盖住你的工牌号。"
				},
				{
					text: "回去确认老人是否还在",
					effects: [{
						variable: "kindness",
						operation: "add",
						value: 18
					}, {
						variable: "danger",
						operation: "add",
						value: 5
					}],
					addFlags: ["n3_returned_for_old_man"],
					nextEvent: "n3_dc_old_man_release",
					narration: "你一转身，19号柜的标签从值班台上飘了起来。"
				}
			]
		},
		{
			id: "n3_dc_manager_arrives",
			phase: "dawn_choice",
			timeMinute: 1794,
			title: "接班的人",
			image: FUNERAL_DESK$3,
			description: [
				"05:54，负责人准时出现，黑伞上没有雨。",
				"他没问你害不害怕，只看交班袋和档案章。",
				"他的工牌背面也贴着一小片病历纸，边角写着一个8字开头的编号。"
			],
			choices: [
				{
					text: "签下干净的公司交班单",
					effects: [
						{
							variable: "trust",
							operation: "set",
							value: 90
						},
						{
							variable: "awareness",
							operation: "set",
							value: 20
						},
						{
							variable: "truthFragments",
							operation: "set",
							value: 0
						}
					],
					addFlags: ["shift_completed", "n3_clean_handover_signed"],
					nextEvent: "ending_corporate",
					narration: "负责人满意地点头。你胸前的工牌变重了一点，像被盖进了某个看不见的章。"
				},
				{
					text: "递出一份缺页交班单",
					effects: [
						{
							variable: "trust",
							operation: "set",
							value: -90
						},
						{
							variable: "awareness",
							operation: "set",
							value: 65
						},
						{
							variable: "sanity",
							operation: "set",
							value: 55
						}
					],
					addFlags: ["shift_completed", "n3_missing_page_handover"],
					nextEvent: "ending_insider",
					narration: "他看见缺页，脸上的笑停了一秒。你知道自己已经站到公司流程的背面。"
				},
				{
					text: "问他老李去了哪家医院",
					effects: [{
						variable: "awareness",
						operation: "add",
						value: 20
					}, {
						variable: "trust",
						operation: "add",
						value: -12
					}],
					addFlags: ["n3_asked_manager_about_li", "truth_fragment"],
					nextEvent: "n3_dc_truth_route",
					narration: "负责人第一次抬头看你。黑伞下方滴下一滴消毒水。"
				},
				{
					text: "拒绝签字",
					effects: [{
						variable: "danger",
						operation: "add",
						value: 24
					}, {
						variable: "sanity",
						operation: "add",
						value: -10
					}],
					addFlags: ["n3_refused_manager_signature"],
					nextEvent: "n3_dc_death_route",
					narration: "负责人把笔收回去。你听见身后37号柜自己解锁。"
				}
			]
		},
		{
			id: "n3_dc_old_man_release",
			phase: "dawn_choice",
			timeMinute: 1796,
			title: "19号的名字",
			image: FUNERAL_OLD_MAN$2,
			description: [
				"老人站在19号柜前，手里攥着那张总贴不牢的标签。",
				"标签背面有一个名字，被冻得很浅，像一口气就能吹散。",
				"他说：“我不是要走。我是来接还没被写完的人。”"
			],
			choices: [
				{
					text: "念出标签背面的名字",
					effects: [{
						variable: "kindness",
						operation: "add",
						value: 30
					}, {
						variable: "awareness",
						operation: "add",
						value: 14
					}],
					addFlags: ["trapped_soul_saved", "n3_19_name_spoken"],
					nextEvent: "n3_dc_redemption_route",
					narration: "名字出口时，冷藏室里所有柜门都轻轻震了一下，像很多人同时醒来。"
				},
				{
					text: "承认自己只想活到天亮",
					effects: [{
						variable: "sanity",
						operation: "add",
						value: 8
					}, {
						variable: "danger",
						operation: "add",
						value: -8
					}],
					addFlags: ["n3_old_man_truthfully_refused"],
					nextEvent: "n3_dc_survival_route",
					narration: "老人点点头，把标签放在你脚边。它没有再追上来。"
				},
				{
					text: "问老人老李是不是也来过这里",
					effects: [{
						variable: "awareness",
						operation: "add",
						value: 16
					}, {
						variable: "kindness",
						operation: "add",
						value: 8
					}],
					addFlags: ["n3_li_at_funeral_confirmed", "truth_fragment"],
					nextEvent: "n3_dc_sort_evidence",
					narration: "老人看向走廊尽头，说：“他写完第八条，就被叫回去了。”"
				}
			]
		},
		{
			id: "n3_dc_last_choice",
			phase: "dawn_choice",
			timeMinute: 1799,
			title: "最后一分钟",
			image: FUNERAL_COLD_ROOM$3,
			description: [
				"05:59，殡仪馆外传来第一辆公交车的刹车声。",
				"所有规则、便签、档案和柜门都在这一分钟里安静下来。",
				"你知道选择已经不多，但每一种都会把你变成不同的记录。"
			],
			choices: [
				{
					text: "把第三份规则贴在交班台上",
					effects: [
						{
							variable: "awareness",
							operation: "set",
							value: 92
						},
						{
							variable: "truthFragments",
							operation: "set",
							value: 12
						},
						{
							variable: "kindness",
							operation: "set",
							value: 40
						},
						{
							variable: "danger",
							operation: "set",
							value: 26
						}
					],
					addFlags: ["n3_truth_completed", "dawn_survived"],
					nextEvent: "ending_truth",
					narration: "纸贴上去后，所有柜号都短暂变成了人的名字。你终于能看见流程真正的形状。"
				},
				{
					text: "放19号柜里的老人离开",
					effects: [
						{
							variable: "kindness",
							operation: "set",
							value: 88
						},
						{
							variable: "awareness",
							operation: "set",
							value: 72
						},
						{
							variable: "sanity",
							operation: "set",
							value: 50
						}
					],
					addFlags: [
						"trapped_soul_saved",
						"dawn_survived",
						"n3_final_release"
					],
					nextEvent: "ending_redemption",
					narration: "老人走过你身边时，身上没有冷气，只有很淡的纸灰味。十九号柜空了。"
				},
				{
					text: "签署公司版“本夜无异常”",
					effects: [
						{
							variable: "trust",
							operation: "set",
							value: 90
						},
						{
							variable: "awareness",
							operation: "set",
							value: 18
						},
						{
							variable: "truthFragments",
							operation: "set",
							value: 0
						}
					],
					addFlags: ["shift_completed", "n3_no_abnormality_signed"],
					nextEvent: "ending_corporate",
					narration: "签字笔很顺滑，顺滑得像从来没有写过任何人的真名。"
				},
				{
					text: "把缺页便签塞进下一本规程",
					effects: [
						{
							variable: "trust",
							operation: "set",
							value: -90
						},
						{
							variable: "awareness",
							operation: "set",
							value: 66
						},
						{
							variable: "sanity",
							operation: "set",
							value: 54
						}
					],
					addFlags: ["shift_completed", "n3_next_manual_seeded"],
					nextEvent: "ending_insider",
					narration: "便签藏进去的一刻，你听见老李在很远的地方咳了一声，像在确认交接完成。"
				},
				{
					text: "空手推门离开",
					effects: [
						{
							variable: "danger",
							operation: "set",
							value: 34
						},
						{
							variable: "sanity",
							operation: "set",
							value: 64
						},
						{
							variable: "truthFragments",
							operation: "set",
							value: 0
						}
					],
					addFlags: ["dawn_survived", "n3_final_exit_empty_handed"],
					nextEvent: "ending_survive",
					narration: "你什么都没带走。晨光照在手上，手背上没有编号，也没有标签。"
				},
				{
					text: "把日期改回昨天",
					effects: [{
						variable: "sanity",
						operation: "add",
						value: -6
					}],
					addFlags: ["loop_marker", "n3_final_yesterday"],
					nextEvent: "ending_loop",
					narration: "墙钟倒退一格。你闻到刚进馆时那股冷消毒水味。夜班重新开始。"
				},
				{
					text: "承认登记表上所有名字都是你",
					effects: [{
						variable: "sanity",
						operation: "set",
						value: 0
					}],
					addFlags: ["n3_final_names_accepted"],
					nextEvent: "ending_madness",
					narration: "名字们同时抬头。你听见自己的声音从每一页纸里回答：到。"
				},
				{
					text: "打开37号柜，接替里面的人",
					effects: [{
						variable: "danger",
						operation: "set",
						value: 100
					}],
					addFlags: ["fatal_event", "n3_final_37_replaced"],
					nextEvent: "ending_death",
					narration: "柜内伸出一只手，温度和你的手一模一样。它把你轻轻拉了进去。"
				}
			]
		}
	];
	//#endregion
	//#region src/data/events/night3/dawn-hell.ts
	var FUNERAL_DESK$2 = "images/generated/funeral_desk.webp";
	var FUNERAL_COLD_ROOM$2 = "images/generated/funeral_cold_room.webp";
	var FUNERAL_CABINET$2 = "images/generated/funeral_cabinet_19.webp";
	var FUNERAL_LABEL_BOX$2 = "images/generated/funeral_label_box.webp";
	var FUNERAL_DARK_CORRIDOR$2 = "images/generated/funeral_dark_corridor.webp";
	var FUNERAL_OLD_MAN$1 = "images/generated/funeral_old_man_cabinet.webp";
	var n3DawnHellEvents = [
		{
			id: "n3_dh_two_am_lights",
			phase: "dawn_hell",
			timeMinute: 1560,
			title: "凌晨两点",
			image: FUNERAL_DARK_CORRIDOR$2,
			description: ["2:00，走廊灯同时亮到刺眼，冷藏柜的金属边缘泛出白光。", "第二排灯的开关在你掌心下轻轻发抖。"],
			choices: [{
				text: "按便签关掉第二排灯",
				effects: [{
					variable: "awareness",
					operation: "add",
					value: 8
				}, {
					variable: "danger",
					operation: "add",
					value: -8
				}],
				addFlags: ["n3_second_row_off_at_two"],
				nextEvent: "n3_dh_second_row_dark",
				narration: "第二排灯灭掉后，最深处那间房像被黑暗重新缝回墙里。"
			}, {
				text: "按规程保持灯光全亮",
				effects: [{
					variable: "trust",
					operation: "add",
					value: 12
				}, {
					variable: "danger",
					operation: "add",
					value: 14
				}],
				addFlags: ["n3_lights_all_on_at_two"],
				nextEvent: "n3_dh_second_row_dark",
				narration: "灯光越亮，冷藏柜里的影子越清楚，每一格都像有人站着。"
			}]
		},
		{
			id: "n3_dh_second_row_dark",
			phase: "dawn_hell",
			timeMinute: 1566,
			title: "第二排黑暗",
			image: FUNERAL_DARK_CORRIDOR$2,
			description: ["第二排灯下的黑暗没有扩散，只静静横在走廊中间。", "你听见黑暗里有人数数，从一数到十九，又从十九倒回一。"],
			choices: [{
				text: "沿黑暗边缘走过去",
				effects: [{
					variable: "awareness",
					operation: "add",
					value: 7
				}, {
					variable: "sanity",
					operation: "add",
					value: -3
				}],
				addFlags: ["n3_walked_dark_edge"],
				nextEvent: "n3_dh_inventory_count",
				narration: "你的影子留在灯外，比你晚一步才跟上来。"
			}, {
				text: "打开手机照明",
				effects: [{
					variable: "trust",
					operation: "add",
					value: 6
				}, {
					variable: "danger",
					operation: "add",
					value: 10
				}],
				addFlags: ["n3_phone_light_used"],
				nextEvent: "n3_dh_inventory_count",
				narration: "手机光照进黑暗，照出一排没有脸的家属。"
			}]
		},
		{
			id: "n3_dh_inventory_count",
			phase: "dawn_hell",
			timeMinute: 1574,
			title: "例行清点",
			image: FUNERAL_CABINET$2,
			description: ["清点从1号柜开始。每拉开一次目视窗，里面的白布都比上一次更像人脸。", "清到19号时，你发现登记表的编号跳到了20号。"],
			choices: [{
				text: "照规程补上19号记录",
				effects: [{
					variable: "trust",
					operation: "add",
					value: 12
				}, {
					variable: "danger",
					operation: "add",
					value: 12
				}],
				addFlags: ["n3_19_record_repaired"],
				nextEvent: "n3_dh_extra_item_cross",
				narration: "你写下19，柜门里立刻响起很轻的一声“不”。"
			}, {
				text: "跳过19号，继续清点",
				effects: [{
					variable: "awareness",
					operation: "add",
					value: 8
				}, {
					variable: "kindness",
					operation: "add",
					value: 8
				}],
				addFlags: ["n3_19_skipped_by_note"],
				nextEvent: "n3_dh_extra_item_cross",
				narration: "你绕过19号时，落在地上的标签轻轻贴住你的鞋尖，又松开。"
			}]
		},
		{
			id: "n3_dh_extra_item_cross",
			phase: "dawn_hell",
			timeMinute: 1582,
			title: "划掉多项",
			image: FUNERAL_LABEL_BOX$2,
			description: ["清点表末尾多出三行空白条目，姓名栏都盖着半枚红章。", "半枚红章拼起来，像“已归档”的前两个字。"],
			choices: [{
				text: "把多出来的条目逐一划掉",
				effects: [{
					variable: "awareness",
					operation: "add",
					value: 8
				}, {
					variable: "danger",
					operation: "add",
					value: -5
				}],
				addFlags: ["n3_extra_items_crossed"],
				nextEvent: "n3_dh_19_cabinet_waits",
				narration: "每划掉一行，走廊深处就少一声呼吸。"
			}, {
				text: "留下条目拍照存证",
				effects: [{
					variable: "awareness",
					operation: "add",
					value: 12
				}, {
					variable: "danger",
					operation: "add",
					value: 8
				}],
				addFlags: ["n3_extra_items_preserved", "truth_fragment"],
				nextEvent: "n3_dh_19_cabinet_waits",
				narration: "照片里三行空白都有姓名，其中一个名字和你差一个字。"
			}]
		},
		{
			id: "n3_dh_19_cabinet_waits",
			phase: "dawn_hell",
			timeMinute: 1591,
			title: "19号柜在等",
			image: FUNERAL_OLD_MAN$1,
			description: ["19号柜没有响，也没有动。", "它只是比周围所有柜子都更安静，安静得像一个老人把话咽回去很多年。"],
			choices: [
				{
					text: "伸手确认柜门是否锁好",
					effects: [{
						variable: "danger",
						operation: "add",
						value: 18
					}, {
						variable: "awareness",
						operation: "add",
						value: 5
					}],
					addFlags: ["n3_19_cabinet_touched"],
					nextEvent: "n3_dh_dark_steps",
					narration: "你的手刚碰到柜门，里面就有另一只手隔着金属贴上来。"
				},
				{
					text: "隔着柜门问“你还想走吗”",
					when: {
						type: "or",
						children: [{
							type: "flag",
							flag: "old_man_acknowledged"
						}, {
							type: "flag",
							flag: "n3_19_tag_respected"
						}]
					},
					effects: [{
						variable: "kindness",
						operation: "add",
						value: 16
					}, {
						variable: "awareness",
						operation: "add",
						value: 8
					}],
					addFlags: ["n3_19_old_man_spoken", "truth_fragment"],
					nextEvent: "n3_dh_dark_steps",
					narration: "柜里没有回答。地上的标签却慢慢翻到背面，露出一个“想”。"
				},
				{
					text: "后退三步，不碰19号",
					effects: [{
						variable: "danger",
						operation: "add",
						value: -5
					}, {
						variable: "sanity",
						operation: "add",
						value: 2
					}],
					addFlags: ["n3_19_cabinet_left"],
					nextEvent: "n3_dh_dark_steps",
					narration: "你退开后，冷藏室里的白雾也跟着退了一点。"
				}
			]
		},
		{
			id: "n3_dh_dark_steps",
			phase: "dawn_hell",
			timeMinute: 1602,
			title: "黑暗里的脚步",
			image: FUNERAL_DARK_CORRIDOR$2,
			description: ["第二排灯灭着，黑暗里却传来清楚的脚步声。", "脚步停在你背后，一道苍老的声音问：“我是不是还欠一个名字？”"],
			choices: [{
				text: "回答“你在19号”",
				effects: [{
					variable: "kindness",
					operation: "add",
					value: 12
				}, {
					variable: "awareness",
					operation: "add",
					value: 6
				}],
				addFlags: ["n3_old_man_named_19"],
				nextEvent: "n3_dh_temperature_six",
				narration: "脚步声绕过你，向19号柜走去，像终于找到了路。"
			}, {
				text: "沉默不答，继续清点",
				effects: [{
					variable: "trust",
					operation: "add",
					value: 8
				}, {
					variable: "sanity",
					operation: "add",
					value: -5
				}],
				addFlags: ["n3_dark_steps_ignored"],
				nextEvent: "n3_dh_temperature_six",
				narration: "脚步声没有离开，只是学着你的节奏继续走。"
			}]
		},
		{
			id: "n3_dh_temperature_six",
			phase: "dawn_hell",
			timeMinute: 1615,
			title: "零下六度",
			image: FUNERAL_COLD_ROOM$2,
			description: ["温度突然跌到零下六度以下，报警灯这才迟缓地亮起。", "红光扫过冷藏柜，所有标签都短暂变成同一个名字。"],
			choices: [{
				text: "按规程立即上报",
				effects: [{
					variable: "trust",
					operation: "add",
					value: 15
				}, {
					variable: "danger",
					operation: "add",
					value: 10
				}],
				addFlags: ["n3_minus_six_reported"],
				nextEvent: "n3_dh_visitor_returns",
				narration: "馆务中心回复：已收到你的遗体异常报告。"
			}, {
				text: "关掉报警，照便签不处理",
				effects: [{
					variable: "awareness",
					operation: "add",
					value: 9
				}, {
					variable: "danger",
					operation: "add",
					value: -4
				}],
				addFlags: ["n3_minus_six_muted"],
				nextEvent: "n3_dh_visitor_returns",
				narration: "报警声停下后，你听见某个柜门里面传来一句“谢谢”。"
			}]
		},
		{
			id: "n3_dh_visitor_returns",
			phase: "dawn_hell",
			timeMinute: 1624,
			title: "访客回来",
			image: FUNERAL_DESK$2,
			soundEffect: "door-chime",
			description: ["黑夹克访客又站在玻璃门外，这次他手里捧着一束白菊。", "他隔着门说：“我想起来了，我来接值班员。”"],
			choices: [
				{
					text: "开门让他进来",
					effects: [{
						variable: "danger",
						operation: "add",
						value: 35
					}, {
						variable: "sanity",
						operation: "add",
						value: -10
					}],
					addFlags: ["n3_visitor_invited"],
					nextEvent: "n3_dh_archive_start",
					narration: "门打开后，白菊的香味像湿纸一样贴住你的喉咙。"
				},
				{
					text: "问他值班员叫什么",
					effects: [{
						variable: "awareness",
						operation: "add",
						value: 10
					}, {
						variable: "danger",
						operation: "add",
						value: -5
					}],
					addFlags: ["n3_visitor_name_challenged", "truth_fragment"],
					nextEvent: "n3_dh_archive_start",
					narration: "他张了张嘴，吐出的不是名字，而是一枚没盖完的红章。"
				},
				{
					text: "把门反锁，拉上帘子",
					effects: [{
						variable: "trust",
						operation: "add",
						value: -10
					}, {
						variable: "sanity",
						operation: "add",
						value: -2
					}],
					addFlags: ["n3_visitor_locked_out"],
					nextEvent: "n3_dh_archive_start",
					narration: "帘子外面安静下来，只剩白菊的影子还留在玻璃上。"
				}
			]
		},
		{
			id: "n3_dh_archive_start",
			phase: "dawn_hell",
			timeMinute: 1636,
			title: "归档开始",
			image: FUNERAL_LABEL_BOX$2,
			description: ["黎明前必须完成所有文件归档。档案柜自己弹开，露出一摞厚厚的登记表。", "第一页是37号柜，第二页是19号柜，第三页没有编号。"],
			choices: [{
				text: "按公司模板整理归档",
				effects: [{
					variable: "trust",
					operation: "add",
					value: 15
				}, {
					variable: "awareness",
					operation: "add",
					value: -4
				}],
				addFlags: ["n3_archive_by_template"],
				nextEvent: "n3_name_in_files",
				narration: "模板自动填满空格，连你没有见过的姓名也变得工整。"
			}, {
				text: "先检查每页背面的压痕",
				effects: [{
					variable: "awareness",
					operation: "add",
					value: 12
				}, {
					variable: "sanity",
					operation: "add",
					value: -3
				}],
				addFlags: ["n3_archive_imprints_checked", "truth_fragment"],
				nextEvent: "n3_name_in_files",
				narration: "压痕都是同一个句子：不要让第八条写完。"
			}]
		},
		{
			id: "n3_name_in_files",
			phase: "dawn_hell",
			timeMinute: 1645,
			title: "你的名字",
			image: FUNERAL_LABEL_BOX$2,
			description: [
				"归档文件时，你发现最后一份登记表上写着一个很熟悉的名字——你的名字。",
				"职位一栏写“值班员”，入职日期是今天。",
				"表格右下角盖着红章：长安殡仪馆已归档。"
			],
			choices: [{
				text: "把那页撕掉",
				effects: [{
					variable: "sanity",
					operation: "add",
					value: -5
				}, {
					variable: "awareness",
					operation: "add",
					value: 15
				}],
				addFlags: ["name_torn"],
				nextEvent: "n3_dh_torn_page_echo",
				narration: "纸页撕开时，红章断成两半。冷藏室里有人同时吸了一口气。"
			}, {
				text: "留着研究",
				effects: [{
					variable: "awareness",
					operation: "add",
					value: 20
				}, {
					variable: "danger",
					operation: "add",
					value: 10
				}],
				addFlags: ["name_preserved", "truth_fragment"],
				nextEvent: "n3_dh_torn_page_echo",
				narration: "你的名字在纸上微微鼓起，像正从墨水下面长出来。"
			}]
		},
		{
			id: "n3_dh_torn_page_echo",
			phase: "dawn_hell",
			timeMinute: 1654,
			title: "撕页回声",
			image: FUNERAL_LABEL_BOX$2,
			description: ["档案柜深处传来纸张被反复撕开的声音。", "每撕一次，值班台上的工牌就轻轻跳一下，像有人在练习拿走你的名字。"],
			choices: [{
				text: "把撕下的纸塞进衣袋",
				effects: [{
					variable: "awareness",
					operation: "add",
					value: 8
				}, {
					variable: "sanity",
					operation: "add",
					value: -3
				}],
				addFlags: ["n3_torn_page_kept", "truth_fragment"],
				nextEvent: "n3_dh_cabinet_37_heartbeat",
				narration: "纸在衣袋里变冷，冷得像一小片柜门。"
			}, {
				text: "把纸烧掉，只留灰烬",
				effects: [{
					variable: "danger",
					operation: "add",
					value: -6
				}, {
					variable: "trust",
					operation: "add",
					value: -5
				}],
				addFlags: ["n3_torn_page_burned"],
				nextEvent: "n3_dh_cabinet_37_heartbeat",
				narration: "灰烬落在桌上，自动排成“未完成归档”五个字。"
			}]
		},
		{
			id: "n3_dh_cabinet_37_heartbeat",
			phase: "dawn_hell",
			timeMinute: 1662,
			title: "37号再次心跳",
			image: FUNERAL_CABINET$2,
			soundEffect: "storage-thud",
			description: ["37号柜的心跳声又响起来，比午夜更近。", "这一次，心跳不是从柜里传出，而是从档案柜里、从登记表里、从你的工牌背面传出。"],
			choices: [
				{
					text: "打开37号柜，彻底确认",
					effects: [{
						variable: "danger",
						operation: "add",
						value: 30
					}, {
						variable: "awareness",
						operation: "add",
						value: 10
					}],
					addFlags: ["n3_37_opened_at_hell", "forbidden_space_entered"],
					nextEvent: "n3_dh_old_man_choice",
					narration: "柜里没有遗体，只有一条亮着白灯的医院走廊。"
				},
				{
					text: "把37号封条重新压紧",
					effects: [{
						variable: "danger",
						operation: "add",
						value: -5
					}, {
						variable: "sanity",
						operation: "add",
						value: 2
					}],
					addFlags: ["n3_37_seal_pressed"],
					nextEvent: "n3_dh_old_man_choice",
					narration: "封条贴住后，心跳声退回很远，像一扇门被暂时关上。"
				},
				{
					text: "把医院病历纸贴在封条上",
					when: {
						type: "flag",
						flag: "li_hospital_connection"
					},
					effects: [{
						variable: "awareness",
						operation: "add",
						value: 14
					}, {
						variable: "sanity",
						operation: "add",
						value: -4
					}],
					addFlags: ["n3_hospital_link_proved", "truth_fragment"],
					nextEvent: "n3_dh_old_man_choice",
					narration: "病历纸上的残字和封条重合，拼出“长安殡仪馆收治”。"
				}
			]
		},
		{
			id: "n3_dh_old_man_choice",
			phase: "dawn_hell",
			timeMinute: 1670,
			title: "老人站在19号前",
			image: FUNERAL_OLD_MAN$1,
			description: ["老人站在19号柜前，手里拿着那张总贴不牢的标签。", "他说：“他们说我等的人会来。可我等到的，都是值班员。”"],
			choices: [
				{
					text: "把标签交还给他",
					when: {
						type: "or",
						children: [{
							type: "flag",
							flag: "old_man_acknowledged"
						}, {
							type: "flag",
							flag: "n3_old_man_named_19"
						}]
					},
					effects: [{
						variable: "kindness",
						operation: "add",
						value: 18
					}, {
						variable: "awareness",
						operation: "add",
						value: 10
					}],
					addFlags: ["n3_old_man_label_returned", "truth_fragment"],
					nextEvent: "n3_dh_archive_stamp",
					narration: "老人把标签贴在自己胸口。19号柜第一次没有反抗。"
				},
				{
					text: "按档案把19号重新封存",
					effects: [{
						variable: "trust",
						operation: "add",
						value: 14
					}, {
						variable: "danger",
						operation: "add",
						value: 12
					}],
					addFlags: ["n3_19_resealed_final"],
					nextEvent: "n3_dh_archive_stamp",
					narration: "封存条贴上去后，老人站在原地，像一张还没有被归档的照片。"
				},
				{
					text: "告诉他“黎明前我带你走”",
					effects: [{
						variable: "kindness",
						operation: "add",
						value: 20
					}, {
						variable: "trust",
						operation: "add",
						value: -10
					}],
					addFlags: ["n3_promised_old_man_release"],
					nextEvent: "n3_dh_archive_stamp",
					narration: "老人点点头，走廊里所有脚步声都轻了一些。"
				}
			]
		},
		{
			id: "n3_dh_archive_stamp",
			phase: "dawn_hell",
			timeMinute: 1676,
			title: "归档印章",
			image: FUNERAL_LABEL_BOX$2,
			description: ["红色印章躺在档案盒边，印面潮湿，像刚从肉里取出来。", "只要盖下去，今晚所有文件都会变成“已完成”。"],
			choices: [{
				text: "盖章完成归档",
				effects: [{
					variable: "trust",
					operation: "add",
					value: 18
				}, {
					variable: "danger",
					operation: "add",
					value: 8
				}],
				addFlags: ["n3_archive_stamped"],
				nextEvent: "n3_dh_before_four",
				narration: "红章落下，桌面轻轻一震，像有什么东西被压进纸里。"
			}, {
				text: "把印章扣在空白处，不盖完整",
				effects: [{
					variable: "awareness",
					operation: "add",
					value: 10
				}, {
					variable: "danger",
					operation: "add",
					value: -4
				}],
				addFlags: ["n3_archive_stamp_blocked", "truth_fragment"],
				nextEvent: "n3_dh_before_four",
				narration: "红章缺了一角，档案柜深处传来一阵混乱的翻页声。"
			}]
		},
		{
			id: "n3_dh_before_four",
			phase: "dawn_hell",
			timeMinute: 1679,
			title: "四点以前",
			image: FUNERAL_COLD_ROOM$2,
			description: ["3:59，走廊第二排灯自己恢复微光。", "馆内的寒意开始退到柜门后面，像所有东西都在等最后两小时的判决。"],
			choices: [{
				text: "带着档案回值班台",
				effects: [{
					variable: "sanity",
					operation: "add",
					value: 3
				}, {
					variable: "awareness",
					operation: "add",
					value: 4
				}],
				addFlags: ["n3_returned_to_desk_before_dawn"],
				nextEvent: "n3_dc_four_am",
				narration: "你走出冷藏室时，19号柜门内侧传来很轻的一声敲击。"
			}, {
				text: "留在冷藏室门口等第一缕天光",
				effects: [{
					variable: "kindness",
					operation: "add",
					value: 6
				}, {
					variable: "sanity",
					operation: "add",
					value: -2
				}],
				addFlags: ["n3_waited_by_cold_room"],
				nextEvent: "n3_dc_four_am",
				narration: "白雾围着你的脚踝，没有再往上爬。"
			}]
		}
	];
	//#endregion
	//#region src/data/events/night3/dusk.ts
	var FUNERAL_DESK$1 = "images/generated/funeral_desk.webp";
	var FUNERAL_COLD_ROOM$1 = "images/generated/funeral_cold_room.webp";
	var FUNERAL_CABINET$1 = "images/generated/funeral_cabinet_19.webp";
	var FUNERAL_LABEL_BOX$1 = "images/generated/funeral_label_box.webp";
	var FUNERAL_DARK_CORRIDOR$1 = "images/generated/funeral_dark_corridor.webp";
	var n3DuskEvents = [
		{
			id: "n3_d_handover_log",
			phase: "dusk",
			timeMinute: 1325,
			title: "交班记录",
			image: FUNERAL_DESK$1,
			description: ["交班册摊在值班台上，上一班只写了四个字：柜门正常。", "笔尖停在37号柜那一行，墨水还湿，像有人刚刚从这里离开。"],
			choices: [{
				text: "按交班册逐项核对",
				effects: [{
					variable: "trust",
					operation: "add",
					value: 8
				}, {
					variable: "danger",
					operation: "add",
					value: 2
				}],
				addFlags: ["n3_handover_logged"],
				nextEvent: "n3_li_smell_clue",
				narration: "你把“柜门正常”抄了一遍，字迹却比上一行浅。"
			}, {
				text: "先翻老李留下的便签",
				effects: [{
					variable: "awareness",
					operation: "add",
					value: 6
				}, {
					variable: "trust",
					operation: "add",
					value: -4
				}],
				addFlags: ["n3_li_note_prioritized"],
				nextEvent: "n3_li_smell_clue",
				narration: "便签被压在空茶杯下面，杯底有一圈很淡的白色水痕。"
			}]
		},
		{
			id: "n3_li_smell_clue",
			phase: "dusk",
			timeMinute: 1330,
			title: "便签的气味",
			image: FUNERAL_DESK$1,
			description: [
				"你翻看老李的便签，纸面有一股消毒水味，不像殡仪馆常用的味道，更像医院走廊。",
				"纸背印着被裁掉的病历格线。最后一条便签被撕掉了，只剩墨水渗透的压痕。",
				"压痕是一个8字开头的条目，后面的字被人用指甲刮花，辨认不出来。"
			],
			choices: [{
				text: "仔细研究气味和纸张来源",
				effects: [{
					variable: "awareness",
					operation: "add",
					value: 12
				}],
				addFlags: ["author_fate_clue", "li_hospital_connection"],
				nextEvent: "n3_d_cold_room_first",
				narration: "你在纸角看见“仁爱医院”四个淡字，像从上一夜渗到这一夜。"
			}, {
				text: "把便签夹好，继续工作",
				effects: [{
					variable: "trust",
					operation: "add",
					value: 3
				}],
				addFlags: ["n3_li_note_put_away"],
				nextEvent: "n3_d_cold_room_first",
				narration: "便签被夹进规程时，纸页里传出很轻的摩擦声。"
			}]
		},
		{
			id: "n3_d_cold_room_first",
			phase: "dusk",
			timeMinute: 1336,
			title: "第一次巡冷藏室",
			image: FUNERAL_COLD_ROOM$1,
			description: ["冷藏室门缝往外吐白雾，温度表停在零下四度。", "三排柜门沉默地贴在墙上，编号像一排闭着的眼睛。"],
			choices: [{
				text: "按规程记录温度并上报正常",
				effects: [{
					variable: "trust",
					operation: "add",
					value: 8
				}, {
					variable: "awareness",
					operation: "add",
					value: -2
				}],
				addFlags: ["n3_cold_room_logged"],
				nextEvent: "n3_d_cabinet_37_register",
				narration: "系统自动回执：本馆夜间温度稳定。"
			}, {
				text: "把温度和便签第六条对照",
				effects: [{
					variable: "awareness",
					operation: "add",
					value: 8
				}, {
					variable: "sanity",
					operation: "add",
					value: -2
				}],
				addFlags: ["n3_temperature_rule_compared", "truth_fragment"],
				nextEvent: "n3_d_cabinet_37_register",
				narration: "便签说升温正常，可这里太冷，冷得像在等人犯错。"
			}]
		},
		{
			id: "n3_d_cabinet_37_register",
			phase: "dusk",
			timeMinute: 1343,
			title: "37号柜登记",
			image: FUNERAL_CABINET$1,
			description: ["37号柜的登记单夹在透明板下，姓名栏空着，接收时间却已经写好：23:40。", "公司规程说今晚会送来一具，按正常程序处理。老李写的第一条只有一句：不要开。"],
			choices: [{
				text: "提前填好接收编号",
				effects: [{
					variable: "trust",
					operation: "add",
					value: 10
				}, {
					variable: "danger",
					operation: "add",
					value: 4
				}],
				addFlags: ["n3_cabinet_37_pre_registered"],
				nextEvent: "n3_d_corridor_lamps",
				narration: "编号落笔后，柜门里传来一次很轻的回响。"
			}, {
				text: "只写时间，不填姓名",
				effects: [{
					variable: "awareness",
					operation: "add",
					value: 6
				}, {
					variable: "trust",
					operation: "add",
					value: -3
				}],
				addFlags: ["n3_cabinet_37_name_blank"],
				nextEvent: "n3_d_corridor_lamps",
				narration: "空白姓名栏在灯下发白，像一小块没有盖上的皮肤。"
			}]
		},
		{
			id: "n3_d_corridor_lamps",
			phase: "dusk",
			timeMinute: 1350,
			title: "走廊灯",
			image: FUNERAL_DARK_CORRIDOR$1,
			description: ["走廊灯一共三排，最深处那排有一盏总比其他灯慢半拍亮起。", "规程要求全程开启。便签却写着凌晨2点要关掉第二排。"],
			choices: [{
				text: "检查总闸，确认全亮",
				effects: [{
					variable: "trust",
					operation: "add",
					value: 8
				}, {
					variable: "danger",
					operation: "add",
					value: 3
				}],
				addFlags: ["n3_lamps_all_on"],
				nextEvent: "n3_d_first_sound",
				narration: "总闸标签很新，第二排灯的开关却有被反复触摸过的油光。"
			}, {
				text: "记下第二排灯的开关位置",
				effects: [{
					variable: "awareness",
					operation: "add",
					value: 7
				}, {
					variable: "sanity",
					operation: "add",
					value: -1
				}],
				addFlags: ["n3_second_row_lamp_marked"],
				nextEvent: "n3_d_first_sound",
				narration: "你用指甲在开关边缘划了一下，塑料下面露出旧的黑痕。"
			}]
		},
		{
			id: "n3_d_first_sound",
			phase: "dusk",
			timeMinute: 1358,
			title: "第一次声音",
			image: FUNERAL_DARK_CORRIDOR$1,
			soundEffect: "storage-thud",
			description: ["走廊最深处传来“咚”的一声，不重，却让整排柜门同时轻轻震了一下。", "声音只响一次，像有人试着确认你会不会过去。"],
			choices: [{
				text: "按规程立刻过去检查",
				effects: [{
					variable: "trust",
					operation: "add",
					value: 9
				}, {
					variable: "danger",
					operation: "add",
					value: 12
				}],
				addFlags: ["n3_first_sound_checked"],
				nextEvent: "n3_d_temperature_report",
				narration: "你走到半途，声音从你身后的值班台下又响了一次。"
			}, {
				text: "照便签不回应声音",
				effects: [{
					variable: "awareness",
					operation: "add",
					value: 5
				}, {
					variable: "danger",
					operation: "add",
					value: -3
				}],
				addFlags: ["n3_first_sound_ignored"],
				nextEvent: "n3_d_temperature_report",
				narration: "那声响停住了，像一口气被硬生生憋回柜子里。"
			}]
		},
		{
			id: "n3_d_temperature_report",
			phase: "dusk",
			timeMinute: 1365,
			title: "温度报表",
			image: FUNERAL_COLD_ROOM$1,
			description: ["电脑弹出冷藏室日报，曲线在21:59以前平稳，22:00后忽然像心电图一样起伏。", "最新温度是零下三度，系统标成绿色。"],
			choices: [{
				text: "提交系统日报",
				effects: [{
					variable: "trust",
					operation: "add",
					value: 10
				}, {
					variable: "awareness",
					operation: "add",
					value: -2
				}],
				addFlags: ["n3_temperature_report_submitted"],
				nextEvent: "n3_d_label_box",
				narration: "提交后，曲线自动被抹平，像什么都没有发生过。"
			}, {
				text: "截图保存异常曲线",
				effects: [{
					variable: "awareness",
					operation: "add",
					value: 10
				}, {
					variable: "sanity",
					operation: "add",
					value: -2
				}],
				addFlags: ["n3_temperature_graph_saved", "truth_fragment"],
				nextEvent: "n3_d_label_box",
				narration: "截图里曲线多出一段你没看见的峰值，时间标着明天凌晨。"
			}]
		},
		{
			id: "n3_d_label_box",
			phase: "dusk",
			timeMinute: 1372,
			title: "标签盒",
			image: FUNERAL_LABEL_BOX$1,
			description: ["抽屉里放着一盒备用标签，号码从1到48整齐排列。", "唯独19号标签厚了一截，像被人撕下又贴回去很多次。"],
			choices: [{
				text: "拿出19号备用标签",
				effects: [{
					variable: "danger",
					operation: "add",
					value: 6
				}, {
					variable: "awareness",
					operation: "add",
					value: 5
				}],
				addFlags: ["n3_19_label_taken"],
				nextEvent: "n3_d_family_register",
				narration: "标签背面粘着一根白发，轻得几乎没有重量。"
			}, {
				text: "不碰19号，只检查其他标签",
				effects: [{
					variable: "danger",
					operation: "add",
					value: -2
				}, {
					variable: "awareness",
					operation: "add",
					value: 4
				}],
				addFlags: ["n3_19_label_avoided"],
				nextEvent: "n3_d_family_register",
				narration: "你合上抽屉时，里面有一张标签自己轻轻翘起。"
			}]
		},
		{
			id: "n3_d_family_register",
			phase: "dusk",
			timeMinute: 1380,
			title: "家属登记簿",
			image: FUNERAL_DESK$1,
			description: ["接待室的登记簿空了三页，上一位家属的签名被水洇开，只剩一个“接”字。", "门外没有人，感应铃却亮了一下。"],
			choices: [{
				text: "按规程打开接待室灯",
				effects: [{
					variable: "trust",
					operation: "add",
					value: 8
				}, {
					variable: "danger",
					operation: "add",
					value: 5
				}],
				addFlags: ["n3_reception_ready"],
				nextEvent: "n3_d_monitor_delay",
				narration: "接待室沙发微微凹下去，像刚有人坐起来。"
			}, {
				text: "在登记簿旁写下“请说明来接谁”",
				effects: [{
					variable: "awareness",
					operation: "add",
					value: 6
				}, {
					variable: "kindness",
					operation: "add",
					value: 3
				}],
				addFlags: ["n3_reception_question_prepared"],
				nextEvent: "n3_d_monitor_delay",
				narration: "墨水还没干，纸背已经透出一个很老的指印。"
			}]
		},
		{
			id: "n3_d_monitor_delay",
			phase: "dusk",
			timeMinute: 1390,
			title: "监控延迟",
			image: FUNERAL_COLD_ROOM$1,
			description: ["监控屏把冷藏室分成四格。你抬手，画面里的你慢了两秒。", "只有19号柜那一格没有延迟，像它一直看着现在。"],
			choices: [{
				text: "把延迟写进设备记录",
				effects: [{
					variable: "trust",
					operation: "add",
					value: 7
				}, {
					variable: "danger",
					operation: "add",
					value: 4
				}],
				addFlags: ["n3_monitor_delay_logged"],
				nextEvent: "n3_d_37_delivery",
				narration: "系统自动补全：监控设备运行正常。"
			}, {
				text: "盯住19号柜那一格",
				effects: [{
					variable: "awareness",
					operation: "add",
					value: 11
				}, {
					variable: "sanity",
					operation: "add",
					value: -3
				}],
				addFlags: ["n3_19_monitor_noted", "truth_fragment"],
				nextEvent: "n3_d_37_delivery",
				narration: "画面里，19号柜标签已经掉在地上。现实里它还贴着。"
			}]
		},
		{
			id: "n3_d_37_delivery",
			phase: "dusk",
			timeMinute: 1420,
			title: "37号柜送达",
			image: FUNERAL_CABINET$1,
			soundEffect: "door-chime",
			description: ["后门响了三下。两个穿灰色工作服的人推来密封担架，脸被口罩和帽檐遮住。", "他们没有签名，只把37号柜的封条放在值班台上。"],
			choices: [{
				text: "按公司流程接收并签字",
				effects: [{
					variable: "trust",
					operation: "add",
					value: 14
				}, {
					variable: "danger",
					operation: "add",
					value: 7
				}],
				addFlags: ["n3_37_received_by_procedure"],
				nextEvent: "n3_d_19_tag_falls",
				narration: "你签完字，两名工人同时低头看了一眼你的工牌。"
			}, {
				text: "要求他们补写姓名",
				effects: [{
					variable: "awareness",
					operation: "add",
					value: 9
				}, {
					variable: "trust",
					operation: "add",
					value: -5
				}],
				addFlags: ["n3_delivery_names_requested", "truth_fragment"],
				nextEvent: "n3_d_19_tag_falls",
				narration: "其中一人写下“来接的人”，另一个把那行字划掉。"
			}]
		},
		{
			id: "n3_d_19_tag_falls",
			phase: "dusk",
			timeMinute: 1427,
			title: "19号标签",
			image: FUNERAL_LABEL_BOX$1,
			description: ["担架推进冷藏室时，19号柜的标签无声落下。", "它不是被风吹掉的。白色标签在地上翻了一面，背面写着一个小小的“等”。"],
			choices: [{
				text: "重新贴好并封存记录",
				effects: [{
					variable: "trust",
					operation: "add",
					value: 10
				}, {
					variable: "danger",
					operation: "add",
					value: 8
				}],
				addFlags: ["n3_19_tag_resealed"],
				nextEvent: "n3_d_company_call",
				narration: "标签刚贴上，边角就慢慢翘起，像在抗拒你的手。"
			}, {
				text: "照便签不碰19号柜",
				effects: [{
					variable: "awareness",
					operation: "add",
					value: 8
				}, {
					variable: "kindness",
					operation: "add",
					value: 5
				}],
				addFlags: ["n3_19_tag_left_alone"],
				nextEvent: "n3_d_company_call",
				narration: "标签停在地上，没有再动。你却听见柜内有人松了一口气。"
			}]
		},
		{
			id: "n3_d_company_call",
			phase: "dusk",
			timeMinute: 1431,
			title: "公司来电",
			image: FUNERAL_DESK$1,
			soundEffect: "phone-ring",
			description: ["值班电话响起，屏幕显示“馆务中心”。", "对方只问了一句：“37号柜是否已按正常程序处理？”背景里有人在很远的地方哭。"],
			choices: [{
				text: "回答“已按流程处理”",
				effects: [{
					variable: "trust",
					operation: "add",
					value: 15
				}, {
					variable: "awareness",
					operation: "add",
					value: -4
				}],
				addFlags: ["n3_company_confirmed"],
				nextEvent: "n3_d_rule_conflict",
				narration: "电话那头说“很好”，然后传来盖章的声音。"
			}, {
				text: "反问37号柜为什么没有姓名",
				effects: [{
					variable: "trust",
					operation: "add",
					value: -12
				}, {
					variable: "awareness",
					operation: "add",
					value: 12
				}],
				addFlags: ["n3_company_questioned", "truth_fragment"],
				nextEvent: "n3_d_rule_conflict",
				narration: "电话静了一秒。对方换成老李的声音说：“别问到第八条。”"
			}]
		},
		{
			id: "n3_d_rule_conflict",
			phase: "dusk",
			timeMinute: 1435,
			title: "早期矛盾",
			image: FUNERAL_LABEL_BOX$1,
			description: ["你把规程和便签摊开。它们不是互相补充，而是在同一个夜晚互相否认。", "37号柜、走廊灯、清点表、19号柜，每一条都像一扇只开半边的门。"],
			choices: [
				{
					text: "圈出所有冲突，按便签旁注编号",
					effects: [{
						variable: "awareness",
						operation: "add",
						value: 12
					}, {
						variable: "sanity",
						operation: "add",
						value: -3
					}],
					addFlags: ["n3_rule_conflicts_marked", "truth_fragment"],
					nextEvent: "n3_d_midnight_threshold",
					narration: "八条规则连成一圈，圈心正好压在“入职日期”四个字上。"
				},
				{
					text: "把便签收进抽屉，今晚只按规程",
					effects: [{
						variable: "trust",
						operation: "add",
						value: 18
					}, {
						variable: "awareness",
						operation: "add",
						value: -6
					}],
					addFlags: ["n3_company_path_declared"],
					nextEvent: "n3_d_midnight_threshold",
					narration: "抽屉合上后，里面的纸发出一声很轻的叹息。"
				},
				{
					text: "把规程和便签都留在台面上",
					effects: [{
						variable: "awareness",
						operation: "add",
						value: 7
					}, {
						variable: "kindness",
						operation: "add",
						value: 4
					}],
					addFlags: ["n3_both_rules_kept"],
					nextEvent: "n3_d_midnight_threshold",
					narration: "两张纸边缘慢慢贴在一起，像两个人在黑暗里握手。"
				}
			]
		},
		{
			id: "n3_d_midnight_threshold",
			phase: "dusk",
			timeMinute: 1439,
			title: "午夜前",
			image: FUNERAL_COLD_ROOM$1,
			description: ["23:59，馆内所有电子钟同时慢了一秒。", "冷藏室里有东西跟着那一秒停住，又在午夜到来前重新开始呼吸。"],
			choices: [{
				text: "守在值班台，等午夜过去",
				effects: [{
					variable: "sanity",
					operation: "add",
					value: 2
				}, {
					variable: "danger",
					operation: "add",
					value: -2
				}],
				addFlags: ["n3_waited_for_midnight"],
				nextEvent: "n3_m_zero_bell",
				narration: "钟声没有响。你却清楚地知道，午夜已经进来了。"
			}, {
				text: "去冷藏室门口听最后一次",
				effects: [{
					variable: "awareness",
					operation: "add",
					value: 6
				}, {
					variable: "sanity",
					operation: "add",
					value: -4
				}],
				addFlags: ["n3_listened_before_midnight"],
				nextEvent: "n3_m_zero_bell",
				narration: "门后传来很多人的呼吸，整齐得像同一具身体。"
			}]
		}
	];
	//#endregion
	//#region src/data/events/night3/midnight.ts
	var FUNERAL_DESK = "images/generated/funeral_desk.webp";
	var FUNERAL_COLD_ROOM = "images/generated/funeral_cold_room.webp";
	var FUNERAL_CABINET = "images/generated/funeral_cabinet_19.webp";
	var FUNERAL_LABEL_BOX = "images/generated/funeral_label_box.webp";
	var FUNERAL_DARK_CORRIDOR = "images/generated/funeral_dark_corridor.webp";
	var n3MidnightEvents = [
		{
			id: "n3_m_zero_bell",
			phase: "midnight",
			timeMinute: 1440,
			title: "零点铃",
			image: FUNERAL_DESK,
			soundEffect: "door-chime",
			description: ["零点没有钟声，只有接待室的门铃自己亮了一下。", "登记簿翻到新的一页，页眉印着：夜间接收，活人勿签。"],
			choices: [{
				text: "把登记簿翻回正常页",
				effects: [{
					variable: "trust",
					operation: "add",
					value: 8
				}, {
					variable: "danger",
					operation: "add",
					value: 4
				}],
				addFlags: ["n3_midnight_register_reset"],
				nextEvent: "n3_m_deep_corridor",
				narration: "纸页合上时夹住了你的指尖，像有人从里面拉了一下。"
			}, {
				text: "记下“活人勿签”四个字",
				effects: [{
					variable: "awareness",
					operation: "add",
					value: 9
				}, {
					variable: "sanity",
					operation: "add",
					value: -2
				}],
				addFlags: ["n3_living_warning_noted", "truth_fragment"],
				nextEvent: "n3_m_deep_corridor",
				narration: "你写完最后一笔，登记簿上多出一行淡淡的签名。"
			}]
		},
		{
			id: "n3_m_deep_corridor",
			phase: "midnight",
			timeMinute: 1458,
			title: "走廊深处",
			image: FUNERAL_DARK_CORRIDOR,
			description: ["走廊最深处那间房没有编号，门缝底下没有光。", "那里传来极轻的拖步声，像有人在学会重新走路。"],
			choices: [{
				text: "靠近确认是否设备故障",
				effects: [{
					variable: "trust",
					operation: "add",
					value: 8
				}, {
					variable: "danger",
					operation: "add",
					value: 15
				}],
				addFlags: ["n3_deep_corridor_checked"],
				nextEvent: "n3_old_man_corridor",
				narration: "你离那扇门越近，身后的灯越亮，亮得像在催你进去。"
			}, {
				text: "停在第二排灯下，不再往前",
				effects: [{
					variable: "awareness",
					operation: "add",
					value: 7
				}, {
					variable: "danger",
					operation: "add",
					value: -3
				}],
				addFlags: ["n3_deep_corridor_avoided"],
				nextEvent: "n3_old_man_corridor",
				narration: "拖步声在门后停下，像终于确认你没有上当。"
			}]
		},
		{
			id: "n3_old_man_corridor",
			phase: "midnight",
			timeMinute: 1502,
			title: "走廊里的老人",
			image: "images/generated/funeral_old_man_cabinet.webp",
			description: [
				"凌晨1点左右，走廊里站着一个老人，身上穿着不合季节的薄外套。",
				"他看着你，声音很轻：“今晚能走了吗？”",
				"你看不出他是家属还是遗体，但你知道他显然不是家属。19号柜的标签刚刚又掉了。"
			],
			choices: [{
				text: "引导他去接待室等候",
				effects: [{
					variable: "danger",
					operation: "add",
					value: 5
				}],
				addFlags: ["n3_old_man_to_reception"],
				nextEvent: "n3_m_reception_room",
				narration: "老人跟着你走，脚步声却从冷藏室方向传来。"
			}, {
				text: "问他：“你是来接谁的？”",
				effects: [{
					variable: "awareness",
					operation: "add",
					value: 10
				}, {
					variable: "kindness",
					operation: "add",
					value: 8
				}],
				addFlags: ["old_man_acknowledged"],
				nextEvent: "n3_m_reception_room",
				narration: "老人低头看着地上的19号标签，过了很久才说：“我接我自己。”"
			}]
		},
		{
			id: "n3_m_reception_room",
			phase: "midnight",
			timeMinute: 1508,
			title: "接待室的空椅",
			image: FUNERAL_DESK,
			description: ["接待室灯光偏黄，茶几上放着三只一次性纸杯。", "其中一只杯沿有水迹，像刚有人用没有温度的手端过。"],
			choices: [
				{
					text: "按流程给访客倒水",
					effects: [{
						variable: "trust",
						operation: "add",
						value: 8
					}, {
						variable: "danger",
						operation: "add",
						value: 6
					}],
					addFlags: ["n3_reception_water_served"],
					nextEvent: "n3_cabinet_sound",
					narration: "水倒进杯里，杯底慢慢浮出一串冷藏柜编号。"
				},
				{
					text: "把19号标签放到桌上",
					when: {
						type: "or",
						children: [{
							type: "flag",
							flag: "old_man_acknowledged"
						}, {
							type: "flag",
							flag: "n3_19_tag_left_alone"
						}]
					},
					effects: [{
						variable: "kindness",
						operation: "add",
						value: 10
					}, {
						variable: "awareness",
						operation: "add",
						value: 7
					}],
					addFlags: ["n3_19_label_shown_to_old_man", "truth_fragment"],
					nextEvent: "n3_cabinet_sound",
					narration: "空椅子微微下陷。有人用指腹把标签推回你这边。"
				},
				{
					text: "关掉接待室灯，让他自己离开",
					effects: [{
						variable: "sanity",
						operation: "add",
						value: -4
					}, {
						variable: "danger",
						operation: "add",
						value: -2
					}],
					addFlags: ["n3_reception_lights_off"],
					nextEvent: "n3_cabinet_sound",
					narration: "黑暗里，老人说了一句“谢谢”，声音却年轻了很多。"
				}
			]
		},
		{
			id: "n3_cabinet_sound",
			phase: "midnight",
			timeMinute: 1518,
			title: "37号柜的声音",
			image: FUNERAL_CABINET,
			soundEffect: "storage-thud",
			description: [
				"37号柜传出规律的“咚、咚、咚”，像隔着金属板的心跳。",
				"那声音让你想起医院走廊尽头，也想起便利店储藏室门后那种不该存在的节奏。",
				"公司规程说立即检查；老李便签说不管，不管里面有没有动静。"
			],
			choices: [{
				text: "打开37号柜检查",
				effects: [{
					variable: "danger",
					operation: "add",
					value: 25
				}, {
					variable: "awareness",
					operation: "add",
					value: 12
				}],
				addFlags: ["forbidden_space_entered", "cabinet_opened"],
				nextEvent: "n3_m_inventory_sheet",
				narration: "柜门拉开的瞬间，里面的白布向外鼓了一下，像有人刚吸进第一口气。"
			}, {
				text: "遵照便签，不打开柜门",
				effects: [{
					variable: "awareness",
					operation: "add",
					value: 5
				}],
				addFlags: ["cabinet_respected"],
				nextEvent: "n3_m_inventory_sheet",
				narration: "你把手从柜门上收回。心跳声慢慢变轻，最后和你的脉搏重在一起。"
			}]
		},
		{
			id: "n3_m_inventory_sheet",
			phase: "midnight",
			timeMinute: 1528,
			title: "清点表",
			image: FUNERAL_LABEL_BOX,
			description: ["凌晨2点前的预清点表自动打印出来，比规定时间早了半小时。", "表上列着49项。冷藏柜只有48个。"],
			choices: [{
				text: "按公司要求逐项核对",
				effects: [{
					variable: "trust",
					operation: "add",
					value: 9
				}, {
					variable: "danger",
					operation: "add",
					value: 7
				}],
				addFlags: ["n3_inventory_prechecked"],
				nextEvent: "n3_m_extra_entry",
				narration: "你核到第19项时，笔尖忽然滑到第49项。"
			}, {
				text: "先找出多出来的那一项",
				effects: [{
					variable: "awareness",
					operation: "add",
					value: 11
				}, {
					variable: "sanity",
					operation: "add",
					value: -3
				}],
				addFlags: ["n3_extra_entry_sought", "truth_fragment"],
				nextEvent: "n3_m_extra_entry",
				narration: "第49项没有柜号，姓名栏写着“值班中”。"
			}]
		},
		{
			id: "n3_m_extra_entry",
			phase: "midnight",
			timeMinute: 1535,
			title: "多出来的一项",
			image: FUNERAL_LABEL_BOX,
			description: ["多出来的条目不在末尾，而是挤在19号和20号之间。", "它没有编号，只有一枚淡得几乎看不见的印章：待接。"],
			choices: [{
				text: "把多出来的条目划掉",
				effects: [{
					variable: "awareness",
					operation: "add",
					value: 6
				}, {
					variable: "danger",
					operation: "add",
					value: -3
				}],
				addFlags: ["n3_extra_entry_crossed"],
				nextEvent: "n3_m_stranger_visitor",
				narration: "你划掉那一行，走廊里的拖步声也被划断了一截。"
			}, {
				text: "保留条目，继续追查来源",
				effects: [{
					variable: "awareness",
					operation: "add",
					value: 12
				}, {
					variable: "danger",
					operation: "add",
					value: 8
				}],
				addFlags: ["n3_extra_entry_preserved", "truth_fragment"],
				nextEvent: "n3_m_stranger_visitor",
				narration: "条目旁慢慢渗出一个手写小字：李。"
			}]
		},
		{
			id: "n3_m_stranger_visitor",
			phase: "midnight",
			timeMinute: 1543,
			title: "陌生访客",
			image: FUNERAL_DESK,
			soundEffect: "door-chime",
			description: ["玻璃门外站着一个穿黑夹克的人，手里没有花，也没有证件。", "他说自己来接人，却说不出姓名，只反复看向冷藏室。"],
			choices: [
				{
					text: "按规程引导至接待室",
					effects: [{
						variable: "trust",
						operation: "add",
						value: 10
					}, {
						variable: "danger",
						operation: "add",
						value: 12
					}],
					addFlags: ["n3_stranger_to_reception"],
					nextEvent: "n3_m_temperature_rise",
					narration: "他坐下后，接待室里所有纸杯都开始结霜。"
				},
				{
					text: "问他“你是来接谁的”",
					effects: [{
						variable: "awareness",
						operation: "add",
						value: 8
					}, {
						variable: "danger",
						operation: "add",
						value: -4
					}],
					addFlags: ["n3_stranger_questioned"],
					nextEvent: "n3_m_temperature_rise",
					narration: "他答不上来，脸上的表情像一张被撕错的登记表。"
				},
				{
					text: "让他离开，不开内门",
					effects: [{
						variable: "trust",
						operation: "add",
						value: -8
					}, {
						variable: "kindness",
						operation: "add",
						value: 4
					}],
					addFlags: ["n3_stranger_refused"],
					nextEvent: "n3_m_temperature_rise",
					narration: "他转身时，玻璃上没有他的倒影，只有一枚盖反的印章。"
				}
			]
		},
		{
			id: "n3_m_temperature_rise",
			phase: "midnight",
			timeMinute: 1550,
			title: "冷藏室升温",
			image: FUNERAL_COLD_ROOM,
			description: ["温度表缓慢升到零下一度，报警灯却没有亮。", "白雾贴着地面往外流，像冷藏室正在把自己的呼吸放出来。"],
			choices: [{
				text: "按规程上报温度异常",
				effects: [{
					variable: "trust",
					operation: "add",
					value: 12
				}, {
					variable: "danger",
					operation: "add",
					value: 10
				}],
				addFlags: ["n3_temperature_rise_reported"],
				nextEvent: "n3_m_19_tag_again",
				narration: "系统回复：零下六度以下才算异常。你确定自己刚刚不是这样写的。"
			}, {
				text: "照便签不处理升温",
				effects: [{
					variable: "awareness",
					operation: "add",
					value: 7
				}, {
					variable: "danger",
					operation: "add",
					value: -4
				}],
				addFlags: ["n3_temperature_rise_ignored"],
				nextEvent: "n3_m_19_tag_again",
				narration: "升温停在零度前一格。冷藏室像被某个人安抚住了。"
			}]
		},
		{
			id: "n3_m_19_tag_again",
			phase: "midnight",
			timeMinute: 1556,
			title: "标签又掉了",
			image: FUNERAL_CABINET,
			description: ["19号柜标签第三次掉在地上。", "这一次，标签背面多了一行字：别把我交出去。"],
			choices: [{
				text: "重新登记19号柜",
				effects: [{
					variable: "trust",
					operation: "add",
					value: 10
				}, {
					variable: "danger",
					operation: "add",
					value: 14
				}],
				addFlags: ["n3_19_reregistered"],
				nextEvent: "n3_m_cold_room_breath",
				narration: "柜门里传来很轻的敲击，像老人用指节碰了碰金属。"
			}, {
				text: "把标签留在地上，不碰柜门",
				effects: [{
					variable: "kindness",
					operation: "add",
					value: 10
				}, {
					variable: "awareness",
					operation: "add",
					value: 7
				}],
				addFlags: ["n3_19_tag_respected"],
				nextEvent: "n3_m_cold_room_breath",
				narration: "地上的标签慢慢转正，正面朝向冷藏室门口。"
			}]
		},
		{
			id: "n3_m_cold_room_breath",
			phase: "midnight",
			timeMinute: 1562,
			title: "冷藏室的呼吸",
			image: FUNERAL_COLD_ROOM,
			description: ["你站在冷藏室门口，听见里面所有柜门同时发出轻微的胀缩声。", "那不是机器噪音，更像许多人把呼吸调成同一个频率。"],
			choices: [
				{
					text: "打开门确认制冷设备",
					effects: [{
						variable: "trust",
						operation: "add",
						value: 8
					}, {
						variable: "danger",
						operation: "add",
						value: 16
					}],
					addFlags: ["n3_cold_room_entered_midnight"],
					nextEvent: "n3_m_corridor_second_lamp",
					narration: "门内白雾漫过脚背，雾里有一只手短暂握住你的鞋尖。"
				},
				{
					text: "隔着门低声说“别急”",
					effects: [{
						variable: "kindness",
						operation: "add",
						value: 12
					}, {
						variable: "sanity",
						operation: "add",
						value: -2
					}],
					addFlags: ["n3_spoke_to_cold_room"],
					nextEvent: "n3_m_corridor_second_lamp",
					narration: "呼吸声慢下来，像有人终于愿意等到天亮。"
				},
				{
					text: "录下这段呼吸声",
					effects: [{
						variable: "awareness",
						operation: "add",
						value: 10
					}, {
						variable: "sanity",
						operation: "add",
						value: -4
					}],
					addFlags: ["n3_cold_breath_recorded", "truth_fragment"],
					nextEvent: "n3_m_corridor_second_lamp",
					narration: "录音波形连成一行字：第八条不是规则，是名单。"
				}
			]
		},
		{
			id: "n3_m_corridor_second_lamp",
			phase: "midnight",
			timeMinute: 1572,
			title: "第二排灯",
			image: FUNERAL_DARK_CORRIDOR,
			description: ["第二排走廊灯开始轻微闪烁，每次暗下去，最深处那扇无编号门就近一点。", "现在还没到2点，开关却已经发烫。"],
			choices: [{
				text: "提前关掉第二排灯",
				effects: [{
					variable: "awareness",
					operation: "add",
					value: 6
				}, {
					variable: "danger",
					operation: "add",
					value: -5
				}],
				addFlags: ["n3_second_lamps_off_early"],
				nextEvent: "n3_m_register_mismatch",
				narration: "黑暗落下后，无编号门停在原地，不再靠近。"
			}, {
				text: "维持灯光全亮",
				effects: [{
					variable: "trust",
					operation: "add",
					value: 10
				}, {
					variable: "danger",
					operation: "add",
					value: 9
				}],
				addFlags: ["n3_second_lamps_kept_on"],
				nextEvent: "n3_m_register_mismatch",
				narration: "灯越亮，那扇门越清楚，门把手上像挂着一张湿病历。"
			}]
		},
		{
			id: "n3_m_register_mismatch",
			phase: "midnight",
			timeMinute: 1582,
			title: "账目不合",
			image: FUNERAL_LABEL_BOX,
			description: ["电脑里的登记数、纸面清点数和冷藏柜实际数互不相同。", "唯一一致的是：19号没有姓名，37号没有来处，49号没有柜门。"],
			choices: [{
				text: "按公司系统数为准",
				effects: [{
					variable: "trust",
					operation: "add",
					value: 15
				}, {
					variable: "awareness",
					operation: "add",
					value: -5
				}],
				addFlags: ["n3_company_count_accepted"],
				nextEvent: "n3_m_li_shadow",
				narration: "系统把三组数字合并成一个“正常”，像把三张脸压成一张。"
			}, {
				text: "把三组数字都抄下来",
				effects: [{
					variable: "awareness",
					operation: "add",
					value: 12
				}, {
					variable: "sanity",
					operation: "add",
					value: -3
				}],
				addFlags: ["n3_all_counts_copied", "truth_fragment"],
				nextEvent: "n3_m_li_shadow",
				narration: "三组数字竖着看，正好像三个夜晚的日期。"
			}]
		},
		{
			id: "n3_m_li_shadow",
			phase: "midnight",
			timeMinute: 1596,
			title: "老李的影子",
			image: FUNERAL_DESK,
			description: ["值班台玻璃上晃过一个佝偻的影子，穿着老李那件灰外套。", "你转头时，椅背上只有一张从医院病历纸撕下来的便签。"],
			choices: [{
				text: "追到更衣室确认",
				effects: [{
					variable: "danger",
					operation: "add",
					value: 12
				}, {
					variable: "awareness",
					operation: "add",
					value: 6
				}],
				addFlags: ["n3_li_shadow_followed"],
				nextEvent: "n3_m_two_am_notice",
				narration: "更衣室柜门半开，里面挂着一件还在滴水的白大褂。"
			}, {
				text: "留在值班台读新便签",
				effects: [{
					variable: "awareness",
					operation: "add",
					value: 12
				}, {
					variable: "trust",
					operation: "add",
					value: -8
				}],
				addFlags: ["n3_li_shadow_note_read", "truth_fragment"],
				nextEvent: "n3_m_two_am_notice",
				narration: "便签上只有一句：如果看见自己的名字，别让章盖完整。"
			}]
		},
		{
			id: "n3_m_two_am_notice",
			phase: "midnight",
			timeMinute: 1618,
			title: "两点通知",
			image: FUNERAL_DESK,
			soundEffect: "phone-ring",
			description: ["1:58，馆务系统弹出两分钟后的例行清点提醒。", "提醒下面还有一行灰字：请确认值班员已在馆内完成登记。"],
			choices: [{
				text: "准备按流程清点",
				effects: [{
					variable: "trust",
					operation: "add",
					value: 10
				}, {
					variable: "danger",
					operation: "add",
					value: 4
				}],
				addFlags: ["n3_ready_for_count"],
				nextEvent: "n3_dh_two_am_lights",
				narration: "清点笔从桌面滚到你手边，笔帽上有一圈牙印。"
			}, {
				text: "先把第二排灯开关握在手里",
				effects: [{
					variable: "awareness",
					operation: "add",
					value: 8
				}, {
					variable: "danger",
					operation: "add",
					value: -2
				}],
				addFlags: ["n3_ready_for_lights"],
				nextEvent: "n3_dh_two_am_lights",
				narration: "2:00到来前一秒，开关自己往下沉了一点。"
			}]
		}
	];
	//#endregion
	//#region src/data/scenarios/night3_funeral.ts
	var RULES = [
		{
			id: 1,
			company: "今晚37号柜会送来一具，按正常程序处理",
			handwritten: "37号柜今晚不要开，不管里面有没有动静",
			conflict: "direct"
		},
		{
			id: 2,
			company: "听到声音立即前往检查，可能是设备故障",
			handwritten: "声音都别管，尤其是走廊最深处那间",
			conflict: "direct"
		},
		{
			id: 3,
			company: "走廊灯全程保持开启",
			handwritten: "凌晨2点把走廊第二排灯关掉",
			conflict: "partial"
		},
		{
			id: 4,
			company: "凌晨2点进行例行清点，确认柜号与登记表一致",
			handwritten: "清点时如果账目对不上，把多出来的那一项划掉就好，别深究",
			conflict: "partial"
		},
		{
			id: 5,
			company: "如有家属进入，引导至接待室",
			handwritten: "进来的如果不是家属，问他\"你是来接谁的\"，如果答不上来就让他走",
			conflict: "partial"
		},
		{
			id: 6,
			company: "冷藏室温度降至零下6度以下立即上报",
			handwritten: "冷藏室如果升温了，是正常的，不用管",
			conflict: "direct"
		},
		{
			id: 7,
			company: "任何柜子的标签脱落，重新登记并封存",
			handwritten: "有个标签永远贴不牢的柜子是19号，那个柜子别碰",
			conflict: "partial"
		},
		{
			id: 8,
			company: "黎明前完成所有文件归档",
			handwritten: "文件归档时如果发现有你自己的名字，把那页撕掉",
			conflict: "unique"
		}
	];
	function getStoredSummary$1(record, scenario) {
		return record?.[scenario] ?? getScenarioSummary(scenario);
	}
	function cloneRules$1() {
		return RULES.map((rule) => ({ ...rule }));
	}
	function updateRule$1(rules, id, patch) {
		const rule = rules.find((item) => item.id === id);
		if (rule) Object.assign(rule, patch);
	}
	function resolveNight3Rules(record) {
		const rules = cloneRules$1();
		const night2 = getStoredSummary$1(record, "night2_hospital");
		if (night2?.ending === "corporate" || night2?.flags.includes("n2_company_clipboard_ready")) {
			updateRule$1(rules, 2, { company: "听到声音立即前往检查并记录，可能是设备故障或家属误触" });
			updateRule$1(rules, 4, { company: "凌晨2点进行例行清点，确认柜号、登记表与交班编号一致" });
		}
		if (night2?.ending === "truth" || (night2?.awareness ?? 0) >= 65 || night2?.flags.includes("n2_author_identity_rebuilt")) {
			updateRule$1(rules, 6, { handwritten: "冷藏室如果升温了，是正常的；医院走廊的白灯也会这样呼吸" });
			updateRule$1(rules, 8, { handwritten: "文件归档时如果发现有你自己的名字，把那页撕掉，别让它进病历夹" });
		}
		if (night2?.flags.includes("old_man_acknowledged") || night2?.flags.includes("n2_old_man_second_acknowledged")) {
			updateRule$1(rules, 5, { handwritten: "进来的如果不是家属，问他\"你是来接谁的\"；老人可能会答\"我自己\"" });
			updateRule$1(rules, 7, { handwritten: "有个标签永远贴不牢的柜子是19号，那个柜子别碰，除非你知道老人等谁" });
		}
		return {
			company: rules,
			handwritten: rules
		};
	}
	var night3Events = Object.fromEntries([
		{
			id: "n3_night_shift_begin",
			phase: "dusk",
			timeMinute: 1320,
			title: "深夜值班",
			image: "images/generated/funeral_desk.webp",
			description: ["长安殡仪馆的深夜一向安静，老李今晚请病假，把一张便签压在更衣室的柜子上，和官方下发的《操作规程》放在一起。", "外面的车刚走，37号柜的登记单还没填完。"],
			choices: [
				{
					text: "翻开《操作规程》，按流程开始今晚的工作",
					effects: [],
					addFlags: ["funeral_procedure_read"],
					nextEvent: "n3_d_handover_log",
					narration: "规程的封面印着\"第14版修订\"，墨迹很新。"
				},
				{
					text: "先看老李的便签，他向来比规程更靠谱",
					effects: [],
					addFlags: ["handwritten_rules", "old_li_notes_read"],
					nextEvent: "n3_d_handover_log",
					narration: "便签的最后一行：\"别问为什么，照着做就行。\""
				},
				{
					text: "\"老李……你认识上周便利店那个人？\"",
					when: {
						type: "cross_scenario",
						crossScenario: "night1_store",
						crossCheck: "ending",
						crossValue: "insider"
					},
					effects: [{
						variable: "awareness",
						operation: "add",
						value: 8
					}],
					addFlags: ["n3_cross_store_li_questioned", "truth_fragment"],
					nextEvent: "n3_d_handover_log",
					narration: "老李的便签边角渗出一点便利店收银纸的油墨味，像有人把上一夜折进了这一夜。"
				}
			]
		},
		...n3DuskEvents,
		...n3MidnightEvents,
		...n3DawnHellEvents,
		...n3DawnChoiceEvents
	].map((event) => [event.id, event]));
	var night3FuneralScenario = {
		id: "night3_funeral",
		title: "第三夜·长安殡仪馆",
		subtitle: "22:00 — 06:00",
		startEventId: "n3_night_shift_begin",
		rules: {
			company: RULES,
			handwritten: RULES
		},
		resolveRules: resolveNight3Rules,
		getRules: resolveNight3Rules,
		events: night3Events,
		endings: ENDINGS_NIGHT3
	};
	//#endregion
	//#region src/data/endings-archive.ts
	var ENDINGS_ARCHIVE = {
		inherit: {
			type: "inherit",
			title: "传承结局",
			body: [
				"我在走廊尽头坐下来，椅面很凉，像一直为我空着。老人站在柜灯下面，脸上的皱纹被纸页反光切成很多层。他没有催我，只把那支不知什么时候出现在我手里的笔轻轻推正。笔帽上没有商标，只有一圈磨损的牙印，像许多人都在恐惧里咬过它，又在天亮前把它放回原处。",
				"档案柜一排排合上。便利店的收银小票、医院的病历夹、殡仪馆的冷藏登记，全都被归进同一个编号。那些手写规则从来不是某个好心人留下的答案，而是每一个撑到最后的人在失败和清醒之间写下的遗嘱。李姐写过，老李写过，19号柜里的老人也写过。现在轮到我。",
				"老人满意地点头，像终于等到一次完整交班。他的影子从椅子旁边退开，薄得像纸灰。我忽然不再害怕，也没有觉得悲伤。规则系统还在运行，门还在那里，后来的人还会被派进来。总得有人把错误写短一点，把代价藏浅一点，让下一个人有机会活到能看懂真相的时候。",
				"笔尖碰到纸，声音轻得像一根针落进深夜。我写下第一条：你来这里不是你的选择。写到第七条时，走廊尽头传来新的脚步声，迟疑、疲惫、还不知道自己已经被记录。第八条规则还没写完，墨水停在“把你的名字”后面。我抬头，对那个人说：先别相信我。"
			]
		},
		expose: {
			type: "expose",
			title: "揭露结局",
			body: [
				"我在最深处的墙里找到网络接口。它被旧封条盖住，封条上写着“内部归档，禁止外传”。我撕开时没有声音，只有满墙档案同时抖了一下，像整个系统终于意识到有人摸到了它的喉咙。我把便利店、医院、殡仪馆和档案室的所有记录拖进同一个压缩包，进度条缓慢前进，绿光照得我的手指像别人的。",
				"上传开始后，三处夜晚同时停电。便利店冷柜熄火，收银机吐出一串没有商品名的小票；医院走廊的白灯一盏盏炸开，空病床终于停止呼吸；殡仪馆冷藏室升温，37号和19号之间的编号断成两截。那些靠规则维持的秩序像潮水退下，露出底下堆了很多年的名字。",
				"系统试图撤回我。档案柜打开，里面每一页都变成空白，只剩签名栏还在找我的字。我听见有人叫我，可那声音越来越远，像从被删掉的录音里漏出来。我想起自己来这里前住在哪里、第一夜为什么接班、母亲有没有给我打过电话，然后这些问题也一个接一个失去边缘。",
				"最后一个文件上传成功时，我的名字从所有记录里消失。通勤卡、病历、工牌、死亡登记、甚至我自己的记忆，都只剩一个干净的空格。可空格外面，三地的门第一次同时打开。有人从黑暗里跑出去，没有回头。我站在服务器风声里，知道这场胜利没有人会记得我，也正因为如此，它终于无法被改写。"
			]
		},
		escape: {
			type: "escape",
			title: "真正逃脱结局",
			body: [
				"老人没有再问我是不是来接他的。他只是朝档案室深处走去，步子很慢，却没有回头确认我是否跟上。走廊在我们身后收拢，柜灯一盏盏变暗，像有人把无数个夜班折进文件夹。尽头的门比我想象中普通，旧木纹，铜把手，门缝里没有光，只有一种干净到陌生的空气。",
				"他说，外面不是天亮，也不是下班，是系统之外。我握住把手时，掌心里那支笔断成两截。门开后，档案室没有消失，而是退到脚下，变成一张被摊开的平面图。我看见便利店收银台、医院走廊、殡仪馆冷藏室同时亮着灯。它们不是三个地方，是同一个空间的三种解释，被不同规则强行命名。",
				"我看见每一个夜晚都还在进行。有人正低头读员工手册，有人站在护士站前数病房号，有人把19号柜的标签按回去。他们隔着墙，却近得像只要伸手就能碰到彼此。我想喊，可声音传不回去。老人站在我旁边，终于像一个真正疲惫的人那样叹气。他说，出去以后，不要再把任何句子当成绳子。",
				"真正的外面很安静，安静得没有值班铃、没有监控、没有谁替我规定下一步。我自由了，也从此失去了一种简单的生活方式。红灯叫停，白线叫走，门牌叫方向，合同叫承诺，这些东西都变得可疑。我带着自己的名字离开，却永远无法再相信任何规则。解脱原来不是回到人群里，而是在每一句“应该如此”前独自停下。"
			]
		}
	};
	//#endregion
	//#region src/data/events/archive/dawn-choice.ts
	var ARCHIVE_RULES$4 = "images/generated/archive_blank_rules.webp";
	var ARCHIVE_NETWORK$1 = "images/generated/archive_network_interface.webp";
	var ARCHIVE_DOOR$1 = "images/generated/archive_outer_door.webp";
	var archiveDawnChoiceEvents = [
		{
			id: "arch_dc_inherit_table",
			phase: "dawn_choice",
			timeMinute: 0,
			title: "传承桌",
			image: ARCHIVE_RULES$4,
			description: [
				"八张索引卡在桌上排好，像一副不需要洗牌的牌。",
				"前七张已经有字，都是你见过、怕过、终于理解过的事。第八张还空着，只在边缘沾了一点冷柜里的霜。",
				"老人站在灯下，表情平静。档案室第一次不像牢房，更像一间值班室。"
			],
			choices: [
				{
					text: "从第一条重新读到第七条",
					effects: [{
						variable: "sanity",
						operation: "add",
						value: 4
					}, {
						variable: "awareness",
						operation: "add",
						value: 3
					}],
					addFlags: ["archive_inherit_rules_reviewed"],
					nextEvent: "arch_dc_rule_one",
					narration: "每读一条，走廊里就少一声不属于你的回响。"
				},
				{
					text: "直接拿起笔",
					effects: [{
						variable: "awareness",
						operation: "add",
						value: 4
					}],
					addFlags: ["archive_inherit_pen_taken"],
					nextEvent: "arch_dc_final_inherit",
					narration: "笔杆贴住指节，像已经熟悉你的握法。"
				},
				{
					text: "问老人这样算不算失败",
					effects: [{
						variable: "kindness",
						operation: "add",
						value: 4
					}, {
						variable: "sanity",
						operation: "add",
						value: 2
					}],
					addFlags: ["archive_inherit_failure_asked"],
					nextEvent: "arch_dc_rule_seven",
					narration: "老人说：“能把失败写给后来的人看，就不全是失败。”"
				}
			]
		},
		{
			id: "arch_dc_rule_one",
			phase: "dawn_choice",
			timeMinute: 0,
			title: "第一条",
			image: ARCHIVE_RULES$4,
			description: [
				"第一张卡写着：你来这里不是你的选择。",
				"这句话看起来不像警告，更像一次免罪。前三夜所有入口都不是门，而是系统把你推来的方向。",
				"你终于不用再为自己为什么会站在这里找理由。"
			],
			choices: [
				{
					text: "把第一条压在所有卡片最上面",
					effects: [{
						variable: "sanity",
						operation: "add",
						value: 3
					}, {
						variable: "awareness",
						operation: "add",
						value: 3
					}],
					addFlags: ["archive_rule_one_accepted"],
					nextEvent: "arch_dc_rule_seven",
					narration: "卡片压住其他七张，像给后来的人先留下一口气。"
				},
				{
					text: "在背面补一句：但后面是你的选择",
					effects: [{
						variable: "awareness",
						operation: "add",
						value: 5
					}, {
						variable: "kindness",
						operation: "add",
						value: 3
					}],
					addFlags: ["archive_rule_one_amended"],
					nextEvent: "arch_dc_rule_seven",
					narration: "背面的字没有被抹掉，档案室默认了这句多余的话。"
				},
				{
					text: "把第一条念给走廊另一端的人听",
					effects: [{
						variable: "kindness",
						operation: "add",
						value: 5
					}],
					addFlags: ["archive_rule_one_read_forward"],
					nextEvent: "arch_dc_final_inherit",
					narration: "脚步声停了一下，像那个人终于知道害怕不是自己的错。"
				}
			]
		},
		{
			id: "arch_dc_rule_seven",
			phase: "dawn_choice",
			timeMinute: 0,
			title: "第七条",
			image: ARCHIVE_RULES$4,
			description: [
				"第七张卡写着：如果找到了老人告诉他可以走了。",
				"这不是求生规则，而是给一个被系统长期利用的人留下的出口。",
				"老人看着这行字，眼睛里没有泪，只有一种被叫回姓名前的安静。"
			],
			choices: [
				{
					text: "把第七条递给老人",
					effects: [{
						variable: "kindness",
						operation: "add",
						value: 5
					}, {
						variable: "sanity",
						operation: "add",
						value: 3
					}],
					addFlags: ["archive_rule_seven_given"],
					nextEvent: "arch_dc_final_inherit",
					narration: "老人把卡片放回桌面，像把自己的位置也放回去了。"
				},
				{
					text: "把第七条和第八条并排放好",
					effects: [{
						variable: "awareness",
						operation: "add",
						value: 4
					}, {
						variable: "kindness",
						operation: "add",
						value: 3
					}],
					addFlags: ["archive_rule_seven_eight_paired"],
					nextEvent: "arch_dc_final_inherit",
					narration: "两张卡片贴在一起，一张叫别人离开，一张叫你别留下。"
				},
				{
					text: "在第七条旁边画一把椅子",
					effects: [{
						variable: "sanity",
						operation: "add",
						value: 2
					}],
					addFlags: ["archive_chair_drawn_on_rule"],
					nextEvent: "arch_dc_final_inherit",
					narration: "椅子画得很歪，老人却满意地点了点头。"
				}
			]
		},
		{
			id: "arch_dc_final_inherit",
			phase: "dawn_choice",
			timeMinute: 0,
			title: "第八条未完",
			image: ARCHIVE_RULES$4,
			description: [
				"你坐到桌前，档案室安静下来。",
				"前七张卡已经归位，第八张卡只写到一半：把你的名字。",
				"脚步声从走廊另一端靠近。你知道自己还有时间写完，也知道自己未必应该写完。"
			],
			choices: [{
				text: "落下最后一笔",
				effects: [],
				addFlags: ["shift_completed"],
				nextEvent: "ending_inherit",
				narration: "笔尖碰纸的声音很轻，老人满意地点了点头。"
			}]
		},
		{
			id: "arch_dc_upload_bundle",
			phase: "dawn_choice",
			timeMinute: 0,
			title: "打包档案",
			image: ARCHIVE_NETWORK$1,
			description: [
				"服务器屏幕列出四个目录：store、hospital、funeral、archive。",
				"你把它们拖进同一个压缩包，文件名自动生成：rules_system_full_record。",
				"压缩进度每前进一步，档案室就暗一寸。灯没有灭，只是把光让给屏幕。"
			],
			choices: [
				{
					text: "把手写规则扫描进去",
					effects: [{
						variable: "awareness",
						operation: "add",
						value: 6
					}, {
						variable: "danger",
						operation: "add",
						value: 3
					}],
					addFlags: ["archive_handwriting_scanned"],
					nextEvent: "arch_dc_three_blackouts",
					narration: "扫描件里能看见很多层笔压，像所有前任都按住了同一张纸。"
				},
				{
					text: "把自己的档案也放进压缩包",
					effects: [{
						variable: "awareness",
						operation: "add",
						value: 8
					}, {
						variable: "sanity",
						operation: "add",
						value: -5
					}],
					addFlags: ["archive_self_file_uploaded"],
					nextEvent: "arch_dc_three_blackouts",
					narration: "你的名字进入压缩包后，屏幕右下角出现了删除倒计时。"
				},
				{
					text: "先校验三地目录完整性",
					effects: [{
						variable: "awareness",
						operation: "add",
						value: 5
					}],
					addFlags: ["archive_directories_verified"],
					nextEvent: "arch_dc_final_expose",
					narration: "校验通过，系统提示：外传行为不可撤销。"
				}
			]
		},
		{
			id: "arch_dc_three_blackouts",
			phase: "dawn_choice",
			timeMinute: 0,
			title: "三地停电",
			image: ARCHIVE_NETWORK$1,
			description: [
				"上传窗口打开的瞬间，三地的电力图同时跳红。",
				"便利店冷柜停机，医院走廊灯熄灭，殡仪馆冷藏室温度开始回升。",
				"档案室没有报警。它只是飞快重命名你的档案，像想赶在上传前把你改成不存在的人。"
			],
			choices: [
				{
					text: "确认停电同步，再继续上传",
					effects: [{
						variable: "awareness",
						operation: "add",
						value: 7
					}, {
						variable: "danger",
						operation: "add",
						value: 4
					}],
					addFlags: ["archive_blackouts_confirmed"],
					nextEvent: "arch_dc_final_expose",
					narration: "三处黑暗重叠到同一秒，系统终于失去伪装成地点的能力。"
				},
				{
					text: "阻止系统重命名你的档案",
					effects: [{
						variable: "awareness",
						operation: "add",
						value: 8
					}, {
						variable: "sanity",
						operation: "add",
						value: -4
					}],
					addFlags: ["archive_rename_resisted"],
					nextEvent: "arch_dc_final_expose",
					narration: "你只拦住了几秒，但几秒已经足够文件离开内网。"
				},
				{
					text: "把压缩包复制到外部地址",
					effects: [{
						variable: "awareness",
						operation: "add",
						value: 9
					}, {
						variable: "trust",
						operation: "add",
						value: -6
					}],
					addFlags: ["archive_bundle_copied_out"],
					nextEvent: "arch_dc_final_expose",
					narration: "外部地址没有域名，只有一串不受档案室管理的空白。"
				}
			]
		},
		{
			id: "arch_dc_final_expose",
			phase: "dawn_choice",
			timeMinute: 0,
			trigger: {
				type: "var",
				variable: "awareness",
				op: ">=",
				value: 70
			},
			title: "公开",
			image: ARCHIVE_NETWORK$1,
			description: [
				"上传按钮只剩最后一次确认。",
				"屏幕提示：确认后，提交者姓名将从所有本地与远程记录中移除。",
				"你看着自己的名字在预览框里闪烁，忽然明白这不是保密措施，是系统最后能收走的代价。"
			],
			choices: [{
				text: "确认上传全部档案",
				when: {
					type: "var",
					variable: "awareness",
					op: ">=",
					value: 70
				},
				effects: [],
				addFlags: ["archive_exposed"],
				nextEvent: "ending_expose",
				narration: "进度条归零又跳到百分之百，三地同时停电。"
			}]
		},
		{
			id: "arch_dc_outer_door",
			phase: "dawn_choice",
			timeMinute: 0,
			title: "外面的门",
			image: ARCHIVE_DOOR$1,
			description: [
				"平面图的门线停在一扇旧木门前。门没有编号，也没有公司封条。",
				"老人站在门边，把手放在铜把手上，却没有替你打开。",
				"他说这一步不能被规则代替。真正的外面不会给你选择提示。"
			],
			choices: [
				{
					text: "自己握住门把手",
					effects: [{
						variable: "sanity",
						operation: "add",
						value: 3
					}, {
						variable: "awareness",
						operation: "add",
						value: 5
					}],
					addFlags: ["archive_outer_handle_held"],
					nextEvent: "arch_dc_outside_view",
					narration: "铜把手温热，像这扇门一直在等一个活人的手。"
				},
				{
					text: "请老人先过去",
					effects: [{
						variable: "kindness",
						operation: "add",
						value: 5
					}, {
						variable: "awareness",
						operation: "add",
						value: 3
					}],
					addFlags: ["archive_old_man_steps_first"],
					nextEvent: "arch_dc_outside_view",
					narration: "老人跨过门槛时，影子没有留在档案室里。"
				},
				{
					text: "把自己的档案夹在门缝里",
					effects: [{
						variable: "awareness",
						operation: "add",
						value: 4
					}, {
						variable: "trust",
						operation: "add",
						value: -3
					}],
					addFlags: ["archive_file_in_door_gap"],
					nextEvent: "arch_dc_final_escape",
					narration: "门没有夹住档案，反而把封面上的名字还给了你。"
				}
			]
		},
		{
			id: "arch_dc_outside_view",
			phase: "dawn_choice",
			timeMinute: 0,
			title: "系统之外",
			image: "images/generated/archive_system_map.webp",
			description: [
				"门后不是街道，也不是医院大门或殡仪馆停车场。",
				"你站在一个更高的位置，低头看见三个夜晚同时展开：便利店收银台、医院走廊、殡仪馆冷藏室，都在同一张平面上发光。",
				"它们是同一个地方的不同面，被规则拆开，又被恐惧命名。"
			],
			choices: [
				{
					text: "回头看最后一眼档案室",
					effects: [{
						variable: "awareness",
						operation: "add",
						value: 5
					}, {
						variable: "sanity",
						operation: "add",
						value: -2
					}],
					addFlags: ["archive_last_look_back"],
					nextEvent: "arch_dc_final_escape",
					narration: "档案室仍在那里，却再也不像唯一的世界。"
				},
				{
					text: "把笔留在门内",
					effects: [{
						variable: "trust",
						operation: "add",
						value: -4
					}, {
						variable: "sanity",
						operation: "add",
						value: 4
					}],
					addFlags: ["archive_pen_left_inside"],
					nextEvent: "arch_dc_final_escape",
					narration: "笔落地时没有声音，像终于不能再替你写任何东西。"
				},
				{
					text: "带着自己的名字走出去",
					effects: [{
						variable: "awareness",
						operation: "add",
						value: 3
					}, {
						variable: "danger",
						operation: "add",
						value: -5
					}],
					addFlags: ["archive_name_carried_out"],
					nextEvent: "arch_dc_final_escape",
					narration: "你的名字没有发光，只是安静地回到你身上。"
				}
			]
		},
		{
			id: "arch_dc_final_escape",
			phase: "dawn_choice",
			timeMinute: 0,
			trigger: {
				type: "flag",
				flag: "old_man_freed"
			},
			title: "真正的外面",
			image: ARCHIVE_DOOR$1,
			description: [
				"老人站在门外，像第一次不用等待任何人接班。",
				"档案室在你们身后变小，三个夜晚仍在下方同时进行。",
				"你可以离开了。代价是从此以后，没有一句规则会再天然可信。"
			],
			choices: [{
				text: "走出整个系统",
				when: {
					type: "flag",
					flag: "old_man_freed"
				},
				effects: [],
				addFlags: ["archive_escaped"],
				nextEvent: "ending_escape",
				narration: "门在身后关上，声音不像结束，更像世界第一次没有替你解释自己。"
			}]
		}
	];
	//#endregion
	//#region src/data/events/archive/dawn-hell.ts
	var ARCHIVE_HALL$2 = "images/generated/archive_infinite_hall.webp";
	var ARCHIVE_OLD_MAN$1 = "images/generated/archive_old_man_chair.webp";
	var ARCHIVE_RULES$3 = "images/generated/archive_blank_rules.webp";
	var ARCHIVE_SERVER = "images/generated/archive_server_wall.webp";
	var ARCHIVE_NETWORK = "images/generated/archive_network_interface.webp";
	var archiveDawnHellEvents = [
		{
			id: "arch_dh_crossroads",
			phase: "dawn_hell",
			timeMinute: 0,
			title: "三条路",
			image: ARCHIVE_HALL$2,
			description: [
				"走廊尽头的地板裂开三道细缝。左边是一张空桌和八张索引卡，中间是一束从墙里垂下来的网线，右边是老人身后那片没有编号的黑暗。",
				"档案室没有催促。它只是把前三夜所有规则翻到同一页，让你看见每条规则最后都会通向一个选择。",
				"写下新的手写规则，找到网络接口，或者问老人门在哪里。三条路都能离开这一刻，只有代价不同。"
			],
			choices: [
				{
					text: "坐到空桌前，写下新的手写规则",
					effects: [{
						variable: "awareness",
						operation: "add",
						value: 4
					}, {
						variable: "sanity",
						operation: "add",
						value: 3
					}],
					addFlags: ["archive_inherit_route"],
					nextEvent: "arch_dh_inherit_desk",
					narration: "椅子自己向后退开半寸，像已经量好你的身高。"
				},
				{
					text: "撬开墙面，寻找网络接口",
					effects: [{
						variable: "awareness",
						operation: "add",
						value: 15
					}, {
						variable: "danger",
						operation: "add",
						value: 4
					}],
					addFlags: ["archive_expose_route"],
					nextEvent: "arch_dh_network_cable",
					narration: "墙皮剥落后露出一排接口，接口编号和三地档案柜完全一致。"
				},
				{
					text: "问老人：门在哪里",
					when: {
						type: "flag",
						flag: "old_man_freed"
					},
					effects: [{
						variable: "kindness",
						operation: "add",
						value: 4
					}, {
						variable: "awareness",
						operation: "add",
						value: 6
					}],
					addFlags: ["archive_escape_route"],
					nextEvent: "arch_dh_door_question",
					narration: "老人站起来，椅子下面没有影子，只有一枚褪色的门牌。"
				}
			]
		},
		{
			id: "arch_dh_inherit_desk",
			phase: "dawn_hell",
			timeMinute: 0,
			title: "空桌",
			image: ARCHIVE_RULES$3,
			description: [
				"桌上有八张索引卡，纸质和前三夜的手写便签一模一样。",
				"第一张已经自动浮出半行字：你来这里不是你的选择。后面七张空着，像七个还没有发生的黎明。",
				"老人站在桌旁，没有阻止你，也没有鼓励你。他只是看着那支笔，像看一个终于能放下的重物。"
			],
			choices: [
				{
					text: "按档案室给出的顺序摆好八张卡",
					effects: [{
						variable: "trust",
						operation: "add",
						value: 6
					}, {
						variable: "awareness",
						operation: "add",
						value: 4
					}],
					addFlags: ["archive_cards_ordered"],
					nextEvent: "arch_dh_blank_rules",
					narration: "卡片排成一条窄路，路的尽头仍然是你的手。"
				},
				{
					text: "把第八张卡放到最前面",
					effects: [{
						variable: "awareness",
						operation: "add",
						value: 8
					}, {
						variable: "trust",
						operation: "add",
						value: -4
					}],
					addFlags: ["archive_rule_eight_first"],
					nextEvent: "arch_dh_blank_rules",
					narration: "第八张卡没有反抗，只在边角露出一点未干的墨。"
				},
				{
					text: "先问老人这些卡会给谁看",
					effects: [{
						variable: "kindness",
						operation: "add",
						value: 5
					}, {
						variable: "awareness",
						operation: "add",
						value: 5
					}],
					addFlags: ["archive_cards_recipient_asked"],
					nextEvent: "arch_dh_next_worker_audio",
					narration: "老人说：“给下一个以为自己只是来上班的人。”"
				}
			]
		},
		{
			id: "arch_dh_blank_rules",
			phase: "dawn_hell",
			timeMinute: 0,
			title: "空白规则",
			image: ARCHIVE_RULES$3,
			description: [
				"空白卡片开始吸收走廊里的声音。收银机、呼叫铃、冷柜压缩机，全都被压成可书写的墨。",
				"你意识到每一条规则都必须够短。太长的真相会被系统吞掉，太温柔的提醒会被后来者误解。",
				"桌边多出一只旧订书机，里面只有八枚订针。"
			],
			choices: [
				{
					text: "把真相写得尽量短",
					effects: [{
						variable: "awareness",
						operation: "add",
						value: 6
					}, {
						variable: "sanity",
						operation: "add",
						value: 3
					}],
					addFlags: ["archive_rules_shortened"],
					nextEvent: "arch_dh_next_worker_audio",
					narration: "短句落在纸上，像被削到只剩骨头的路标。"
				},
				{
					text: "把前三夜全部写进去",
					effects: [{
						variable: "awareness",
						operation: "add",
						value: 8
					}, {
						variable: "sanity",
						operation: "add",
						value: -5
					}],
					addFlags: ["archive_rules_overwritten"],
					nextEvent: "arch_dh_next_worker_audio",
					narration: "纸面很快变黑，只有少数词还浮在墨里。"
				},
				{
					text: "只写你亲眼确认过的事",
					effects: [{
						variable: "awareness",
						operation: "add",
						value: 5
					}, {
						variable: "kindness",
						operation: "add",
						value: 4
					}],
					addFlags: ["archive_rules_witnessed_only"],
					nextEvent: "arch_dc_inherit_table",
					narration: "订书机轻响一声，像认可这种不完整的诚实。"
				}
			]
		},
		{
			id: "arch_dh_next_worker_audio",
			phase: "dawn_hell",
			timeMinute: 0,
			title: "下一个脚步",
			image: ARCHIVE_RULES$3,
			description: [
				"走廊另一端传来脚步声。那人还没有出现，档案却已经为他生成了空白封面。",
				"你从脚步里听见自己第一夜的迟疑，也听见医院门口的风和殡仪馆冷柜的响动。",
				"档案室在等你决定：把他变成记录，还是给他一条可能看懂的提醒。"
			],
			choices: [
				{
					text: "继续写，直到脚步声靠近",
					effects: [{
						variable: "sanity",
						operation: "add",
						value: 4
					}, {
						variable: "awareness",
						operation: "add",
						value: 4
					}],
					addFlags: ["archive_waited_for_next_worker"],
					nextEvent: "arch_dc_inherit_table",
					narration: "每写下一行，脚步声就慢一点，像有人在黑暗里读到了提示。"
				},
				{
					text: "把笔尖停在第八张卡前",
					effects: [{
						variable: "awareness",
						operation: "add",
						value: 6
					}],
					addFlags: ["archive_rule_eight_unfinished"],
					nextEvent: "arch_dc_rule_seven",
					narration: "第八张卡的空白比其他七张都重。"
				},
				{
					text: "回头看老人是否还在",
					effects: [{
						variable: "kindness",
						operation: "add",
						value: 3
					}, {
						variable: "danger",
						operation: "add",
						value: -2
					}],
					addFlags: ["archive_old_man_checked_before_inherit"],
					nextEvent: "arch_dc_inherit_table",
					narration: "老人还在，但他已经不像被困住的人，更像交接完成前的见证人。"
				}
			]
		},
		{
			id: "arch_dh_network_cable",
			phase: "dawn_hell",
			timeMinute: 0,
			title: "墙内网线",
			image: ARCHIVE_NETWORK,
			description: [
				"墙内的网线很新，和档案柜的陈旧外壳格格不入。接口旁贴着封条：内部系统，禁止外传。",
				"线缆另一端分成三股，分别接向便利店监控、医院病案系统和殡仪馆冷藏登记。",
				"只要把三股线接回同一个端口，所有档案就会短暂暴露在系统外。"
			],
			choices: [
				{
					text: "把三股线接回同一个端口",
					effects: [{
						variable: "awareness",
						operation: "add",
						value: 20
					}, {
						variable: "danger",
						operation: "add",
						value: 8
					}],
					addFlags: ["archive_network_joined"],
					nextEvent: "arch_dh_server_room",
					narration: "端口亮起绿灯，三地的监控时间第一次同步。"
				},
				{
					text: "先读取接口旁的封条编号",
					effects: [{
						variable: "awareness",
						operation: "add",
						value: 18
					}, {
						variable: "trust",
						operation: "add",
						value: -6
					}],
					addFlags: ["archive_seal_number_read"],
					nextEvent: "arch_dh_server_room",
					narration: "封条编号不是安全编号，而是事故编号，已经被重复使用很多年。"
				},
				{
					text: "用手里的笔戳开接口防尘盖",
					effects: [{
						variable: "awareness",
						operation: "add",
						value: 16
					}, {
						variable: "sanity",
						operation: "add",
						value: -3
					}],
					addFlags: ["archive_interface_opened_by_pen"],
					nextEvent: "arch_dh_upload_key",
					narration: "笔尖没坏，接口里的绿光反而沾到了笔帽上。"
				}
			]
		},
		{
			id: "arch_dh_server_room",
			phase: "dawn_hell",
			timeMinute: 0,
			title: "服务器间",
			image: ARCHIVE_SERVER,
			description: [
				"档案柜背后不是墙，而是一间低矮的服务器间。机柜里没有硬盘，只有一排排透明抽屉。",
				"每个抽屉里都放着一个名字。名字被接入线路，替三地的异常秩序供电。",
				"你的名字也在其中，暂时还没有插到底。"
			],
			choices: [
				{
					text: "把自己的名字从接口里拔出来",
					effects: [{
						variable: "awareness",
						operation: "add",
						value: 20
					}, {
						variable: "sanity",
						operation: "add",
						value: -6
					}],
					addFlags: ["archive_name_unplugged"],
					nextEvent: "arch_dh_upload_key",
					narration: "名字离开接口时，你短暂忘记了自己为什么害怕。"
				},
				{
					text: "复制全部透明抽屉的编号",
					effects: [{
						variable: "awareness",
						operation: "add",
						value: 18
					}, {
						variable: "danger",
						operation: "add",
						value: 6
					}],
					addFlags: ["archive_server_numbers_copied"],
					nextEvent: "arch_dh_upload_key",
					narration: "编号越复制越多，像有人终于把名单从暗处拖出来。"
				},
				{
					text: "寻找外部上传权限",
					effects: [{
						variable: "awareness",
						operation: "add",
						value: 22
					}, {
						variable: "trust",
						operation: "add",
						value: -8
					}],
					addFlags: ["archive_external_permission_sought"],
					nextEvent: "arch_dc_upload_bundle",
					narration: "权限窗口弹出时，提示语只有一句：代价将从记录中扣除。"
				}
			]
		},
		{
			id: "arch_dh_upload_key",
			phase: "dawn_hell",
			timeMinute: 0,
			title: "上传密钥",
			image: ARCHIVE_NETWORK,
			description: [
				"上传密钥被藏在你的档案封底。它不是密码，而是一句需要你亲自承认的话：这些记录不属于公司。",
				"说出这句话，就等于把自己从档案室的所有归属里剥离出来。",
				"服务器风声越来越大，像三地所有电路都在等你按下确认。"
			],
			choices: [
				{
					text: "说出：这些记录不属于公司",
					effects: [{
						variable: "awareness",
						operation: "add",
						value: 20
					}, {
						variable: "trust",
						operation: "add",
						value: -10
					}],
					addFlags: ["archive_upload_key_spoken"],
					nextEvent: "arch_dc_upload_bundle",
					narration: "密钥通过，墙上的封条一张张卷起，露出真正的接口地址。"
				},
				{
					text: "把密钥写在空白档案封面上",
					effects: [{
						variable: "awareness",
						operation: "add",
						value: 18
					}, {
						variable: "danger",
						operation: "add",
						value: 5
					}],
					addFlags: ["archive_upload_key_written"],
					nextEvent: "arch_dc_upload_bundle",
					narration: "封面立刻被系统吞掉，又从服务器屏幕里吐出来。"
				},
				{
					text: "让三地系统同时验证密钥",
					effects: [{
						variable: "awareness",
						operation: "add",
						value: 22
					}, {
						variable: "sanity",
						operation: "add",
						value: -5
					}],
					addFlags: ["archive_three_systems_verified"],
					nextEvent: "arch_dc_three_blackouts",
					narration: "三声提示音重叠在一起，像同一扇门被从三面敲响。"
				}
			]
		},
		{
			id: "arch_dh_door_question",
			phase: "dawn_hell",
			timeMinute: 0,
			title: "门在哪里",
			image: "images/generated/archive_outer_door.webp",
			description: [
				"老人把椅子推回走廊边，动作很轻。椅脚下没有灰，只有一条被挡住很久的黑线。",
				"他说门一直在那里，只是只有不再需要接替他的人才能看见。",
				"黑线通向档案室更深处，那里没有柜号，也没有规则编号。"
			],
			choices: [
				{
					text: "跟着老人越过椅子",
					effects: [{
						variable: "kindness",
						operation: "add",
						value: 4
					}, {
						variable: "awareness",
						operation: "add",
						value: 6
					}],
					addFlags: ["archive_crossed_old_chair"],
					nextEvent: "arch_dh_old_man_walks",
					narration: "越过椅子后，身后的三地声音变得很远。"
				},
				{
					text: "带上自己的档案再走",
					effects: [{
						variable: "sanity",
						operation: "add",
						value: 4
					}, {
						variable: "awareness",
						operation: "add",
						value: 4
					}],
					addFlags: ["archive_self_file_taken_to_door"],
					nextEvent: "arch_dh_old_man_walks",
					narration: "老人看见你抱着档案，点了点头：“名字要自己带走。”"
				},
				{
					text: "问老人出去以后会看见什么",
					effects: [{
						variable: "awareness",
						operation: "add",
						value: 8
					}, {
						variable: "kindness",
						operation: "add",
						value: 2
					}],
					addFlags: ["archive_outside_asked"],
					nextEvent: "arch_dh_system_map",
					narration: "老人说：“不是天亮，是没有人替你解释天亮。”"
				}
			]
		},
		{
			id: "arch_dh_old_man_walks",
			phase: "dawn_hell",
			timeMinute: 0,
			title: "老人带路",
			image: ARCHIVE_OLD_MAN$1,
			description: [
				"老人走得很慢，每一步都让一排档案柜失去标签。",
				"他不再像便利店的顾客，也不再像医院的病人或冷柜里的遗体。他只是一个在规则里坐了太久的人。",
				"你们身后，那把椅子慢慢合进地板，像一个终于注销的岗位。"
			],
			choices: [
				{
					text: "扶他走过没有编号的柜列",
					effects: [{
						variable: "kindness",
						operation: "add",
						value: 6
					}, {
						variable: "sanity",
						operation: "add",
						value: 3
					}],
					addFlags: ["archive_old_man_supported"],
					nextEvent: "arch_dh_system_map",
					narration: "他的手很轻，轻得像只剩下被人记住这件事。"
				},
				{
					text: "把第七条手写规则念给他听",
					effects: [{
						variable: "awareness",
						operation: "add",
						value: 6
					}, {
						variable: "kindness",
						operation: "add",
						value: 5
					}],
					addFlags: ["archive_rule_seven_read_to_old_man"],
					nextEvent: "arch_dc_outer_door",
					narration: "老人笑了一下：“写这条的人，比我勇敢。”"
				},
				{
					text: "回头确认椅子是否还在",
					effects: [{
						variable: "awareness",
						operation: "add",
						value: 5
					}, {
						variable: "danger",
						operation: "add",
						value: -3
					}],
					addFlags: ["archive_chair_gone_seen"],
					nextEvent: "arch_dh_system_map",
					narration: "椅子消失了，地上只剩一块没被灰尘覆盖的方形痕迹。"
				}
			]
		},
		{
			id: "arch_dh_system_map",
			phase: "dawn_hell",
			timeMinute: 0,
			title: "系统平面图",
			image: "images/generated/archive_system_map.webp",
			description: [
				"深处墙面挂着一张平面图。便利店、医院、殡仪馆并排画着，却共享同一组承重墙。",
				"收银台正下方是护士站，护士站背后是冷藏室，冷藏室尽头接回档案柜。",
				"所谓地点差异，只是系统给同一块空间套上的三层解释。"
			],
			choices: [
				{
					text: "记住三地重叠的位置",
					effects: [{
						variable: "awareness",
						operation: "add",
						value: 8
					}, {
						variable: "sanity",
						operation: "add",
						value: -2
					}],
					addFlags: ["archive_three_faces_mapped"],
					nextEvent: "arch_dc_outside_view",
					narration: "地图被你看懂以后，墙上的比例尺失去意义。"
				},
				{
					text: "沿着平面图上的门线走",
					effects: [{
						variable: "awareness",
						operation: "add",
						value: 5
					}, {
						variable: "danger",
						operation: "add",
						value: -4
					}],
					addFlags: ["archive_door_line_followed"],
					nextEvent: "arch_dc_outer_door",
					narration: "门线从图上延伸到地面，像专门等你踩上去。"
				},
				{
					text: "把平面图折成一张纸带走",
					effects: [{
						variable: "awareness",
						operation: "add",
						value: 6
					}, {
						variable: "trust",
						operation: "add",
						value: -4
					}],
					addFlags: ["archive_system_map_taken"],
					nextEvent: "arch_dc_outer_door",
					narration: "纸张离墙以后，图上的三地仍在同时闪烁。"
				}
			]
		}
	];
	//#endregion
	//#region src/data/events/archive/dusk.ts
	var ARCHIVE_HALL$1 = "images/generated/archive_infinite_hall.webp";
	var ARCHIVE_DRAWER$1 = "images/generated/archive_drawer_open.webp";
	var archiveDuskEvents = [
		{
			id: "arch_d_arrive",
			phase: "dusk",
			timeMinute: 0,
			title: "无入口档案室",
			image: ARCHIVE_HALL$1,
			description: [
				"你记不清自己是从哪里进来的。便利店储藏室的门缝、医院档案室的铁柜、殡仪馆19号柜的冷气，都像同一条走廊的不同入口。",
				"档案室向前无限延伸，归档柜不是按字母排列，而是按时间。更早的柜子在更深处，早到标签上的日期已经不像人类写法。",
				"你低头时，手里多了一支笔。笔尖没有墨，却在掌心留下黑色的编号：ARCH-000。"
			],
			choices: [
				{
					text: "沿着最近的一排档案柜往前走",
					effects: [{
						variable: "awareness",
						operation: "add",
						value: 6
					}],
					addFlags: ["archive_entered"],
					nextEvent: "arch_d_origin_uncertain",
					narration: "柜门上的金属牌轻轻震动，像在确认你已经进入归档范围。"
				},
				{
					text: "先检查手里的笔",
					effects: [{
						variable: "awareness",
						operation: "add",
						value: 8
					}, {
						variable: "sanity",
						operation: "add",
						value: -2
					}],
					addFlags: ["archive_pen_found", "handwritten_rules"],
					nextEvent: "arch_d_pen_marks",
					narration: "笔杆很旧，握痕却新得吓人，像刚从另一个人手里传过来。"
				},
				{
					text: "回头寻找进来的门",
					effects: [{
						variable: "sanity",
						operation: "add",
						value: -5
					}, {
						variable: "danger",
						operation: "add",
						value: 4
					}],
					addFlags: ["archive_looked_for_exit"],
					nextEvent: "arch_d_no_return",
					narration: "身后没有门，只有一只空档案柜，标签上写着“入口已使用”。"
				}
			]
		},
		{
			id: "arch_d_origin_uncertain",
			phase: "dusk",
			timeMinute: 0,
			title: "三个入口",
			image: ARCHIVE_DRAWER$1,
			description: [
				"第一排柜子里混着三种气味：便利店冷柜的塑料味，医院消毒水味，殡仪馆冷藏室的霜味。",
				"每个抽屉都标着同一个时间：22:00。它们像三份不同格式的入职登记，最后却盖了同一枚章。",
				"你看见自己的脚印从三个方向汇到这里，然后一起消失在更深的走廊里。"
			],
			choices: [
				{
					text: "打开写着“储藏室”的抽屉",
					effects: [{
						variable: "awareness",
						operation: "add",
						value: 5
					}, {
						variable: "truthFragments",
						operation: "add",
						value: 1
					}],
					addFlags: ["archive_store_thread_seen", "truth_fragment"],
					nextEvent: "arch_d_store_receipts",
					narration: "抽屉里不是货单，是一叠被水泡过的小票，每张背面都有手写规则。"
				},
				{
					text: "打开写着“病案”的抽屉",
					effects: [{
						variable: "kindness",
						operation: "add",
						value: 4
					}, {
						variable: "awareness",
						operation: "add",
						value: 5
					}],
					addFlags: ["archive_hospital_thread_seen"],
					nextEvent: "arch_d_hospital_charts",
					narration: "病历夹自动翻到最后一页，出院栏写着“转入档案室”。"
				},
				{
					text: "打开写着“19号”的抽屉",
					effects: [{
						variable: "awareness",
						operation: "add",
						value: 5
					}, {
						variable: "sanity",
						operation: "add",
						value: -2
					}],
					addFlags: ["archive_funeral_thread_seen"],
					nextEvent: "arch_d_funeral_tags",
					narration: "抽屉里很冷，标签背后渗出一行浅字：他还在等。"
				}
			]
		},
		{
			id: "arch_d_pen_marks",
			phase: "dusk",
			timeMinute: 0,
			title: "笔的旧伤",
			image: "images/generated/archive_blank_rules.webp",
			description: [
				"笔帽内侧刻着很多细小名字。有些像李姐的字，有些像老李的字，还有一些只是重复的短线。",
				"你试着在空白索引卡上画一道，纸面立刻出现完整句子：不要相信任何说这是规定的人。",
				"这支笔不写你想写的话，只写你已经付过代价才明白的事。"
			],
			choices: [
				{
					text: "把索引卡收起来",
					effects: [{
						variable: "awareness",
						operation: "add",
						value: 6
					}, {
						variable: "trust",
						operation: "add",
						value: -4
					}],
					addFlags: ["archive_first_note_kept", "handwritten_rules"],
					nextEvent: "arch_d_company_rows",
					narration: "卡片贴住你的手心，像一小块还没决定归属的皮肤。"
				},
				{
					text: "继续让笔自己写下去",
					effects: [{
						variable: "awareness",
						operation: "add",
						value: 10
					}, {
						variable: "sanity",
						operation: "add",
						value: -6
					}],
					addFlags: ["archive_pen_allowed", "truth_fragment"],
					nextEvent: "arch_d_rule_zero",
					narration: "第二行字更慢：所有规则，都从第一个没能出去的人开始。"
				},
				{
					text: "把笔放回最近的柜子",
					effects: [{
						variable: "danger",
						operation: "add",
						value: 6
					}],
					addFlags: ["archive_pen_rejected"],
					nextEvent: "arch_d_no_return",
					narration: "柜门立刻弹开，把笔推回你脚边。它比刚才更重了。"
				}
			]
		},
		{
			id: "arch_d_no_return",
			phase: "dusk",
			timeMinute: 0,
			title: "入口已使用",
			image: ARCHIVE_HALL$1,
			description: [
				"你身后的空柜比人高一点，里面没有隔板，只有背板上一枚很淡的掌印。",
				"掌印旁边贴着三张标签：未交班、未出院、未接收。每张标签都像曾经属于你。",
				"档案室没有阻止你回头，只是把回头这件事也归了档。"
			],
			choices: [
				{
					text: "把三张标签撕下来",
					effects: [{
						variable: "awareness",
						operation: "add",
						value: 7
					}, {
						variable: "danger",
						operation: "add",
						value: 3
					}],
					addFlags: ["archive_entry_labels_taken"],
					nextEvent: "arch_d_company_rows",
					narration: "标签背面印着同一个编号，像三把钥匙来自同一把锁。"
				},
				{
					text: "把掌心按到背板上",
					effects: [{
						variable: "sanity",
						operation: "add",
						value: -6
					}, {
						variable: "awareness",
						operation: "add",
						value: 6
					}],
					addFlags: ["archive_handprint_matched", "truth_fragment"],
					nextEvent: "arch_d_rule_zero",
					narration: "两枚掌印完全重合。你听见柜子深处有人翻了一页。"
				},
				{
					text: "离开空柜，继续向走廊尽头走",
					effects: [{
						variable: "danger",
						operation: "add",
						value: -2
					}],
					addFlags: ["archive_return_abandoned"],
					nextEvent: "arch_d_old_man_reveal",
					narration: "你不再回头。身后的柜门自己关上，响声像一个句号。"
				}
			]
		},
		{
			id: "arch_d_store_receipts",
			phase: "dusk",
			timeMinute: 0,
			title: "便利店小票",
			image: ARCHIVE_DRAWER$1,
			description: [
				"小票上的商品名都被改成了选择：回头、开门、报真实日期、相信公司。",
				"每一项后面都有价格，价格不是钱，是某个人后来失去的东西。",
				"最底下一行写着：手写便签来源不明，暂定为系统外部污染。"
			],
			choices: [
				{
					text: "把“外部污染”划掉",
					effects: [{
						variable: "awareness",
						operation: "add",
						value: 8
					}, {
						variable: "trust",
						operation: "add",
						value: -6
					}],
					addFlags: ["archive_store_pollution_denied", "truth_fragment"],
					nextEvent: "arch_d_company_rows",
					narration: "墨线划过时，小票背后的字变清楚了一点：不是污染，是交接。"
				},
				{
					text: "寻找李姐留下的记录",
					effects: [{
						variable: "kindness",
						operation: "add",
						value: 5
					}, {
						variable: "awareness",
						operation: "add",
						value: 4
					}],
					addFlags: ["archive_li_sister_record_sought"],
					nextEvent: "arch_d_old_man_reveal",
					narration: "一张小票从夹层里滑出，签名栏只有一个被磨花的“李”。"
				},
				{
					text: "把小票按原样塞回去",
					effects: [{
						variable: "trust",
						operation: "add",
						value: 4
					}],
					addFlags: ["archive_store_file_closed"],
					nextEvent: "arch_d_hospital_charts",
					narration: "抽屉合上前，收银机的提示音从很远的地方响了一声。"
				}
			]
		},
		{
			id: "arch_d_hospital_charts",
			phase: "dusk",
			timeMinute: 0,
			title: "医院病案",
			image: ARCHIVE_DRAWER$1,
			description: [
				"病历夹里没有诊断，只有对行为的记录：是否遵医嘱，是否询问护士，是否承认看见老人。",
				"你的名字偶尔出现在页边，像旁听者，也像预备病人。",
				"一页复印纸夹在中间，上面写着：被看见的人，会被系统分配位置。"
			],
			choices: [
				{
					text: "查找老人第一次出现的病历",
					effects: [{
						variable: "awareness",
						operation: "add",
						value: 6
					}, {
						variable: "kindness",
						operation: "add",
						value: 6
					}],
					addFlags: ["archive_old_man_file_sought"],
					nextEvent: "arch_d_old_man_reveal",
					narration: "病历编号不是医院格式，而是档案室更深处的归档号。"
				},
				{
					text: "把“分配位置”改成“困住”",
					effects: [{
						variable: "awareness",
						operation: "add",
						value: 8
					}, {
						variable: "trust",
						operation: "add",
						value: -8
					}],
					addFlags: ["archive_hospital_language_corrected", "truth_fragment"],
					nextEvent: "arch_d_rule_zero",
					narration: "改完以后，整本病历夹轻了一点，像终于承认自己不是医疗文件。"
				},
				{
					text: "翻到出院记录",
					effects: [{
						variable: "danger",
						operation: "add",
						value: 4
					}, {
						variable: "awareness",
						operation: "add",
						value: 4
					}],
					addFlags: ["archive_discharge_record_read"],
					nextEvent: "arch_d_funeral_tags",
					narration: "出院去向只有两个字：冷藏。"
				}
			]
		},
		{
			id: "arch_d_funeral_tags",
			phase: "dusk",
			timeMinute: 0,
			title: "冷柜标签",
			image: ARCHIVE_DRAWER$1,
			description: [
				"19号标签被单独封在透明袋里，边缘仍然结霜。",
				"袋内还有一小截铅笔芯，短到几乎握不住。有人曾经用它写过第八条规则，却没有写完。",
				"标签背面的姓名栏被划掉，旁边盖着“等待接替”的红章。"
			],
			choices: [
				{
					text: "用手里的笔补上姓名栏",
					effects: [{
						variable: "kindness",
						operation: "add",
						value: 8
					}, {
						variable: "danger",
						operation: "add",
						value: 5
					}],
					addFlags: ["archive_19_name_attempted"],
					nextEvent: "arch_d_old_man_reveal",
					narration: "笔尖悬在姓名栏上方，却写不出字。你还不知道该写谁。"
				},
				{
					text: "撕掉“等待接替”的红章",
					effects: [{
						variable: "awareness",
						operation: "add",
						value: 8
					}, {
						variable: "trust",
						operation: "add",
						value: -6
					}],
					addFlags: ["archive_replacement_stamp_torn", "truth_fragment"],
					nextEvent: "arch_d_company_rows",
					narration: "红章下面还有一层旧字：等待下一个写规则的人。"
				},
				{
					text: "把铅笔芯收进衣袋",
					effects: [{
						variable: "awareness",
						operation: "add",
						value: 5
					}],
					addFlags: ["archive_pencil_core_kept"],
					nextEvent: "arch_d_rule_zero",
					narration: "铅笔芯贴着衣袋，冷得像一小截没有走完的夜班。"
				}
			]
		},
		{
			id: "arch_d_company_rows",
			phase: "dusk",
			timeMinute: 0,
			title: "公司列",
			image: "images/generated/archive_system_map.webp",
			description: [
				"你找到一排标着“公司规则”的柜子。所有抽屉都整齐、干净，标签统一，像从来没有出过错。",
				"打开以后，里面却只有空白纸。不是被拿走，而是从一开始就没有内容。",
				"所谓公司规则，像一层印章，只负责盖住真正发生过的事。"
			],
			choices: [
				{
					text: "把空白纸和手写卡片并排放好",
					effects: [{
						variable: "awareness",
						operation: "add",
						value: 8
					}, {
						variable: "truthFragments",
						operation: "add",
						value: 1
					}],
					addFlags: ["archive_company_blank_seen", "truth_fragment"],
					nextEvent: "arch_d_rule_zero",
					narration: "空白纸被手写字映出浅痕，像规则从来只寄生在人的恐惧上。"
				},
				{
					text: "按审计标记，沿第6条反查所有“这是规定”的来源",
					when: {
						type: "rule_annotation",
						ruleId: 6,
						annotation: "trusted"
					},
					effects: [{
						variable: "awareness",
						operation: "add",
						value: 10
					}, {
						variable: "trust",
						operation: "add",
						value: -8
					}],
					addFlags: ["archive_rule6_trusted_audit_applied", "truth_fragment"],
					nextEvent: "arch_d_rule_zero",
					narration: "每张空白纸背面都浮出同一个签批人：无。所谓规定，只是被重复盖章的空位。"
				},
				{
					text: "按公司格式重新整理抽屉",
					effects: [{
						variable: "trust",
						operation: "add",
						value: 10
					}, {
						variable: "awareness",
						operation: "add",
						value: -4
					}],
					addFlags: ["archive_company_format_followed"],
					nextEvent: "arch_d_rule_zero",
					narration: "抽屉变得更整齐，走廊也更长了。"
				},
				{
					text: "在空白纸上写“这不是规定”",
					effects: [{
						variable: "awareness",
						operation: "add",
						value: 10
					}, {
						variable: "trust",
						operation: "add",
						value: -10
					}],
					addFlags: ["archive_company_denied", "truth_fragment"],
					nextEvent: "arch_d_old_man_reveal",
					narration: "字迹刚落下，走廊尽头的椅子上传来一声很轻的咳嗽。"
				}
			]
		},
		{
			id: "arch_d_rule_zero",
			phase: "dusk",
			timeMinute: 0,
			title: "零号规则",
			image: ARCHIVE_DRAWER$1,
			description: [
				"最深处的旧柜没有编号，只有一张发黄卡片：规则001之前，先有一个人选择留下。",
				"卡片背面记着无数次修订。每一次修订都来自一个没能离开的人。",
				"你终于意识到，手写规则不是系统漏洞，而是系统为自己准备的继承方式。"
			],
			choices: [
				{
					text: "把“继承方式”记下来",
					effects: [{
						variable: "awareness",
						operation: "add",
						value: 10
					}, {
						variable: "truthFragments",
						operation: "add",
						value: 1
					}],
					addFlags: ["archive_inheritance_hint_seen", "truth_fragment"],
					nextEvent: "arch_d_old_man_reveal",
					narration: "你的笔记没有留在手里，而是自动归进下一只抽屉。"
				},
				{
					text: "寻找那个第一个留下的人",
					effects: [{
						variable: "kindness",
						operation: "add",
						value: 6
					}, {
						variable: "awareness",
						operation: "add",
						value: 5
					}],
					addFlags: ["archive_first_writer_sought"],
					nextEvent: "arch_d_old_man_reveal",
					narration: "走廊尽头的灯亮了一点，照出一把椅子的轮廓。"
				},
				{
					text: "合上旧柜，假装没看见",
					effects: [{
						variable: "sanity",
						operation: "add",
						value: 4
					}, {
						variable: "danger",
						operation: "add",
						value: 4
					}],
					addFlags: ["archive_rule_zero_ignored"],
					nextEvent: "arch_d_old_man_reveal",
					narration: "旧柜合上时夹住一角纸，你听见有人在里面说：已经太晚了。"
				}
			]
		},
		{
			id: "arch_d_old_man_reveal",
			phase: "dusk",
			timeMinute: 0,
			title: "第一个写规则的人",
			image: "images/generated/archive_old_man_chair.webp",
			description: [
				"老人坐在走廊尽头的椅子上，声音像纸页翻动：“我不是便利店的顾客，也不是医院的病人，更不是19号柜里的遗体。”",
				"“我是第一个写下手写规则的人。那时候还没有公司，没有编号，也没有夜班。只有一间房，一个活人，和一条为了活下去临时编出来的提醒。”",
				"他看着你手里的笔，轻声问：“你是来接我的吗？”"
			],
			choices: [
				{
					text: "告诉他：可以走了",
					when: {
						type: "cross_scenario",
						crossScenario: "night2_hospital",
						crossCheck: "flag",
						crossValue: "old_man_acknowledged"
					},
					effects: [{
						variable: "kindness",
						operation: "add",
						value: 18
					}, {
						variable: "awareness",
						operation: "add",
						value: 8
					}],
					addFlags: [
						"old_man_freed",
						"archive_old_man_released",
						"truth_fragment"
					],
					nextEvent: "arch_m_your_archive",
					narration: "老人闭上眼，像终于听见某个迟到了很多夜晚的判决。椅子下面落下一层白色纸灰。"
				},
				{
					text: "承认自己还不知道怎么接他",
					effects: [{
						variable: "kindness",
						operation: "add",
						value: 6
					}, {
						variable: "awareness",
						operation: "add",
						value: 6
					}],
					addFlags: ["archive_old_man_truthfully_answered"],
					nextEvent: "arch_m_your_archive",
					narration: "老人点点头，并不失望：“不知道，比假装知道好。”"
				},
				{
					text: "问他为什么把规则留给后来的人",
					effects: [{
						variable: "awareness",
						operation: "add",
						value: 10
					}, {
						variable: "truthFragments",
						operation: "add",
						value: 1
					}],
					addFlags: ["archive_old_man_questioned", "truth_fragment"],
					nextEvent: "arch_m_three_locations",
					narration: "老人看向无尽柜列：“因为我出去不了，又不想让下一个人死得太快。”"
				}
			]
		}
	];
	//#endregion
	//#region src/data/events/archive/midnight.ts
	var ARCHIVE_HALL = "images/generated/archive_infinite_hall.webp";
	var ARCHIVE_DRAWER = "images/generated/archive_drawer_open.webp";
	var ARCHIVE_RULES$1 = "images/generated/archive_blank_rules.webp";
	var ARCHIVE_MAP = "images/generated/archive_system_map.webp";
	var archiveMidnightEvents = [
		{
			id: "arch_m_your_archive",
			phase: "midnight",
			timeMinute: 0,
			title: "你的档案",
			image: ARCHIVE_DRAWER,
			description: [
				"最后一排柜子没有标签，抽屉却在你靠近时自己弹开。里面的档案封面写着你的名字，墨迹还没有干。",
				"便利店的收银记录、医院的巡房记录、殡仪馆的冷柜记录被钉在同一本夹子里。每一次犹豫、每一次照做、每一次违背，都有时间戳。",
				"它们不像回忆，更像评估报告。某个东西一直在判断你是否适合接过这支笔。"
			],
			choices: [
				{
					text: "翻看第一夜的评估页",
					effects: [{
						variable: "awareness",
						operation: "add",
						value: 8
					}, {
						variable: "trust",
						operation: "add",
						value: -4
					}],
					addFlags: ["archive_self_file_opened", "archive_store_assessed"],
					nextEvent: "arch_m_store_overlap",
					narration: "纸页背面浮出收银台的反光，像有人从监控里重新审视你。"
				},
				{
					text: "翻到所有选择的汇总表",
					effects: [{
						variable: "awareness",
						operation: "add",
						value: 10
					}],
					addFlags: ["archive_choice_report_read"],
					nextEvent: "arch_m_choice_matrix",
					narration: "表格没有判断对错，只统计你愿意为谁承担后果。"
				},
				{
					text: "直接寻找档案最后一页",
					effects: [{
						variable: "danger",
						operation: "add",
						value: 4
					}, {
						variable: "awareness",
						operation: "add",
						value: 6
					}],
					addFlags: ["archive_self_file_last_page"],
					nextEvent: "arch_m_inheritance_score",
					narration: "最后一页被红线封住，红线下写着：待分配。"
				}
			]
		},
		{
			id: "arch_m_three_locations",
			phase: "midnight",
			timeMinute: 0,
			title: "相邻的三地",
			image: ARCHIVE_MAP,
			description: [
				"你找到三组相邻档案柜：夜明珠便利店、清河医院、长安殡仪馆。它们没有分区，只共享同一套编号系统。",
				"便利店柜号以C开头，医院以H开头，殡仪馆以F开头，但抽屉里的内页都盖着ARCH印章。",
				"编号001号档案摆在三组柜子之前，比任何一次夜班、任何一本员工手册都古老。"
			],
			choices: [
				{
					text: "打开001号档案",
					effects: [{
						variable: "awareness",
						operation: "add",
						value: 12
					}, {
						variable: "trust",
						operation: "add",
						value: -6
					}],
					addFlags: ["archive_rule_001_found"],
					nextEvent: "arch_m_rule_001",
					narration: "001号档案没有地点，只有一句话：第一个人需要一个理由留下。"
				},
				{
					text: "核对三组柜子的共同编号：C/H/F 都指向 ARCH-001",
					effects: [{
						variable: "awareness",
						operation: "add",
						value: 10
					}, {
						variable: "sanity",
						operation: "add",
						value: -2
					}],
					addFlags: ["archive_shared_numbering_seen", "truth_fragment"],
					nextEvent: "arch_m_assessment_index",
					narration: "三组前缀只是制服。ARCH-001 才是原始编号，像同一个人被拆进了三本档案。"
				},
				{
					text: "寻找三地之间的连接门",
					effects: [{
						variable: "danger",
						operation: "add",
						value: 3
					}, {
						variable: "awareness",
						operation: "add",
						value: 6
					}],
					addFlags: ["archive_location_joint_sought"],
					nextEvent: "arch_m_archive_breathing",
					narration: "柜列深处传来轻微呼吸声，三个地点一起吸气，又一起停住。"
				}
			]
		},
		{
			id: "arch_m_assessment_index",
			phase: "midnight",
			timeMinute: 0,
			title: "适配度索引",
			image: ARCHIVE_DRAWER,
			description: [
				"索引页列出很多指标：顺从、怀疑、同情、记忆保持、规则修订倾向。",
				"你的分数没有总评，只有一行备注：观察对象已多次在公司规则与手写规则之间选择第三种解释。",
				"档案室似乎不在乎你能不能活下来，它在乎你活下来以后会不会写点什么。"
			],
			choices: [
				{
					text: "把“观察对象”改成自己的名字",
					effects: [{
						variable: "awareness",
						operation: "add",
						value: 6
					}, {
						variable: "sanity",
						operation: "add",
						value: -3
					}],
					addFlags: ["archive_subject_named"],
					nextEvent: "arch_m_inheritance_score",
					narration: "名字刚写下去，整页纸像有了重量。"
				},
				{
					text: "划掉“适配度”三个字",
					effects: [{
						variable: "awareness",
						operation: "add",
						value: 9
					}, {
						variable: "trust",
						operation: "add",
						value: -8
					}],
					addFlags: ["archive_assessment_rejected"],
					nextEvent: "arch_m_choice_matrix",
					narration: "红线划过以后，表格自动改名为“继承候选”。"
				},
				{
					text: "按索引继续找下一份报告",
					effects: [{
						variable: "trust",
						operation: "add",
						value: 4
					}, {
						variable: "awareness",
						operation: "add",
						value: 4
					}],
					addFlags: ["archive_index_followed"],
					nextEvent: "arch_m_rule_001",
					narration: "索引把你带向更旧的柜子，那里没有公司抬头。"
				}
			]
		},
		{
			id: "arch_m_choice_matrix",
			phase: "midnight",
			timeMinute: 0,
			title: "选择矩阵",
			image: ARCHIVE_MAP,
			description: [
				"矩阵把前三夜拆成密密麻麻的分支。你曾经以为自己在逃生，档案室却把它们视为测试。",
				"救人会被标成可继承，服从会被标成可管理，回头会被标成可回收。",
				"矩阵最右侧还有一列空白，列名是：下一批手写规则质量。"
			],
			choices: [
				{
					text: "查看被标成“可继承”的选择",
					effects: [{
						variable: "kindness",
						operation: "add",
						value: 6
					}, {
						variable: "awareness",
						operation: "add",
						value: 8
					}],
					addFlags: ["archive_inheritable_choices_seen"],
					nextEvent: "arch_m_inheritance_score",
					narration: "那些选择并不总是正确，却都让别人多活了一会儿。"
				},
				{
					text: "查看被标成“可管理”的选择",
					effects: [{
						variable: "trust",
						operation: "add",
						value: 8
					}, {
						variable: "awareness",
						operation: "add",
						value: 4
					}],
					addFlags: ["archive_manageable_choices_seen"],
					nextEvent: "arch_m_three_locations",
					narration: "可管理意味着好归档，也意味着很容易被下一条规则覆盖。"
				},
				{
					text: "把空白列撕下来",
					effects: [{
						variable: "awareness",
						operation: "add",
						value: 10
					}, {
						variable: "danger",
						operation: "add",
						value: 5
					}],
					addFlags: ["archive_future_column_taken"],
					nextEvent: "arch_m_archive_breathing",
					narration: "空白纸离开表格后，走廊灯第一次轻轻闪了一下。"
				}
			]
		},
		{
			id: "arch_m_store_overlap",
			phase: "midnight",
			timeMinute: 0,
			title: "收银台重影",
			image: ARCHIVE_MAP,
			description: [
				"便利店那页档案里，收银台背后画着一条细线。细线穿过储藏室，尽头标注为“档案室临时入口”。",
				"李姐的名字被写过很多遍，又被很多遍划掉。她留下的便签不是为了反抗公司，而是为了拖慢系统替换新人。",
				"你看见第一夜的自己站在柜台后，低头读规则，完全不知道头顶还有一只档案柜正在打开。"
			],
			choices: [
				{
					text: "记录李姐便签的真实用途",
					effects: [{
						variable: "awareness",
						operation: "add",
						value: 8
					}, {
						variable: "kindness",
						operation: "add",
						value: 4
					}],
					addFlags: ["archive_li_note_context_recorded"],
					nextEvent: "arch_m_hospital_overlap",
					narration: "便签边缘渗出一点水痕，像有人终于被准确描述。"
				},
				{
					text: "沿着储藏室细线追踪",
					effects: [{
						variable: "awareness",
						operation: "add",
						value: 7
					}, {
						variable: "danger",
						operation: "add",
						value: 3
					}],
					addFlags: ["archive_store_line_followed"],
					nextEvent: "arch_m_three_locations",
					narration: "细线没有通向门，而是绕回档案柜背面。"
				},
				{
					text: "把便利店页夹进自己的档案",
					effects: [{
						variable: "sanity",
						operation: "add",
						value: 3
					}, {
						variable: "awareness",
						operation: "add",
						value: 4
					}],
					addFlags: ["archive_store_page_kept"],
					nextEvent: "arch_m_assessment_index",
					narration: "纸页贴近你的档案后，编号自动补齐了一位。"
				}
			]
		},
		{
			id: "arch_m_hospital_overlap",
			phase: "midnight",
			timeMinute: 0,
			title: "走廊病案",
			image: ARCHIVE_DRAWER,
			description: [
				"医院档案页把病房画成一组抽屉。每个病人都不是病人，而是被暂时命名为病人的档案。",
				"老人那一页被单独压在最下面，备注写着：初代书写者，长期滞留，仍具引导价值。",
				"你终于明白，医院所谓治疗，是让人接受自己被分配的角色。"
			],
			choices: [
				{
					text: "在老人备注后写“可以离开”",
					effects: [{
						variable: "kindness",
						operation: "add",
						value: 8
					}, {
						variable: "awareness",
						operation: "add",
						value: 6
					}],
					addFlags: ["archive_old_man_note_softened"],
					nextEvent: "arch_m_funeral_overlap",
					narration: "字迹没有立刻生效，却让纸页上的病房号淡了一点。"
				},
				{
					text: "查找护士站的真实编号",
					effects: [{
						variable: "awareness",
						operation: "add",
						value: 9
					}],
					addFlags: ["archive_nurse_station_numbered"],
					nextEvent: "arch_m_three_locations",
					narration: "护士站编号和便利店收银台一样，只是前缀不同。"
				},
				{
					text: "合上病案，保留那句“仍具引导价值”",
					effects: [{
						variable: "trust",
						operation: "add",
						value: 5
					}, {
						variable: "sanity",
						operation: "add",
						value: -2
					}],
					addFlags: ["archive_guidance_value_kept"],
					nextEvent: "arch_m_inheritance_score",
					narration: "这句话像钩子，轻轻挂住你手里的笔。"
				}
			]
		},
		{
			id: "arch_m_funeral_overlap",
			phase: "midnight",
			timeMinute: 0,
			title: "冷藏室归档",
			image: ARCHIVE_DRAWER,
			description: [
				"殡仪馆档案页比其他页冷。37号柜、19号柜和那条没有写完的第八条规则，被装订在同一个透明袋里。",
				"老李的字迹停在“别深究”三个字上，下面另有一行更旧的字：深究的人会来到这里。",
				"冷藏不是终点，只是系统把无法解释的人暂时保存起来的办法。"
			],
			choices: [
				{
					text: "把19号柜标签翻到背面",
					effects: [{
						variable: "awareness",
						operation: "add",
						value: 9
					}, {
						variable: "kindness",
						operation: "add",
						value: 4
					}],
					addFlags: ["archive_19_back_read"],
					nextEvent: "arch_m_rule_001",
					narration: "背面没有姓名，只有一枚通向档案室的旧门牌。"
				},
				{
					text: "记录老李没有写完的句子",
					effects: [{
						variable: "awareness",
						operation: "add",
						value: 6
					}, {
						variable: "sanity",
						operation: "add",
						value: 2
					}],
					addFlags: ["archive_old_li_sentence_kept"],
					nextEvent: "arch_m_inheritance_score",
					narration: "句子被你补进自己的档案，像一块终于找回来的骨头。"
				},
				{
					text: "把透明袋放回原位",
					effects: [{
						variable: "danger",
						operation: "add",
						value: -2
					}, {
						variable: "awareness",
						operation: "add",
						value: 4
					}],
					addFlags: ["archive_funeral_bag_returned"],
					nextEvent: "arch_m_archive_breathing",
					narration: "冷气退回柜里，走廊恢复了不属于任何地点的温度。"
				}
			]
		},
		{
			id: "arch_m_rule_001",
			phase: "midnight",
			timeMinute: 0,
			title: "规则001",
			image: ARCHIVE_RULES$1,
			description: [
				"001号档案只有三页。第一页写着“保持秩序”，第二页写着“记录异常”，第三页写着“寻找继任者”。",
				"没有公司签章，没有医院抬头，没有殡仪馆登记员签名。它比所有机构更早，也比所有机构更像命令。",
				"你看见最早那行手写字：如果我出不去，至少让下一个人知道别往哪里走。"
			],
			choices: [
				{
					text: "承认手写规则也是系统的一部分",
					effects: [{
						variable: "awareness",
						operation: "add",
						value: 10
					}, {
						variable: "sanity",
						operation: "add",
						value: -4
					}],
					addFlags: ["archive_handwriting_is_system"],
					nextEvent: "arch_m_inheritance_score",
					narration: "承认这件事以后，你反而能看清更多夹层。"
				},
				{
					text: "寻找001号之前的空位",
					effects: [{
						variable: "awareness",
						operation: "add",
						value: 8
					}, {
						variable: "danger",
						operation: "add",
						value: 5
					}],
					addFlags: ["archive_before_001_sought"],
					nextEvent: "arch_m_archive_breathing",
					narration: "001之前没有000，只有一个和你掌心一样的空编号。"
				},
				{
					text: "把第三页单独折起",
					effects: [{
						variable: "kindness",
						operation: "add",
						value: 4
					}, {
						variable: "awareness",
						operation: "add",
						value: 5
					}],
					addFlags: ["archive_successor_page_folded"],
					nextEvent: "arch_m_choice_matrix",
					narration: "纸页折痕正好穿过“继任者”三个字。"
				}
			]
		},
		{
			id: "arch_m_inheritance_score",
			phase: "midnight",
			timeMinute: 0,
			title: "继承判定",
			image: ARCHIVE_DRAWER,
			description: [
				"你的档案末尾生成一张新表，标题是“继承判定”。表格正在用前三夜的选择推算你的下一句话。",
				"它猜测你会写规避死亡的规则，也会写提醒后来者怀疑规则的规则。",
				"最底下一格仍是空的，旁注写着：候选人是否愿意留下自己的名字，尚待观察。"
			],
			choices: [
				{
					text: "拒绝在表格里留下名字",
					effects: [{
						variable: "awareness",
						operation: "add",
						value: 8
					}, {
						variable: "trust",
						operation: "add",
						value: -8
					}],
					addFlags: ["archive_name_withheld"],
					nextEvent: "arch_m_archive_breathing",
					narration: "表格没有生气，只把“拒绝”也记成一项能力。"
				},
				{
					text: "写下“我还没有决定”",
					effects: [{
						variable: "sanity",
						operation: "add",
						value: 4
					}, {
						variable: "awareness",
						operation: "add",
						value: 5
					}],
					addFlags: ["archive_decision_deferred"],
					nextEvent: "arch_m_archive_breathing",
					narration: "档案室接受了这个答案，因为犹豫也是一种记录。"
				},
				{
					text: "让表格继续计算",
					effects: [{
						variable: "danger",
						operation: "add",
						value: 4
					}, {
						variable: "awareness",
						operation: "add",
						value: 6
					}],
					addFlags: ["archive_score_calculated"],
					nextEvent: "arch_m_three_locations",
					narration: "计算结果没有显示在纸上，只从走廊尽头传来一声椅子移动。"
				}
			]
		},
		{
			id: "arch_m_archive_breathing",
			phase: "midnight",
			timeMinute: 0,
			title: "档案室呼吸",
			image: ARCHIVE_HALL,
			description: [
				"午夜以后，档案室开始呼吸。柜门随节奏微微张合，像一排排肺叶。",
				"每一次吸气，前三夜的空间都会在金属缝里闪现：收银台、护士站、冷藏室。",
				"每一次呼气，走廊尽头都会更清晰一点。那里不只是老人和椅子，还有三条被压在地板下的路。"
			],
			choices: [
				{
					text: "跟着呼吸走向尽头",
					effects: [{
						variable: "awareness",
						operation: "add",
						value: 6
					}, {
						variable: "danger",
						operation: "add",
						value: -2
					}],
					addFlags: ["archive_breath_followed"],
					nextEvent: "arch_dh_crossroads",
					narration: "档案柜在你身后依次合拢，像把午夜封存起来。"
				},
				{
					text: "把自己的档案抱在怀里",
					effects: [{
						variable: "sanity",
						operation: "add",
						value: 4
					}, {
						variable: "awareness",
						operation: "add",
						value: 4
					}],
					addFlags: ["archive_self_file_carried"],
					nextEvent: "arch_dh_crossroads",
					narration: "档案贴着胸口，心跳和纸页摩擦声短暂重合。"
				},
				{
					text: "把手里的笔举到灯下",
					effects: [{
						variable: "awareness",
						operation: "add",
						value: 9
					}, {
						variable: "trust",
						operation: "add",
						value: -5
					}],
					addFlags: ["archive_pen_under_light"],
					nextEvent: "arch_dh_crossroads",
					narration: "笔尖投下三道影子，分别指向纸、网线和门。"
				}
			]
		}
	];
	var ARCHIVE_RULES = [
		"你来这里不是你的选择",
		"档案柜按时间排列不按字母",
		"你自己的档案在最后一排",
		"这里的灯不会灭",
		"走廊尽头有扇门那扇门通向外面",
		"不要相信任何说\"这是规定\"的人",
		"如果找到了老人告诉他——可以走了",
		"把你的名字带走不要留在这里。"
	].map((handwritten, index) => ({
		id: index + 1,
		company: "",
		handwritten,
		conflict: "unique"
	}));
	function getStoredSummary(record, scenario) {
		return record?.[scenario] ?? getScenarioSummary(scenario);
	}
	function cloneRules() {
		return ARCHIVE_RULES.map((rule) => ({ ...rule }));
	}
	function updateRule(rules, id, handwritten) {
		const rule = rules.find((item) => item.id === id);
		if (rule) rule.handwritten = handwritten;
	}
	function resolveArchiveRules(record) {
		const rules = cloneRules();
		const night1 = getStoredSummary(record, "night1_store");
		const night2 = getStoredSummary(record, "night2_hospital");
		const night3 = getStoredSummary(record, "night3_funeral");
		if (night1?.ending === "truth" || night1?.flags.includes("receipt_read")) updateRule(rules, 2, "档案柜按时间排列不按字母；小票日期只负责暴露入口");
		if (night2?.flags.includes("old_man_acknowledged") || night3?.flags.includes("n3_old_man_released") || night3?.flags.includes("n3_final_release")) updateRule(rules, 7, "如果找到了老人告诉他——可以走了；如果已经说过，就别让档案改口");
		if (night3?.ending === "corporate" || night3?.ending === "insider" || night3?.flags.includes("n3_archive_marked_unfinished")) updateRule(rules, 8, "把你的名字带走不要留在这里；留下空位会被下一条规则补上");
		if ((night1?.awareness ?? 0) + (night2?.awareness ?? 0) + (night3?.awareness ?? 0) >= 180) updateRule(rules, 6, "不要相信任何说\"这是规定\"的人，也不要轻信任何只说\"这是污染\"的人");
		return {
			company: rules,
			handwritten: rules
		};
	}
	var archiveEvents = Object.fromEntries([
		...archiveDuskEvents,
		...archiveMidnightEvents,
		...archiveDawnHellEvents,
		...archiveDawnChoiceEvents
	].map((event) => [event.id, event]));
	//#endregion
	//#region src/data/scenarios/index.ts
	var SCENARIOS = {
		night1_store: night1StoreScenario,
		night2_hospital: night2HospitalScenario,
		night3_funeral: night3FuneralScenario,
		night4_archive: {
			id: "night4_archive",
			title: "最终章·公司档案室",
			subtitle: "黎明之后",
			startEventId: "arch_d_arrive",
			rules: {
				company: ARCHIVE_RULES,
				handwritten: ARCHIVE_RULES
			},
			resolveRules: resolveArchiveRules,
			getRules: resolveArchiveRules,
			events: archiveEvents,
			endings: {
				...ENDINGS,
				...ENDINGS_ARCHIVE
			}
		}
	};
	//#endregion
	//#region src/utils/storage.ts
	var LEGACY_STORAGE_KEY = "convenience-store.save.v1";
	function storageKey(scenario = "night1_store") {
		return `convenience-store.${scenario}.save.v1`;
	}
	function serialize(state) {
		return {
			...state,
			flags: Array.from(state.flags)
		};
	}
	function hydrate(state) {
		const scenario = state.scenario ?? "night1_store";
		const initialState = createInitialState(state.playthrough, scenario);
		return {
			...initialState,
			...state,
			scenario,
			variables: {
				...initialState.variables,
				...state.variables ?? {}
			},
			flags: new Set(Array.isArray(state.flags) ? state.flags : []),
			history: Array.isArray(state.history) ? state.history : initialState.history,
			ruleAnnotations: state.ruleAnnotations ?? initialState.ruleAnnotations
		};
	}
	function loadGameState(scenario = "night1_store") {
		const key = storageKey(scenario);
		const raw = getRuntimeStorageItem(key) ?? (scenario === "night1_store" ? getRuntimeStorageItem(LEGACY_STORAGE_KEY) : null);
		if (!raw) return null;
		try {
			return hydrate(JSON.parse(raw));
		} catch {
			removeRuntimeStorageItem(key);
			if (scenario === "night1_store") removeRuntimeStorageItem(LEGACY_STORAGE_KEY);
			return null;
		}
	}
	function saveGameState(state) {
		setRuntimeStorageItem(storageKey(state.scenario), JSON.stringify(serialize(state)));
	}
	function clearGameState(scenario = "night1_store") {
		removeRuntimeStorageItem(storageKey(scenario));
		if (scenario === "night1_store") removeRuntimeStorageItem(LEGACY_STORAGE_KEY);
	}
	//#endregion
	//#region src/minigame/convenience-poc.ts
	var scenario = SCENARIOS.night1_store;
	var platformApi = resolveMiniGameApi();
	var viewport = createCanvasViewport(platformApi);
	var ctx = viewport.ctx;
	var width = viewport.width;
	var height = viewport.height;
	var state = loadGameState(scenario.id) ?? createInitialState(1, scenario.id, scenario.startEventId);
	var activeAction = null;
	var buttons = [];
	if (!loadGameState(scenario.id)) saveGameState(state);
	function drawText(value, x, y, size, fill, weight = 400) {
		ctx.fillStyle = fill;
		ctx.font = `${weight} ${size}px sans-serif`;
		ctx.fillText(value, x, y);
	}
	function clear() {
		ctx.fillStyle = "#0f172a";
		ctx.fillRect(0, 0, width, height);
	}
	function roundedRect(x, y, w, h, r) {
		const radius = Math.min(r, w / 2, h / 2);
		ctx.moveTo(x + radius, y);
		ctx.lineTo(x + w - radius, y);
		ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
		ctx.lineTo(x + w, y + h - radius);
		ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
		ctx.lineTo(x + radius, y + h);
		ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
		ctx.lineTo(x, y + radius);
		ctx.quadraticCurveTo(x, y, x + radius, y);
	}
	function wrapText(value, x, y, maxWidth, lineHeight, maxLines, fill = "#cbd5e1") {
		let line = "";
		let lineCount = 0;
		for (const char of value) {
			const testLine = line + char;
			if (ctx.measureText(testLine).width > maxWidth && line) {
				drawText(line, x, y + lineCount * lineHeight, 15, fill);
				line = char;
				lineCount += 1;
				if (lineCount >= maxLines) return;
			} else line = testLine;
		}
		if (line && lineCount < maxLines) drawText(line, x, y + lineCount * lineHeight, 15, fill);
	}
	function pushButton(action, x, y, w, h, label, primary = false) {
		buttons.push({
			action,
			x,
			y,
			w,
			h,
			label,
			primary
		});
	}
	function drawButton(button) {
		ctx.fillStyle = activeAction === button.action ? "#7dd3fc" : button.primary ? "#22c55e" : "#1e293b";
		ctx.strokeStyle = button.primary ? "#86efac" : "#475569";
		ctx.lineWidth = 1;
		ctx.beginPath();
		roundedRect(button.x, button.y, button.w, button.h, 10);
		ctx.fill();
		ctx.stroke();
		ctx.textAlign = "center";
		drawText(button.label, button.x + button.w / 2, button.y + button.h / 2 + 6, 15, button.primary ? "#052e16" : "#e2e8f0", 700);
		ctx.textAlign = "left";
	}
	function drawCurrentEvent() {
		const currentEvent = scenario.events[state.currentEventId];
		const ending = state.ending ? scenario.endings[state.ending] : null;
		drawText("便利店 PoC", 24, 52, 28, "#f8fafc", 800);
		drawText("core-backed mini PoC", 24, 80, 14, "#7dd3fc");
		drawText(scenario.title, 24, 118, 18, "#cbd5e1", 700);
		drawText(`第 ${state.playthrough} 周目`, width - 112, 118, 15, "#94a3b8", 700);
		if (ending) {
			drawText(`结局：${ending.title}`, 24, 172, 18, "#facc15", 700);
			wrapText(ending.body.join(" "), 24, 204, width - 48, 20, 4);
			return;
		}
		if (!currentEvent) return;
		drawText(currentEvent.title, 24, 172, 20, "#f8fafc", 700);
		wrapText(currentEvent.description.join(" "), 24, 206, width - 48, 20, 5);
		currentEvent.choices.slice(0, 3).forEach((choice, index) => {
			pushButton(`choice:${index}`, 24, height - 248 + index * 52, width - 48, 44, choice.text, index === 0);
		});
	}
	function drawFooter() {
		pushButton("restart", 24, height - 88, width - 48, 48, "重开", false);
	}
	function draw() {
		const size = readViewportSize(platformApi, viewport);
		width = size.width;
		height = size.height;
		buttons = [];
		clear();
		drawCurrentEvent();
		drawFooter();
		buttons.forEach(drawButton);
	}
	function perform(action) {
		if (action === "restart") {
			clearGameState(scenario.id);
			state = createInitialState(1, scenario.id, scenario.startEventId);
			saveGameState(state);
		} else if (action.startsWith("choice:")) {
			state = reduceGame(state, {
				type: "choose",
				eventId: state.currentEventId,
				choiceIndex: Number(action.split(":")[1])
			}, scenario);
			saveGameState(state);
		}
		draw();
	}
	bindTouchButtons(platformApi, {
		currentButtons: () => buttons,
		setActiveAction: (action) => {
			activeAction = action;
		},
		getActiveAction: () => activeAction,
		redraw: draw,
		perform
	});
	platformApi.onShow(() => draw());
	platformApi.onHide(() => saveGameState(state));
	draw();
	//#endregion
})();
