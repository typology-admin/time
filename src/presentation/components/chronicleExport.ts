import { fetchWikidataImageUrl, loadImageForCanvas } from '../../data/fetchWikidataMedia'
import type { ChronicleMoment } from '../../data/chronicleMoments'
import { formatYearPlain } from '../../state/formatYear'
import type { ChronicleIdea } from './chronicleIdea'

const EXPORT_ROW_LIMIT = 6
const ROW_GAP = 16
const MIN_ROW_HEIGHT = 128
const ROW_PAD = 20
const THUMB_SIZE = 112
const FOOTER_RESERVED = 132
const KIND_H = 20
const KIND_TITLE_GAP = 10
const TITLE_LINE_H = 32
const DESC_LINE_H = 24
const TITLE_DESC_GAP = 10
const FONT =
  "-apple-system, BlinkMacSystemFont, 'SF Pro Display', 'SF Pro Text', system-ui, sans-serif"

async function loadMomentImage(moment: ChronicleMoment): Promise<HTMLImageElement | null> {
  if (moment.thumbnailUrl) {
    try {
      return await loadImageForCanvas(moment.thumbnailUrl, 200)
    } catch {
      // fall through to Wikidata
    }
  }
  if (!moment.wikidata_id || moment.wikidata_id.startsWith('FT:')) return null
  const src = await fetchWikidataImageUrl(moment.wikidata_id, 200)
  if (!src) return null
  return loadImageForCanvas(src, 200)
}

function wrapText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const words = text.split(/\s+/).filter(Boolean)
  if (words.length === 0) return []
  const lines: string[] = []
  let current = ''
  for (const word of words) {
    const next = current ? `${current} ${word}` : word
    if (ctx.measureText(next).width > maxWidth && current) {
      lines.push(current)
      current = word
    } else {
      current = next
    }
  }
  if (current) lines.push(current)
  return lines
}

function truncateLines(
  ctx: CanvasRenderingContext2D,
  lines: string[],
  maxLines: number,
  maxWidth: number,
): string[] {
  if (lines.length <= maxLines) return lines
  const kept = lines.slice(0, maxLines)
  let last = kept[maxLines - 1]
  while (last.length > 1 && ctx.measureText(`${last}…`).width > maxWidth) {
    last = last.slice(0, -1)
  }
  kept[maxLines - 1] = `${last}…`
  return kept
}

