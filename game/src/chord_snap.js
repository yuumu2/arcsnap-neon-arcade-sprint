// Track unwrapped orbit angles and resolve circular segment captures.
import { R, DEG } from './config.js'
import { scoreChordSnap } from './scoring.js'
import { hum, playSnapDischarge, playShortCircuit } from './audio.js'
export function pointOnRing(a, r = R) {
  return { x: r * Math.cos(a), y: r * Math.sin(a) }
}
export function computeSweptArc(s) {
  return (s.angle - s.anchor) * s.dir
}
export function isPointInCrescent(p, a, dir, sweep) {
  const x = p.x * Math.cos(a) + p.y * Math.sin(a)
  const y = dir * (p.y * Math.cos(a) - p.x * Math.sin(a))
  return (
    x * x + y * y <= R * R &&
    x * Math.cos(sweep / 2) + y * Math.sin(sweep / 2) >= R * Math.cos(sweep / 2)
  )
}
export function segmentHitsCircle(a, b, p, r) {
  const x = b.x - a.x,
    y = b.y - a.y
  const t = Math.max(0, Math.min(1, ((p.x - a.x) * x + (p.y - a.y) * y) / (x * x + y * y || 1)))
  return Math.hypot(a.x + x * t - p.x, a.y + y * t - p.y) <= r
}
export function beginAnchorSweep(s) {
  if (!s.cooldown && s.anchor === null) {
    s.anchor = s.angle
    hum(true)
  }
}
export function executeChordSnap(s) {
  if (s.anchor === null) return
  const a = s.anchor,
    dir = s.dir,
    w = computeSweptArc(s)
  s.anchor = null
  hum(false)
  if (w > Math.PI + 1e-9) {
    s.cooldown = 0.5
    s.message = 'BLOWOUT'
    s.notice = 0.55
    playShortCircuit()
    return
  }
  s.dir *= -1
  if (w < 12 * DEG - 1e-9) return
  const caught = s.entities.filter(
    (t) => (t.kind !== 'mine' || (s.gold && t.age >= 0.8)) && isPointInCrescent(t, a, dir, w),
  )
  const { points, perfect } = scoreChordSnap(s, caught, w)
  s.flash = { a, dir, w, life: 0.19, points, gold: s.gold }
  if (!points) return
  s.entities = s.entities.filter((t) => !caught.includes(t))
  for (const t of caught) s.effects.push({ ...t, life: 0.45 })
  s.effects.push({ ...pointOnRing(a + (dir * w) / 2, 175), points, life: 0.9, perfect })
  s.freeze = 0.055
  s.shake = 5
  playSnapDischarge(s.streak, perfect)
}
