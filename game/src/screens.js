// Side-wing instruments, vector title lettering and settlement card.
import { NEON_PALETTE as P, TIER_CONFIGS } from './config.js'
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
function panel(c, x, y, w, h, r, fill, edge) {
  c.beginPath()
  c.roundRect(x, y, w, h, r)
  c.fillStyle = fill
  c.fill()
  if (edge) {
    c.strokeStyle = edge
    c.lineWidth = 2
    c.stroke()
  }
}
function button(c, y, text) {
  panel(c, 398, y + 6, 484, 64, 10, '#ab6617')
  panel(c, 398, y, 484, 64, 10, gold)
  label(c, text, 640, y + 34, 26, '#100e20', 1)
}
function bar(c, y, n, color) {
  for (let i = 0; i < 20; i++) {
    c.fillStyle = '#1b2841'
    c.fillRect(55 + i * 10, y, 8, 14)
    c.fillStyle = color
    c.fillRect(55 + i * 10, y, 8 * Math.max(0, Math.min(1, n * 20 - i)), 14)
  }
}
export function renderGameplayHud(c, s) {
  const tint = TIER_CONFIGS[s.tier].tint
  label(c, 'SCORE', 155, 165, 21, muted, 4)
  label(c, format(s.score), 155, 220, 56, white, 0, 257)
  label(c, 'STREAK', 155, 314, 21, muted, 4)
  label(c, '×' + s.streak, 155, 367, 56, pink)
  bar(c, 407, s.decay / 3.5, pink)
  const flash = s.gold && s.gold < 1.2 && s.ticks % 24 < 12
  label(c, s.gold ? 'GOLD SURGE' : 'SURGE', 155, 492, 21, gold, 3)
  label(c, s.gold ? s.gold.toFixed(1) + 's' : s.charge + '%', 155, 543, 50, flash ? white : gold)
  bar(c, 578, s.gold ? s.gold / 5 : s.charge / 100, flash ? white : gold)
  label(c, 'TIME LEFT', 1125, 169, 21, muted, 4)
  label(
    c,
    s.time.toFixed(1),
    1125,
    237,
    79,
    s.tier === 3 ? (s.ticks % 100 < 50 ? gold : red) : white,
    0,
    250,
  )
  panel(c, 998, 327, 254, 53, 26, tint + '21', tint)
  label(c, 'TIER ' + (s.tier + 1) + ' - ' + TIER_CONFIGS[s.tier].name, 1125, 355, 21, tint, 1, 232)
  if (s.tier === 3) label(c, '+50% CLUTCH', 1125, 410, 19, gold, 2)
  label(c, 'SHIELDS', 1125, 492, 21, muted, 4)
  for (let i = 0; i < 3; i++) {
    c.save()
    c.translate(1059 + i * 66, 552)
    c.rotate(Math.PI / 4)
    const lit = i < s.shields
    panel(c, -17, -17, 34, 34, 3, lit ? '#0d505e' : '#111629', lit ? cyan : '#41516c')
    if (lit) panel(c, -11, -11, 22, 22, 1, cyan)
    c.restore()
  }
  if (s.notice) label(c, s.message, 1125, 623, 22, red, 1)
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
export function renderTitleScreen(c, s) {
  const scrim = c.createLinearGradient(0, 117, 0, 630)
  for (const [p, a] of [
    [0, 0],
    [0.22, 0.95],
    [0.62, 0.98],
    [0.87, 0.88],
    [1, 0],
  ])
    scrim.addColorStop(p, 'rgba(4,6,20,' + a + ')')
  c.fillStyle = scrim
  c.fillRect(0, 117, 1280, 513)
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
  label(c, '60 SECONDS - ONE BUTTON - SWEEP & SNAP', 640, 407, 24, white, 3)
  panel(c, 301, 456, 678, 61, 30, '#09152afa', '#325172')
  label(c, '[ HOLD ]', 380, 488, 21, cyan)
  label(c, 'SWEEP CHORD', 515, 488, 20)
  label(c, '[ RELEASE ]', 689, 488, 21, cyan)
  label(c, 'SNAP & FLIP', 866, 488, 20)
  button(c, 552, 'SPACE OR CLICK TO PLAY')
  panel(c, 526, 640, 228, 42, 21, '#050712f5')
  label(c, 'BEST  ' + format(s.best), 640, 663, 21, gold, 3)
}
export function renderGameOverScreen(c, s) {
  c.fillStyle = '#030511bc'
  c.fillRect(0, 0, 1280, 720)
  panel(c, 240, 75, 800, 570, 27, '#090f23fa', '#366283')
  panel(c, 503, 73, 274, 5, 2, cyan)
  label(
    c,
    s.shields ? '60s RUN COMPLETE' : 'SYSTEM SHATTERED',
    640,
    128,
    31,
    s.shields ? cyan : red,
    4,
  )
  if (!s.shields) label(c, 'SURVIVED ' + (60 - s.time).toFixed(1) + 's', 640, 164, 18, muted, 2)
  label(c, format(s.score), 564, 225, 100, white, 0, 475)
  c.save()
  c.translate(888, 222)
  c.rotate(-0.15)
  panel(c, -74, -62, 148, 124, 12, '#ffcd3911', gold)
  label(c, 'RANK', 0, -37, 20, gold, 4)
  label(c, s.rank, 0, 19, 79, gold)
  c.restore()
  if (s.newBest) {
    panel(c, 460, 278, 208, 34, 4, pink)
    label(c, 'NEW BEST!', 564, 296, 21, '#100821', 2)
  }
  const stats = [
    ['SNAPPED', s.snapped],
    ['BEST SNAP', format(s.bestSnap)],
    ['SURGES', s.surges],
    ['SHIELDS', s.shields + ' / 3'],
  ]
  stats.forEach(([name, val], i) => {
    const x = 469 + (i % 2) * 342,
      y = 329 + Math.floor(i / 2) * 93
    panel(c, x - 164, y, 328, 84, 10, '#111d36')
    label(c, name, x, y + 22, 22, muted, 2)
    label(c, String(val), x, y + 59, 37)
  })
  button(c, 525, 'SPACE / CLICK - PLAY AGAIN')
  label(c, 'ESC - TITLE', 640, 621, 17, muted, 2)
}
