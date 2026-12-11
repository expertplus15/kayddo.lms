import { Search } from 'lucide-react'
import { useOutletContext, useParams } from 'react-router-dom'
import { BarChart } from '@/components/BarChart'
import { GenericTable } from '@/components/GenericTable'
import { Icon } from '@/components/Icon'
import { KpiCard } from '@/components/KpiCard'
import { PageHeader } from '@/components/PageHeader'
import { useTenant } from '@/tenant/TenantProvider'
import { moduleConfigs } from '@/data/moduleConfigs'
import type { ModuleDef } from '@/data/modules'
import { useI18n } from '@/i18n/I18nProvider'
import { ComingSoon } from './ComingSoon'

function longDate(lang: string) {
  const locale = lang === 'ar' ? 'ar-DJ' : lang === 'en' ? 'en-GB' : 'fr-FR'
  return new Intl.DateTimeFormat(locale, { weekday: 'long', day: 'numeric', month: 'long' }).format(new Date())
}

/** Tableau de bord d'un module, construit à partir de sa configuration. */
export function GenericDashboard() {
  const module = useOutletContext<ModuleDef>()
  const { t, tx, lang } = useI18n()
  const { name: tenantName } = useTenant()
  const cfg = moduleConfigs[module.id]
  if (!cfg) return <ComingSoon />

  return (
    <div className="mx-auto max-w-[1240px] space-y-6">
      <section className="glass relative overflow-hidden rounded-2xl px-6 py-5">
        <Icon name={module.icon} size={150} stroke="var(--accent)" width={1.2} className="pointer-events-none absolute -end-4 -top-6 opacity-[.07]" />
        <h1 className="font-display text-2xl font-bold">{t(module.label)}</h1>
        <span className="mt-1.5 block h-1 w-12 rounded-full bg-kgreen" />
        <p className="mt-2 text-sm text-muted">{longDate(lang)} · {tenantName}</p>
      </section>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {cfg.kpis.map((k, i) => <KpiCard key={i} label={tx(k.label)} value={k.value} icon={k.icon} />)}
      </div>

      <div className="grid gap-4 lg:grid-cols-[1.4fr_1fr]">
        <section className="glass rounded-2xl p-5">
          <div className="mb-4 flex items-center justify-between gap-3">
            <h2 className="font-display font-bold">{tx(cfg.chart.title)}</h2>
            <span className="rounded-full bg-[#FFF4DE] px-2.5 py-1 text-[11px] font-semibold text-[#9A6200]">{t('mod.chart.sample')}</span>
          </div>
          <BarChart data={cfg.chart.data.map(d => ({ label: tx(d.label), value: d.value }))} />
        </section>

        <section className="glass rounded-2xl p-5">
          <div className="mb-3 flex items-center justify-between gap-2">
            <h2 className="font-display font-bold">{t('mod.activity')}</h2>
            <span className="flex items-center gap-1.5 rounded-lg bg-white px-2 py-1 text-xs text-muted ring-1 ring-line"><Search size={13} /> {t('mod.activity.search')}</span>
          </div>
          <ul className="space-y-3">
            {cfg.activity.map((a, i) => (
              <li key={i} className="flex gap-3">
                <span className="mt-1.5 size-2.5 shrink-0 rounded-full" style={{ background: a.color }} />
                <div className="text-sm">
                  <p><span className="font-semibold">{a.who}</span> <span className="text-ink-2">{tx(a.what)}</span></p>
                  <p className="text-xs text-muted">{tx(a.when)}</p>
                </div>
              </li>
            ))}
          </ul>
        </section>
      </div>

      <GenericTable def={cfg.table} icon={cfg.rowIcon} colors={module.colors} />
    </div>
  )
}

/** Page interne d'un module : en-tête et tableau du module, ou « bientôt ». */
export function GenericSubPage() {
  const module = useOutletContext<ModuleDef>()
  const { page = '' } = useParams()
  const { t, tx } = useI18n()
  const cfg = moduleConfigs[module.id]
  const item = cfg?.nav.flatMap(s => s.items).find(i => i.slug === page)
  if (!cfg || !item) return <ComingSoon />
  return (
    <div className="mx-auto max-w-[1240px] space-y-6">
      <PageHeader title={tx(item.label)} subtitle={`${t(module.label)} · ${t('page.generic.soon')}`} />
      <GenericTable def={cfg.table} icon={cfg.rowIcon} colors={module.colors} />
    </div>
  )
}
