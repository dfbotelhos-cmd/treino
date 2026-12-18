import { ACCENT_NAMES, type AccentName } from '../types/domain'

/** Highlight colors offered in Ajustes. Values live in index.css ([data-accent=…]). */
export const ACCENTS: { name: AccentName; label: string; swatch: string }[] = [
  { name: 'azul', label: 'Azul', swatch: '#38d0f5' },
  { name: 'lima', label: 'Lima', swatch: '#c3f53c' },
  { name: 'violeta', label: 'Violeta', swatch: '#a78bfa' },
  { name: 'ciano', label: 'Ciano', swatch: '#5eead4' },
  { name: 'laranja', label: 'Laranja', swatch: '#fdba74' },
]

/** The blue of the Vortex logo. People who picked another color keep it. */
export const DEFAULT_ACCENT: AccentName = 'azul'
const STORAGE_KEY = 'accent'

function isAccent(value: unknown): value is AccentName {
  return typeof value === 'string' && (ACCENT_NAMES as readonly string[]).includes(value)
}

/**
 * Sets the accent on <html>. Also kept in localStorage so the next start paints the right color
 * immediately, before IndexedDB answers (the source of truth stays in Settings).
 */
export function applyAccent(name: AccentName | undefined): void {
  const accent = isAccent(name) ? name : DEFAULT_ACCENT
  document.documentElement.dataset.accent = accent
  try {
    localStorage.setItem(STORAGE_KEY, accent)
  } catch {
    // private mode / storage full: the color just comes from Settings on the next start
  }
}

function readStored(): string | null {
  try {
    return localStorage.getItem(STORAGE_KEY)
  } catch {
    return null
  }
}

export function applyStoredAccent(): void {
  const stored = readStored()
  document.documentElement.dataset.accent = isAccent(stored) ? stored : DEFAULT_ACCENT
}
