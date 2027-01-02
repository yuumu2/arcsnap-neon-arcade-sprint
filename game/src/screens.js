// Side-wing instruments, vector title lettering and settlement card.
import { NEON_PALETTE as P, TIER_CONFIGS, SCORE_RULES } from './config.js'
const { white, cyan, gold, pink, muted, red } = P
const format = (n) => n.toLocaleString('en-US')
function label(c, str, x, y, size, color = white, spacing = 0, max = 1200) {
  c.font = '900 ' + size + 'px Arial, sans-serif'
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  c.letterSpacing = spacing + 'px'
  c.fillStyle = color
  c.fillText(str, x, y, max)
}
function panel(c, x, y, w, h, r, fill, edge, width = 2) {
  c.beginPath()
  c.roundRect(x, y, w, h, r)
  c.fillStyle = fill
  c.fill()
  if (edge) {
    c.strokeStyle = edge
    c.lineWidth = width
    c.stroke()
  }
}
function button(c, y, text, size = 26) {
  panel(c, 398, y + 6, 484, 64, 10, '#ab6617')
  panel(c, 398, y, 484, 64, 10, gold)
  label(c, text, 640, y + 34, size, '#100e20', 1)
}

function bar(c, y, n, color) {
  panel(c, 75, y - 4, 204, 28, 5, '#101c34', '#526887')
  for (let i = 0; i < 10; i++) {
    c.fillStyle = '#293654'
    c.fillRect(79 + i * 20, y, 16, 20)
    c.fillStyle = color
    c.fillRect(79 + i * 20, y, 16 * Math.max(0, Math.min(1, n * 10 - i)), 20)
  }
}
export function renderGameplayHud(c, s) {
  const left = 177,
    right = 1103,
    ink = '#c8dcf5',
    tier = TIER_CONFIGS[s.tier]
  label(c, 'SCORE', left, 158, 25, ink, 4)
  label(c, format(s.score), left, 217, 72, white, 0, 210)
  label(c, 'STREAK', left, 303, 25, ink, 4)
  label(c, '×' + s.streak, left, 356, 72, pink, 0, 210)
  bar(c, 401, s.decay / SCORE_RULES.decay, pink)
  const flash = s.gold && s.gold < 1.2 && s.ticks % 24 < 12
  label(c, s.gold ? 'GOLD SURGE' : 'SURGE', left, 485, 25, ink, 2, 208)
  label(c, s.gold ? s.gold.toFixed(1) + 's' : s.charge + '%', left, 535, 66, flash ? white : gold, 0, 210)
  bar(c, 580, s.gold ? s.gold / 5 : s.charge / 100, flash ? white : gold)
  label(c, 'TIME LEFT', right, 158, 25, ink, 3)
  label(
    c,
    s.time.toFixed(1) + 's',
    right,
    222,
    86,
    s.tier === 3 ? (s.ticks % 100 < 50 ? gold : red) : white,
    0,
    210,
  )
  panel(
    c,
    right - 102,
    312,
    204,
    96,
    46,
    s.tier === 2 ? 'rgba(130,80,255,0.28)' : tier.tint + '42',
    tier.tint,
    3,
  )
  label(c, 'TIER ' + (s.tier + 1), right, 345, 33, white, 2)
  label(c, tier.name, right, 381, 21, '#e8e2ff', 2, 179)
  if (s.tier === 3) label(c, '+50% CLUTCH', right, 438, 19, gold, 2)
  label(c, 'SHIELDS', right, 485, 25, ink, 4)
  for (let i = 0; i < 3; i++) {
    c.save()
    c.translate(right + (i - 1) * 69, 552)
    c.rotate(Math.PI / 4)
    const lit = i < s.shields
    panel(c, -18, -18, 36, 36, 3, lit ? '#0d505e' : '#111629', lit ? cyan : '#4e6587', 3)
    if (lit) panel(c, -12, -12, 24, 24, 1, cyan)
    else {
      c.strokeStyle = '#4e6587aa'
      c.stroke(new Path2D('M-12 -17L-2 -3L-7 3L6 6L11 17'))
    }
    c.restore()
  }
  if (s.notice) label(c, s.message, right, 623, 22, red, 1, 208)
}
// Block glyph outlines in a 70 by 100 design grid.
const glyphs = {
  A: 'M0 100V19L19 0H53L72 19V100H49V66H23V100ZM23 46H49V22H23Z',
  R: 'M0 100V0H57L72 15V49L58 62L76 100H49L34 66H23V100ZM23 44H48V22H23Z',
  C: 'M72 0H17L0 17V83L17 100H72V77H24V23H72Z',
  S: 'M72 0H15L0 15V47L13 60H48V78H0V100H57L72 85V52L58 38H24V22H72Z',
  N: 'M0 100V0H23L50 54V0H72V100H49L22 48V100Z',
  P: 'M0 100V0H57L72 15V55L57 70H24V100ZM24 48H49V22H24Z',
}
// The cover mine follows the upper-right rim, clear of the glider and logo.
export const titleMine = [203, -189, 'mine']

export function drawTitleMineRing(c, ticks) {
  // Captures use tick zero, the bright point of the attract animation.
  const pulse = (1 + Math.cos(ticks * Math.PI / 72)) / 2
  c.beginPath()
  c.arc(0, 0, 33 + 3 * pulse, 0, 2 * Math.PI)
  c.strokeStyle = 'rgba(255, 87, 40, ' + (0.5 + 0.23 * pulse) + ')'
  c.lineWidth = 3 + pulse
  c.stroke()
}

