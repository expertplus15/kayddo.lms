/** Données d'exemple. Elles seront remplacées par Supabase plus tard. */
export type CourseStatus = 'published' | 'draft' | 'archived'

export type Course = {
  id: string
  code: string
  title: string
  teacher: string
  progress: number | null
  hours: number
  status: CourseStatus
  colors: [string, string]
}

export const courses: Course[] = [
  { id: 'c1', code: 'MGT-101', title: 'Introduction au management', teacher: 'A. Farah', progress: 72, hours: 36, status: 'published', colors: ['#2BD39A', '#0E7C66'] },
  { id: 'c2', code: 'FIN-210', title: 'Comptabilité générale', teacher: 'H. Omar', progress: 48, hours: 42, status: 'published', colors: ['#5BB8FF', '#2563D6'] },
  { id: 'c3', code: 'MKT-205', title: 'Marketing digital', teacher: 'S. Ali', progress: null, hours: 24, status: 'draft', colors: ['#FF7EB6', '#D6336C'] },
  { id: 'c4', code: 'RH-150', title: 'Gestion des ressources humaines', teacher: 'M. Hassan', progress: 91, hours: 30, status: 'published', colors: ['#B18CFF', '#6D3FE0'] },
  { id: 'c5', code: 'ECO-120', title: 'Économie de Djibouti', teacher: 'F. Abdi', progress: 100, hours: 28, status: 'archived', colors: ['#FFC35C', '#E07B12'] },
  { id: 'c6', code: 'DRT-110', title: 'Droit des affaires', teacher: 'Y. Moussa', progress: 35, hours: 32, status: 'published', colors: ['#6EDDF0', '#1590B5'] },
  { id: 'c7', code: 'STA-130', title: 'Statistiques appliquées', teacher: 'H. Omar', progress: 60, hours: 30, status: 'published', colors: ['#4FD1C5', '#16867A'] },
  { id: 'c8', code: 'ANG-100', title: 'Anglais des affaires', teacher: 'L. Ahmed', progress: null, hours: 20, status: 'draft', colors: ['#FFA26B', '#E0662A'] },
  { id: 'c9', code: 'LOG-220', title: 'Logistique portuaire', teacher: 'A. Farah', progress: 18, hours: 26, status: 'published', colors: ['#7CA6FF', '#3B5BDB'] },
  { id: 'c10', code: 'ENT-300', title: 'Entrepreneuriat', teacher: 'S. Ali', progress: 84, hours: 24, status: 'published', colors: ['#FFD86B', '#D49A0E'] },
]

export const homeKpis = { publishedCourses: 10, users: 39, activeExams: 17 }
export const moduleKpis = { publishedCourses: 10, programs: 4, enrolled: 39, hours: 292 }

export const weeklyLessons = [
  { day: 'Lun', value: 42 },
  { day: 'Mar', value: 58 },
  { day: 'Mer', value: 35 },
  { day: 'Jeu', value: 64 },
  { day: 'Ven', value: 51 },
  { day: 'Sam', value: 22 },
  { day: 'Dim', value: 9 },
]

export const recentActivity = [
  { who: 'A. Farah', what: 'a publié « Chapitre 4 : le leadership »', when: 'il y a 12 min', color: '#14A37F' },
  { who: 'S. Ali', what: 'a créé le brouillon « Marketing digital »', when: 'il y a 1 h', color: '#D6336C' },
  { who: 'H. Omar', what: 'a ajouté 3 ressources à « Comptabilité générale »', when: 'il y a 3 h', color: '#2563D6' },
  { who: 'F. Abdi', what: 'a archivé « Économie de Djibouti »', when: 'hier', color: '#E07B12' },
]

export const student = {
  name: 'Amina',
  current: { title: 'Introduction au management', lesson: 'Chapitre 4 : le leadership', progress: 72, colors: ['#2BD39A', '#0E7C66'] as [string, string] },
  courses: courses.filter(c => c.status === 'published').slice(0, 4),
  dueSoon: [
    { title: 'Étude de cas : Port de Djibouti', course: 'Logistique portuaire', due: 'ven. 12 déc.' },
    { title: 'Quiz chapitre 3', course: 'Comptabilité générale', due: 'lun. 15 déc.' },
  ],
  liveClass: { title: 'Droit des affaires', time: "Aujourd'hui · 14:00" },
  certificates: 2,
}

