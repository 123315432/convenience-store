import type { Phase } from './types'

export const PHASE_START_MINUTE: Record<Phase, number> = {
  dusk: 22 * 60,
  midnight: 24 * 60,
  dawn_hell: 26 * 60,
  dawn_choice: 28 * 60,
}

export const DAWN_END_MINUTE = 30 * 60

export function getPhaseForMinute(minute: number): Phase {
  if (minute >= PHASE_START_MINUTE.dawn_choice) return 'dawn_choice'
  if (minute >= PHASE_START_MINUTE.dawn_hell) return 'dawn_hell'
  if (minute >= PHASE_START_MINUTE.midnight) return 'midnight'
  return 'dusk'
}

export function advanceGameTime(currentMinute: number, minutes = 35): number {
  return Math.min(DAWN_END_MINUTE, currentMinute + minutes)
}

export function formatGameTime(minute: number): string {
  const dayMinute = minute % (24 * 60)
  const hour = Math.floor(dayMinute / 60)
  const min = dayMinute % 60
  return `${String(hour).padStart(2, '0')}:${String(min).padStart(2, '0')}`
}
