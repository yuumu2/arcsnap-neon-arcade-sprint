// Shared arena dimensions, visual tokens and balance tables.
export const R = 317,
  DEG = Math.PI / 180,
  TAU = 2 * Math.PI
export const NEON_PALETTE = {
  cyan: '#21f6ff',
  pink: '#ff38d4',
  gold: '#ffda48',
  red: '#ff2424',
  ember: '#ff521a',
  white: '#effaff',
  muted: '#91a7cd',
}
export const TIER_CONFIGS = [
  ['IGNITION', 1.55, 2.8, 2, 1, 0, 6, '#20ecff'],
  ['CURRENT', 1.55, 2, 3, 3, 0, 5, '#479aff'],
  ['HIGH VOLT', 1.55 * 1.18, 1.8, 3, 4, 0.23, 4, '#a077ff'],
  ['MELTDOWN', 1.55 * 1.18, 1.65, 5, 4, 0.24, 3, '#ff425e'],
].map(([name, speed, interval, count, mines, darts, flux, tint]) => ({
  name,
  speed,
  interval,
  count,
  mines,
  darts,
  flux,
  tint,
}))
export const SCORE_RULES = { bit: 100, dart: 150, core: 250, mine: 400, decay: 3.5, shield: 1500 }
export const RANK_THRESHOLDS = [
  ['S+', 40000],
  ['S', 25000],
  ['A', 15000],
  ['B', 8000],
  ['C', 0],
]
