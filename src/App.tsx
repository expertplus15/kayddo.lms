import { Route, Routes } from 'react-router-dom'
import { ModuleLayout } from '@/layouts/ModuleLayout'
import { ComingSoon } from '@/pages/ComingSoon'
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
import { useOutletContext } from 'react-router-dom'
import type { ModuleDef } from '@/data/modules'
import type { ReactNode } from 'react'

export default function App() {
  return (
    <Routes>
      <Route path="/connexion" element={<LoginPage />} />
      <Route path="/" element={<HomePage />} />
      <Route path="/etudiant" element={<StudentPage />} />
      <Route path="/modules/:moduleId" element={<ModuleLayout />}>
        <Route index element={<ModuleDashboard />} />
        <Route path="programmes" element={<OnlyReady><ProgramsPage /></OnlyReady>} />
        <Route path="cours" element={<OnlyReady><CoursesPage /></OnlyReady>} />
        <Route path="lecons" element={<OnlyReady><LessonsPage /></OnlyReady>} />
        <Route path="brouillons" element={<OnlyReady><DraftsPage /></OnlyReady>} />
        <Route path="calendrier" element={<OnlyReady><SchedulePage /></OnlyReady>} />
        <Route path="*" element={<ComingSoon />} />
      </Route>
      <Route path="*" element={<NotFound />} />
    </Routes>
  )
}

/** Les pages internes n'existent que pour le module « Programmes et cours ». */
function OnlyReady({ children }: { children: ReactNode }) {
  const module = useOutletContext<ModuleDef>()
  return module.ready ? <>{children}</> : <ComingSoon />
}
