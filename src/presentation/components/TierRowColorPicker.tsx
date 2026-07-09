import { useCallback, useEffect, useRef, useState } from 'react'
import {
  clamp,
  hexToHsv,
  hexToRgb,
  hsvToHex,
  rgbToHex,
  rgbToHsv,
  type Hsv,
  type Rgb,
} from './tierColorUtils'

export interface TierRowColorPickerProps {
  value: string
  onChange: (hex: string) => void
}

type DragTarget = 'sv' | 'hue' | null

function normalizeHex(hex: string): string {
  const match = hex.trim().match(/^#?([0-9a-f]{6})$/i)
  return match ? `#${match[1].toLowerCase()}` : '#808080'
}

export function TierRowColorPicker({ value, onChange }: TierRowColorPickerProps) {
  const svRef = useRef<HTMLDivElement>(null)
  const hueRef = useRef<HTMLDivElement>(null)
  const dragRef = useRef<DragTarget>(null)
  const [hsv, setHsv] = useState<Hsv>(() => hexToHsv(normalizeHex(value)) ?? { h: 0, s: 100, v: 100 })
  const [rgb, setRgb] = useState<Rgb>(() => hexToRgb(normalizeHex(value)) ?? { r: 128, g: 128, b: 128 })

  const applyHsv = useCallback(
    (next: Hsv) => {
      const hex = hsvToHex(next)
      setHsv(next)
      setRgb(hexToRgb(hex) ?? { r: 0, g: 0, b: 0 })
      onChange(hex)
    },
    [onChange],
  )

  useEffect(() => {
    const next = hexToHsv(normalizeHex(value))
    if (!next) return
    setHsv(next)
    setRgb(hexToRgb(normalizeHex(value)) ?? { r: 0, g: 0, b: 0 })
  }, [value])

  const updateFromSv = useCallback(
    (clientX: number, clientY: number) => {
      const el = svRef.current
      if (!el) return
      const rect = el.getBoundingClientRect()
      const x = clamp((clientX - rect.left) / rect.width, 0, 1)
      const y = clamp((clientY - rect.top) / rect.height, 0, 1)
      applyHsv({ h: hsv.h, s: x * 100, v: (1 - y) * 100 })
    },
    [applyHsv, hsv.h],
  )

  const updateFromHue = useCallback(
    (clientX: number) => {
      const el = hueRef.current
      if (!el) return
      const rect = el.getBoundingClientRect()
      const x = clamp((clientX - rect.left) / rect.width, 0, 1)
      applyHsv({ ...hsv, h: x * 360 })
    },
    [applyHsv, hsv],
  )

  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      if (dragRef.current === 'sv') updateFromSv(e.clientX, e.clientY)
      if (dragRef.current === 'hue') updateFromHue(e.clientX)
    }
    const onUp = () => {
      dragRef.current = null
    }
    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', onUp)
    return () => {
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onUp)
    }
  }, [updateFromHue, updateFromSv])

  const applyRgb = (next: Rgb) => {
    const hex = rgbToHex(next)
    setRgb(next)
    setHsv(rgbToHsv(next))
    onChange(hex)
  }

  const onRgbChange = (channel: keyof Rgb, raw: string) => {
    const parsed = Number.parseInt(raw, 10)
    if (Number.isNaN(parsed)) return
    applyRgb({ ...rgb, [channel]: clamp(parsed, 0, 255) })
  }

  const onEyedropper = async () => {
    if (!('EyeDropper' in window)) return
    try {
      const eyeDropper = new (window as Window & { EyeDropper: new () => { open: () => Promise<{ sRGBHex: string }> } }).EyeDropper()
      const result = await eyeDropper.open()
      const hex = normalizeHex(result.sRGBHex)
      const next = hexToHsv(hex)
      if (next) applyHsv(next)
    } catch {
      // User cancelled eyedropper.
    }
  }

  const hex = hsvToHex(hsv)
  const svX = `${hsv.s}%`
  const svY = `${100 - hsv.v}%`
  const hueX = `${(hsv.h / 360) * 100}%`

  return (
    <div className="tier-row-color-picker">
      <div
        ref={svRef}
        className="tier-row-color-picker-sv"
        style={{ backgroundColor: `hsl(${hsv.h} 100% 50%)` }}
        onPointerDown={(e) => {
          dragRef.current = 'sv'
          e.currentTarget.setPointerCapture(e.pointerId)
          updateFromSv(e.clientX, e.clientY)
        }}
        role="slider"
        aria-label="Saturation and brightness"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(hsv.s)}
      >
        <div className="tier-row-color-picker-sv-white" />
        <div className="tier-row-color-picker-sv-black" />
        <span
          className="tier-row-color-picker-sv-thumb"
          style={{ left: svX, top: svY }}
          aria-hidden
        />
      </div>

      <div className="tier-row-color-picker-controls">
        <button
          type="button"
          className="tier-row-color-picker-eyedropper"
          onClick={() => void onEyedropper()}
          aria-label="Pick color from screen"
          title="Eyedropper"
        >
          <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden>
            <path
              fill="currentColor"
              d="M11.2 1.2a1.6 1.6 0 0 1 2.3 2.3L5.7 11.3l-2.6.9.9-2.6L11.2 1.2zm1.6-1.6a3.2 3.2 0 0 0-4.5 0L1.8 7.1a1 1 0 0 0-.26.45l-1.2 3.6a1 1 0 0 0 1.26 1.26l3.6-1.2a1 1 0 0 0 .45-.26L15.4 4.9a3.2 3.2 0 0 0 0-4.5z"
            />
          </svg>
        </button>
        <span className="tier-row-color-picker-swatch" style={{ backgroundColor: hex }} aria-hidden />
        <div
          ref={hueRef}
          className="tier-row-color-picker-hue"
          onPointerDown={(e) => {
            dragRef.current = 'hue'
            e.currentTarget.setPointerCapture(e.pointerId)
            updateFromHue(e.clientX)
          }}
          role="slider"
          aria-label="Hue"
          aria-valuemin={0}
          aria-valuemax={360}
          aria-valuenow={Math.round(hsv.h)}
        >
          <span className="tier-row-color-picker-hue-thumb" style={{ left: hueX }} aria-hidden />
        </div>
      </div>

      <div className="tier-row-color-picker-rgb">
        {(['r', 'g', 'b'] as const).map((channel) => (
          <label key={channel} className="tier-row-color-picker-rgb-field">
            <span className="tier-row-color-picker-rgb-label">{channel.toUpperCase()}</span>
            <input
              type="number"
              min={0}
              max={255}
              value={rgb[channel]}
              onChange={(e) => onRgbChange(channel, e.target.value)}
              aria-label={channel.toUpperCase()}
            />
          </label>
        ))}
      </div>
    </div>
  )
}
