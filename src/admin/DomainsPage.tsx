import { CheckCircle2, Clock, Plus, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { ConsoleTitle } from '@/console/ConsoleLayout'
import { Button, Card, Field, Input, Notice, fmtDate, must, useLoad } from '@/console/ui'
import { useI18n } from '@/i18n/I18nProvider'
import { supabase } from '@/lib/supabase'
import { useTenant } from '@/tenant/TenantProvider'
import { errText } from './errors'

type Domain = { id: string; hostname: string; is_primary: boolean; verified_at: string | null; created_at: string }

/** Adresses web : l'adresse Kayddo de l'établissement et ses adresses personnalisées. */
export function DomainsPage() {
  const tenant = useTenant()
  const { tx, lang } = useI18n()
  const id = tenant.ctx!.tenant.id
  const canManage = tenant.can('tenant.settings.manage')
  const [host, setHost] = useState('')
  const [msg, setMsg] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null)
  const [busy, setBusy] = useState(false)
  const { data, error, reload } = useLoad(async () =>
    must(await supabase!.from('tenant_domains').select('id, hostname, is_primary, verified_at, created_at').eq('tenant_id', id).order('created_at')) as Domain[], [id])

  async function act(p: PromiseLike<{ error: { message: string } | null }>, ok?: string) {
    setMsg(null); setBusy(true)
    const { error } = await p
    setBusy(false)
    if (error) setMsg({ kind: 'error', text: errText(error.message, tx) })
    else if (ok) setMsg({ kind: 'ok', text: ok })
    await reload()
  }

  return (
    <>
      <ConsoleTitle
        title={tx({ fr: 'Adresses web', en: 'Web addresses', ar: 'عناوين الويب' })}
        subtitle={tx({ fr: 'Votre espace est toujours ouvert à son adresse Kayddo. Une adresse à vous fonctionne une fois vérifiée par Kayddo.', en: 'Your workspace always opens at its Kayddo address. An address of your own works once Kayddo has verified it.', ar: 'تفتح مساحتك دائماً على عنوان Kayddo. يعمل عنوانك الخاص بعد أن تتحقق منه Kayddo.' })}
      />
      {msg && <div className="mb-4"><Notice kind={msg.kind}>{msg.text}</Notice></div>}
      {error && <div className="mb-4"><Notice>{errText(error, tx)}</Notice></div>}
      <Card className="mb-5">
        <p className="text-sm text-ink-2">{tx({ fr: 'Adresse Kayddo', en: 'Kayddo address', ar: 'عنوان Kayddo' })}</p>
        <p className="font-display text-lg font-bold text-ink">{tenant.ctx!.tenant.slug}.lms.kayddo.com</p>
      </Card>

      <Card title={tx({ fr: 'Adresses de l\'établissement', en: 'Institution addresses', ar: 'عناوين المؤسسة' })}>
        {!data ? <p className="text-sm text-muted">…</p> : (
          <ul className="mb-4 divide-y divide-line text-sm">
            {data.map(d => (
              <li key={d.id} className="flex items-center gap-3 py-2.5">
                {d.verified_at ? <CheckCircle2 size={16} className="text-[#0E7C66]" /> : <Clock size={16} className="text-[#9A6200]" />}
                <div className="min-w-0 flex-1">
                  <p className="font-semibold text-ink">{d.hostname}{d.is_primary && <span className="ms-2 text-xs font-normal text-muted">({tx({ fr: 'principale', en: 'primary', ar: 'رئيسي' })})</span>}</p>
                  <p className="text-xs text-muted">{d.verified_at ? `${tx({ fr: 'Vérifiée le', en: 'Verified on', ar: 'تم التحقق في' })} ${fmtDate(d.verified_at, lang)}` : tx({ fr: 'En attente de vérification par Kayddo', en: 'Waiting for Kayddo to verify it', ar: 'بانتظار تحقق Kayddo' })}</p>
                </div>
                {canManage && !d.is_primary && !d.hostname.endsWith('kayddo.com') && (
                  <Button variant="danger" className="py-1.5" disabled={busy}
                    onClick={() => { if (confirm(tx({ fr: 'Retirer cette adresse ?', en: 'Remove this address?', ar: 'إزالة هذا العنوان؟' }))) void act(supabase!.rpc('remove_custom_domain', { p_domain: d.id })) }}>
                    <Trash2 size={14} />
                  </Button>
                )}
              </li>
            ))}
            {data.length === 0 && <li className="py-2.5 text-muted">—</li>}
          </ul>
        )}
        {canManage && (
          <form className="flex flex-wrap items-end gap-3" onSubmit={e => {
            e.preventDefault()
            void act(supabase!.rpc('request_custom_domain', { p_tenant: id, p_hostname: host.trim().toLowerCase() }),
              tx({ fr: 'Adresse enregistrée. Kayddo vous indiquera le réglage DNS à faire chez votre hébergeur.', en: 'Address saved. Kayddo will tell you the DNS setting to make at your host.', ar: 'تم حفظ العنوان. ستبلغك Kayddo بإعداد DNS اللازم لدى مزوّدك.' }))
            setHost('')
          }}>
            <div className="min-w-64 flex-1"><Field label={tx({ fr: 'Ajouter une adresse à vous', en: 'Add an address of your own', ar: 'إضافة عنوان خاص بك' })}><Input required placeholder="lms.mon-ecole.com" value={host} onChange={e => setHost(e.target.value)} /></Field></div>
            <Button type="submit" disabled={busy || !host}><Plus size={16} /> {tx({ fr: 'Ajouter', en: 'Add', ar: 'إضافة' })}</Button>
          </form>
        )}
      </Card>
    </>
  )
}
