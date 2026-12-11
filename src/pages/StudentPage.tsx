import { Award, CalendarClock, PlayCircle, Video } from 'lucide-react'
import { Link } from 'react-router-dom'
import { KalyFloating } from '@/components/KalyRobot'
import { LangSwitch } from '@/components/LangSwitch'
import { tileBackground, Tile3D } from '@/components/Tile3D'
import { PoweredBy, Wordmark } from '@/components/Wordmark'
import { student } from '@/data/mock'
import { useI18n } from '@/i18n/I18nProvider'
import type { Key } from '@/i18n/dict'
import { BookOpen } from 'lucide-react'
import { cn } from '@/lib/cn'

const tabs: Key[] = ['student.tabs.home', 'student.tabs.courses', 'student.tabs.evaluations', 'student.tabs.calendar', 'student.tabs.messages']

export function StudentPage() {
  const { t } = useI18n()
  const c = student.current
  return (
    <div className="min-h-screen pb-28">
      <header className="glass sticky top-0 z-30 border-x-0 border-t-0">
        <div className="mx-auto flex h-16 max-w-[1120px] items-center gap-4 px-4">
          <Link to="/" className="flex items-center gap-2"><Wordmark className="text-xl" /><span className="text-sm font-semibold text-ink-2">LMS</span></Link>
          <nav className="hidden flex-1 justify-center gap-1 md:flex">
            {tabs.map((k, i) => (
              <button key={k} className={cn('rounded-full px-3.5 py-1.5 text-sm font-semibold', i === 0 ? 'bg-ink text-white' : 'text-ink-2 hover:bg-black/5')}>{t(k)}</button>
            ))}
          </nav>
          <div className="ms-auto flex items-center gap-2">
            <LangSwitch />
            <span className="grid size-9 place-items-center rounded-full bg-kgreen font-display text-sm font-bold text-white">AM</span>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-[1120px] space-y-6 px-4 py-6">
        <h1 className="font-display text-3xl font-bold">{t('home.hello', { name: student.name })}</h1>

        <section className="relative overflow-hidden rounded-3xl p-6 text-white shadow-[0_18px_30px_-14px_rgba(14,124,102,.6)]" style={{ background: tileBackground(c.colors) }}>
          <span className="tile-gloss pointer-events-none absolute inset-x-3 top-2 h-1/2 opacity-60" />
          <div className="relative flex flex-wrap items-center gap-6">
            <div className="min-w-0 flex-1">
              <p className="text-xs font-bold tracking-wider text-white/75">{t('student.inProgress')}</p>
              <h2 className="mt-1 font-display text-2xl font-bold">{c.title}</h2>
              <p className="text-white/85">{c.lesson}</p>
              <div className="mt-4 flex items-center gap-3">
                <span className="h-2 w-56 overflow-hidden rounded-full bg-white/25"><span className="block h-full rounded-full bg-white" style={{ width: `${c.progress}%` }} /></span>
                <span className="text-sm font-semibold">{c.progress}%</span>
              </div>
            </div>
            <button className="flex items-center gap-2 rounded-2xl bg-white px-5 py-3 font-semibold text-kgreen-deep shadow-lg">
              <PlayCircle size={20} /> {t('student.continue')}
            </button>
          </div>
        </section>

        <div className="grid gap-5 lg:grid-cols-[1.5fr_1fr]">
          <section className="glass rounded-3xl p-5">
            <h2 className="mb-4 font-display text-lg font-bold">{t('student.myCourses')}</h2>
            <div className="grid gap-3 sm:grid-cols-2">
              {student.courses.map(co => (
                <article key={co.id} className="group overflow-hidden rounded-2xl bg-white ring-1 ring-line">
                  <div className="relative h-16" style={{ background: tileBackground(co.colors) }}>
                    <span className="absolute bottom-[-18px] start-4"><Tile3D colors={co.colors} size={40} radius={12}><BookOpen size={18} /></Tile3D></span>
                  </div>
                  <div className="px-4 pt-6 pb-4">
                    <p className="font-semibold">{co.title}</p>
                    <p className="text-xs text-muted">{co.teacher} · {co.code}</p>
                    <div className="mt-3 flex items-center gap-2">
                      <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-line"><span className="block h-full rounded-full bg-kgreen" style={{ width: `${co.progress ?? 0}%` }} /></span>
                      <span className="text-xs font-semibold text-ink-2">{co.progress ?? 0}%</span>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </section>

          <div className="space-y-5">
            <section className="glass rounded-3xl p-5">
              <h2 className="mb-3 flex items-center gap-2 font-display font-bold"><CalendarClock size={18} className="text-kgreen" /> {t('student.dueSoon')}</h2>
              <ul className="space-y-3">
                {student.dueSoon.map(d => (
                  <li key={d.title} className="rounded-xl bg-white px-4 py-3 ring-1 ring-line">
                    <p className="font-semibold">{d.title}</p>
                    <p className="text-xs text-muted">{d.course} · <span className="font-semibold text-[#9A6200]">{d.due}</span></p>
                  </li>
                ))}
              </ul>
            </section>
            <section className="glass flex items-center gap-4 rounded-3xl p-5">
              <Tile3D colors={['#FF7EB6', '#D6336C']} size={52} radius={16}><Video size={22} /></Tile3D>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-semibold text-muted">{t('student.liveClass')}</p>
                <p className="font-semibold">{student.liveClass.title}</p>
                <p className="text-xs text-ink-2">{student.liveClass.time}</p>
              </div>
              <button className="brand-3d rounded-xl px-4 py-2 text-sm font-semibold text-white">{t('student.join')}</button>
            </section>
            <section className="kpi-card flex items-center gap-4 rounded-3xl p-5">
              <Tile3D colors={['#FFD86B', '#D49A0E']} size={52} radius={16}><Award size={22} /></Tile3D>
              <div>
                <p className="font-display font-bold">{t('student.certificates', { n: student.certificates })}</p>
                <button className="text-sm font-semibold text-kgreen-deep hover:underline">{t('student.seeCertificates')}</button>
              </div>
            </section>
          </div>
        </div>
        <div className="text-center"><PoweredBy label={t('common.poweredBy')} /></div>
      </main>
      <KalyFloating message={t('kaly.student')} />
    </div>
  )
}
