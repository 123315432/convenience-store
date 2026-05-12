import type { Phase } from '../engine/types'

export const STRINGS = {
  title: '规则怪谈：便利店',
  subtitle: '两份规则，一个夜班，一个活着离开的机会。',
  start: '开始夜班',
  continue: '继续夜班',
  restart: '重开',
  titleBack: '回到标题',
  rules: '规则手册',
  info: '已知信息',
  settings: '系统',
}

export const PHASE_LABELS: Record<Phase, string> = {
  dusk: '黄昏过渡 22:00',
  midnight: '午夜深渊 00:00',
  dawn_hell: '凌晨炼狱 02:00',
  dawn_choice: '黎明抉择 04:00',
}
