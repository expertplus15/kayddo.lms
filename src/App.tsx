import { lazy, Suspense } from 'react'
import { Navigate, Route, Routes, useOutletContext, useParams } from 'react-router-dom'
import { RequireAuth } from '@/auth/RequireAuth'
import { ImpersonationBanner } from '@/components/ImpersonationBanner'
import type { ModuleDef } from '@/data/modules'
import { ModuleLayout } from '@/layouts/ModuleLayout'
import { ComingSoon } from '@/pages/ComingSoon'
import { GenericDashboard, GenericSubPage } from '@/pages/GenericModule'
import { HomePage } from '@/pages/HomePage'
import { InvitationPage } from '@/pages/InvitationPage'
import { LoginPage } from '@/pages/LoginPage'
import { ModuleDashboard } from '@/pages/ModuleDashboard'
import { NotFound } from '@/pages/NotFound'
import { StudentPage } from '@/pages/StudentPage'
import { useTenant } from '@/tenant/TenantProvider'
import { CoursesPage } from '@/pages/programs/CoursesPage'
import { DraftsPage } from '@/pages/programs/DraftsPage'
import { LessonsPage } from '@/pages/programs/LessonsPage'
import { ProgramsPage } from '@/pages/programs/ProgramsPage'
import { SchedulePage } from '@/pages/programs/SchedulePage'

// Console du super admin : chargée à part, seulement quand on l'ouvre
const ConsoleLayout = lazy(() => import('@/console/ConsoleLayout').then(m => ({ default: m.ConsoleLayout })))
const ConsoleDashboard = lazy(() => import('@/console/ConsoleDashboard').then(m => ({ default: m.ConsoleDashboard })))
const ClientsPage = lazy(() => import('@/console/ClientsPage').then(m => ({ default: m.ClientsPage })))
const ClientDetailPage = lazy(() => import('@/console/ClientDetailPage').then(m => ({ default: m.ClientDetailPage })))
const PlansPage = lazy(() => import('@/console/PlansPage').then(m => ({ default: m.PlansPage })))
const AuditPage = lazy(() => import('@/console/AuditPage').then(m => ({ default: m.AuditPage })))

// Administration d'un établissement : chargée à part aussi
const AdminLayout = lazy(() => import('@/admin/AdminLayout').then(m => ({ default: m.AdminLayout })))
const SettingsPage = lazy(() => import('@/admin/SettingsPage').then(m => ({ default: m.SettingsPage })))
const MembersPage = lazy(() => import('@/admin/MembersPage').then(m => ({ default: m.MembersPage })))
const RolesPage = lazy(() => import('@/admin/RolesPage').then(m => ({ default: m.RolesPage })))
const SubscriptionPage = lazy(() => import('@/admin/SubscriptionPage').then(m => ({ default: m.SubscriptionPage })))
const DomainsPage = lazy(() => import('@/admin/DomainsPage').then(m => ({ default: m.DomainsPage })))
const AdminAuditPage = lazy(() => import('@/admin/AdminAuditPage').then(m => ({ default: m.AdminAuditPage })))

/** Accueil : sur console.lms.kayddo.com, on va droit à la console. */
function Home() {
  const { hostKind } = useTenant()
  if (hostKind === 'console') return <Navigate to="/console" replace />
  return <RequireAuth><HomePage /></RequireAuth>
}

/** Pages dédiées du module « Programmes et cours ». */
const programsPages: Record<string, () => JSX.Element> = {
  programmes: ProgramsPage,
  cours: CoursesPage,
  lecons: LessonsPage,
  brouillons: DraftsPage,
  calendrier: SchedulePage,
}

function ModuleIndex() {
  const module = useOutletContext<ModuleDef>()
  return module.id === 'programs' ? <ModuleDashboard /> : <GenericDashboard />
}

function ModulePage() {
  const module = useOutletContext<ModuleDef>()
  const { page = '' } = useParams()
  if (module.id === 'programs') {
    const Page = programsPages[page]
    return Page ? <Page /> : <ComingSoon />
  }
  return <GenericSubPage />
}

export default function App() {
  return (
    <>
    <ImpersonationBanner />
    <Suspense fallback={<div className="grid min-h-screen place-items-center text-sm text-muted">…</div>}>
    <Routes>
      <Route path="/connexion" element={<LoginPage />} />
      <Route path="/console" element={<ConsoleLayout />}>
        <Route index element={<ConsoleDashboard />} />
        <Route path="clients" element={<ClientsPage />} />
        <Route path="clients/:id" element={<ClientDetailPage />} />
        <Route path="plans" element={<PlansPage />} />
        <Route path="journal" element={<AuditPage />} />
      </Route>
      <Route path="/invitation" element={<InvitationPage />} />
      <Route path="/admin" element={<AdminLayout />}>
        <Route index element={<SettingsPage />} />
        <Route path="utilisateurs" element={<MembersPage />} />
        <Route path="roles" element={<RolesPage />} />
        <Route path="abonnement" element={<SubscriptionPage />} />
        <Route path="adresses" element={<DomainsPage />} />
        <Route path="journal" element={<AdminAuditPage />} />
      </Route>
      <Route path="/" element={<Home />} />
      <Route path="/etudiant" element={<RequireAuth><StudentPage /></RequireAuth>} />
      <Route path="/modules/:moduleId" element={<RequireAuth><ModuleLayout /></RequireAuth>}>
        <Route index element={<ModuleIndex />} />
        <Route path=":page" element={<ModulePage />} />
        <Route path="*" element={<ComingSoon />} />
      </Route>
      <Route path="*" element={<NotFound />} />
    </Routes>
    </Suspense>
    </>
  )
}
