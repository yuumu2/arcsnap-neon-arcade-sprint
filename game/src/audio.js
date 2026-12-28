// Gesture-unlocked oscillator effects with a silent fallback.
let ctx,
  attempted = false,
  drone
export function initSynthAudio() {
  try {
    if (!attempted) {
      attempted = true
      ctx = new (window.AudioContext || window.webkitAudioContext)()
    }
    ctx?.resume().catch(() => {})
  } catch {
    ctx = null
  }
}
function tone(from, to, length, type = 'sine', volume = 0.09, delay = 0) {
  if (!ctx) return
  const o = ctx.createOscillator(),
    g = ctx.createGain(),
    t = ctx.currentTime + delay
  o.type = type
  o.frequency.setValueAtTime(from, t)
  o.frequency.exponentialRampToValueAtTime(to, t + length)
  g.gain.setValueAtTime(volume, t)
  g.gain.exponentialRampToValueAtTime(0.0001, t + length)
  o.connect(g).connect(ctx.destination)
  o.start(t)
  o.stop(t + length)
}
export function hum(on) {
  if (!ctx) return
  drone?.stop()
  drone = null
  if (on) {
    drone = ctx.createOscillator()
    const g = ctx.createGain()
    g.gain.value = 0.025
    drone.frequency.value = 95
    drone.frequency.linearRampToValueAtTime(240, ctx.currentTime + 2)
    drone.connect(g).connect(ctx.destination)
    drone.start()
  }
}
export function playSnapDischarge(n, perfect) {
  tone(550 + n * 110, 65, 0.22, 'triangle', 0.22)
  if (perfect) tone(1320, 1760, 0.45, 'sine', 0.1, 0.04)
}
export function playSurgeActivation() {
  tone(200, 1600, 0.7, 'triangle', 0.2)
}
export function playShortCircuit() {
  tone(145, 32, 0.35, 'sawtooth')
}
export function playShieldHit() {
  tone(210, 38, 0.5, 'square')
}
export function playGameOver() {
  hum(false)
  tone(480, 50, 1.1, 'triangle', 0.25)
}
