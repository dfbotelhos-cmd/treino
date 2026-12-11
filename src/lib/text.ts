/** Lowercase, no accents: "Elevação" → "elevacao". */
export function normalizeText(s: string): string {
  return s.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase().trim()
}

/** Every word of the query appears in the text (accent/case-insensitive). */
export function matchesSearch(text: string, query: string): boolean {
  const haystack = normalizeText(text)
  return normalizeText(query)
    .split(/\s+/)
    .filter(Boolean)
    .every((word) => haystack.includes(word))
}
