// Browser boot, staged captures, unified controls and fixed-step scheduling.
import { titleMine } from './screens.js'
import { DEG } from './config.js'
import { createRunState, stepSimulation, STEP } from './simulation.js'
import { beginAnchorSweep, executeChordSnap, pointOnRing } from './chord_snap.js'
import { initSynthAudio } from './audio.js'
import { loadBestScore } from './scoring.js'
import { prepareGlowSprites, renderGameFrame } from './renderer.js'

export function stage(screen, seed, shot) {
  const s = createRunState(seed)
  const title = screen === 'start'
  Object.assign(s, {
    tier: title ? 0 : 2,
    angle: (title ? -55 : -50) * DEG,
    anchor: (title ? -174 : -190) * DEG,
    score: 18450,
    time: 24.3,
    streak: 5,
    decay: 2.1,
    charge: 80,
    shields: 2,
    best: shot ? 28450 : loadBestScore(),
  })
  const items = title
    ? [
        [-158, -211],
        [-56, -253, 'core'],
        [36, -264],
        titleMine,
      ]
    : [
        [-244, -89],
        [-161, -191, 'dart'],
        [-60, -253, 'core'],
        [48, -225],
        [-62, -156],
        [-151, 81, 'mine'],
        [169, 57, 'mine'],
        [5, 119],
        [-89, 223],
        [197, 154, 'core'],
        [240, -64, 'dart'],
        [-249, 125],
      ]
  s.entities = items.map(([x, y, kind = 'bit']) => ({
    x,
    y,
    kind,
    a: Math.atan2(y, x),
    age: 1 + s.random(),
    base: y,
  }))
  if (screen === 'play') {
    s.gold = 4.2
    const anchor = pointOnRing(s.anchor)
    const glider = pointOnRing(s.angle)
    const x = (anchor.x + glider.x) / 2
    const y = (anchor.y + glider.y) / 2
    const mine = s.entities.find((entity) => entity.kind === 'mine')
    Object.assign(mine, { x, y, a: Math.atan2(y, x), base: y })
    const nearbyDrone = s.entities.find((entity) => entity.x === -62 && entity.y === -156)
    Object.assign(nearbyDrone, { x: -100, y: -185, a: Math.atan2(-185, -100), base: -185 })
    const dart = s.entities.find((entity) => entity.kind === 'dart' && entity.x === -161)
    Object.assign(dart, { x: -180, y: -215, a: Math.atan2(-215, -180), base: -215 })
    s.stagedSlice = { x, y }
  }
  if (!title) {
    s.burns = [{ a: 0.35, age: 0.18 }]
    s.effects = [{ points: 3120, x: 64, y: 262, life: 0.34 }]
    if (screen === 'play') s.effects.push({ ...s.stagedSlice, kind: 'mine', life: 0.4 })
  }
  if (screen === 'end')
    Object.assign(s, {
      score: 32680,
      snapped: 43,
      bestSnap: 5670,
      surges: 3,
      rank: 'S',
      newBest: true,
      time: 0,
    })
  return s
}
export function boot() {
  const canvas = document.querySelector('canvas'),
    c = canvas.getContext('2d')
  const params = new URLSearchParams(location.search),
    seed = Number(params.get('seed') || 1)
  const shot = ['start', 'play', 'end'].includes(params.get('shot')) ? params.get('shot') : null
  let screen = shot || 'start',
    s = stage(screen, seed, shot),
    held = false,
    last = 0,
    acc = 0
  prepareGlowSprites()
  renderGameFrame(c, s, screen)
  if (shot) return
  function down() {
    if (held) return
    held = true
    initSynthAudio()
    if (screen !== 'play') {
      screen = 'play'
      s = createRunState(params.has('seed') ? seed : Math.random() * 4294967296)
      acc = 0
      last = performance.now()
    } else beginAnchorSweep(s)
  }
  function release() {
    held = false
    if (screen === 'play') executeChordSnap(s)
  }
  window.addEventListener('keydown', (e) => {
    if (e.code === 'Space') {
      e.preventDefault()
      if (!e.repeat) down()
    }
    if (e.code === 'Escape' && screen === 'end') {
      screen = 'start'
      s = stage(screen, seed, false)
    }
  })
  window.addEventListener('keyup', (e) => {
    if (e.code === 'Space') {
      e.preventDefault()
      release()
    }
  })
  canvas.addEventListener('pointerdown', (e) => {
    e.preventDefault()
    down()
  })
  for (const event of ['pointerup', 'pointercancel', 'blur'])
    window.addEventListener(event, release)
  function frame(now) {
    acc += Math.max(0, Math.min(0.25, (now - last) / 1000))
    last = now
    while (acc >= STEP) {
      if (screen === 'play') {
        stepSimulation(s)
        if (s.finished) screen = 'end'
      } else if (screen === 'start') {
        s.ticks++
        for (const t of s.entities) {
          const drift = t.kind === 'mine' ? 2 : 9
          t.y = t.base + Math.sin(t.age + s.ticks * 0.012) * drift
        }
      }
      acc -= STEP
    }
    renderGameFrame(c, s, screen)
    requestAnimationFrame(frame)
  }
  requestAnimationFrame(frame)
}
boot()
