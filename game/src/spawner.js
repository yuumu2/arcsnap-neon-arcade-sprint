// Seeded wave formations and bounded orbital mine lanes.
import { R, TAU, TIER_CONFIGS } from './config.js'
import { pointOnRing } from './chord_snap.js'
function add(s, kind, a, r, v, spin) {
  s.entities.push({ kind, a, r, v, spin, age: 0, ...pointOnRing(a, r) })
}
export function spawnDroneWave(s) {
  const cfg = TIER_CONFIGS[s.tier],
    start = s.random() * TAU
  const count = cfg.count + Math.floor(s.random() * 2)
  for (let i = 0; i < count; i++) {
    const dart = s.random() < cfg.darts
    add(
      s,
      dart ? 'dart' : 'bit',
      start + i * (s.tier === 3 ? TAU / count : 0.39),
      36 + i * 6,
      dart ? 108 : 29 + 6 * s.random(),
      dart ? 0 : 0.06 + s.tier * 0.03,
    )
  }
}
export function spawnSawMine(s) {
  add(
    s,
    'mine',
    s.random() * TAU,
    R * (0.38 + 0.27 * s.random()),
    0,
    s.tier >= 2 && s.random() < 0.5 ? -0.24 : 0.19,
  )
}
export function spawnFluxCore(s) {
  const a = s.random() * TAU
  for (let i = 0; i < (s.tier === 3 ? 3 : 1); i++) add(s, 'core', a + i * 0.43, 96, 31, -0.09)
}
