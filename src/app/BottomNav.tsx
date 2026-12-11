import { NavLink } from 'react-router'
import { NavIcon, type NavIconName } from './NavIcon'

const ITEMS: { to: string; label: string; icon: NavIconName }[] = [
  { to: '/', label: 'Hoje', icon: 'today' },
  { to: '/fichas', label: 'Fichas', icon: 'templates' },
  { to: '/progresso', label: 'Progresso', icon: 'progress' },
  { to: '/dieta', label: 'Dieta', icon: 'diet' },
  { to: '/ajustes', label: 'Ajustes', icon: 'settings' },
]

export function BottomNav() {
  return (
    <nav
      aria-label="Navegação principal"
      className="fixed inset-x-0 bottom-0 z-10 border-t border-zinc-800 bg-zinc-950/95 pb-[env(safe-area-inset-bottom)] backdrop-blur"
    >
      <ul className="mx-auto grid max-w-xl grid-cols-5">
        {ITEMS.map((item) => (
          <li key={item.to}>
            <NavLink
              to={item.to}
              end={item.to === '/'}
              className={({ isActive }) =>
                `flex min-h-16 flex-col items-center justify-center gap-1 text-xs font-medium ${
                  isActive ? 'text-accent' : 'text-zinc-400'
                }`
              }
            >
              <NavIcon name={item.icon} />
              {item.label}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  )
}
