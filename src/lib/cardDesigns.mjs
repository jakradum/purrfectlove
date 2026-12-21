// The four Christmas card templates (public/cards/card-N.jpg, 902 x 1280: cover on top, blank
// inside page below). This file decides where the names and the message go on each one. The
// browser preview and the server-side image both use layoutCard(), so they match.

export const CARD_W = 902
export const CARD_H = 1280
export const MESSAGE_MAX = 300
export const NAME_MAX = 20

const BROWN = '#4A3426'

// plates: designs with two printed name plates. panel: designs with a free area that holds
// "Für", the message and "Von" as one stack.
export const DESIGNS = [
  {
    id: 1,
    label: 'Grün',
    ink: '#F6F1E3',
    plates: { to: { x: 247, y: 1068, w: 158, h: 72 }, from: { x: 497, y: 1068, w: 158, h: 72 } },
    message: { x: 130, y: 775, w: 642, h: 265 },
  },
  {
    id: 2,
    label: 'Rot',
    ink: '#FFF1D6',
    plates: { to: { x: 203, y: 775, w: 180, h: 54 }, from: { x: 520, y: 775, w: 180, h: 54 } },
    message: { x: 130, y: 865, w: 642, h: 250 },
  },
  {
    id: 3,
    label: 'Kugeln',
    ink: BROWN,
    panel: { x: 30, y: 945, w: 690, h: 315, fill: 'rgba(255,255,255,0.62)', radius: 26, pad: 26 },
  },
  {
    id: 4,
    label: 'Fenster',
    ink: BROWN,
    panel: { x: 493, y: 745, w: 387, h: 520, fill: null, radius: 0, pad: 28 },
  },
]

export const getDesign = (id) => DESIGNS.find((d) => d.id === Number(id)) || DESIGNS[0]

const LINE = 1.38
const MESSAGE_SIZES = [40, 36, 32, 29, 26, 24, 22, 20, 18]

// Greedy word wrap with an average Lora character width. Good enough to pick a size; the
// renderers do the real wrapping.
function lineCount(text, size, width) {
  const perLine = Math.max(1, Math.floor(width / (size * 0.5)))
  let lines = 0
  for (const para of text.split('\n')) {
    let cur = 0
    let n = 1
    for (const word of para.split(/\s+/).filter(Boolean)) {
      if (cur === 0) cur = word.length
      else if (cur + 1 + word.length <= perLine) cur += 1 + word.length
      else {
        n += 1
        cur = word.length
      }
      if (cur > perLine) {
        n += Math.floor((cur - 1) / perLine)
        cur = cur % perLine || perLine
      }
    }
    lines += n
  }
  return lines
}

function fitMessage(text, box) {
  for (const size of MESSAGE_SIZES) {
    if (lineCount(text, size, box.w) * size * LINE <= box.h) return size
  }
  return MESSAGE_SIZES[MESSAGE_SIZES.length - 1]
}

const fitName = (text, w, max) => Math.max(14, Math.min(max, Math.floor(w / (Math.max(text.length, 1) * 0.6))))

// Returns the text blocks to draw. Positions and sizes are in template pixels.
export function layoutCard(designId, { to, from, message }) {
  const d = getDesign(designId)
  const blocks = []
  const toName = (to || '').trim()
  const fromName = (from || '').trim()
  const text = (message || '').trim()

  if (d.plates) {
    const plate = (key, label, name) => {
      const box = d.plates[key]
      const line = name ? `${label} ${name}` : ''
      blocks.push({ ...box, text: line, size: fitName(line, box.w - 24, 26), font: 'outfit', color: d.ink, align: 'center' })
    }
    plate('to', 'Für', toName)
    plate('from', 'Von', fromName)
    blocks.push({ ...d.message, text, size: fitMessage(text, d.message), font: 'lora', color: d.ink, align: 'center' })
    return { design: d, blocks }
  }

  const p = d.panel
  const x = p.x + p.pad
  const w = p.w - p.pad * 2
  const head = 34
  const foot = 34
  const gap = 12
  const inner = p.h - p.pad * 2
  const msgBox = { x, y: p.y + p.pad + head + gap, w, h: inner - head - foot - gap * 2 }
  blocks.push({ x, y: p.y + p.pad, w, h: head, text: toName ? `Für ${toName}` : '', size: fitName(`Für ${toName}`, w, 30), font: 'outfit', color: d.ink, align: 'left' })
  blocks.push({ ...msgBox, text, size: fitMessage(text, msgBox), font: 'lora', color: d.ink, align: 'left' })
  blocks.push({ x, y: p.y + p.h - p.pad - foot, w, h: foot, text: fromName ? `Von ${fromName}` : '', size: fitName(`Von ${fromName}`, w, 30), font: 'outfit', color: d.ink, align: 'right' })
  return { design: d, blocks }
}
