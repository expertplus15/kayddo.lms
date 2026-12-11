/**
 * Contenu des modules (hors « Programmes et cours », qui a ses propres pages).
 * Chaque module suit le même modèle : menu latéral, 4 chiffres clés,
 * un graphique, l'activité récente et un tableau de données.
 * Toutes les valeurs sont des exemples ; elles viendront de Supabase plus tard.
 */
import {
  AlarmClock, Archive, Award, BarChart3, Bell, BookMarked, BookOpen, Building2, CalendarDays, CalendarRange, ClipboardCheck,
  ClipboardList, Download, FileBarChart, FileCheck2, FileQuestion, FolderOpen, GraduationCap, HelpCircle, Inbox, KeyRound,
  LayoutDashboard, LifeBuoy, ListChecks, Mail, Megaphone, MessageSquare, MonitorPlay, Palette, PenLine, Radio, Settings2,
  ShieldCheck, Star, Tags, Ticket, UserCog, Users, UsersRound, Video,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import type { Text } from '@/i18n/I18nProvider'
import type { IconName } from './icons'

export type Tone = 'green' | 'amber' | 'gray' | 'blue' | 'red'
export type Row = { title: string; sub: string; cols: string[]; progress?: number | null; status: string; colors?: [string, string] }
export type TableDef = {
  title: Text
  newLabel?: Text
  importable?: boolean
  firstCol: Text
  cols: Text[]
  progressCol?: Text
  statuses: Record<string, { label: Text; tone: Tone }>
  rows: Row[]
}
export type NavItem = { slug: string; label: Text; icon: LucideIcon }
export type NavSection = { title?: Text; items: NavItem[] }
export type ModuleConfig = {
  rowIcon: LucideIcon
  nav: NavSection[]
  kpis: { label: Text; value: string; icon: IconName }[]
  chart: { title: Text; data: { label: Text; value: number }[] }
  activity: { who: string; what: Text; when: Text; color: string }[]
  table: TableDef
}

const T = (fr: string, en: string, ar?: string): Text => ({ fr, en, ar })
const dash: NavItem = { slug: '', label: T('Tableau de bord', 'Dashboard', 'لوحة القيادة'), icon: LayoutDashboard }
const sec = (fr: string, en: string, ar?: string) => T(fr.toUpperCase(), en.toUpperCase(), ar)

const DAYS = [T('Lun', 'Mon', 'إث'), T('Mar', 'Tue', 'ث'), T('Mer', 'Wed', 'أر'), T('Jeu', 'Thu', 'خ'), T('Ven', 'Fri', 'ج'), T('Sam', 'Sat', 'س'), T('Dim', 'Sun', 'أح')]
const MONTHS = [T('Juil.', 'Jul'), T('Août', 'Aug'), T('Sept.', 'Sep'), T('Oct.', 'Oct'), T('Nov.', 'Nov'), T('Déc.', 'Dec')]
const days = (v: number[]) => v.map((value, i) => ({ label: DAYS[i], value }))
const months = (v: number[]) => v.map((value, i) => ({ label: MONTHS[i], value }))

const now = T('il y a 10 min', '10 min ago')
const h1 = T('il y a 1 h', '1 h ago')
const h3 = T('il y a 3 h', '3 h ago')
const yest = T('hier', 'yesterday')

const pub = { label: T('Publié', 'Published', 'منشور'), tone: 'green' as Tone }
const draft = { label: T('Brouillon', 'Draft', 'مسودة'), tone: 'amber' as Tone }
const archived = { label: T('Archivé', 'Archived', 'مؤرشف'), tone: 'gray' as Tone }

export const moduleConfigs: Record<string, ModuleConfig> = {
  elearning: {
    rowIcon: MonitorPlay,
    nav: [
      { items: [dash] },
      { title: sec('Contenus', 'Content'), items: [
        { slug: 'parcours', label: T('Parcours en ligne', 'Online paths'), icon: MonitorPlay },
        { slug: 'videos', label: T('Vidéos', 'Videos'), icon: Video },
        { slug: 'scorm', label: T('Paquets SCORM', 'SCORM packages'), icon: Archive },
      ] },
      { title: sec('Suivi', 'Tracking'), items: [
        { slug: 'progression', label: T('Progression', 'Progress'), icon: BarChart3 },
      ] },
    ],
    kpis: [
      { label: T('Parcours en ligne', 'Online paths'), value: '10', icon: 'book' },
      { label: T('Apprenants actifs', 'Active learners'), value: '31', icon: 'users' },
      { label: T('Heures visionnées', 'Hours watched'), value: '412 h', icon: 'video' },
      { label: T('Taux de complétion', 'Completion rate'), value: '64 %', icon: 'chart' },
    ],
    chart: { title: T('Connexions par jour (cette semaine)', 'Logins per day (this week)'), data: days([28, 34, 25, 39, 31, 14, 6]) },
    activity: [
      { who: 'Amina', what: T('a terminé « Chapitre 4 : le leadership »', 'finished "Chapter 4: leadership"'), when: now, color: '#14A37F' },
      { who: 'A. Farah', what: T('a ajouté une vidéo de 24 min', 'added a 24 min video'), when: h1, color: '#2563D6' },
      { who: 'Moussa', what: T('a repris « Comptabilité générale »', 'resumed "Accounting"'), when: h3, color: '#6D3FE0' },
    ],
    table: {
      title: T('Parcours en ligne', 'Online paths'), newLabel: T('Nouveau parcours', 'New path'), importable: true,
      firstCol: T('Parcours', 'Path'), cols: [T('Modules', 'Modules'), T('Inscrits', 'Enrolled')], progressCol: T('Complétion', 'Completion'),
      statuses: { pub, draft, archived },
      rows: [
        { title: 'Introduction au management', sub: 'MGT-101 · 8 modules', cols: ['8', '18'], progress: 72, status: 'pub' },
        { title: 'Comptabilité générale', sub: 'FIN-210 · 10 modules', cols: ['10', '9'], progress: 48, status: 'pub', colors: ['#5BB8FF', '#2563D6'] },
        { title: 'Marketing digital', sub: 'MKT-205 · 6 modules', cols: ['6', '0'], progress: null, status: 'draft', colors: ['#FF7EB6', '#D6336C'] },
        { title: 'Gestion des ressources humaines', sub: 'RH-150 · 7 modules', cols: ['7', '12'], progress: 91, status: 'pub', colors: ['#B18CFF', '#6D3FE0'] },
        { title: 'Anglais des affaires', sub: 'ANG-100 · 5 modules', cols: ['5', '0'], progress: null, status: 'draft', colors: ['#FFA26B', '#E0662A'] },
        { title: 'Économie de Djibouti', sub: 'ECO-120 · 6 modules', cols: ['6', '14'], progress: 100, status: 'archived', colors: ['#FFC35C', '#E07B12'] },
      ],
    },
  },

  library: {
    rowIcon: BookMarked,
    nav: [
      { items: [dash] },
      { title: sec('Fonds', 'Collection'), items: [
        { slug: 'ouvrages', label: T('Ouvrages', 'Books'), icon: BookOpen },
        { slug: 'revues', label: T('Revues et articles', 'Journals and articles'), icon: FileBarChart },
        { slug: 'memoires', label: T('Mémoires', 'Theses'), icon: GraduationCap },
      ] },
      { title: sec('Prêts', 'Loans'), items: [
        { slug: 'emprunts', label: T('Emprunts en cours', 'Current loans'), icon: Download },
      ] },
    ],
    kpis: [
      { label: T('Documents', 'Documents'), value: '1 248', icon: 'library' },
      { label: T('Consultations ce mois', 'Views this month'), value: '386', icon: 'book' },
      { label: T('Emprunts en cours', 'Current loans'), value: '27', icon: 'clipboard' },
      { label: T('Nouveautés', 'New arrivals'), value: '14', icon: 'layers' },
    ],
    chart: { title: T('Consultations par mois', 'Views per month'), data: months([120, 64, 290, 352, 401, 386]) },
    activity: [
      { who: 'Bibliothèque', what: T('a ajouté 6 ouvrages de logistique', 'added 6 logistics books'), when: h1, color: '#E07B12' },
      { who: 'Hodan', what: T('a emprunté « Gestion portuaire »', 'borrowed "Port management"'), when: h3, color: '#14A37F' },
      { who: 'S. Ali', what: T('a déposé un mémoire de Master', "submitted a Master's thesis"), when: yest, color: '#2563D6' },
    ],
    table: {
      title: T('Documents', 'Documents'), newLabel: T('Ajouter un document', 'Add a document'), importable: true,
      firstCol: T('Titre', 'Title'), cols: [T('Type', 'Type'), T('Auteur', 'Author'), T('Consultations', 'Views')],
      statuses: { dispo: { label: T('Disponible', 'Available'), tone: 'green' }, pret: { label: T('Emprunté', 'On loan'), tone: 'amber' }, num: { label: T('Numérique', 'Digital'), tone: 'blue' } },
      rows: [
        { title: 'Management : principes et pratiques', sub: 'ISBN 978-2-10-079', cols: ['Ouvrage', 'P. Drucker', '84'], status: 'dispo' },
        { title: 'Gestion portuaire en Afrique', sub: 'Éd. 2023', cols: ['Ouvrage', 'K. Mbaye', '41'], status: 'pret', colors: ['#7CA6FF', '#3B5BDB'] },
        { title: 'Revue française de gestion n° 312', sub: 'Revue', cols: ['Revue', 'Collectif', '27'], status: 'num', colors: ['#6EDDF0', '#1590B5'] },
        { title: 'La zone franche de Djibouti', sub: 'Mémoire M2 LTI', cols: ['Mémoire', 'H. Ali', '19'], status: 'num', colors: ['#B18CFF', '#6D3FE0'] },
        { title: 'Comptabilité générale, 8e éd.', sub: 'ISBN 978-2-7440-7', cols: ['Ouvrage', 'J. Grandguillot', '66'], status: 'dispo' },
        { title: 'Marketing digital', sub: 'Éd. 2024', cols: ['Ouvrage', 'H. Isaac', '58'], status: 'pret', colors: ['#FF7EB6', '#D6336C'] },
      ],
    },
  },

  'my-evaluations': {
    rowIcon: ClipboardCheck,
    nav: [
      { items: [dash] },
      { title: sec('Évaluations', 'Assessments'), items: [
        { slug: 'a-venir', label: T('À venir', 'Upcoming'), icon: AlarmClock },
        { slug: 'notes', label: T('Mes notes', 'My grades'), icon: Star },
        { slug: 'releves', label: T('Relevés', 'Transcripts'), icon: FileCheck2 },
      ] },
    ],
    kpis: [
      { label: T('À rendre', 'Due'), value: '3', icon: 'clipboard' },
      { label: T('Moyenne générale', 'Overall average'), value: '13,4 / 20', icon: 'chart' },
      { label: T('Évaluations passées', 'Assessments taken'), value: '12', icon: 'exam' },
      { label: T('Crédits validés', 'Credits earned'), value: '42 / 60', icon: 'certificate' },
    ],
    chart: { title: T('Moyenne par mois', 'Average per month'), data: months([0, 0, 12, 13, 14, 13]) },
    activity: [
      { who: 'H. Omar', what: T('a publié la note du quiz chapitre 2', 'posted the chapter 2 quiz grade'), when: h1, color: '#2563D6' },
      { who: 'Scolarité', what: T('a ouvert le relevé du semestre 1', 'opened the semester 1 transcript'), when: yest, color: '#14A37F' },
    ],
    table: {
      title: T('Mes évaluations', 'My assessments'),
      firstCol: T('Évaluation', 'Assessment'), cols: [T('Cours', 'Course'), T('Date', 'Date'), T('Note', 'Grade')],
      statuses: { todo: { label: T('À rendre', 'Due'), tone: 'amber' }, done: { label: T('Notée', 'Graded'), tone: 'green' }, wait: { label: T('En correction', 'Being graded'), tone: 'blue' } },
      rows: [
        { title: 'Étude de cas : Port de Djibouti', sub: 'Devoir', cols: ['Logistique portuaire', '12 déc.', '-'], status: 'todo', colors: ['#7CA6FF', '#3B5BDB'] },
        { title: 'Quiz chapitre 3', sub: 'Quiz · 15 questions', cols: ['Comptabilité générale', '15 déc.', '-'], status: 'todo', colors: ['#5BB8FF', '#2563D6'] },
        { title: 'Contrôle continu 1', sub: 'Examen écrit', cols: ['Introduction au management', '28 nov.', '14,5'], status: 'done' },
        { title: 'Exposé : la motivation', sub: 'Oral', cols: ['Ressources humaines', '25 nov.', '-'], status: 'wait', colors: ['#B18CFF', '#6D3FE0'] },
        { title: 'Quiz chapitre 2', sub: 'Quiz · 10 questions', cols: ['Comptabilité générale', '20 nov.', '12'], status: 'done', colors: ['#5BB8FF', '#2563D6'] },
      ],
    },
  },

  exams: {
    rowIcon: ClipboardList,
    nav: [
      { items: [dash] },
      { title: sec('Épreuves', 'Exams'), items: [
        { slug: 'examens', label: T('Examens', 'Exams'), icon: ClipboardList },
        { slug: 'quiz', label: T('Quiz', 'Quizzes'), icon: ListChecks },
        { slug: 'sessions', label: T('Sessions', 'Sessions'), icon: CalendarRange },
      ] },
      { title: sec('Résultats', 'Results'), items: [
        { slug: 'corrections', label: T('Corrections', 'Grading'), icon: PenLine },
        { slug: 'resultats', label: T('Résultats', 'Results'), icon: BarChart3 },
      ] },
    ],
    kpis: [
      { label: T('Examens actifs', 'Active exams'), value: '17', icon: 'exam' },
      { label: T('Copies à corriger', 'Papers to grade'), value: '46', icon: 'clipboard' },
      { label: T('Taux de réussite', 'Pass rate'), value: '78 %', icon: 'chart' },
      { label: T('Prochaine session', 'Next session'), value: '15 déc.', icon: 'calendar' },
    ],
    chart: { title: T('Copies rendues par jour (cette semaine)', 'Papers submitted per day (this week)'), data: days([12, 18, 9, 22, 15, 4, 1]) },
    activity: [
      { who: 'H. Omar', what: T('a programmé le quiz chapitre 3', 'scheduled the chapter 3 quiz'), when: now, color: '#E0453A' },
      { who: 'A. Farah', what: T('a corrigé 12 copies du CC1', 'graded 12 papers from test 1'), when: h3, color: '#14A37F' },
      { who: 'Scolarité', what: T('a publié les résultats de novembre', 'published November results'), when: yest, color: '#2563D6' },
    ],
    table: {
      title: T('Examens et quiz', 'Exams and quizzes'), newLabel: T('Nouvel examen', 'New exam'),
      firstCol: T('Épreuve', 'Exam'), cols: [T('Cours', 'Course'), T('Date', 'Date'), T('Durée', 'Length')], progressCol: T('Copies rendues', 'Submitted'),
      statuses: { open: { label: T('Ouvert', 'Open'), tone: 'green' }, planned: { label: T('Programmé', 'Scheduled'), tone: 'blue' }, grading: { label: T('À corriger', 'To grade'), tone: 'amber' }, closed: { label: T('Clôturé', 'Closed'), tone: 'gray' } },
      rows: [
        { title: 'Quiz chapitre 3', sub: 'Quiz · 15 questions', cols: ['Comptabilité générale', '15 déc.', '20 min'], progress: null, status: 'planned', colors: ['#5BB8FF', '#2563D6'] },
        { title: 'Contrôle continu 2', sub: 'Examen écrit', cols: ['Introduction au management', '12 déc.', '2 h'], progress: 61, status: 'open', colors: ['#2BD39A', '#0E7C66'] },
        { title: 'Partiel de droit', sub: 'QCM et cas pratique', cols: ['Droit des affaires', '10 déc.', '1 h 30'], progress: 100, status: 'grading', colors: ['#6EDDF0', '#1590B5'] },
        { title: 'Quiz : motivation et équipe', sub: 'Quiz · 10 questions', cols: ['Ressources humaines', '8 déc.', '15 min'], progress: 94, status: 'grading', colors: ['#B18CFF', '#6D3FE0'] },
        { title: 'Contrôle continu 1', sub: 'Examen écrit', cols: ['Introduction au management', '28 nov.', '2 h'], progress: 100, status: 'closed', colors: ['#2BD39A', '#0E7C66'] },
        { title: 'Examen de statistiques', sub: 'Examen écrit', cols: ['Statistiques appliquées', '19 déc.', '2 h'], progress: null, status: 'planned', colors: ['#4FD1C5', '#16867A'] },
      ],
    },
  },

  'question-bank': {
    rowIcon: FileQuestion,
    nav: [
      { items: [dash] },
      { title: sec('Banque', 'Bank'), items: [
        { slug: 'questions', label: T('Questions', 'Questions'), icon: FileQuestion },
        { slug: 'categories', label: T('Catégories', 'Categories'), icon: Tags },
        { slug: 'import', label: T('Import', 'Import'), icon: Download },
      ] },
    ],
    kpis: [
      { label: T('Questions', 'Questions'), value: '864', icon: 'question' },
      { label: T('Catégories', 'Categories'), value: '38', icon: 'layers' },
      { label: T('Utilisées ce mois', 'Used this month'), value: '212', icon: 'exam' },
      { label: T('À relire', 'To review'), value: '19', icon: 'clipboard' },
    ],
    chart: { title: T('Questions ajoutées par mois', 'Questions added per month'), data: months([40, 12, 96, 148, 132, 61]) },
    activity: [
      { who: 'H. Omar', what: T('a importé 40 questions de comptabilité', 'imported 40 accounting questions'), when: h1, color: '#1590B5' },
      { who: 'Y. Moussa', what: T('a créé la catégorie « Contrats »', 'created the "Contracts" category'), when: yest, color: '#14A37F' },
    ],
    table: {
      title: T('Questions', 'Questions'), newLabel: T('Nouvelle question', 'New question'), importable: true,
      firstCol: T('Question', 'Question'), cols: [T('Type', 'Type'), T('Catégorie', 'Category'), T('Difficulté', 'Difficulty')],
      statuses: { ok: { label: T('Validée', 'Approved'), tone: 'green' }, review: { label: T('À relire', 'To review'), tone: 'amber' }, off: { label: T('Retirée', 'Withdrawn'), tone: 'gray' } },
      rows: [
        { title: "Qu'est-ce qu'un bilan comptable ?", sub: 'Q-0412', cols: ['Choix multiple', 'Comptabilité', 'Facile'], status: 'ok' },
        { title: 'Citez trois styles de leadership.', sub: 'Q-0388', cols: ['Réponse courte', 'Management', 'Moyenne'], status: 'ok' },
        { title: 'Calculez le seuil de rentabilité.', sub: 'Q-0501', cols: ['Calcul', 'Finance', 'Difficile'], status: 'review' },
        { title: 'Un contrat de vente exige-t-il un écrit ?', sub: 'Q-0277', cols: ['Vrai ou faux', 'Droit', 'Facile'], status: 'ok' },
        { title: 'Définissez la zone franche.', sub: 'Q-0199', cols: ['Réponse courte', 'Logistique', 'Moyenne'], status: 'off' },
        { title: "Interprétez l'écart type.", sub: 'Q-0530', cols: ['Réponse libre', 'Statistiques', 'Difficile'], status: 'review' },
      ],
    },
  },

  certificates: {
    rowIcon: Award,
    nav: [
      { items: [dash] },
      { title: sec('Certificats', 'Certificates'), items: [
        { slug: 'emis', label: T('Certificats émis', 'Issued'), icon: Award },
        { slug: 'modeles', label: T('Modèles', 'Templates'), icon: Palette },
        { slug: 'verification', label: T('Vérification', 'Verification'), icon: ShieldCheck },
      ] },
    ],
    kpis: [
      { label: T('Certificats émis', 'Certificates issued'), value: '156', icon: 'certificate' },
      { label: T('En attente', 'Pending'), value: '8', icon: 'clipboard' },
      { label: T('Modèles', 'Templates'), value: '4', icon: 'layers' },
      { label: T('Vérifications ce mois', 'Checks this month'), value: '23', icon: 'chart' },
    ],
    chart: { title: T('Certificats émis par mois', 'Certificates issued per month'), data: months([22, 4, 9, 18, 41, 12]) },
    activity: [
      { who: 'Scolarité', what: T('a émis 12 certificats « Entrepreneuriat »', 'issued 12 "Entrepreneurship" certificates'), when: h3, color: '#D49A0E' },
      { who: 'Employeur', what: T('a vérifié un certificat en ligne', 'checked a certificate online'), when: yest, color: '#14A37F' },
    ],
    table: {
      title: T('Certificats', 'Certificates'), newLabel: T('Émettre un certificat', 'Issue a certificate'),
      firstCol: T('Titulaire', 'Holder'), cols: [T('Formation', 'Programme'), T('Date', 'Date'), T('Numéro', 'Number')],
      statuses: { issued: { label: T('Émis', 'Issued'), tone: 'green' }, pending: { label: T('En attente', 'Pending'), tone: 'amber' }, revoked: { label: T('Annulé', 'Revoked'), tone: 'red' } },
      rows: [
        { title: 'Amina Hassan', sub: 'Licence Management', cols: ['Entrepreneuriat', '30 nov.', 'EMD-2026-0141'], status: 'issued' },
        { title: 'Moussa Ali', sub: 'Master LTI', cols: ['Logistique portuaire', '30 nov.', 'EMD-2026-0142'], status: 'issued' },
        { title: 'Hodan Omar', sub: 'Licence Comptabilité', cols: ['Comptabilité générale', '-', '-'], status: 'pending' },
        { title: 'Fatouma Abdi', sub: 'Formation courte', cols: ['Anglais des affaires', '-', '-'], status: 'pending' },
        { title: 'Ibrahim Youssouf', sub: 'Licence Management', cols: ['Entrepreneuriat', '2 oct.', 'EMD-2026-0098'], status: 'revoked' },
      ],
    },
  },

  'virtual-classes': {
    rowIcon: Video,
    nav: [
      { items: [dash] },
      { title: sec('Classes', 'Classes'), items: [
        { slug: 'planning', label: T('Planning', 'Schedule'), icon: CalendarDays },
        { slug: 'en-direct', label: T('En direct', 'Live now'), icon: Radio },
        { slug: 'enregistrements', label: T('Enregistrements', 'Recordings'), icon: MonitorPlay },
      ] },
    ],
    kpis: [
      { label: T('Classes cette semaine', 'Classes this week'), value: '14', icon: 'video' },
      { label: T('Taux de présence', 'Attendance rate'), value: '86 %', icon: 'users' },
      { label: T('Heures en direct', 'Live hours'), value: '28 h', icon: 'calendar' },
      { label: T('Enregistrements', 'Recordings'), value: '52', icon: 'layers' },
    ],
    chart: { title: T('Participants par jour (cette semaine)', 'Participants per day (this week)'), data: days([34, 41, 22, 47, 38, 18, 0]) },
    activity: [
      { who: 'Y. Moussa', what: T('a lancé « Droit des affaires »', 'started "Business law"'), when: now, color: '#D6336C' },
      { who: 'A. Farah', what: T("a partagé l'enregistrement du cours", 'shared the class recording'), when: h3, color: '#14A37F' },
    ],
    table: {
      title: T('Classes virtuelles', 'Virtual classes'), newLabel: T('Programmer une classe', 'Schedule a class'),
      firstCol: T('Classe', 'Class'), cols: [T('Enseignant', 'Teacher'), T('Date et heure', 'Date and time'), T('Inscrits', 'Enrolled')],
      statuses: { live: { label: T('En direct', 'Live'), tone: 'red' }, planned: { label: T('Programmée', 'Scheduled'), tone: 'blue' }, done: { label: T('Terminée', 'Ended'), tone: 'gray' } },
      rows: [
        { title: 'Droit des affaires', sub: 'Les contrats commerciaux', cols: ['Y. Moussa', "Aujourd'hui · 14:00", '22'], status: 'live', colors: ['#6EDDF0', '#1590B5'] },
        { title: 'Comptabilité générale', sub: 'Le bilan', cols: ['H. Omar', 'Demain · 10:00', '9'], status: 'planned', colors: ['#5BB8FF', '#2563D6'] },
        { title: 'Logistique portuaire', sub: 'Étude de cas', cols: ['A. Farah', 'Ven. · 10:00', '7'], status: 'planned', colors: ['#7CA6FF', '#3B5BDB'] },
        { title: 'Introduction au management', sub: 'Le leadership', cols: ['A. Farah', 'Lun. · 08:00', '18'], status: 'done' },
        { title: 'Entrepreneuriat', sub: 'Business model canvas', cols: ['S. Ali', 'Ven. dernier', '5'], status: 'done', colors: ['#FFD86B', '#D49A0E'] },
      ],
    },
  },

  communication: {
    rowIcon: MessageSquare,
    nav: [
      { items: [dash] },
      { title: sec('Messages', 'Messages'), items: [
        { slug: 'boite', label: T('Boîte de réception', 'Inbox'), icon: Inbox },
        { slug: 'annonces', label: T('Annonces', 'Announcements'), icon: Megaphone },
        { slug: 'notifications', label: T('Notifications', 'Notifications'), icon: Bell },
      ] },
    ],
    kpis: [
      { label: T('Non lus', 'Unread'), value: '3', icon: 'message' },
      { label: T('Annonces publiées', 'Announcements'), value: '9', icon: 'chart' },
      { label: T('Taux de lecture', 'Read rate'), value: '81 %', icon: 'users' },
      { label: T('E-mails envoyés', 'Emails sent'), value: '1 204', icon: 'layers' },
    ],
    chart: { title: T('Messages par jour (cette semaine)', 'Messages per day (this week)'), data: days([48, 62, 37, 55, 44, 12, 5]) },
    activity: [
      { who: 'Direction', what: T('a publié « Calendrier des examens »', 'posted "Exam calendar"'), when: h1, color: '#3B5BDB' },
      { who: 'Amina', what: T('a écrit à la scolarité', 'wrote to the registrar'), when: h3, color: '#14A37F' },
    ],
    table: {
      title: T('Annonces et messages', 'Announcements and messages'), newLabel: T('Nouvelle annonce', 'New announcement'),
      firstCol: T('Sujet', 'Subject'), cols: [T('Destinataires', 'Recipients'), T('Date', 'Date')], progressCol: T('Lu par', 'Read by'),
      statuses: { sent: { label: T('Envoyé', 'Sent'), tone: 'green' }, planned: { label: T('Programmé', 'Scheduled'), tone: 'blue' }, draft },
      rows: [
        { title: 'Calendrier des examens de décembre', sub: 'Annonce', cols: ['Tous les apprenants', '10 déc.'], progress: 74, status: 'sent', colors: ['#7CA6FF', '#3B5BDB'] },
        { title: 'Fermeture du campus le 18 décembre', sub: 'Annonce', cols: ['Tout le campus', '18 déc.'], progress: null, status: 'planned', colors: ['#FFA26B', '#E0662A'] },
        { title: 'Rappel : quiz chapitre 3', sub: 'Message', cols: ['Licence Comptabilité', '9 déc.'], progress: 89, status: 'sent', colors: ['#5BB8FF', '#2563D6'] },
        { title: 'Cérémonie des diplômes : merci', sub: 'Annonce', cols: ['Diplômés 2026', '-'], progress: null, status: 'draft', colors: ['#FFD86B', '#D49A0E'] },
        { title: 'Nouveaux ouvrages à la bibliothèque', sub: 'Message', cols: ['Master LTI', '5 déc.'], progress: 63, status: 'sent', colors: ['#FFC35C', '#E07B12'] },
      ],
    },
  },

  calendar: {
    rowIcon: CalendarDays,
    nav: [
      { items: [dash] },
      { title: sec('Agenda', 'Calendar'), items: [
        { slug: 'semaine', label: T('Semaine', 'Week'), icon: CalendarDays },
        { slug: 'evenements', label: T('Événements', 'Events'), icon: CalendarRange },
        { slug: 'salles', label: T('Salles', 'Rooms'), icon: Building2 },
      ] },
    ],
    kpis: [
      { label: T('Événements ce mois', 'Events this month'), value: '21', icon: 'calendar' },
      { label: T('Cours cette semaine', 'Classes this week'), value: '9', icon: 'book' },
      { label: T('Salles occupées', 'Rooms in use'), value: '6 / 8', icon: 'layers' },
      { label: T('Examens à venir', 'Upcoming exams'), value: '4', icon: 'exam' },
    ],
    chart: { title: T('Événements par jour (cette semaine)', 'Events per day (this week)'), data: days([5, 3, 4, 6, 4, 2, 0]) },
    activity: [
      { who: 'Scolarité', what: T('a ajouté la cérémonie des diplômes', 'added the graduation ceremony'), when: h1, color: '#109C82' },
      { who: 'H. Omar', what: T('a déplacé le cours de comptabilité', 'moved the accounting class'), when: yest, color: '#2563D6' },
    ],
    table: {
      title: T('Événements', 'Events'), newLabel: T('Nouvel événement', 'New event'),
      firstCol: T('Événement', 'Event'), cols: [T('Date', 'Date'), T('Lieu', 'Place'), T('Public', 'Audience')],
      statuses: { ok: { label: T('Confirmé', 'Confirmed'), tone: 'green' }, tbc: { label: T('À confirmer', 'To confirm'), tone: 'amber' }, cancel: { label: T('Annulé', 'Cancelled'), tone: 'gray' } },
      rows: [
        { title: 'Examen de statistiques', sub: 'Examen', cols: ['19 déc. · 09:00', 'Amphi', 'Licence 2'], status: 'ok', colors: ['#4FD1C5', '#16867A'] },
        { title: 'Conseil pédagogique', sub: 'Réunion', cols: ['16 déc. · 15:00', 'Salle du conseil', 'Enseignants'], status: 'ok' },
        { title: "Journée portes ouvertes", sub: 'Événement', cols: ['17 janv. · 09:00', 'Campus principal', 'Public'], status: 'tbc', colors: ['#FFA26B', '#E0662A'] },
        { title: 'Conférence : la zone franche', sub: 'Conférence', cols: ['22 janv. · 10:00', 'Amphi', 'Master LTI'], status: 'tbc', colors: ['#7CA6FF', '#3B5BDB'] },
        { title: 'Atelier CV', sub: 'Atelier', cols: ['5 déc. · 14:00', 'Salle B2', 'Licence 3'], status: 'cancel', colors: ['#B18CFF', '#6D3FE0'] },
      ],
    },
  },

  users: {
    rowIcon: UsersRound,
    nav: [
      { items: [dash] },
      { title: sec('Comptes', 'Accounts'), items: [
        { slug: 'apprenants', label: T('Apprenants', 'Learners'), icon: GraduationCap },
        { slug: 'enseignants', label: T('Enseignants', 'Teachers'), icon: Users },
        { slug: 'groupes', label: T('Groupes et classes', 'Groups and classes'), icon: UsersRound },
      ] },
      { title: sec('Accès', 'Access'), items: [
        { slug: 'roles', label: T('Rôles et droits', 'Roles and rights'), icon: KeyRound },
      ] },
    ],
    kpis: [
      { label: T('Utilisateurs', 'Users'), value: '39', icon: 'users' },
      { label: T('Apprenants', 'Learners'), value: '31', icon: 'cap' },
      { label: T('Enseignants', 'Teachers'), value: '7', icon: 'book' },
      { label: T('Groupes', 'Groups'), value: '6', icon: 'layers' },
    ],
    chart: { title: T('Connexions par jour (cette semaine)', 'Logins per day (this week)'), data: days([29, 33, 24, 36, 30, 11, 4]) },
    activity: [
      { who: 'Dr Djilani', what: T('a ajouté 5 apprenants au Master LTI', 'added 5 learners to the LTI Master'), when: h1, color: '#4F5BD5' },
      { who: 'Scolarité', what: T('a réinitialisé un mot de passe', 'reset a password'), when: yest, color: '#14A37F' },
    ],
    table: {
      title: T('Utilisateurs', 'Users'), newLabel: T('Nouvel utilisateur', 'New user'), importable: true,
      firstCol: T('Nom', 'Name'), cols: [T('Rôle', 'Role'), T('Groupe', 'Group'), T('Dernière connexion', 'Last login')],
      statuses: { active: { label: T('Actif', 'Active'), tone: 'green' }, invited: { label: T('Invité', 'Invited'), tone: 'blue' }, off: { label: T('Désactivé', 'Disabled'), tone: 'gray' } },
      rows: [
        { title: 'Amina Hassan', sub: 'amina.h@exemple.dj', cols: ['Apprenant', 'Licence 3 MGT', "Aujourd'hui"], status: 'active' },
        { title: 'Abdi Farah', sub: 'a.farah@exemple.dj', cols: ['Enseignant', 'Management', "Aujourd'hui"], status: 'active', colors: ['#5BB8FF', '#2563D6'] },
        { title: 'Moussa Ali', sub: 'moussa.a@exemple.dj', cols: ['Apprenant', 'Master LTI', 'Hier'], status: 'active' },
        { title: 'Hodan Omar', sub: 'hodan.o@exemple.dj', cols: ['Apprenant', 'Licence 2 CF', '-'], status: 'invited' },
        { title: 'Fatouma Abdi', sub: 'f.abdi@exemple.dj', cols: ['Scolarité', 'Administration', 'Il y a 3 jours'], status: 'active', colors: ['#FFC35C', '#E07B12'] },
        { title: 'Ibrahim Youssouf', sub: 'ibrahim.y@exemple.dj', cols: ['Apprenant', 'Licence 1 MGT', 'Il y a 2 mois'], status: 'off' },
      ],
    },
  },

  reports: {
    rowIcon: FileBarChart,
    nav: [
      { items: [dash] },
      { title: sec('Rapports', 'Reports'), items: [
        { slug: 'pedagogie', label: T('Pédagogie', 'Teaching'), icon: BookOpen },
        { slug: 'assiduite', label: T('Assiduité', 'Attendance'), icon: CalendarDays },
        { slug: 'exports', label: T('Exports', 'Exports'), icon: Download },
      ] },
    ],
    kpis: [
      { label: T('Rapports disponibles', 'Available reports'), value: '12', icon: 'chart' },
      { label: T('Taux de complétion', 'Completion rate'), value: '64 %', icon: 'book' },
      { label: T('Assiduité moyenne', 'Average attendance'), value: '86 %', icon: 'users' },
      { label: T('Exports ce mois', 'Exports this month'), value: '7', icon: 'clipboard' },
    ],
    chart: { title: T('Taux de complétion par mois (%)', 'Completion rate per month (%)'), data: months([0, 0, 21, 38, 55, 64]) },
    activity: [
      { who: 'Dr Djilani', what: T('a exporté le rapport de novembre', 'exported the November report'), when: h3, color: '#16867A' },
      { who: 'Système', what: T("a mis à jour les chiffres d'assiduité", 'updated attendance figures'), when: yest, color: '#2563D6' },
    ],
    table: {
      title: T('Rapports', 'Reports'), newLabel: T('Nouveau rapport', 'New report'),
      firstCol: T('Rapport', 'Report'), cols: [T('Période', 'Period'), T('Format', 'Format'), T('Mis à jour', 'Updated')],
      statuses: { ready: { label: T('Prêt', 'Ready'), tone: 'green' }, running: { label: T('En calcul', 'Running'), tone: 'blue' }, old: { label: T('À actualiser', 'Outdated'), tone: 'amber' } },
      rows: [
        { title: 'Progression des apprenants', sub: 'Pédagogie', cols: ['Novembre 2026', 'Excel', '1 déc.'], status: 'ready' },
        { title: 'Assiduité aux classes virtuelles', sub: 'Assiduité', cols: ['Novembre 2026', 'PDF', '1 déc.'], status: 'ready', colors: ['#FF7EB6', '#D6336C'] },
        { title: 'Résultats des examens', sub: 'Évaluations', cols: ['Semestre 1', 'Excel', 'en cours'], status: 'running', colors: ['#FF8A7A', '#E0453A'] },
        { title: 'Activité des enseignants', sub: 'Pédagogie', cols: ['Octobre 2026', 'PDF', '2 nov.'], status: 'old', colors: ['#5BB8FF', '#2563D6'] },
        { title: 'Rapport qualité ISO 21001', sub: 'Qualité', cols: ['2025-2026', 'PDF', '15 sept.'], status: 'old', colors: ['#FFD86B', '#D49A0E'] },
      ],
    },
  },

  settings: {
    rowIcon: Settings2,
    nav: [
      { items: [dash] },
      { title: sec('Établissement', 'Institution'), items: [
        { slug: 'etablissement', label: T('Identité', 'Identity'), icon: Building2 },
        { slug: 'apparence', label: T('Apparence', 'Appearance'), icon: Palette },
        { slug: 'annees', label: T('Années et périodes', 'Years and periods'), icon: CalendarRange },
      ] },
      { title: sec('Sécurité', 'Security'), items: [
        { slug: 'securite', label: T('Connexion et sécurité', 'Sign-in and security'), icon: ShieldCheck },
        { slug: 'integrations', label: T('Intégrations', 'Integrations'), icon: UserCog },
      ] },
    ],
    kpis: [
      { label: T('Campus', 'Campuses'), value: '1', icon: 'layers' },
      { label: T('Langues actives', 'Active languages'), value: '3', icon: 'message' },
      { label: T('Année en cours', 'Current year'), value: '2026-2027', icon: 'calendar' },
      { label: T('Intégrations', 'Integrations'), value: '2 / 6', icon: 'settings' },
    ],
    chart: { title: T('Modifications de réglages par mois', 'Settings changes per month'), data: months([3, 1, 9, 4, 2, 5]) },
    activity: [
      { who: 'Dr Djilani', what: T("a changé la couleur d'accent", 'changed the accent colour'), when: yest, color: '#5D6B77' },
      { who: 'Dr Djilani', what: T("a ouvert l'année 2026-2027", 'opened year 2026-2027'), when: T('il y a 3 mois', '3 months ago'), color: '#14A37F' },
    ],
    table: {
      title: T('Réglages', 'Settings'),
      firstCol: T('Réglage', 'Setting'), cols: [T('Valeur', 'Value'), T('Modifié', 'Changed')],
      statuses: { on: { label: T('Actif', 'On'), tone: 'green' }, off: { label: T('Inactif', 'Off'), tone: 'gray' }, todo: { label: T('À configurer', 'To set up'), tone: 'amber' } },
      rows: [
        { title: "Nom de l'établissement", sub: 'Identité', cols: ['École de Management de Djibouti', 'sept.'], status: 'on' },
        { title: "Couleur d'accent", sub: 'Apparence', cols: ['Vert Kayddo', 'hier'], status: 'on' },
        { title: 'Langues', sub: 'Apparence', cols: ['Français, anglais, arabe', 'sept.'], status: 'on', colors: ['#7CA6FF', '#3B5BDB'] },
        { title: 'Double vérification à la connexion', sub: 'Sécurité', cols: ['Désactivée', '-'], status: 'todo', colors: ['#FFA26B', '#E0662A'] },
        { title: 'Visioconférence', sub: 'Intégrations', cols: ['Non reliée', '-'], status: 'off', colors: ['#FF7EB6', '#D6336C'] },
        { title: 'Base de données', sub: 'Intégrations', cols: ['Données d’exemple', '-'], status: 'todo', colors: ['#4FD1C5', '#16867A'] },
      ],
    },
  },

  support: {
    rowIcon: LifeBuoy,
    nav: [
      { items: [dash] },
      { title: sec('Assistance', 'Help'), items: [
        { slug: 'demandes', label: T('Demandes', 'Tickets'), icon: Ticket },
        { slug: 'faq', label: T('Questions fréquentes', 'FAQ'), icon: HelpCircle },
        { slug: 'guides', label: T('Guides', 'Guides'), icon: FolderOpen },
        { slug: 'contact', label: T('Contacter Kayddo', 'Contact Kayddo'), icon: Mail },
      ] },
    ],
    kpis: [
      { label: T('Demandes ouvertes', 'Open tickets'), value: '4', icon: 'support' },
      { label: T('Délai moyen de réponse', 'Average reply time'), value: '3 h', icon: 'calendar' },
      { label: T('Résolues ce mois', 'Solved this month'), value: '18', icon: 'clipboard' },
      { label: T('Satisfaction', 'Satisfaction'), value: '4,6 / 5', icon: 'chart' },
    ],
    chart: { title: T('Demandes par mois', 'Tickets per month'), data: months([6, 2, 14, 11, 9, 4]) },
    activity: [
      { who: 'Amina', what: T('a ouvert une demande sur un quiz', 'opened a ticket about a quiz'), when: h1, color: '#E0662A' },
      { who: 'Kayddo', what: T('a répondu à la demande D-1042', 'replied to ticket D-1042'), when: h3, color: '#14A37F' },
    ],
    table: {
      title: T('Demandes', 'Tickets'), newLabel: T('Nouvelle demande', 'New ticket'),
      firstCol: T('Demande', 'Ticket'), cols: [T('Demandeur', 'Requester'), T('Priorité', 'Priority'), T('Ouverte le', 'Opened')],
      statuses: { open: { label: T('Ouverte', 'Open'), tone: 'blue' }, wait: { label: T('En attente', 'Waiting'), tone: 'amber' }, solved: { label: T('Résolue', 'Solved'), tone: 'green' } },
      rows: [
        { title: 'Le quiz chapitre 3 ne se lance pas', sub: 'D-1048', cols: ['Amina Hassan', 'Haute', "Aujourd'hui"], status: 'open' },
        { title: "Ajouter un enseignant au Master LTI", sub: 'D-1046', cols: ['Scolarité', 'Normale', 'Hier'], status: 'open', colors: ['#5BB8FF', '#2563D6'] },
        { title: 'Vidéo du chapitre 4 trop lente', sub: 'D-1044', cols: ['Moussa Ali', 'Normale', '8 déc.'], status: 'wait', colors: ['#FF7EB6', '#D6336C'] },
        { title: 'Mot de passe oublié', sub: 'D-1042', cols: ['Hodan Omar', 'Basse', '7 déc.'], status: 'solved' },
        { title: 'Export Excel des notes', sub: 'D-1039', cols: ['A. Farah', 'Normale', '3 déc.'], status: 'solved', colors: ['#4FD1C5', '#16867A'] },
      ],
    },
  },
}

/** Menu du module « Programmes et cours » (pages dédiées). */
export const programsNav: NavSection[] = [
  { items: [dash] },
  { title: sec('Catalogue', 'Catalog'), items: [
    { slug: 'programmes', label: T('Programmes', 'Programs', 'البرامج'), icon: GraduationCap },
    { slug: 'cours', label: T('Cours', 'Courses', 'المقررات'), icon: BookOpen },
    { slug: 'lecons', label: T('Leçons et ressources', 'Lessons and resources', 'الدروس والموارد'), icon: FolderOpen },
  ] },
  { title: sec('Publication', 'Publishing'), items: [
    { slug: 'brouillons', label: T('Brouillons', 'Drafts', 'المسودات'), icon: PenLine },
    { slug: 'calendrier', label: T('Calendrier des cours', 'Course calendar', 'جدول الدروس'), icon: CalendarDays },
  ] },
]

export function moduleNav(id: string): NavSection[] {
  if (id === 'programs') return programsNav
  return moduleConfigs[id]?.nav ?? [{ items: [dash] }]
}