export function drawTitleScrim(c) {
  c.save()
  c.translate(0, -46)
  c.scale(5, 1)
  const scrim = c.createRadialGradient(0, 0, 68, 0, 0, 152)
  scrim.addColorStop(0, '#040614')
  scrim.addColorStop(0.6, '#040614fa')
  scrim.addColorStop(1, '#04061400')
  c.fillStyle = scrim
  c.fillRect(-152, -152, 304, 304)
  c.restore()
}
export function renderTitleScreen(c, s) {
  c.save()
  c.translate(216, 214)
  c.transform(1.47, 0, -0.25, 1.45, 0, 0)
  for (const [i, key] of [...'ARCSNAP'].entries()) {
    c.save()
    c.translate(i * 80 + (i >= 3 ? 40 : 0), 0)
    const path = new Path2D(glyphs[key]),
      color = i < 3 ? cyan : pink
    c.shadowBlur = 26
    c.shadowColor = color
    const g = c.createLinearGradient(0, 0, 0, 100)
    g.addColorStop(0, white)
    g.addColorStop(0.4, i < 3 ? '#8dffff' : '#ff91ed')
    g.addColorStop(1, color)
    c.fillStyle = g
    c.fill(path, 'evenodd')
    c.restore()
  }
  c.fillStyle = gold
  c.shadowColor = gold
  c.shadowBlur = 19
  c.fill(new Path2D('M279 -22L222 58H251L232 119L278 39H253Z'))
  c.restore()

  label(c, '60 SECONDS • ONE BUTTON • SWEEP & SNAP', 640, 401, 24, white, 3)
  const actions = [
    ['[ HOLD ]', 'SWEEP'],
    ['[ RELEASE ]', 'SNAP'],
    ['[ TAP ]', 'FLIP'],
  ]
  c.font = '900 22px Arial,sans-serif'
  c.letterSpacing = '0px'
  const groups = actions.map((pair) =>
    pair.map((text) => ({ text, width: c.measureText(text).width })),
  )
  const total = groups.flat().reduce((n, item) => n + item.width, 30 + 56)
  let x = 640 - total / 2
  panel(c, x - 28, 433, total + 56, 61, 30, '#09152a', '#325172')
  groups.forEach(([key, verb], i) => {
    if (i) {
      label(c, '•', x + 14, 465, 20, muted)
      x += 28
    }
    label(c, key.text, x + key.width / 2, 465, 22, cyan)
    x += key.width + 10
    label(c, verb.text, x + verb.width / 2, 465, 22)
    x += verb.width
  })
  button(c, 528, 'SPACE OR CLICK TO PLAY')
  panel(c, 526, 609, 228, 40, 20, '#050712')
  label(c, 'BEST  ' + format(s.best), 640, 631, 21, gold, 3, 210)
}
export function renderGameOverScreen(c, s) {
  c.fillStyle = '#03051183'
  c.fillRect(0, 0, 1280, 720)
  const border = c.createLinearGradient(0, 100, 0, 620)
  border.addColorStop(0, '#9adfff')
  border.addColorStop(0.15, '#48749c')
  border.addColorStop(1, '#324c70')
  panel(c, 260, 100, 760, 520, 25, 'rgba(8,14,30,0.85)', border)
  label(
    c,
    s.shields ? '60s RUN COMPLETE' : 'SYSTEM SHATTERED',
    640,
    137,
    30,
    s.shields ? cyan : red,
    4,
  )
  if (!s.shields) label(c, 'SURVIVED ' + (60 - s.time).toFixed(1) + 's', 558, 166, 17, muted, 2)
  label(c, format(s.score), 558, s.shields ? 208 : 222, 90, white, 0, 455)
  c.save()
  c.translate(878, 224)
  c.rotate(-0.14)
  for (let w = 24; w > 4; w -= 4) panel(c, -73, -59, 146, 118, 12, 'transparent', '#ffae0010', w)
  panel(c, -73, -59, 146, 118, 12, '#ffcd3911', gold, 4)
  label(c, 'RANK', 0, -34, 21, gold, 4)
  label(c, s.rank, 0, 20, 74, gold)
  c.restore()
  if (s.newBest) {
    const y = s.shields ? 265 : 277
    panel(c, 450, y, 216, 34, 5, '#d91b7a')
    label(c, 'NEW BEST!', 558, y + 18, 25, '#ffffff', 2)
  }
  const stats = [
    ['SNAPPED', s.snapped],
    ['BEST SNAP', format(s.bestSnap)],
    ['SURGES', s.surges],
    ['SHIELDS (' + s.shields + '/3)', '+' + format(s.shields * SCORE_RULES.shield)],
  ]
  stats.forEach(([name, val], i) => {
    const x = 470 + (i % 2) * 340,
      y = 318 + Math.floor(i / 2) * 89
    panel(c, x - 164, y, 328, 82, 10, '#111d36f5')
    label(c, name, x, y + 21, 24, '#a9c2e0', 1)
    label(c, String(val), x, y + 59, 41, i === 3 ? cyan : white)
  })
  button(c, 500, 'PLAY AGAIN', 36)
  label(c, 'SPACE / CLICK TO RESTART • ESC FOR TITLE', 640, 595, 20, '#9fb6d4', 1)
}
