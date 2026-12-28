// Layered neon arena, cached light blooms, actors and transient effects.
import { NEON_PALETTE as P, R, TAU, DEG, TIER_CONFIGS } from './config.js'
import { computeSweptArc, isPointInCrescent, pointOnRing as pos } from './chord_snap.js'
import { renderGameplayHud, renderTitleScreen, renderGameOverScreen } from './screens.js'
const { cyan, pink, gold, red, white } = P
const blooms = new Map()
export function prepareGlowSprites() {
  for (const color of [...Object.values(P), ...TIER_CONFIGS.map((t) => t.tint)]) {
    const img = document.createElement('canvas')
    img.width = img.height = 128
    const c = img.getContext('2d'),
      g = c.createRadialGradient(64, 64, 0, 64, 64, 64)
    g.addColorStop(0, color + 'aa')
    g.addColorStop(0.44, color + '35')
    g.addColorStop(1, color + '00')
    c.fillStyle = g
    c.fillRect(0, 0, 128, 128)
    blooms.set(color, img)
  }
}
function bloom(c, x, y, r, color) {
  c.save()
  c.globalCompositeOperation = 'lighter'
  c.drawImage(blooms.get(color), x - r, y - r, 2 * r, 2 * r)
  c.restore()
}
function paint(c, col, w, fill) {
  if (fill) {
    c.fillStyle = fill
    c.fill()
  }
  if (w) {
    c.strokeStyle = col
    c.lineWidth = w
    c.stroke()
  }
}
function arc(c, r, col, w, a = 0, b = TAU, dir = 1) {
  c.beginPath()
  c.arc(0, 0, r, a, b, dir < 0)
  paint(c, col, w)
}
function line(c, a, b, col, w) {
  c.beginPath()
  c.moveTo(a.x, a.y)
  c.lineTo(b.x, b.y)
  paint(c, col, w)
}
function poly(c, n, r, col, w, fill, inner = r, offset = -Math.PI / 2) {
  c.beginPath()
  for (let i = 0; i < n; i++) {
    const p = pos(offset + (i * TAU) / n, i % 2 ? inner : r)
    c.lineTo(p.x, p.y)
  }
  c.closePath()
  paint(c, col, w, fill)
}
export function drawArenaAndReactor(c, s) {
  c.fillStyle = '#050712'
  c.fillRect(-640, -360, 1280, 720)
  const tint = TIER_CONFIGS[s.tier].tint
  c.save()
  c.globalAlpha = 0.24 + s.pulse * 0.4
  bloom(c, 0, 0, 510, tint)
  c.restore()
  for (let x = -624; x <= 624; x += 48) {
    line(c, { x, y: -360 }, { x, y: 360 }, '#568dff0c', 1)
    line(c, { x: -640, y: x }, { x: 640, y: x }, '#568dff0c', 1)
  }
  for (let i = 0; i < 190; i++) {
    c.fillStyle = i % 3 ? '#7acbff44' : tint + '88'
    c.fillRect(Math.sin(i * 371) * 620, Math.sin(i * 513) * 355, (i % 3) + 1, 2)
  }
  for (const r of [117, 202, 275, 302, 334]) arc(c, r, '#6bbfff24', 1.5)
  for (let i = 0; i < 144; i++) {
    const a = (i * TAU) / 144
    line(c, pos(a, 326), pos(a, i % 6 ? 331 : 339), i % 6 ? '#366088' : '#81b5d9', i % 6 ? 1.5 : 3)
    if (i % 12 === 0) {
      line(c, pos(a, 75), pos(a, 299), '#71a2ff1c', 1)
      arc(c, 343, i % 24 ? tint : cyan, 3, a + 0.035, a + 0.27)
      arc(c, 308, '#00eaff65', 2, a + 0.09, a + 0.4)
    }
  }
  for (const w of [38, 22, 12, 5]) arc(c, R, w === 5 ? cyan : cyan + '13', w)
  arc(c, R - 1, white, 1.6)
  c.save()
  c.rotate(s.ticks * 0.003)
  bloom(c, 0, 0, 105, tint)
  for (let i = 0; i < 6; i++) {
    c.rotate(TAU / 6)
    arc(c, 64, tint + '99', 3, 0, 0.77)
    arc(c, 52, tint, 7, 0.12, 0.75)
    arc(c, 43, white, 2, 0.5, 0.87)
  }
  poly(c, 6, 36, tint, 4, '#080e29')
  poly(c, 6, 24, cyan, 2, '#124570')
  poly(c, 6, 13, white, 3, cyan)
  c.restore()
  if (s.vent) arc(c, R * (1 - s.vent / 0.6), gold, 5)
  for (const b of s.burns) {
    const warn = b.age < 0.45,
      col = warn ? gold : red
    c.save()
    c.globalAlpha =
      Math.min(1, (2.95 - b.age) / 0.3) * (warn ? 0.78 + 0.22 * Math.cos(b.age * 39) : 1)
    arc(c, R, col + '55', 31, b.a - 0.14, b.a + 0.14)
    arc(c, R, col, 11, b.a - 0.14, b.a + 0.14)
    for (let i = -3; i <= 3; i++) {
      const a = b.a + i * 0.04
      line(c, pos(a - 0.013, 306), pos(a, 296), col, 4)
      line(c, pos(a + 0.013, 306), pos(a, 296), col, 4)
    }
    c.restore()
  }
  const beam = s.spoke
  if (beam && beam.mode !== 'off') {
    c.save()
    if (beam.mode === 'warning') c.setLineDash([13, 10])
    else line(c, pos(0, 0), pos(beam.a), red + '66', 28)
    line(c, pos(0, 0), pos(beam.a), red, beam.mode === 'warning' ? 4 : 12)
    c.restore()
  }
}
export function drawChordAndCrescent(c, s) {
  const live = s.anchor !== null,
    f = s.flash
  if (!live && !f) return
  const a = live ? s.anchor : f.a,
    dir = live ? s.dir : f.dir,
    w = live ? computeSweptArc(s) : f.w
  const b = a + dir * w,
    A = pos(a),
    B = pos(b),
    col = w > Math.PI ? red : (live ? s.gold : f.gold) ? gold : cyan
  c.save()
  if (!live) c.globalAlpha = (f.life / 0.19) * (f.points ? 1 : 0.24)
  if (live) {
    const start = a + dir * 125 * DEG,
      end = a + dir * 165 * DEG
    arc(c, R, gold + '55', 24, start, end, dir)
    arc(c, R, gold, 9, start, end, dir)
    for (const t of [start, end]) line(c, pos(t, 303), pos(t, 331), gold, 5)
    if (w >= 155 * DEG)
      arc(c, 338, gold, 8, a + dir * 155 * DEG, a + dir * Math.min(w, Math.PI), dir)
  }
  if (w <= Math.PI) {
    c.save()
    c.beginPath()
    c.arc(0, 0, R, a, b, dir < 0)
    c.closePath()
    c.clip()
    c.fillStyle = live ? col + '38' : '#ffffffbc'
    c.fillRect(-R, -R, R * 2, R * 2)
    for (let x = -970; x < 650; x += 28) line(c, { x, y: R }, { x: x + 634, y: -R }, col + '36', 4)
    c.restore()
  }
  c.shadowBlur = 19
  c.shadowColor = col
  line(c, A, B, col, 10)
  line(c, A, B, white, 4)
  c.shadowBlur = 0
  for (let i = 1; i < 42; i++) {
    const t = i / 42
    c.fillStyle = col
    c.fillRect(
      A.x + (B.x - A.x) * t,
      A.y + (B.y - A.y) * t + Math.sin(i * 72 + s.ticks * 0.12) * 12,
      4,
      3,
    )
  }
  c.translate(A.x, A.y)
  bloom(c, 0, 0, 55, col)
  arc(c, 18, col, 6)
  arc(c, 10, white, 5)
  c.restore()
}
export function drawEntities(c, s) {
  for (const t of s.entities) {
    const mine = t.kind === 'mine',
      core = t.kind === 'core',
      col = mine ? red : core ? gold : pink
    c.save()
    c.translate(t.x, t.y)
    if (core && t.age > 3.2 && s.ticks % 24 < 10) c.globalAlpha = 0.38
    bloom(c, 0, 0, 51, col)
    if (mine) {
      c.rotate(t.age)
      if (t.age < 0.8) {
        arc(c, 32 - t.age * 8, red, 3)
        c.globalAlpha = 0.35
      }
      poly(c, 20, 27, red, 4, '#600922', 16)
      arc(c, 10, white, 3)
      arc(c, 5, red, 6)
    } else if (core) {
      poly(c, 6, 23, gold, 5, '#9c5609')
      poly(c, 6, 13, white, 3, gold)
    } else if (t.kind === 'dart') {
      c.rotate(t.a)
      line(c, { x: -88, y: 0 }, { x: 0, y: 0 }, pink + '88', 6)
      c.save()
      c.scale(1.35, 0.66)
      poly(c, 3, 24, pink, 5, '#97105e', 24, 0)
      c.restore()
      line(c, { x: -10, y: 0 }, { x: 12, y: 0 }, white, 4)
      c.rotate(-t.a)
    } else {
      poly(c, 4, 22, pink, 5, '#850e61')
      poly(c, 4, 12, '#ff98ee', 2, pink)
      poly(c, 4, 5, white, 0, white)
    }
    if (
      !mine &&
      s.anchor !== null &&
      computeSweptArc(s) <= Math.PI &&
      isPointInCrescent(t, s.anchor, s.dir, computeSweptArc(s))
    ) {
      c.setLineDash([19, 13, 19, 0])
      poly(c, 4, 36, white, 3.5)
    }
    c.restore()
  }
  c.save()
  c.rotate(s.angle)
  c.scale(1, s.dir)
  const col = s.gold ? gold : cyan
  if (s.inv && s.ticks % 18 < 9) c.globalAlpha = 0.38
  for (let i = 0; i < 13; i++) arc(c, R, col + '46', 15 - i, -0.045 * i - 0.07, -0.045 * i)
  c.translate(R, 0)
  bloom(c, 0, 0, 65, col)
  c.beginPath()
  c.moveTo(0, 32)
  c.lineTo(-22, -22)
  c.lineTo(0, -12)
  c.lineTo(22, -22)
  c.closePath()
  paint(c, '#061c39', 8, white)
  paint(c, col, 5)
  line(c, { x: 0, y: -10 }, { x: 0, y: 11 }, col, 6)
  c.restore()
}
export function drawBursts(c, e) {
  for (let i = 0; i < 14; i++) {
    const r = 22 + (0.45 - e.life) * (80 + i * 9),
      a = i * 2.4
    line(c, pos(a, r), pos(a, r + 11), i % 2 ? white : e.kind === 'core' ? gold : pink, 4)
  }
}
export function drawPopup(c, e) {
  c.font = '900 39px Arial,sans-serif'
  c.textAlign = 'center'
  c.lineWidth = 7
  c.strokeStyle = '#060a21'
  c.fillStyle = e.perfect ? gold : white
  const label = '+' + e.points.toLocaleString('en-US')
  c.strokeText(label, 0, 0)
  c.fillText(label, 0, 0)
  if (e.perfect) {
    c.font = 'bold 17px sans-serif'
    c.fillText('PERFECT', 0, -38)
  }
}
export function drawHitstop(c, s) {
  if (s.freeze > 0) {
    c.fillStyle = s.inv ? red + '28' : white + '15'
    c.fillRect(-640, -360, 1280, 720)
  }
}
export function applyShake(c, s) {
  c.translate(s.shake * Math.cos(s.ticks * 7), s.shake * Math.sin(s.ticks * 5))
}
export function renderGameFrame(c, s, screen) {
  c.save()
  c.translate(640, 360)
  applyShake(c, s)
  drawArenaAndReactor(c, s)
  drawChordAndCrescent(c, s)
  drawEntities(c, s)
  drawHitstop(c, s)
  for (const e of s.effects) {
    c.save()
    c.translate(e.x, e.y - (e.points ? (0.9 - e.life) * 66 : 0))
    c.globalAlpha = Math.min(1, e.life * 3)
    if (e.points) drawPopup(c, e)
    else drawBursts(c, e)
    c.restore()
  }
  c.restore()
  c.save()
  if (screen === 'start') renderTitleScreen(c, s)
  else if (screen === 'end') renderGameOverScreen(c, s)
  else renderGameplayHud(c, s)
  c.restore()
}
