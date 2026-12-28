// Resolve one multiplier stack per catch and settle completed runs.
import { SCORE_RULES as rules, RANK_THRESHOLDS, DEG } from './config.js'
export function loadBestScore() {
  try {
    return Number(localStorage.getItem('arcsnap.best')) || 0
  } catch {
    return 0
  }
}
export function saveBestScore(n) {
  try {
    localStorage.setItem('arcsnap.best', String(n))
  } catch {}
}
export function scoreChordSnap(s, targets, angle) {
  const base = targets.reduce((v, t) => v + rules[t.kind], 0)
  const perfect = angle >= 125 * DEG - 1e-9 && angle <= 165 * DEG + 1e-9
  const points = Math.round(
    base *
      (1 + 0.35 * (targets.length - 1)) *
      (1 + 0.25 * (s.streak - 1)) *
      (perfect ? 1.5 : 1) *
      (s.gold > 0 ? 2 : 1) *
      (s.tier === 3 ? 1.5 : 1),
  )
  if (points) {
    s.score += points
    s.snapped += targets.length
    s.bestSnap = Math.max(s.bestSnap, points)
    s.streak = Math.min(8, s.streak + 1)
    s.decay = rules.decay
    if (!s.gold)
      for (const t of targets) s.charge = Math.min(100, s.charge + (t.kind === 'core' ? 20 : 5))
  }
  return { points, perfect }
}
export function tickComboDecay(s, dt) {
  if ((s.decay -= dt) <= 1e-9) {
    s.streak = Math.max(1, s.streak - 1)
    s.decay = rules.decay
  }
}
export function computeArcadeRank(n) {
  return RANK_THRESHOLDS.find(([, min]) => n >= min)[0]
}
export function finalizeRunSummary(s) {
  if (s.finished) return
  s.finished = true
  if (s.time <= 0) s.score += rules.shield * s.shields
  s.newBest = s.score > loadBestScore()
  if (s.newBest) saveBestScore(s.score)
  s.rank = computeArcadeRank(s.score)
}
