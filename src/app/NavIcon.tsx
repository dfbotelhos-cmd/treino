export type NavIconName = 'today' | 'templates' | 'progress' | 'settings'

const PATHS: Record<NavIconName, string> = {
  // dumbbell
  today: 'M4 9v6M7 7v10M17 7v10M20 9v6M7 12h10',
  // list
  templates: 'M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01',
  // trending up
  progress: 'M3 17l6-6 4 4 8-8M15 7h6v6',
  // sliders
  settings: 'M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12M20 18h0M14 4v4M8 10v4M16 16v4',
}

export function NavIcon({ name }: { name: NavIconName }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      className="h-6 w-6"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={PATHS[name]} />
    </svg>
  )
}
