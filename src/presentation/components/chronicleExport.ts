import { fetchWikidataImageUrl, loadImageForCanvas } from '../../data/fetchWikidataMedia'
import type { ChronicleMoment } from '../../data/chronicleMoments'
import { formatYearPlain } from '../../state/formatYear'
import type { ChronicleIdea } from './chronicleIdea'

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

  const featured = idea.moments.slice(0, 4)
  const images = await Promise.all(
    featured.map(async (moment) => {
      if (!moment.wikidata_id || moment.wikidata_id.startsWith('FT:')) return null
      const src = await fetchWikidataImageUrl(moment.wikidata_id, 480)
      if (!src) return null
      return loadImageForCanvas(src, 480)
    }),
  )

  const gradient = ctx.createLinearGradient(0, 0, width, height)
  gradient.addColorStop(0, '#fff7ed')
  gradient.addColorStop(1, '#fde8f0')
  ctx.fillStyle = gradient
  ctx.fillRect(0, 0, width, height)

  ctx.fillStyle = '#9a3412'
  ctx.font = '700 30px Inter, Arial, sans-serif'
  ctx.letterSpacing = '2px'
  ctx.fillText(cardKicker.toUpperCase(), 72, 92)

  const drawWrapped = (
    text: string,
    x: number,
    y: number,
    maxWidth: number,
    lineHeight: number,
    maxLines: number,
    font: string,
  ) => {
    ctx.font = font
    const words = text.split(/\s+/)
    const lines: string[] = []
    let current = ''
    for (const word of words) {
      const next = current ? `${current} ${word}` : word
      if (ctx.measureText(next).width > maxWidth && current) {
        lines.push(current)
        current = word
        if (lines.length === maxLines - 1) break
      } else {
        current = next
      }
    }
    if (current && lines.length < maxLines) lines.push(current)
    lines.forEach((line, index) => ctx.fillText(line, x, y + index * lineHeight))
  }

  ctx.fillStyle = '#0f172a'
  drawWrapped(idea.headline, 72, 150, width - 144, 54, 3, '700 52px Inter, Arial, sans-serif')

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

  const gridTop = 360
  const cellW = 468
  const cellH = 280
  const gap = 24
  const positions = [
    [72, gridTop],
    [72 + cellW + gap, gridTop],
    [72, gridTop + cellH + gap],
    [72 + cellW + gap, gridTop + cellH + gap],
  ]

  featured.forEach((moment, index) => {
    const [x, y] = positions[index] ?? [72, gridTop]
    const image = images[index]
    ctx.save()
    ctx.beginPath()
    ctx.roundRect(x, y, cellW, cellH, 24)
    ctx.clip()
    if (image) {
      const scale = Math.max(cellW / image.width, cellH / image.height)
      const drawW = image.width * scale
      const drawH = image.height * scale
      ctx.drawImage(image, x + (cellW - drawW) / 2, y + (cellH - drawH) / 2, drawW, drawH)
    } else {
      const g = ctx.createLinearGradient(x, y, x + cellW, y + cellH)
      g.addColorStop(0, 'rgba(234,88,12,0.18)')
      g.addColorStop(1, 'rgba(190,24,93,0.14)')
      ctx.fillStyle = g
      ctx.fillRect(x, y, cellW, cellH)
    }
    ctx.restore()
    ctx.strokeStyle = 'rgba(15,23,42,0.08)'
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.roundRect(x, y, cellW, cellH, 24)
    ctx.stroke()

    ctx.fillStyle = '#9a3412'
    ctx.font = '700 18px Inter, Arial, sans-serif'
    ctx.fillText(kindLabels[moment.kind].toUpperCase(), x + 16, y + cellH - 96)

    ctx.fillStyle = '#0f172a'
    drawWrapped(moment.title, x + 16, y + cellH - 72, cellW - 32, 28, 2, '700 24px Inter, Arial, sans-serif')
    ctx.fillStyle = '#64748b'
    ctx.font = '500 20px Inter, Arial, sans-serif'
    ctx.fillText(formatMomentDate(moment), x + 16, y + cellH - 20)
  })

  const listTop = featured.length > 0 ? 1040 : 420
  ctx.fillStyle = '#334155'
  ctx.font = '500 24px Inter, Arial, sans-serif'
  idea.moments.slice(0, 8).forEach((moment, index) => {
    const y = listTop + index * 38
    const line = `• ${kindLabels[moment.kind]}: ${moment.title} (${formatMomentDate(moment)})`
    drawWrapped(line, 72, y, width - 144, 30, 1, '500 24px Inter, Arial, sans-serif')
  })

  ctx.fillStyle = '#64748b'
  ctx.font = '500 24px Inter, Arial, sans-serif'
  ctx.fillText(
    `${formatYearPlain(idea.viewport.timeMin)}–${formatYearPlain(idea.viewport.timeMax)}`,
    72,
    height - 96,
  )

  ctx.fillStyle = '#0f172a'
  ctx.font = '700 24px Inter, Arial, sans-serif'
  ctx.fillText('time.typology.network', 72, height - 48)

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