export async function exportChronicleInstagramImage(
  idea: ChronicleIdea,
  cardKicker: string,
  kindLabels: Record<ChronicleMoment['kind'], string>,
  yearOnlyLabel: string,
  locale: string,
): Promise<void> {
  const width = 1080
  const height = 1350
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  if (!ctx) return

  const featured = idea.moments.slice(0, EXPORT_ROW_LIMIT)
  const images = await Promise.all(featured.map((moment) => loadMomentImage(moment)))
  const extraCount = idea.moments.length - featured.length

  const gradient = ctx.createLinearGradient(0, 0, width, height)
  gradient.addColorStop(0, '#fff7ed')
  gradient.addColorStop(1, '#fde8f0')
  ctx.fillStyle = gradient
  ctx.fillRect(0, 0, width, height)

  const marginX = 72
  const contentW = width - marginX * 2

  const drawWrapped = (
    text: string,
    x: number,
    y: number,
    maxWidth: number,
    lineHeight: number,
    maxLines: number,
    font: string,
    color: string,
  ) => {
    ctx.font = font
    ctx.fillStyle = color
    ctx.textBaseline = 'top'
    const lines = truncateLines(ctx, wrapText(ctx, text, maxWidth), maxLines, maxWidth)
    lines.forEach((line, index) => ctx.fillText(line, x, y + index * lineHeight))
    return lines.length * lineHeight
  }

  ctx.fillStyle = '#9a3412'
  ctx.font = `700 28px ${FONT}`
  ctx.letterSpacing = '2px'
  ctx.textBaseline = 'top'
  ctx.fillText(cardKicker.toUpperCase(), marginX, 80)
  ctx.letterSpacing = '0px'

  const headlineHeight = drawWrapped(
    idea.headline,
    marginX,
    128,
    contentW,
    56,
    3,
    `700 48px ${FONT}`,
    '#0f172a',
  )

  const formatMomentDate = (moment: ChronicleMoment): string => {
    if (moment.precision === 'day' && moment.month != null && moment.day != null) {
      try {
        return new Intl.DateTimeFormat(locale, {
          month: 'short',
          day: 'numeric',
          year: 'numeric',
        }).format(new Date(Math.round(moment.year), moment.month - 1, moment.day))
      } catch {
        return formatYearPlain(moment.year)
      }
    }
    return `${yearOnlyLabel} ${formatYearPlain(moment.year)}`
  }

  const rowsTop = 128 + headlineHeight + 36
  const rowsBottom = height - FOOTER_RESERVED - (extraCount > 0 ? 44 : 20)
  const rowsAvailable = Math.max(0, rowsBottom - rowsTop)
  const textXBase = marginX + ROW_PAD + THUMB_SIZE + 20
  const textW = contentW - (textXBase - marginX) - ROW_PAD

  const kindFont = `700 15px ${FONT}`
  const titleFont = `700 26px ${FONT}`
  const descFont = `500 19px ${FONT}`

  const measureTextBlockHeight = (moment: ChronicleMoment): number => {
    ctx.font = titleFont
    const titleLines = Math.min(3, wrapText(ctx, moment.title, textW).length)
    const desc =
      moment.description && moment.description !== moment.title
        ? moment.description
        : formatMomentDate(moment)
    ctx.font = descFont
    const descLines = Math.min(3, wrapText(ctx, desc, textW).length)
    return (
      KIND_H +
      KIND_TITLE_GAP +
      titleLines * TITLE_LINE_H +
      TITLE_DESC_GAP +
      descLines * DESC_LINE_H
    )
  }

  let rowHeights = featured.map((moment) =>
    Math.max(MIN_ROW_HEIGHT, ROW_PAD * 2 + Math.max(THUMB_SIZE, measureTextBlockHeight(moment))),
  )
  const naturalTotal =
    rowHeights.reduce((sum, h) => sum + h, 0) + Math.max(0, featured.length - 1) * ROW_GAP

  if (naturalTotal > rowsAvailable && featured.length > 0) {
    const gapTotal = Math.max(0, featured.length - 1) * ROW_GAP
    const budget = rowsAvailable - gapTotal
    const naturalSum = rowHeights.reduce((sum, h) => sum + h, 0)
    const scale = budget / naturalSum
    rowHeights = rowHeights.map((h) => Math.max(MIN_ROW_HEIGHT, Math.floor(h * scale)))
  }

  let rowY = rowsTop
  featured.forEach((moment, index) => {
    const rowHeight = rowHeights[index] ?? MIN_ROW_HEIGHT
    const y = rowY
    rowY += rowHeight + ROW_GAP
    const image = images[index]
    const thumbX = marginX + ROW_PAD
    const thumbY = y + ROW_PAD
    const textX = textXBase

    ctx.fillStyle = 'rgba(255, 255, 255, 0.72)'
    ctx.beginPath()
    ctx.roundRect(marginX, y, contentW, rowHeight, 16)
    ctx.fill()
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.08)'
    ctx.lineWidth = 2
    ctx.stroke()

    ctx.save()
    ctx.beginPath()
    ctx.roundRect(thumbX, thumbY, THUMB_SIZE, THUMB_SIZE, 12)
    ctx.clip()
    if (image) {
      const scale = Math.max(THUMB_SIZE / image.width, THUMB_SIZE / image.height)
      const drawW = image.width * scale
      const drawH = image.height * scale
      ctx.drawImage(
        image,
        thumbX + (THUMB_SIZE - drawW) / 2,
        thumbY + (THUMB_SIZE - drawH) / 2,
        drawW,
        drawH,
      )
    } else {
      const g = ctx.createLinearGradient(thumbX, thumbY, thumbX + THUMB_SIZE, thumbY + THUMB_SIZE)
      g.addColorStop(0, 'rgba(234,88,12,0.18)')
      g.addColorStop(1, 'rgba(190,24,93,0.14)')
      ctx.fillStyle = g
      ctx.fillRect(thumbX, thumbY, THUMB_SIZE, THUMB_SIZE)
      ctx.fillStyle = '#94a3b8'
      ctx.font = `700 ${Math.round(THUMB_SIZE * 0.32)}px ${FONT}`
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillText(moment.title.charAt(0).toUpperCase(), thumbX + THUMB_SIZE / 2, thumbY + THUMB_SIZE / 2)
      ctx.textAlign = 'left'
      ctx.textBaseline = 'alphabetic'
    }
    ctx.restore()

    ctx.strokeStyle = 'rgba(15, 23, 42, 0.08)'
    ctx.lineWidth = 1
    ctx.beginPath()
    ctx.roundRect(thumbX, thumbY, THUMB_SIZE, THUMB_SIZE, 12)
    ctx.stroke()

    const textTop = y + ROW_PAD
    const textBottom = y + rowHeight - ROW_PAD

    ctx.textBaseline = 'top'
    let textCursorY = textTop

    ctx.font = kindFont
    ctx.fillStyle = '#9a3412'
    ctx.fillText(kindLabels[moment.kind].toUpperCase(), textX, textCursorY)
    textCursorY += KIND_H + KIND_TITLE_GAP

    ctx.font = titleFont
    const titleLines = wrapText(ctx, moment.title, textW)
    const maxTitleLines = Math.max(
      1,
      Math.min(3, Math.floor((textBottom - textCursorY - TITLE_DESC_GAP - DESC_LINE_H * 2) / TITLE_LINE_H)),
    )
    const drawnTitleLines = truncateLines(ctx, titleLines, maxTitleLines, textW)
    ctx.fillStyle = '#0f172a'
    drawnTitleLines.forEach((line, lineIndex) => {
      ctx.fillText(line, textX, textCursorY + lineIndex * TITLE_LINE_H)
    })
    textCursorY += drawnTitleLines.length * TITLE_LINE_H + TITLE_DESC_GAP

    const desc =
      moment.description && moment.description !== moment.title
        ? moment.description
        : formatMomentDate(moment)
    const maxDescLines = Math.max(1, Math.floor((textBottom - textCursorY) / DESC_LINE_H))
    ctx.font = descFont
    const descLines = truncateLines(ctx, wrapText(ctx, desc, textW), maxDescLines, textW)
    ctx.fillStyle = '#64748b'
    descLines.forEach((line, lineIndex) => {
      ctx.fillText(line, textX, textCursorY + lineIndex * DESC_LINE_H)
    })
  })

  ctx.textBaseline = 'alphabetic'

  if (extraCount > 0) {
    const extraY = rowY + 8
    ctx.fillStyle = '#64748b'
    ctx.font = `500 22px ${FONT}`
    ctx.fillText(`+ ${extraCount} more on this day`, marginX, extraY)
  }

  ctx.fillStyle = '#64748b'
  ctx.font = `500 24px ${FONT}`
  ctx.fillText(
    `${formatYearPlain(idea.viewport.timeMin)}–${formatYearPlain(idea.viewport.timeMax)}`,
    marginX,
    height - 96,
  )

  ctx.fillStyle = '#0f172a'
  ctx.font = `700 24px ${FONT}`
  ctx.fillText('time.typology.network', marginX, height - 48)

  await new Promise<void>((resolve) => {
    canvas.toBlob((blob) => {
      if (!blob) {
        resolve()
        return
      }
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = `time-chronicle-${idea.yearsAgo}y-${idea.calendarYear}.png`
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
      URL.revokeObjectURL(url)
      resolve()
    }, 'image/png')
  })
}
