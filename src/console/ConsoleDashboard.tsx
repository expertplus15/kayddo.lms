import { Link } from 'react-router-dom'
import { useI18n } from '@/i18n/I18nProvider'
import { supabase } from '@/lib/supabase'
import { ConsoleTitle } from './ConsoleLayout'
import { Card, Notice, SUB_STATUSES, SubBadge, fmtDate, fmtMoney, loc, must, statusText, useLoad, type Label } from './ui'

type Sub = {
  id: string; status: string; trial_ends_at: string | null; grace_ends_at: string | null
  tenant: { id: string; name: string } | null
  plan: { label: Label } | null
  price: { amount: number; currency: string; interval: string } | null
}
type Audit = { id: number; created_at: string; actor_email: string | null; action: string; table_name: string; impersonated_by: string | null }

export function ConsoleDashboard() {
  const { tx, lang } = useI18n()
  const { data, error } = useLoad(async () => {
    const db = supabase!
    const [tenants, subs, audit] = await Promise.all([
      db.from('tenants').select('id, status', { count: 'exact' }),
      db.from('subscriptions').select('id, status, trial_ends_at, grace_ends_at, tenant:tenants(id, name), plan:plans(label), price:prices(amount, currency, interval)'),
      db.from('audit_log').select('id, created_at, actor_email, action, table_name, impersonated_by').order('id', { ascending: false }).limit(8),
    ])
    return { tenants: must(tenants) as { id: string; status: string }[], subs: must(subs) as unknown as Sub[], audit: must(audit) as Audit[] }
  })

  if (error) return <Notice>{error}</Notice>
  if (!data) return <p className="text-sm text-muted">…</p>

  const byStatus = Object.fromEntries(SUB_STATUSES.map(s => [s, data.tenants.filter(t => t.status === s).length]))
  // Revenu mensuel estimé : abonnements actifs ayant un prix, ramenés au mois, par devise
  const mrr: Record<string, number> = {}
  for (const s of data.subs) {
    if (s.status !== 'active' || !s.price) continue
    mrr[s.price.currency] = (mrr[s.price.currency] ?? 0) + (s.price.interval === 'year' ? Number(s.price.amount) / 12 : Number(s.price.amount))
  }
  const soon = Date.now() + 7 * 86400000
  const ending = data.subs.filter(s =>
    (s.status === 'trial' && s.trial_ends_at && new Date(s.trial_ends_at).getTime() < soon) ||
    (s.status === 'grace' && s.grace_ends_at && new Date(s.grace_ends_at).getTime() < soon))

  return (
    <>
      <ConsoleTitle
        title={tx({ fr: 'Tableau de bord', en: 'Dashboard', ar: 'لوحة القيادة' })}
        subtitle={tx({ fr: 'Vue d’ensemble des clients et des abonnements', en: 'Overview of clients and subscriptions', ar: 'نظرة عامة على العملاء والاشتراكات' })}
      />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Kpi label={tx({ fr: 'Clients', en: 'Clients', ar: 'العملاء' })} value={data.tenants.length} />
        <Kpi label={tx(statusText.active)} value={byStatus.active} />
        <Kpi label={tx(statusText.trial)} value={byStatus.trial} />
        <Kpi
          label={tx({ fr: 'Revenu mensuel estimé', en: 'Estimated monthly revenue', ar: 'الإيراد الشهري المقدر' })}
          value={Object.keys(mrr).length ? Object.entries(mrr).map(([c, a]) => fmtMoney(a, c, lang)).join(' · ') : '—'}
        />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Card title={tx({ fr: 'Échéances dans les 7 jours', en: 'Due within 7 days', ar: 'مستحقة خلال 7 أيام' })}>
          {ending.length === 0 ? (
            <p className="text-sm text-muted">{tx({ fr: 'Aucun essai ni délai de grâce ne se termine bientôt.', en: 'No trial or grace period ends soon.', ar: 'لا توجد فترة تجربة أو سماح تنتهي قريبًا.' })}</p>
          ) : (
            <ul className="divide-y divide-line text-sm">
              {ending.map(s => (
                <li key={s.id} className="flex items-center gap-3 py-2.5">
                  <Link to={`/console/clients/${s.tenant?.id}`} className="font-semibold text-ink hover:underline">{s.tenant?.name}</Link>
                  <span className="text-muted">{loc(s.plan?.label, lang)}</span>
                  <span className="ms-auto text-muted">{fmtDate(s.status === 'trial' ? s.trial_ends_at : s.grace_ends_at, lang)}</span>
                  <SubBadge status={s.status} />
                </li>
              ))}
            </ul>
          )}
        </Card>
        <Card
          title={tx({ fr: 'Dernières actions', en: 'Latest actions', ar: 'آخر الإجراءات' })}
          action={<Link to="/console/journal" className="text-sm font-semibold text-kgreen-deep hover:underline">{tx({ fr: 'Tout le journal', en: 'Full log', ar: 'السجل كاملًا' })}</Link>}
        >
          <ul className="divide-y divide-line text-sm">
            {data.audit.map(a => (
              <li key={a.id} className="flex items-center gap-3 py-2">
                <span className="w-14 font-mono text-xs text-muted">{a.action}</span>
                <span className="text-ink">{a.table_name}</span>
                {a.impersonated_by && <span className="rounded-full bg-[#FFF4DE] px-2 py-0.5 text-[11px] font-semibold text-[#9A6200]">{tx({ fr: 'pour le client', en: 'as client', ar: 'نيابة عن العميل' })}</span>}
                <span className="ms-auto truncate text-xs text-muted">{a.actor_email ?? tx({ fr: 'système', en: 'system', ar: 'النظام' })} · {fmtDate(a.created_at, lang, true)}</span>
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </>
  )
}

function Kpi({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="kpi-card rounded-2xl px-5 py-4">
      <p className="text-[13px] text-ink-2">{label}</p>
      <p className="mt-1 font-display text-2xl font-bold text-ink">{value}</p>
    </div>
  )
}
