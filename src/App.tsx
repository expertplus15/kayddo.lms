import { Route, Routes, useOutletContext, useParams } from 'react-router-dom'
import { RequireAuth } from '@/auth/RequireAuth'
import type { ModuleDef } from '@/data/modules'
import { ModuleLayout } from '@/layouts/ModuleLayout'
import { ComingSoon } from '@/pages/ComingSoon'
import { GenericDashboard, GenericSubPage } from '@/pages/GenericModule'
import { HomePage } from '@/pages/HomePage'
import { LoginPage } from '@/pages/LoginPage'
import { ModuleDashboard } from '@/pages/ModuleDashboard'
import { NotFound } from '@/pages/NotFound'
import { StudentPage } from '@/pages/StudentPage'
import { CoursesPage } from '@/pages/programs/CoursesPage'
import { DraftsPage } from '@/pages/programs/DraftsPage'
import { LessonsPage } from '@/pages/programs/LessonsPage'
import { ProgramsPage } from '@/pages/programs/ProgramsPage'
import { SchedulePage } from '@/pages/programs/SchedulePage'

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
    <Routes>
      <Route path="/connexion" element={<LoginPage />} />
      <Route path="/" element={<RequireAuth><HomePage /></RequireAuth>} />
      <Route path="/etudiant" element={<RequireAuth><StudentPage /></RequireAuth>} />
      <Route path="/modules/:moduleId" element={<RequireAuth><ModuleLayout /></RequireAuth>}>
        <Route index element={<ModuleIndex />} />
        <Route path=":page" element={<ModulePage />} />
        <Route path="*" element={<ComingSoon />} />
      </Route>
      <Route path="*" element={<NotFound />} />
    </Routes>
  )
}