export type Program = {
  id: string
  code: string
  title: string
  level: string
  courses: number
  learners: number
  coordinator: string
  colors: [string, string]
}

export const programs: Program[] = [
  { id: 'p1', code: 'L-MGT', title: 'Licence Management des organisations', level: 'Licence', courses: 4, learners: 18, coordinator: 'A. Farah', colors: ['#2BD39A', '#0E7C66'] },
  { id: 'p2', code: 'L-CF', title: 'Licence Comptabilité et finance', level: 'Licence', courses: 3, learners: 9, coordinator: 'H. Omar', colors: ['#5BB8FF', '#2563D6'] },
  { id: 'p3', code: 'M-LTI', title: 'Master Logistique et transport international', level: 'Master', courses: 2, learners: 7, coordinator: 'Y. Moussa', colors: ['#7CA6FF', '#3B5BDB'] },
  { id: 'p4', code: 'FC-ENT', title: 'Formation courte Entrepreneuriat', level: 'Formation courte', courses: 1, learners: 5, coordinator: 'S. Ali', colors: ['#FFD86B', '#D49A0E'] },
]

export type LessonKind = 'video' | 'pdf' | 'quiz' | 'link'

export type Lesson = {
  id: string
  title: string
  course: string
  kind: LessonKind
  duration: string
  updated: string
}

export const lessons: Lesson[] = [
  { id: 'l1', title: 'Chapitre 4 : le leadership', course: 'Introduction au management', kind: 'video', duration: '24 min', updated: '11 déc.' },
  { id: 'l2', title: 'Support de cours : bilan et compte de résultat', course: 'Comptabilité générale', kind: 'pdf', duration: '18 pages', updated: '10 déc.' },
  { id: 'l3', title: 'Quiz chapitre 3', course: 'Comptabilité générale', kind: 'quiz', duration: '15 questions', updated: '9 déc.' },
  { id: 'l4', title: 'Étude de cas : Port de Djibouti', course: 'Logistique portuaire', kind: 'pdf', duration: '12 pages', updated: '8 déc.' },
  { id: 'l5', title: 'Les contrats commerciaux', course: 'Droit des affaires', kind: 'video', duration: '31 min', updated: '8 déc.' },
  { id: 'l6', title: 'Ressources : statistiques de la zone franche', course: 'Statistiques appliquées', kind: 'link', duration: 'Site externe', updated: '5 déc.' },
  { id: 'l7', title: 'Business model canvas', course: 'Entrepreneuriat', kind: 'video', duration: '19 min', updated: '4 déc.' },
  { id: 'l8', title: 'Quiz : motivation et équipe', course: 'Gestion des ressources humaines', kind: 'quiz', duration: '10 questions', updated: '2 déc.' },
]

export type Session = { day: number; start: number; end: number; course: string; room: string; colors: [string, string] }

/** Semaine type : day 0 = lundi, heures décimales. */
export const weekSessions: Session[] = [
  { day: 0, start: 8, end: 10, course: 'Introduction au management', room: 'Salle A1', colors: ['#2BD39A', '#0E7C66'] },
  { day: 0, start: 14, end: 16, course: 'Comptabilité générale', room: 'Salle B2', colors: ['#5BB8FF', '#2563D6'] },
  { day: 1, start: 10, end: 12, course: 'Droit des affaires', room: 'En ligne', colors: ['#6EDDF0', '#1590B5'] },
  { day: 2, start: 8, end: 11, course: 'Statistiques appliquées', room: 'Salle A3', colors: ['#4FD1C5', '#16867A'] },
  { day: 3, start: 14, end: 16, course: 'Droit des affaires', room: 'En ligne', colors: ['#6EDDF0', '#1590B5'] },
  { day: 3, start: 9, end: 11, course: 'Gestion des ressources humaines', room: 'Salle B1', colors: ['#B18CFF', '#6D3FE0'] },
  { day: 4, start: 10, end: 12, course: 'Logistique portuaire', room: 'Salle C1', colors: ['#7CA6FF', '#3B5BDB'] },
  { day: 4, start: 15, end: 17, course: 'Entrepreneuriat', room: 'Salle A1', colors: ['#FFD86B', '#D49A0E'] },
  { day: 5, start: 9, end: 11, course: 'Introduction au management', room: 'Salle A1', colors: ['#2BD39A', '#0E7C66'] },
]
