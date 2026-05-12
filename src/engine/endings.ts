import type { EndingType, GameVariables } from './types'

const REQUIRED_TRUTH_FRAGMENTS = 12
const ENDING_TYPES: EndingType[] = [
  'truth',
  'survive',
  'corporate',
  'insider',
  'madness',
  'death',
  'redemption',
  'loop',
  'inherit',
  'expose',
  'escape',
]

export function checkEndings(
  variables: GameVariables,
  flags: Set<string>,
): EndingType | null {
  if (variables.danger >= 100 || flags.has('fatal_event')) return 'death'
  if (variables.sanity <= 0) return 'madness'
  if (flags.has('loop_marker')) return 'loop'
  if (variables.kindness > 70 && variables.awareness > 60 && flags.has('trapped_soul_saved')) {
    return 'redemption'
  }
  if (
    variables.awareness > 80 &&
    variables.sanity > 30 &&
    variables.truthFragments >= REQUIRED_TRUTH_FRAGMENTS
  ) {
    return 'truth'
  }
  if (variables.trust > 80 && flags.has('shift_completed')) return 'corporate'
  if (variables.trust < -80 && flags.has('shift_completed')) return 'insider'
  if (flags.has('dawn_survived') && variables.danger < 60 && variables.sanity > 20) return 'survive'
  return null
}

export function endingFromEventId(eventId: string): EndingType | null {
  if (!eventId.startsWith('ending_')) return null
  const id = eventId.replace('ending_', '')
  if (!ENDING_TYPES.includes(id as EndingType)) return null
  return id as EndingType
}
