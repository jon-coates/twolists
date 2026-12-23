// Things a character can hold. Each occasion has its own; the rest go with a step in the plan.
// What each one suits is for the AI, which picks one when someone types their own goal.
export const GOAL_PROPS = {
  telescope: 'long-term dreams, the future, or anything nothing else fits',
  house: 'buying, building or choosing a home',
  teddy: 'children, babies or family',
  umbrella: 'holidays, retirement or slowing down',
  calendar: 'a set stretch of time, routines, health or habits',
  suitcase: 'moving away or travelling',
  ring: 'weddings, anniversaries or the relationship itself',
  roller: 'renovating, decorating or making something',
  paw: 'pets',
  coins: 'saving, debt, money or a business',
} as const
export type PropName = keyof typeof GOAL_PROPS | 'envelope' | 'padlock' | 'list'

export const OCCASION_PROP: Record<string, PropName> = {
  'the-next-five-years': 'telescope',
  'buying-a-home': 'house',
  'starting-a-family': 'teddy',
  'getting-to-retirement': 'umbrella',
  'the-year-ahead': 'calendar',
  'a-big-move': 'suitcase',
  'planning-a-wedding': 'ring',
  renovating: 'roller',
}
