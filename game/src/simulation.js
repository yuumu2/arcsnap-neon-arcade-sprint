// Fixed-step run clock, outward motion, hazard phases and damage.
import { R, DEG, TIER_CONFIGS } from './config.js'
import { spawnDroneWave, spawnSawMine, spawnFluxCore } from './spawner.js'
import { pointOnRing, computeSweptArc, segmentHitsCircle } from './chord_snap.js'
import { tickComboDecay, finalizeRunSummary, scoreChordSnap } from './scoring.js'
import { hum, playSurgeActivation, playShortCircuit, playShieldHit, playGameOver } from './audio.js'
export const STEP = 1 / 120
export function createRunState(seed = 1) {
  return {
    random: () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296,
    time: 60,
    ticks: 0,
    tier: 0,
    angle: -Math.PI / 2,
    dir: 1,
    anchor: null,
    score: 0,
    streak: 1,
    decay: 3.5,
    shields: 3,
    charge: 0,
    gold: 0,
    grace: 0,
    inv: 0,
    cooldown: 0,
    snapped: 0,
    bestSnap: 0,
    surges: 0,
    wave: 0,
    flux: 1,
    mine: 2,
    shake: 0,
    freeze: 0,
    notice: 0,
    pulse: 0,
    vent: 0,
    entities: [],
    burns: [],
    effects: [],
  }
}
export function triggerOverchargeSurge(s) {
  s.gold = 5
  s.charge = 0
  s.surges++
  playSurgeActivation()
}
function hurt(s, short) {
  s.shields--
  s.inv = 1
  s.streak = 1
  s.decay = 3.5
  s.anchor = null
  hum(false)
  s.shake = 12
  s.freeze = 0.09
  s.message = short ? 'SHORT-CIRCUIT' : 'SHIELD LOST'
  s.notice = 0.7
  if (short) playShortCircuit()
  else playShieldHit()
}
function distance(a, b) {
  return Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)))
}
export function updateSpoke(s) {
  const cycle = Math.floor((15 - s.time) / 4),
    phase = 15 - s.time - cycle * 4
  if (s.spoke?.cycle !== cycle) s.spoke = { cycle, start: s.angle + s.dir * 2.45 }
  Object.assign(s.spoke, {
    a: s.spoke.start + Math.max(0, phase - 1.2) * 1.55,
    mode: phase < 1.2 ? 'warning' : phase < 1.6 ? 'live' : 'off',
  })
}
export function resolveHazards(s) {
  const g = pointOnRing(s.angle)
  if (
    !s.inv &&
    (s.burns.some((b) => b.age >= 0.45 && b.age < 2.65 && distance(b.a, s.angle) < 0.157) ||
      (s.spoke?.mode === 'live' && distance(s.angle, s.spoke.a) < 0.08))
  )
    return hurt(s, false)
  for (const t of s.entities) {
    if (t.kind !== 'mine' || t.age < 0.8) continue
    const hit = s.anchor !== null && segmentHitsCircle(pointOnRing(s.anchor), g, t, 24)
    if (hit && s.gold) {
      const { points } = scoreChordSnap(s, [t], 0)
      s.effects.push({ ...t, points, life: 0.9 }, { ...t, life: 0.45 })
      t.dead = true
    } else if (!s.inv && !s.grace && (hit || Math.hypot(t.x - g.x, t.y - g.y) < 41))
      return hurt(s, hit)
  }
}
export function stepSimulation(s) {
  if (s.finished) return
  if (s.charge >= 100) triggerOverchargeSurge(s)
  if (s.freeze > 0) {
    s.freeze -= STEP
    return
  }
  s.time = 60 - ++s.ticks / 120
  const tier = Math.min(3, Math.floor(s.ticks / 1800))
  if (tier !== s.tier) {
    s.tier = tier
    s.pulse = 0.7
  }
  const cfg = TIER_CONFIGS[tier]
  const wasGold = s.gold
  for (const k of ['inv', 'grace', 'gold', 'cooldown', 'notice', 'pulse', 'vent'])
    s[k] = s[k] <= STEP + 1e-9 ? 0 : s[k] - STEP
  if (wasGold && !s.gold) {
    s.grace = 0.6
    s.vent = 0.6
  }
  tickComboDecay(s, STEP)
  s.angle +=
    s.dir * cfg.speed * STEP * (s.anchor !== null && computeSweptArc(s) >= 12 * DEG ? 0.7 : 1)
  if ((s.wave -= STEP) <= 0) {
    spawnDroneWave(s)
    s.wave = cfg.interval
  }
  if ((s.flux -= STEP) <= 0) {
    spawnFluxCore(s)
    s.flux = cfg.flux
  }
  if ((s.mine -= STEP) <= 0 && s.entities.filter((t) => t.kind === 'mine').length < cfg.mines) {
    spawnSawMine(s)
    s.mine = 2.4
  }
  if (tier === 3) updateSpoke(s)
  for (const b of s.burns) b.age += STEP
  s.burns = s.burns.filter((b) => b.age < 2.95)
  for (const t of s.entities) {
    t.age += STEP
    if (t.kind === 'mine' && t.age < 0.8) continue
    t.a += STEP * (t.spin + (t.kind === 'bit' ? 0.12 * Math.sin(t.age * 2 + t.r * 0.02) : 0))
    t.r += STEP * t.v
    Object.assign(t, pointOnRing(t.a, t.r))
    if (t.kind === 'core' && t.age >= 4) t.dead = true
    if (t.r >= R) {
      t.dead = true
      if (tier && t.kind !== 'core' && s.burns.every((b) => distance(t.a, b.a) > 0.42))
        s.burns.push({ a: t.a, age: 0 })
    }
  }
  resolveHazards(s)
  s.entities = s.entities.filter((t) => !t.dead)
  s.effects = s.effects.filter((e) => (e.life -= STEP) > 0)
  if (s.flash && (s.flash.life -= STEP) <= 0) s.flash = null
  s.shake = Math.max(0, s.shake - STEP * 44)
  if (!s.shields || s.time <= 0) {
    finalizeRunSummary(s)
    playGameOver()
  }
}
