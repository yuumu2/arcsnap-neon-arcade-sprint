// Package ARCSNAP from its source directory, independent of the caller's cwd.
import * as fs from 'node:fs'
import { resolve } from 'node:path'
import { buildDossier, DossierError, INDEX_HTML_MAX_BYTES, type DossierCaps } from './vendor/makefun-game.ts'

const KiB = 1024
const budget = {
  game_max_bytes: 48 * KiB * KiB,
  game_path_max_bytes: 1_000,
  game_max_files: 993,
  screenshots: { max_bytes: 256 * KiB, max: 4 },
  text_max_bytes: 160 * KiB,
} satisfies DossierCaps

function stageFiles(destination: string) {
  for (const folder of ['game', 'screenshots']) {
    const source = resolve(import.meta.dirname, folder)
    const target = resolve(destination, folder)
    fs.mkdirSync(target, { recursive: true })
    if (folder === 'game' || fs.existsSync(source)) {
      fs.cpSync(source, target, { recursive: true })
    }
  }
}

// The builder reports a single failure. Collect independent violations on the
// rejected copy so an author can address several limits in one revision.
function inspectCopy(destination: string): string[] {
  const issues: string[] = []
  function measure(subject: string, value: number, key: string, maximum: number) {
    if (value > maximum) issues.push(`${subject}: ${value} exceeds ${key}=${maximum}`)
  }

  const assets = resolve(destination, 'game')
  const pending = ['']
  let entries = 0
  let bytes = 0
  let hasPage = false
  while (pending.length) {
    const parent = pending.pop()!
    for (const child of fs.readdirSync(resolve(assets, parent)).sort()) {
      const relative = parent + child
      const info = fs.lstatSync(resolve(assets, relative))
      const display = 'game/' + relative
      entries += 1
      measure(display, Buffer.byteLength(relative), 'game_path_max_bytes', budget.game_path_max_bytes)
      if (info.isDirectory()) {
        pending.push(relative + '/')
      } else if (info.isFile()) {
        bytes += info.size
        if (relative === 'index.html') {
          hasPage = true
          measure(display, info.size, 'INDEX_HTML_MAX_BYTES', INDEX_HTML_MAX_BYTES)
        }
      } else {
        issues.push(display + ': unsupported filesystem entry')
      }
    }
  }
  if (!hasPage) issues.push('game/index.html must be a regular file')
  measure('game entry count', entries, 'game_max_files', budget.game_max_files)
  measure('game byte count', bytes, 'game_max_bytes', budget.game_max_bytes)

  const gallery = resolve(destination, 'screenshots')
  const pictures = fs.readdirSync(gallery, { withFileTypes: true })
    .filter(item => item.isFile() && !item.name.startsWith('.'))
    .map(item => item.name)
    .sort()
  if (!pictures.length) issues.push('screenshots requires a cover image')
  measure('image count', pictures.length, 'screenshots.max', budget.screenshots.max)
  for (const picture of pictures) {
    const file = resolve(gallery, picture)
    const display = 'screenshots/' + picture
    if (!/^[\w][\w.-]{0,127}$/.test(picture)) issues.push(display + ': invalid image filename')
    measure(display, fs.statSync(file).size, 'screenshots.max_bytes', budget.screenshots.max_bytes)
    const header = Buffer.alloc(8)
    const handle = fs.openSync(file, 'r')
    try {
      fs.readSync(handle, header)
    } finally {
      fs.closeSync(handle)
    }
    const signature = header.toString('hex')
    if (signature !== '89504e470d0a1a0a' && !signature.startsWith('ffd8ff')) {
      issues.push(display + ': expected PNG or JPEG data')
    }
  }
  return issues
}

function publish(destination: string): number {
  stageFiles(destination)
  try {
    const payload = buildDossier(destination, budget)
    fs.writeFileSync(resolve(destination, 'dossier.json'), payload)
    return 0
  } catch (failure) {
    if (!(failure instanceof DossierError)) throw failure
    const reasons = new Set<string>()
    try {
      for (const issue of inspectCopy(destination)) reasons.add(issue)
    } catch (inspectionError) {
      reasons.add('Incomplete inspection: ' + String(inspectionError))
    }
    const cap = failure.limit
    if (!cap || ![...reasons].some(reason => reason.includes(cap + '='))) {
      reasons.add(cap ? '[' + cap + '] ' + failure.message : failure.message)
    }
    console.error('ARCSNAP submission rejected')
    for (const reason of reasons) console.error('  -', reason)
    return 1
  }
}

process.exitCode = publish(process.env.MAKEFUN_OUTPUT_DIR ?? '/output')
