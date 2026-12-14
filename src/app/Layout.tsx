import { Outlet } from 'react-router'
import { TourOverlay } from '../features/tour/TourOverlay'
import { BottomNav } from './BottomNav'
import { UpdateBanner } from './UpdateBanner'

export function Layout() {
  return (
    <div className="mx-auto flex min-h-full max-w-xl flex-col">
      <UpdateBanner />
      <main className="flex-1 px-4 pt-[max(1rem,env(safe-area-inset-top))] pb-28">
        <Outlet />
      </main>
      <BottomNav />
      <TourOverlay />
    </div>
  )
}
