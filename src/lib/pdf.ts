// The results on one sheet of A4, for the two of you to talk over at the table. It's drawn in the
// browser from the plan, so the rankings never go to a server. jsPDF, the fonts and the QR code only
// load when someone asks for a PDF.

import type { jsPDF as JsPDF } from 'jspdf'
import { PILL, ribbonPath } from '@/components/chart/ribbons'
import { compare } from './compare'
import { characterOf, encodePlan, type Person, type Plan } from './plan'
import { HOST, SITE } from './site'

const C = { ink: '#13271d', soft: '#42564b', quiet: '#63756b', line: '#d5ddd1', a: '#ffd23f', b: '#7cc4f8', both: '#62bd68', paleA: '#fff0bd', paleB: '#d9edfd' }
const W = 210
const H = 297
const M = 16
const PT = 0.3528 // mm per point

const FONTS = [
  ['Text-Regular.ttf', 'Text', 'normal'],
  ['Text-SemiBold.ttf', 'Text', 'bold'],
  ['Display-Bold.ttf', 'Display', 'normal'],
] as const

async function loadFonts(doc: JsPDF) {
  await Promise.all(
    FONTS.map(async ([file, name, style]) => {
      const res = await fetch(`/fonts/${file}`)
      if (!res.ok) throw new Error(`Font ${file} ${res.status}`)
      const bytes = new Uint8Array(await res.arrayBuffer())
      let bin = ''
      for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000))
      doc.addFileToVFS(file, btoa(bin))
      doc.addFont(file, name, style)
    }),
  )
}

const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40)

export async function downloadPdf(plan: Plan) {
  const doc = await makePdf(plan)
  doc?.save(`two-lists-${slug(plan.goal) || 'results'}.pdf`)
}

