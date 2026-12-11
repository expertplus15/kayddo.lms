import { Fragment, useState } from 'react'
import { useI18n } from '@/i18n/I18nProvider'
import { supabase } from '@/lib/supabase'
import { ConsoleTitle } from './ConsoleLayout'
import { Button, Card, Input, Notice, Select, fmtDate, must, useLoad } from './ui'

type Row = {
  id: number; created_at: string; actor_email: string | null; impersonated_by: string | null; action: string
  table_name: string; record_id: string | null; old_data: unknown; new_data: unknown
  tenant: { name: string } | null
}
const PAGE = 50

/** Journal en ajout seul : personne ne peut le modifier ni l'effacer, même le super admin. */
export function AuditPage() {
  const { tx, lang } = useI18n()
  const [table, setTable] = useState('')
  const [who, setWho] = useState('')
  const [limit, setLimit] = useState(PAGE)
  const [openId, setOpenId] = useState<number | null>(null)
  const { data, error } = useLoad(async () => {
    let q = supabase!.from('audit_log')
      .select('id, created_at, actor_email, impersonated_by, action, table_name, record_id, old_data, new_data, tenant:tenants(name)')
      .order('id', { ascending: false }).limit(limit)
    if (table) q = q.eq('table_name', table)
    if (who) q = q.ilike('actor_email', `%${who}%`)
    return must(await q) as unknown as Row[]
  }, [table, who, limit])

  const tables = ['tenants', 'tenant_domains', 'tenant_branding', 'tenant_members', 'invitations', 'roles', 'role_permissions',
    'platform_admins', 'plans', 'plan_features', 'plan_limits', 'prices', 'subscriptions', 'invoices', 'payments',
    'payment_providers', 'coupons', 'feature_flags', 'impersonation_sessions']

  return (
    <>
      <ConsoleTitle
        title={tx({ fr: 'Journal', en: 'Audit log', ar: 'السجل' })}
        subtitle={tx({ fr: 'Toutes les modifications, avec leur auteur. Le journal ne peut être ni modifié ni effacé.', en: 'Every change, with its author. The log cannot be edited or deleted.', ar: 'كل التعديلات مع أصحابها. لا يمكن تعديل السجل أو حذفه.' })}
      />
      <Card>
        <div className="mb-4 flex flex-wrap gap-2">
          <Select className="max-w-56" value={table} onChange={e => setTable(e.target.value)}>
            <option value="">{tx({ fr: 'Toutes les tables', en: 'All tables', ar: 'كل الجداول' })}</option>
            {tables.map(t => <option key={t}>{t}</option>)}
          </Select>
          <Input className="max-w-64" placeholder={tx({ fr: 'Auteur (adresse)', en: 'Author (email)', ar: 'المؤلف (البريد)' })} value={who} onChange={e => setWho(e.target.value)} />
        </div>
        {error && <Notice>{error}</Notice>}
        {!data ? <p className="text-sm text-muted">…</p> : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="text-xs text-muted uppercase">
                <tr className="border-b border-line">
                  <th className="py-2 text-start font-semibold">{tx({ fr: 'Date', en: 'Date', ar: 'التاريخ' })}</th>
                  <th className="py-2 text-start font-semibold">{tx({ fr: 'Auteur', en: 'Author', ar: 'المؤلف' })}</th>
                  <th className="py-2 text-start font-semibold">{tx({ fr: 'Action', en: 'Action', ar: 'الإجراء' })}</th>
                  <th className="py-2 text-start font-semibold">{tx({ fr: 'Client', en: 'Client', ar: 'العميل' })}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {data.map(r => (
                  <Fragment key={r.id}>
                    <tr className="cursor-pointer hover:bg-black/[.02]" onClick={() => setOpenId(openId === r.id ? null : r.id)}>
                      <td className="py-2.5 whitespace-nowrap text-muted">{fmtDate(r.created_at, lang, true)}</td>
                      <td className="py-2.5">
                        {r.actor_email ?? tx({ fr: 'système', en: 'system', ar: 'النظام' })}
                        {r.impersonated_by && <span className="ms-2 rounded-full bg-[#FFF4DE] px-2 py-0.5 text-[11px] font-semibold text-[#9A6200]">{tx({ fr: 'pour le client', en: 'as client', ar: 'نيابة عن العميل' })}</span>}
                      </td>
                      <td className="py-2.5"><span className="font-mono text-xs text-muted">{r.action}</span> {r.table_name}</td>
                      <td className="py-2.5 text-ink-2">{r.tenant?.name ?? '—'}</td>
                    </tr>
                    {openId === r.id && (
                      <tr>
                        <td colSpan={4} className="bg-page/60 p-3">
                          <div className="grid gap-3 md:grid-cols-2">
                            <pre className="overflow-auto rounded-xl bg-white p-3 text-xs ring-1 ring-line">{JSON.stringify(r.old_data, null, 2) ?? '—'}</pre>
                            <pre className="overflow-auto rounded-xl bg-white p-3 text-xs ring-1 ring-line">{JSON.stringify(r.new_data, null, 2) ?? '—'}</pre>
                          </div>
                        </td>
                      </tr>
                    )}
                  </Fragment>
                ))}
              </tbody>
            </table>
            {data.length === limit && (
              <div className="mt-4"><Button variant="ghost" onClick={() => setLimit(limit + PAGE)}>{tx({ fr: 'Voir plus', en: 'Show more', ar: 'عرض المزيد' })}</Button></div>
            )}
          </div>
        )}
      </Card>
    </>
  )
}
