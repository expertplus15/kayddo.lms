import type { Key } from '@/i18n/dict'
import type { IconName } from './icons'

export type ModuleDef = {
  id: string
  label: Key
  icon: IconName
  colors: [string, string]
  badge?: number
  /** Seul ce module est construit pour l'instant. */
  ready?: boolean
}

export type ModuleGroup = {
  id: string
  label: Key
  hint: Key
  tint: string
  modules: ModuleDef[]
}

export const moduleGroups: ModuleGroup[] = [
  {
    id: 'learners', label: 'group.learners', hint: 'group.learners.hint', tint: 'rgb(34 192 138 / .07)',
    modules: [
      { id: 'my-space', label: 'mod.mySpace', icon: 'cap', colors: ['#3EE0A6', '#0E9A73'] },
      { id: 'elearning', label: 'mod.elearning', icon: 'book', colors: ['#5BB8FF', '#2563D6'], badge: 10 },
      { id: 'library', label: 'mod.library', icon: 'library', colors: ['#FFC35C', '#E07B12'] },
      { id: 'my-evaluations', label: 'mod.myEvaluations', icon: 'clipboard', colors: ['#B18CFF', '#6D3FE0'] },
    ],
  },
  {
    id: 'pedagogy', label: 'group.pedagogy', hint: 'group.pedagogy.hint', tint: 'rgb(91 155 255 / .07)',
    modules: [
      { id: 'programs', label: 'mod.programs', icon: 'layers', colors: ['#2BD39A', '#0E7C66'], ready: true },
      { id: 'exams', label: 'mod.exams', icon: 'exam', colors: ['#FF8A7A', '#E0453A'], badge: 17 },
      { id: 'question-bank', label: 'mod.questionBank', icon: 'question', colors: ['#6EDDF0', '#1590B5'] },
      { id: 'certificates', label: 'mod.certificates', icon: 'certificate', colors: ['#FFD86B', '#D49A0E'] },
    ],
  },
  {
    id: 'exchanges', label: 'group.exchanges', hint: 'group.exchanges.hint', tint: 'rgb(155 123 255 / .07)',
    modules: [
      { id: 'virtual-classes', label: 'mod.virtualClasses', icon: 'video', colors: ['#FF7EB6', '#D6336C'] },
      { id: 'communication', label: 'mod.communication', icon: 'message', colors: ['#7CA6FF', '#3B5BDB'], badge: 3 },
      { id: 'calendar', label: 'mod.calendar', icon: 'calendar', colors: ['#5EE0C0', '#109C82'] },
    ],
  },
  {
    id: 'steering', label: 'group.steering', hint: 'group.steering.hint', tint: 'rgb(255 179 71 / .07)',
    modules: [
      { id: 'users', label: 'mod.usersGroups', icon: 'users', colors: ['#9AA8FF', '#4F5BD5'] },
      { id: 'reports', label: 'mod.reports', icon: 'chart', colors: ['#4FD1C5', '#16867A'] },
      { id: 'settings', label: 'mod.settings', icon: 'settings', colors: ['#A9B6C2', '#5D6B77'] },
      { id: 'support', label: 'mod.support', icon: 'support', colors: ['#FFA26B', '#E0662A'] },
    ],
  },
]

export const allModules = moduleGroups.flatMap(g => g.modules)
export const findModule = (id: string) => allModules.find(m => m.id === id)
export const recentModuleIds = ['programs', 'exams', 'virtual-classes']
