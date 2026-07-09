export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value))
}

export interface Rgb {
  r: number
  g: number
  b: number
}

export interface Hsv {
  h: number
  s: number
  v: number
}

export function hexToRgb(hex: string): Rgb | null {
  const match = hex.trim().match(/^#?([0-9a-f]{6})$/i)
  if (!match) return null
  const raw = match[1]
  return {
    r: Number.parseInt(raw.slice(0, 2), 16),
    g: Number.parseInt(raw.slice(2, 4), 16),
    b: Number.parseInt(raw.slice(4, 6), 16),
  }
}

export function rgbToHex({ r, g, b }: Rgb): string {
  const channel = (n: number) =>
    clamp(Math.round(n), 0, 255)
      .toString(16)
      .padStart(2, '0')
  return `#${channel(r)}${channel(g)}${channel(b)}`
}

export function rgbToHsv({ r, g, b }: Rgb): Hsv {
  const rn = r / 255
  const gn = g / 255
  const bn = b / 255
  const max = Math.max(rn, gn, bn)
  const min = Math.min(rn, gn, bn)
  const delta = max - min
  if (delta < 1e-6) return { h: 0, s: 0, v: max * 100 }
  let h = 0
  if (max === rn) h = ((gn - bn) / delta) % 6
  else if (max === gn) h = (bn - rn) / delta + 2
  else h = (rn - gn) / delta + 4
  h = h * 60
  if (h < 0) h += 360
  return { h, s: (delta / max) * 100, v: max * 100 }
}

export function hsvToRgb({ h, s, v }: Hsv): Rgb {
  const sat = clamp(s, 0, 100) / 100
  const val = clamp(v, 0, 100) / 100
  const chroma = val * sat
  const huePrime = (((h % 360) + 360) % 360) / 60
  const x = chroma * (1 - Math.abs((huePrime % 2) - 1))
  const m = val - chroma
  let r1 = 0
  let g1 = 0
  let b1 = 0
  if (huePrime < 1) [r1, g1, b1] = [chroma, x, 0]
  else if (huePrime < 2) [r1, g1, b1] = [x, chroma, 0]
  else if (huePrime < 3) [r1, g1, b1] = [0, chroma, x]
  else if (huePrime < 4) [r1, g1, b1] = [0, x, chroma]
  else if (huePrime < 5) [r1, g1, b1] = [x, 0, chroma]
  else [r1, g1, b1] = [chroma, 0, x]
  return {
    r: Math.round((r1 + m) * 255),
    g: Math.round((g1 + m) * 255),
    b: Math.round((b1 + m) * 255),
  }
}

export function hexToHsv(hex: string): Hsv | null {
  const rgb = hexToRgb(hex)
  return rgb ? rgbToHsv(rgb) : null
}

export function hsvToHex(hsv: Hsv): string {
  return rgbToHex(hsvToRgb(hsv))
}

/** Convert HSL to #rrggbb for native color inputs. */
export function hslToHex(h: number, s: number, l: number): string {
  const hue = ((h % 360) + 360) % 360
  const sat = s / 100
  const light = l / 100
  const chroma = sat * Math.min(light, 1 - light)
  const component = (n: number) => {
    const k = (n + hue / 30) % 12
    const channel = light - chroma * Math.max(-1, Math.min(k - 3, 9 - k, 1))
    return Math.round(255 * channel)
      .toString(16)
      .padStart(2, '0')
  }
  return `#${component(0)}${component(8)}${component(4)}`
}

export function hexToHue(hex: string): number | null {
  const match = hex.trim().match(/^#?([0-9a-f]{6})$/i)
  if (!match) return null
  const raw = match[1]
  const r = Number.parseInt(raw.slice(0, 2), 16) / 255
  const g = Number.parseInt(raw.slice(2, 4), 16) / 255
  const b = Number.parseInt(raw.slice(4, 6), 16) / 255
  const max = Math.max(r, g, b)
  const min = Math.min(r, g, b)
  const delta = max - min
  if (delta < 1e-6) return 0
  let hue = 0
  if (max === r) hue = ((g - b) / delta) % 6
  else if (max === g) hue = (b - r) / delta + 2
  else hue = (r - g) / delta + 4
  return Math.round(hue * 60 < 0 ? hue * 60 + 360 : hue * 60)
}
