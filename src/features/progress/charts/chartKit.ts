import { useLayoutEffect, useRef, useState } from 'react'

/*
 * Chart colors (validated with the dataviz palette checker against the card surface #141924):
 * the series that tells the story uses the accent; the context series uses zinc-500,
 * which stays apart from all 4 accents for color-blind readers (ΔE ≥ 17) and has ≥ 3:1 contrast.
 * Read from the CSS variables so the chart follows the accent chosen in Ajustes.
 */
export interface ChartColors {
  accent: string
  context: string
  reference: string
  grid: string
  axis: string
  text: string
  surface: string
}

export function chartColors(): ChartColors {
  const css = typeof document === 'undefined' ? null : getComputedStyle(document.documentElement)
  const v = (name: string, fallback: string) => css?.getPropertyValue(name).trim() || fallback
  return {
    accent: v('--color-accent', '#c3f53c'),
    context: v('--color-zinc-500', '#6c778a'),
    reference: v('--color-zinc-400', '#8b96a9'),
    grid: v('--color-zinc-800', '#1d2330'),
    axis: v('--color-zinc-400', '#8b96a9'),
    text: v('--color-zinc-200', '#d1d8e2'),
    surface: v('--color-zinc-900', '#141924'),
  }
}

export const CHART_HEIGHT = 220
export const AXIS_TICK = { fontSize: 12 } as const

/** Width of the chart's container, following rotation and resizes (320 until measured). */
export function useElementWidth<T extends HTMLElement>() {
  const ref = useRef<T>(null)
  const [width, setWidth] = useState(320)
  useLayoutEffect(() => {
    const el = ref.current
    if (!el || typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(() => {
      if (el.clientWidth > 0) setWidth(el.clientWidth)
    })
    observer.observe(el)
    return () => observer.disconnect()
  }, [])
  return [ref, width] as const
}

/** Up to `count` evenly spaced values from a sorted list (always the first and the last). */
export function spreadTicks(values: readonly number[], count = 4): number[] {
  if (values.length <= count) return [...values]
  const step = (values.length - 1) / (count - 1)
  return Array.from({ length: count }, (_, i) => values[Math.round(i * step)] ?? 0)
}
