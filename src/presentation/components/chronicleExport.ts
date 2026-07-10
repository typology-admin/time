import { fetchWikidataImageUrl, loadImageForCanvas } from '../../data/fetchWikidataMedia'
import type { ChronicleMoment } from '../../data/chronicleMoments'
import { formatYearPlain } from '../../state/formatYear'
import type { ChronicleIdea } from './chronicleIdea'

const EXPORT_ROW_LIMIT = 6
const ROW_GAP = 12
const MIN_ROW_HEIGHT = 104
const FOOTER_RESERVED = 120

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
    const lines = truncateLines(ctx, wrapText(ctx, text, maxWidth), maxLines, maxWidth)
    lines.forEach((line, index) => ctx.fillText(line, x, y + index * lineHeight))
    return lines.length * lineHeight
  }

  ctx.fillStyle = '#9a3412'
  ctx.font = '700 30px Inter, Arial, sans-serif'
  ctx.letterSpacing = '2px'
  ctx.fillText(cardKicker.toUpperCase(), marginX, 92)

  drawWrapped(
    idea.headline,
    marginX,
    150,
    contentW,
    54,
    3,
    '700 52px Inter, Arial, sans-serif',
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

  const rowsTop = 320
  const rowsBottom = height - FOOTER_RESERVED - (extraCount > 0 ? 40 : 16)
  const rowsAvailable = Math.max(0, rowsBottom - rowsTop)
  const rowCount = Math.max(featured.length, 1)
  const rowHeight = Math.max(
    MIN_ROW_HEIGHT,
    Math.floor((rowsAvailable - (rowCount - 1) * ROW_GAP) / rowCount),
  )

  featured.forEach((moment, index) => {
    const y = rowsTop + index * (rowHeight + ROW_GAP)
    const image = images[index]
    const pad = 16
    const thumbSize = Math.min(Math.max(72, rowHeight - pad * 2), 140)
    const thumbX = marginX + pad
    const thumbY = y + (rowHeight - thumbSize) / 2
    const textX = thumbX + thumbSize + 16
    const textW = contentW - (textX - marginX) - pad

    ctx.fillStyle = 'rgba(255, 255, 255, 0.72)'
    ctx.beginPath()
    ctx.roundRect(marginX, y, contentW, rowHeight, 16)
    ctx.fill()
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.08)'
    ctx.lineWidth = 2
    ctx.stroke()

    ctx.save()
    ctx.beginPath()
    ctx.roundRect(thumbX, thumbY, thumbSize, thumbSize, 12)
    ctx.clip()
    if (image) {
      const scale = Math.max(thumbSize / image.width, thumbSize / image.height)
      const drawW = image.width * scale
      const drawH = image.height * scale
      ctx.drawImage(
        image,
        thumbX + (thumbSize - drawW) / 2,
        thumbY + (thumbSize - drawH) / 2,
        drawW,
        drawH,
      )
    } else {
      const g = ctx.createLinearGradient(thumbX, thumbY, thumbX + thumbSize, thumbY + thumbSize)
      g.addColorStop(0, 'rgba(234,88,12,0.18)')
      g.addColorStop(1, 'rgba(190,24,93,0.14)')
      ctx.fillStyle = g
      ctx.fillRect(thumbX, thumbY, thumbSize, thumbSize)
      ctx.fillStyle = '#94a3b8'
      ctx.font = `700 ${Math.round(thumbSize * 0.32)}px Inter, Arial, sans-serif`
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillText(moment.title.charAt(0).toUpperCase(), thumbX + thumbSize / 2, thumbY + thumbSize / 2)
      ctx.textAlign = 'left'
      ctx.textBaseline = 'alphabetic'
    }
    ctx.restore()

    ctx.strokeStyle = 'rgba(15, 23, 42, 0.08)'
    ctx.lineWidth = 1
    ctx.beginPath()
    ctx.roundRect(thumbX, thumbY, thumbSize, thumbSize, 12)
    ctx.stroke()

    const kindLineH = 18
    const titleLineH = 28
    const descLineH = 22
    const kindFont = '700 16px Inter, Arial, sans-serif'
    const titleFont = '700 26px Inter, Arial, sans-serif'
    const descFont = '500 20px Inter, Arial, sans-serif'

    const textTop = y + pad + 14
    const textBottom = y + rowHeight - pad

    ctx.font = kindFont
    ctx.fillStyle = '#9a3412'
    ctx.fillText(kindLabels[moment.kind].toUpperCase(), textX, textTop)

    const titleStartY = textTop + kindLineH + 4
    ctx.font = titleFont
    const titleLines = wrapText(ctx, moment.title, textW)
    const maxTitleLines = Math.max(1, Math.min(3, Math.floor((textBottom - titleStartY - descLineH * 2) / titleLineH)))
    const drawnTitleLines = truncateLines(ctx, titleLines, maxTitleLines, textW)
    ctx.fillStyle = '#0f172a'
    drawnTitleLines.forEach((line, lineIndex) => {
      ctx.fillText(line, textX, titleStartY + lineIndex * titleLineH)
    })

    const desc =
      moment.description && moment.description !== moment.title
        ? moment.description
        : formatMomentDate(moment)
    const descStartY = titleStartY + drawnTitleLines.length * titleLineH + 8
    const maxDescLines = Math.max(1, Math.floor((textBottom - descStartY) / descLineH))
    ctx.font = descFont
    const descLines = truncateLines(ctx, wrapText(ctx, desc, textW), maxDescLines, textW)
    ctx.fillStyle = '#64748b'
    descLines.forEach((line, lineIndex) => {
      ctx.fillText(line, textX, descStartY + lineIndex * descLineH)
    })
  })

  if (extraCount > 0) {
    const extraY = rowsTop + featured.length * (rowHeight + ROW_GAP) + 8
    ctx.fillStyle = '#64748b'
    ctx.font = '500 22px Inter, Arial, sans-serif'
    ctx.fillText(`+ ${extraCount} more on this day`, marginX, extraY)
  }

  ctx.fillStyle = '#64748b'
  ctx.font = '500 24px Inter, Arial, sans-serif'
  ctx.fillText(
    `${formatYearPlain(idea.viewport.timeMin)}–${formatYearPlain(idea.viewport.timeMax)}`,
    marginX,
    height - 96,
  )

  ctx.fillStyle = '#0f172a'
  ctx.font = '700 24px Inter, Arial, sans-serif'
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
