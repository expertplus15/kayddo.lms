import { Search } from 'lucide-react'
import { useOutletContext } from 'react-router-dom'
import { CoursesTable } from '@/components/CoursesTable'
import { Icon } from '@/components/Icon'
import { KpiCard } from '@/components/KpiCard'
import { useTenant } from '@/tenant/TenantProvider'
import { courses, moduleKpis, recentActivity, weeklyLessons } from '@/data/mock'
import type { ModuleDef } from '@/data/modules'
import { useI18n } from '@/i18n/I18nProvider'
import { ComingSoon } from './ComingSoon'

function longDate(lang: string) {
  const locale = lang === 'ar' ? 'ar-DJ' : lang === 'en' ? 'en-GB' : 'fr-FR'
  return new Intl.DateTimeFormat(locale, { weekday: 'long', day: 'numeric', month: 'long' }).format(new Date())
}

export function ModuleDashboard() {
  const module = useOutletContext<ModuleDef>()
  const { t, lang } = useI18n()
  const { name: tenantName } = useTenant()
  if (!module.ready) return <ComingSoon />

  const max = Math.max(...weeklyLessons.map(d => d.value))

  return (
    <div className="mx-auto max-w-[1240px] space-y-6">
      <section className="glass relative overflow-hidden rounded-2xl px-6 py-5">
        <Icon name={module.icon} size={150} stroke="var(--accent)" width={1.2} className="pointer-events-none absolute -end-4 -top-6 opacity-[.07]" />
        <h1 className="font-display text-2xl font-bold">{t(module.label)}</h1>
        <span className="mt-1.5 block h-1 w-12 rounded-full bg-kgreen" />
        <p className="mt-2 text-sm text-muted">{longDate(lang)} · {tenantName}</p>
      </section>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard label={t('kpi.publishedCourses')} value={moduleKpis.publishedCourses} icon="book" />
        <KpiCard label={t('kpi.programs')} value={moduleKpis.programs} icon="layers" />
        <KpiCard label={t('kpi.enrolled')} value={moduleKpis.enrolled} icon="users" />
        <KpiCard label={t('kpi.hours')} value={`${moduleKpis.hours} h`} icon="calendar" />
      </div>

      <div className="grid gap-4 lg:grid-cols-[1.4fr_1fr]">
        <section className="glass rounded-2xl p-5">
          <div className="mb-4 flex items-center justify-between gap-3">
            <h2 className="font-display font-bold">{t('mod.chart.title')}</h2>
            <span className="rounded-full bg-[#FFF4DE] px-2.5 py-1 text-[11px] font-semibold text-[#9A6200]">{t('mod.chart.sample')}</span>
          </div>
          <div className="flex h-48 items-end gap-3">
            {weeklyLessons.map(d => (
              <div key={d.day} className="flex flex-1 flex-col items-center gap-2">
                <span className="text-xs font-semibold text-ink-2">{d.value}</span>
                <span
                  className="w-full max-w-10 rounded-t-lg"
                  style={{ height: `${(d.value / max) * 140}px`, background: 'linear-gradient(180deg, #2BD39A 0%, var(--accent) 60%, #0E7C66 100%)', boxShadow: 'inset 0 1px 0 rgba(255,255,255,.45)' }}
                />
                <span className="text-xs text-muted">{d.day}</span>
              </div>
            ))}
          </div>
        </section>

        <section className="glass rounded-2xl p-5">
          <div className="mb-3 flex items-center justify-between gap-2">
            <h2 className="font-display font-bold">{t('mod.activity')}</h2>
            <div className="flex items-center gap-2">
              <span className="flex items-center gap-1.5 rounded-lg bg-white px-2 py-1 text-xs text-muted ring-1 ring-line"><Search size={13} /> {t('mod.activity.search')}</span>
              <span className="rounded-lg bg-white px-2 py-1 text-xs font-semibold text-ink-2 ring-1 ring-line">{t('mod.activity.all')}</span>
            </div>
          </div>
          <ul className="space-y-3">
            {recentActivity.map((a, i) => (
              <li key={i} className="flex gap-3">
                <span className="mt-1.5 size-2.5 shrink-0 rounded-full" style={{ background: a.color }} />
                <div className="text-sm">
                  <p><span className="font-semibold">{a.who}</span> <span className="text-ink-2">{a.what}</span></p>
                  <p className="text-xs text-muted">{a.when}</p>
                </div>
              </li>
            ))}
          </ul>
        </section>
      </div>

      <CoursesTable rows={courses} />
    </div>
  )
}
