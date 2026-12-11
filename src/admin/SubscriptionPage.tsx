import { Check, Lock } from 'lucide-react'
import { ConsoleTitle } from '@/console/ConsoleLayout'
import { Card, LIMIT_KEYS, Notice, SubBadge, fmtDate, fmtMoney, limitText, loc, modeText, must, useLoad } from '@/console/ui'
import { allModules } from '@/data/modules'
import { useI18n } from '@/i18n/I18nProvider'
import { supabase } from '@/lib/supabase'
import { useTenant } from '@/tenant/TenantProvider'

type Invoice = { id: string; number: string; currency: string; amount: number; status: string; due_at: string | null; paid_at: string | null; created_at: string }

/** Abonnement : plan, état, dates, consommation et factures, en lecture seule (géré par Kayddo). */
export function SubscriptionPage() {
  const tenant = useTenant()
  const { tx, lang, t } = useI18n()
  const ctx = tenant.ctx!
  const sub = ctx.subscription
  const { data: invoices, error } = useLoad(async () =>
    must(await supabase!.from('invoices').select('id, number, currency, amount, status, due_at, paid_at, created_at')
      .eq('tenant_id', ctx.tenant.id).order('created_at', { ascending: false }).limit(24)) as Invoice[], [ctx.tenant.id])

  const invoiceStatus: Record<string, string> = {
    draft: tx({ fr: 'Brouillon', en: 'Draft', ar: 'مسودة' }), open: tx({ fr: 'À payer', en: 'Due', ar: 'مستحقة' }),
    paid: tx({ fr: 'Payée', en: 'Paid', ar: 'مدفوعة' }), void: tx({ fr: 'Annulée', en: 'Void', ar: 'ملغاة' }),
  }

  return (
    <>
      <ConsoleTitle
        title={tx({ fr: 'Abonnement', en: 'Subscription', ar: 'الاشتراك' })}
        subtitle={tx({ fr: 'Pour changer de plan, contactez Kayddo.', en: 'To change plan, contact Kayddo.', ar: 'لتغيير الخطة، تواصل مع Kayddo.' })}
      />
      <div className="grid gap-5 lg:grid-cols-2">
        <Card title={tx({ fr: 'Votre plan', en: 'Your plan', ar: 'خطتك' })} action={sub && <SubBadge status={sub.status} />}>
          {!ctx.plan ? <p className="text-sm text-muted">{tx({ fr: 'Aucun abonnement en cours.', en: 'No current subscription.', ar: 'لا يوجد اشتراك حالي.' })}</p> : (
            <dl className="grid grid-cols-2 gap-3 text-sm">
              <div><dt className="text-xs text-muted">{tx({ fr: 'Plan', en: 'Plan', ar: 'الخطة' })}</dt><dd className="font-semibold text-ink">{loc(ctx.plan.label, lang) || ctx.plan.key}</dd></div>
              <div><dt className="text-xs text-muted">{tx({ fr: 'Mode', en: 'Mode', ar: 'النمط' })}</dt><dd className="font-semibold text-ink">{ctx.plan.mode in modeText ? tx(modeText[ctx.plan.mode as 'academic' | 'formation']) : ctx.plan.mode}</dd></div>
              {sub?.trial_ends_at && <div><dt className="text-xs text-muted">{tx({ fr: 'Fin de l\'essai', en: 'Trial ends', ar: 'نهاية التجربة' })}</dt><dd className="font-semibold text-ink">{fmtDate(sub.trial_ends_at, lang)}</dd></div>}
              {sub?.current_period_end && <div><dt className="text-xs text-muted">{tx({ fr: 'Renouvellement', en: 'Renewal', ar: 'التجديد' })}</dt><dd className="font-semibold text-ink">{fmtDate(sub.current_period_end, lang)}</dd></div>}
              {sub?.grace_ends_at && <div><dt className="text-xs text-muted">{tx({ fr: 'Fin du délai de grâce', en: 'Grace period ends', ar: 'نهاية فترة السماح' })}</dt><dd className="font-semibold text-[#9A6200]">{fmtDate(sub.grace_ends_at, lang)}</dd></div>}
            </dl>
          )}
        </Card>

        <Card title={tx({ fr: 'Limites du plan', en: 'Plan limits', ar: 'حدود الخطة' })}>
          <ul className="space-y-3 text-sm">
            {LIMIT_KEYS.filter(k => ctx.limits && k in ctx.limits).map(k => {
              const max = ctx.limits![k]
              const used = ctx.usage?.[k] ?? (k === 'max_users' ? undefined : 0)
              const pct = max && used != null ? Math.min(100, Math.round((used / max) * 100)) : 0
              return (
                <li key={k}>
                  <div className="flex justify-between"><span className="text-ink-2">{tx(limitText[k])}</span>
                    <span className="font-semibold text-ink">{used != null ? `${used} / ` : ''}{max ?? tx({ fr: 'illimité', en: 'unlimited', ar: 'غير محدود' })}</span></div>
                  {max != null && used != null && <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-black/5"><div className="h-full rounded-full" style={{ width: `${pct}%`, background: pct >= 90 ? '#B42318' : 'var(--accent)' }} /></div>}
                </li>
              )
            })}
            {!ctx.limits || Object.keys(ctx.limits).length === 0 ? <li className="text-muted">—</li> : null}
          </ul>
        </Card>

        <Card title={tx({ fr: 'Modules', en: 'Modules', ar: 'الوحدات' })} className="lg:col-span-2">
          <ul className="grid gap-2 text-sm sm:grid-cols-2 lg:grid-cols-3">
            {allModules.map(m => {
              const ok = tenant.moduleAllowed(m.id)
              return (
                <li key={m.id} className={`flex items-center gap-2 ${ok ? 'text-ink' : 'text-muted'}`}>
                  {ok ? <Check size={15} className="text-[#0E7C66]" /> : <Lock size={14} />} {t(m.label)}
                </li>
              )
            })}
          </ul>
        </Card>

        <Card title={tx({ fr: 'Factures', en: 'Invoices', ar: 'الفواتير' })} className="lg:col-span-2">
          {error && <Notice>{error}</Notice>}
          {!invoices ? <p className="text-sm text-muted">…</p> : invoices.length === 0 ? <p className="text-sm text-muted">{tx({ fr: 'Aucune facture.', en: 'No invoices.', ar: 'لا توجد فواتير.' })}</p> : (
            <table className="w-full text-sm">
              <tbody className="divide-y divide-line">
                {invoices.map(i => (
                  <tr key={i.id}>
                    <td className="py-2 font-semibold text-ink">{i.number}</td>
                    <td className="py-2 text-ink-2">{fmtDate(i.created_at, lang)}</td>
                    <td className="py-2 text-end">{fmtMoney(Number(i.amount), i.currency, lang)}</td>
                    <td className="py-2 text-end text-ink-2">{invoiceStatus[i.status] ?? i.status}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </Card>
      </div>
    </>
  )
}
