import { useState } from 'react'
import { Navigate, Outlet, useParams } from 'react-router-dom'
import { ModuleSidebar } from '@/components/ModuleSidebar'
import { TopBar } from '@/components/TopBar'
import { findModule } from '@/data/modules'

/** Mise en page d'un module : menu sombre à gauche, barre du haut, contenu. */
export function ModuleLayout() {
  const { moduleId = '' } = useParams()
  const module = findModule(moduleId)
  const [menuOpen, setMenuOpen] = useState(false)
  if (!module) return <Navigate to="/" replace />

  return (
    <div className="flex min-h-screen">
      <ModuleSidebar module={module} open={menuOpen} onClose={() => setMenuOpen(false)} />
      <div className="flex min-w-0 flex-1 flex-col">
        <TopBar variant="module" notifications={12} onMenu={() => setMenuOpen(true)} />
        <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8">
          <Outlet context={module} />
        </main>
      </div>
    </div>
  )
}
