import { Suspense, useEffect, useState } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import { X } from 'lucide-react'
import { TopBar } from './TopBar'
import { SidebarNav } from './Sidebar'
import { SearchPalette } from './SearchPalette'
import { Logo } from './Logo'
import { IconButton } from '../ui/Button'
import { useDbStatus } from '../../hooks/useDb'
import { PageSpinner } from '../ui/PageSpinner'

export function AppLayout() {
  const [drawer, setDrawer] = useState(false)
  const [searchOpen, setSearchOpen] = useState(false)
  const location = useLocation()
  const db = useDbStatus()

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setSearchOpen(true)
      }
      if (e.key === '/' && !(e.target instanceof HTMLElement && (e.target.closest('input, textarea, [contenteditable=true]')))) {
        e.preventDefault()
        setSearchOpen(true)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  // Close the mobile drawer and scroll to top (or to a hash) on navigation.
  useEffect(() => {
    setDrawer(false)
    if (location.hash) {
      const id = decodeURIComponent(location.hash.slice(1))
      setTimeout(() => document.getElementById(id)?.scrollIntoView({ block: 'start' }), 60)
    } else {
      window.scrollTo({ top: 0 })
    }
  }, [location.pathname, location.hash])

  return (
    <div className="min-h-dvh bg-canvas">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-50 focus:rounded-md focus:bg-accent focus:px-3 focus:py-2 focus:text-on-accent">
        Skip to content
      </a>
      <TopBar onMenu={() => setDrawer(true)} onSearch={() => setSearchOpen(true)} />

      <div className="flex">
        <aside className="sticky top-14 hidden h-[calc(100dvh-3.5rem)] w-[244px] shrink-0 overflow-y-auto border-r border-line bg-surface/40 lg:block" aria-label="Sidebar">
          <SidebarNav />
        </aside>

        {drawer && (
          <div className="fixed inset-0 z-40 lg:hidden" role="dialog" aria-modal="true" aria-label="Navigation">
            <div className="absolute inset-0 bg-black/55" onClick={() => setDrawer(false)} />
            <div className="absolute inset-y-0 left-0 flex w-[280px] flex-col border-r border-line bg-surface shadow-2xl animate-fade-in">
              <div className="flex h-14 items-center justify-between border-b border-line px-4">
                <Logo />
                <IconButton label="Close navigation" onClick={() => setDrawer(false)}>
                  <X size={18} />
                </IconButton>
              </div>
              <div className="min-h-0 flex-1 overflow-y-auto">
                <SidebarNav onNavigate={() => setDrawer(false)} />
              </div>
            </div>
          </div>
        )}

        <main id="main" className="min-w-0 flex-1" tabIndex={-1}>
          {db.state === 'error' && (
            <div className="border-b border-danger/30 bg-danger-soft px-5 py-2.5 text-[13px] text-danger" role="alert">
              The SQL engine could not start: {db.error}. Try reloading the page.
            </div>
          )}
          <Suspense fallback={<PageSpinner />}>
            <Outlet />
          </Suspense>
        </main>
      </div>
      <SearchPalette open={searchOpen} onClose={() => setSearchOpen(false)} />
    </div>
  )
}
