import { useState } from 'react'
import { ConsoleTitle } from '@/console/ConsoleLayout'
import { Button, Card, Notice, fmtDate, must, useLoad } from '@/console/ui'
import { useI18n } from '@/i18n/I18nProvider'
import { supabase } from '@/lib/supabase'
import { useTenant } from '@/tenant/TenantProvider'

type Row = { id: number; occurred_at: string; actor_email: string | null; impersonated_by: string | null; action: string; table_name: string }
const PAGE = 50

const tableText: Record<string, { fr: string; en: string; ar: string }> = {
  tenants: { fr: 'Établissement', en: 'Institution', ar: 'المؤسسة' },
  tenant_branding: { fr: 'Image', en: 'Branding', ar: 'الهوية البصرية' },
  tenant_domains: { fr: 'Adresses web', en: 'Web addresses', ar: 'عناوين الويب' },
  tenant_members: { fr: 'Membres', en: 'Members', ar: 'الأعضاء' },
  invitations: { fr: 'Invitations', en: 'Invitations', ar: 'الدعوات' },
  roles: { fr: 'Rôles', en: 'Roles', ar: 'الأدوار' },
  role_permissions: { fr: 'Droits des rôles', en: 'Role rights', ar: 'صلاحيات الأدوار' },
  subscriptions: { fr: 'Abonnement', en: 'Subscription', ar: 'الاشتراك' },
  invoices: { fr: 'Factures', en: 'Invoices', ar: 'الفواتير' },
}

/** Journal de l'établissement : qui a changé quoi (lecture seule). */
export function AdminAuditPage() {
  const tenant = useTenant()
  const { tx, lang } = useI18n()
  const id = tenant.ctx!.tenant.id
  const [limit, setLimit] = useState(PAGE)
  const { data, error } = useLoad(async () =>
    must(await supabase!.from('audit_log').select('id, occurred_at, actor_email, impersonated_by, action, table_name')
      .eq('tenant_id', id).order('id', { ascending: false }).limit(limit)) as Row[], [id, limit])

  const actionText: Record<string, string> = {
    INSERT: tx({ fr: 'Ajout', en: 'Added', ar: 'إضافة' }), UPDATE: tx({ fr: 'Modification', en: 'Changed', ar: 'تعديل' }), DELETE: tx({ fr: 'Suppression', en: 'Removed', ar: 'حذف' }),
  }

  return (
    <>
      <ConsoleTitle title={tx({ fr: 'Journal', en: 'Audit log', ar: 'السجل' })}
        subtitle={tx({ fr: 'Chaque changement fait dans votre espace, avec son auteur.', en: 'Every change made in your workspace, with its author.', ar: 'كل تغيير في مساحتك مع صاحبه.' })} />
      <Card>
        {error && <Notice>{error}</Notice>}
        {!data ? <p className="text-sm text-muted">…</p> : data.length === 0 ? <p className="text-sm text-muted">—</p> : (
          <table className="w-full text-sm">
            <tbody className="divide-y divide-line">
              {data.map(r => (
                <tr key={r.id}>
                  <td className="py-2 pe-3 whitespace-nowrap text-ink-2">{fmtDate(r.occurred_at, lang, true)}</td>
                  <td className="py-2 pe-3 text-ink">{r.actor_email ?? '—'}{r.impersonated_by && <span className="ms-1 text-xs text-muted">({tx({ fr: 'support Kayddo', en: 'Kayddo support', ar: 'دعم Kayddo' })})</span>}</td>
                  <td className="py-2 pe-3 text-ink-2">{actionText[r.action] ?? r.action}</td>
                  <td className="py-2 text-ink-2">{tableText[r.table_name] ? tx(tableText[r.table_name]) : r.table_name}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        {data && data.length >= limit && <div className="mt-4 text-center"><Button variant="ghost" onClick={() => setLimit(l => l + PAGE)}>{tx({ fr: 'Voir plus', en: 'Show more', ar: 'عرض المزيد' })}</Button></div>}
      </Card>
    </>
  )
}