export async function makePdf(plan: Plan): Promise<JsPDF | null> {
  const c = compare(plan)
  if (!c) return null
  const [{ jsPDF, ShadingPattern }, { default: qrcode }] = await Promise.all([import('jspdf'), import('qrcode-generator')])
  const doc = new jsPDF({ unit: 'mm', format: 'a4', compress: true })
  await loadFonts(doc)

  const n = plan.items.length
  const [ra, rb] = plan.ranks as [string[], string[]]
  const url = `${location.origin}/plan#${await encodePlan(plan)}`

  const font = (name: 'Text' | 'Display', size: number, colour = C.ink, style = 'normal') => doc.setFont(name, style).setFontSize(size).setTextColor(colour)
  // Shortens to fit a width, or wraps to at most `most` lines
  const fit = (text: string, width: number, most = 1): string[] => {
    const lines: string[] = doc.splitTextToSize(text, width)
    if (lines.length <= most) return lines
    let last = lines[most - 1]
    while (last.length > 1 && doc.getTextWidth(`${last}…`) > width) last = last.slice(0, -1)
    return [...lines.slice(0, most - 1), `${last.trimEnd()}…`]
  }

  /* Title */
  let y = M + 7
  font('Display', 25)
  const title = fit(plan.goal || 'What matters to us', W - M * 2 - 40, 2)
  doc.text(title, M, y, { lineHeightFactor: 1.08 })
  y += (title.length - 1) * 25 * PT * 1.08 + 7
  font('Text', 10.5, C.soft)
  doc.text(`${plan.names[0]} and ${plan.names[1]}, ${new Date().toLocaleDateString('en-AU', { day: 'numeric', month: 'long', year: 'numeric' })}`, M, y)

  /* The two of you, where 3D is available */
  try {
    const { takePortrait } = await import('@/components/character/engine')
    ;([0, 1] as const).forEach((p) => {
      doc.addImage(takePortrait(characterOf(plan, p), p, 'full', 480), 'PNG', W - M - 39 + p * 19, M - 5, 20, 25)
    })
  } catch {
    // No WebGL, so no figures
  }

  /* The score, drawn as it is on screen */
  y = Math.max(y + 7, M + 20)
  const barH = 15
  const bar = (W - M * 2) / 2
  const s = c.score / 100
  const left = M + (s * bar) / 2
  const block = (x: number, w: number, colour: string) => {
    if (w > 0.5) doc.setFillColor(colour).roundedRect(x, y, w, barH, Math.min(4, w / 2), Math.min(4, w / 2), 'F')
  }
  block(left, bar, C.a)
  block(left + (1 - s) * bar, bar, C.b)
  block(left + (1 - s) * bar, s * bar, C.both)
  font('Display', 24)
  doc.text(`${c.score}%`, W / 2, y + barH / 2 + 3, { align: 'center' })
  y += barH + 6
  font('Text', 10, C.soft)
  doc.text(`${c.verdict}. The green is how alike your two orders are.`, W / 2, y, { align: 'center' })
  y += 10

  /* Both lists, joined up */
  const foot = 62 // room for the decision and the code
  const colW = 70
  const midX = M + colW
  const midW = W - M * 2 - colW * 2
  font('Text', 10, C.ink, 'bold')
  doc.text(fit(`${plan.names[0]}’s order`, colW), M, y)
  doc.text(fit(`${plan.names[1]}’s order`, colW), W - M, y, { align: 'right' })
  y += 3.5
  const rowH = Math.min(14.5, (H - foot - y - 6) / n)
  const top = y
  const pillH = rowH * PILL
  const pad = (rowH - pillH) / 2
  const at = (i: number) => top + i * rowH + pad

  // The same shape as the ribbons on screen, as real curves filled with a gradient. They reach a
  // little way under each pill, so no line shows where they meet.
  const gapOf = (id: string) => Math.abs(ra.indexOf(id) - rb.indexOf(id))
  const inset = (1 - PILL) / 2
  const under = 0.5
  doc.advancedAPI(() => {
    for (const [name, stops] of Object.entries(ALONG))
      doc.addShadingPattern(name, new ShadingPattern('axial', [midX, 0, midX + midW, 0], stops.map(([offset, colour]) => ({ offset, color: rgb(colour) }))))
    for (const id of [...ra].sort((p, q) => gapOf(p) - gapOf(q))) {
      const [i, j] = [ra.indexOf(id), rb.indexOf(id)]
      const outline = ribbonPath([i + inset, i + 1 - inset], [j + inset, j + 1 - inset], n)
      const trace = (steps: typeof outline) => {
        for (const { op, points } of steps) {
          const p = points.map(([f, v]) => [midX + f * midW, top + v * rowH])
          if (op === 'M') doc.moveTo(p[0][0], p[0][1])
          else if (op === 'L') doc.lineTo(p[0][0], p[0][1])
          else doc.curveTo(p[0][0], p[0][1], p[1][0], p[1][1], p[2][0], p[2][1])
        }
        return doc.close()
      }
      const gap = gapOf(id)
      if (gap >= c.far) {
        // Two halves in solid colour, meeting in the middle
        const [start, there, onward, turn, back, home] = outline
        const [m1, m2] = [there.points[2], back.points[2]]
        doc.setFillColor(C.a)
        trace([start, there, { op: 'L', points: [m2] }, home]).fill()
        doc.setFillColor(C.b)
        trace([{ op: 'M', points: [m1] }, onward, turn, back]).fill()
      } else trace(outline).fill({ key: gap <= c.close ? 'close' : 'between', matrix: doc.Matrix(1, 0, 0, 1, 0, 0) })
      doc.setFillColor(C.a).rect(midX - under, at(i), under + 0.1, pillH, 'F')
      doc.setFillColor(C.b).rect(midX + midW - 0.1, at(j), under + 0.1, pillH, 'F')
    }
  })

  const text = new Map(plan.items.map((i) => [i.id, i.text]))
  const size = rowH > 9 ? 9.5 : 8.5
  const column = (order: string[], p: Person) =>
    order.forEach((id, i) => {
      const x = p === 0 ? M : W - M - colW
      const r = Math.min(3, pillH / 2)
      doc.setFillColor(p === 0 ? C.a : C.b)
      doc.roundedRect(x, at(i), colW, pillH, r, r, 'F')
      doc.rect(p === 0 ? x + colW - r : x, at(i), r, pillH, 'F') // square where the ribbon joins
      const mid = at(i) + pillH / 2
      font('Display', size + 0.5)
      doc.text(String(i + 1), p === 0 ? x + 3.2 : x + colW - 3.2, mid + size * PT * 0.36, { align: p === 0 ? 'left' : 'right' })
      font('Text', size, C.ink, 'bold')
      const lines = fit(text.get(id) ?? '', colW - 14, pillH > size * PT * 2.5 ? 2 : 1)
      const step = size * PT * 1.15
      doc.text(lines, p === 0 ? x + 9.5 : x + 4, mid + size * PT * 0.34 - ((lines.length - 1) * step) / 2, { lineHeightFactor: 1.15 })
    })
  column(ra, 0)
  column(rb, 1)

  /* What you decided, or room to write it */
  const fy = H - foot + 6
  doc.setDrawColor(C.line).setLineWidth(0.3).line(M, fy, W - M, fy)
  const QR = 34
  const noteW = W - M * 2 - QR - 12
  font('Display', 13)
  doc.text(plan.note ? 'What we decided' : 'What did you decide?', M, fy + 9)
  if (plan.note) {
    font('Text', 10.5, C.soft)
    doc.text(fit(plan.note.replace(/\s+/g, ' '), noteW, 6), M, fy + 16, { lineHeightFactor: 1.4 })
  } else {
    for (let i = 0; i < 3; i++) doc.line(M, fy + 20 + i * 9.5, M + noteW, fy + 20 + i * 9.5)
  }

  // The code holds the whole plan, so the paper leads back to the results
  const qr = qrcode(0, 'L')
  qr.addData(url)
  qr.make()
  const count = qr.getModuleCount()
  const cell = QR / count
  const qx = W - M - QR
  const qy = fy + 5
  doc.setFillColor(C.ink)
  for (let row = 0; row < count; row++)
    for (let col = 0; col < count; col++)
      // A hair wider than a cell, so neighbouring squares don't show seams
      if (qr.isDark(row, col)) doc.rect(qx + col * cell, qy + row * cell, cell + 0.02, cell + 0.02, 'F')
  doc.link(qx, qy, QR, QR, { url })
  font('Text', 8, C.quiet)
  doc.text('Scan to open these results', W - M, qy + QR + 5, { align: 'right' })
  doc.text(`${SITE.name}, ${HOST}`, M, qy + QR + 5)
  return doc
}

// Yellow to blue, by way of green where you agree
const ALONG: Record<'close' | 'between', [number, string][]> = {
  close: [[0, C.a], [0.3, C.both], [0.7, C.both], [1, C.b]],
  between: [[0, C.a], [0.5, '#a5d8a6'], [1, C.b]],
}

const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16))
