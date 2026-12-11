import { Copy, Link2, MailPlus, RotateCw, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { useAuth } from '@/auth/AuthProvider'
import { ConsoleTitle } from '@/console/ConsoleLayout'
import { Button, Card, Field, Input, Label, Notice, Select, fmtDate, loc, must, useLoad } from '@/console/ui'
import { useI18n } from '@/i18n/I18nProvider'
import { supabase } from '@/lib/supabase'
import { useTenant } from '@/tenant/TenantProvider'
import { errText } from './errors'

type Role = { id: string; key: string; label: Label; tenant_id: string | null }
type Member = { id: string; user_id: string; role_id: string; status: string; created_at: string }
type Profile = { id: string; email: string; full_name: string | null }
type Invite = { id: string; email: string; role_id: string; expires_at: string; created_at: string }

export const inviteLink = (token: string) => `${window.location.origin}/invitation?t=${token}`

/** Utilisateurs de l'établissement : rôles, suspension, retrait et invitations. */
export function MembersPage() {
  const tenant = useTenant()
  const auth = useAuth()
  const { tx, lang } = useI18n()
  const id = tenant.ctx!.tenant.id
  const canManage = tenant.can('members.manage')
  const [msg, setMsg] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null)
  const [email, setEmail] = useState('')
  const [roleId, setRoleId] = useState('')
  const [link, setLink] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const { data, error, reload } = useLoad(async () => {
    const roles = must(await supabase!.from('roles').select('id, key, label, tenant_id').or(`tenant_id.is.null,tenant_id.eq.${id}`).order('key')) as Role[]
    const members = must(await supabase!.from('tenant_members').select('id, user_id, role_id, status, created_at').eq('tenant_id', id).order('created_at')) as Member[]
    const ids = [...new Set(members.map(m => m.user_id))]
    const profiles = ids.length ? must(await supabase!.from('profiles').select('id, email, full_name').in('id', ids)) as Profile[] : []
    const invites = must(await supabase!.from('invitations').select('id, email, role_id, expires_at, created_at')
      .eq('tenant_id', id).is('accepted_at', null).order('created_at', { ascending: false })) as Invite[]
    return { roles, members, profiles: new Map(profiles.map(p => [p.id, p])), invites }
  }, [id])

  const roleName = (rid: string) => { const r = data?.roles.find(x => x.id === rid); return r ? loc(r.label, lang) || r.key : '—' }

  async function run(fn: () => PromiseLike<{ error: { message: string } | null }>, ok?: string) {
    setMsg(null); setBusy(true)
    const { error } = await fn()
    setBusy(false)
    if (error) { setMsg({ kind: 'error', text: errText(error.message, tx) }); return false }
    if (ok) setMsg({ kind: 'ok', text: ok })
    await reload(); await tenant.reload()
    return true
  }

  async function invite(targetEmail: string, targetRole: string) {
    setMsg(null); setLink(null); setBusy(true)
    const { data: token, error } = await supabase!.rpc('invite_member', { p_tenant: id, p_email: targetEmail.trim().toLowerCase(), p_role: targetRole })
    setBusy(false)
    if (error) { setMsg({ kind: 'error', text: errText(error.message, tx) }); return }
    setLink(inviteLink(token as string)); setEmail('')
    await reload(); await tenant.reload()
  }

  const usage = data ? new Set(data.members.filter(m => m.status !== 'suspended').map(m => m.user_id)).size : null
  const limit = tenant.ctx?.limits?.max_users

  return (
    <>
      <ConsoleTitle
        title={tx({ fr: 'Utilisateurs', en: 'Users', ar: 'المستخدمون' })}
        subtitle={limit != null ? tx({ fr: `${usage ?? 0} sur ${limit} prévus par votre plan`, en: `${usage ?? 0} of ${limit} allowed by your plan`, ar: `${usage ?? 0} من ${limit} حسب خطتك` }) : undefined}
      />
      {msg && <div className="mb-4"><Notice kind={msg.kind}>{msg.text}</Notice></div>}
      {error && <div className="mb-4"><Notice>{errText(error, tx)}</Notice></div>}

      {canManage && (
        <Card title={tx({ fr: 'Inviter une personne', en: 'Invite someone', ar: 'دعوة شخص' })} className="mb-5">
          <form className="flex flex-wrap items-end gap-3" onSubmit={e => { e.preventDefault(); void invite(email, roleId) }}>
            <div className="min-w-56 flex-1"><Field label={tx({ fr: 'Adresse e-mail', en: 'Email address', ar: 'البريد الإلكتروني' })}><Input type="email" required value={email} onChange={e => setEmail(e.target.value)} /></Field></div>
            <div className="min-w-48"><Field label={tx({ fr: 'Rôle', en: 'Role', ar: 'الدور' })}>
              <Select required value={roleId} onChange={e => setRoleId(e.target.value)}>
                <option value="">—</option>
                {data?.roles.map(r => <option key={r.id} value={r.id}>{loc(r.label, lang) || r.key}</option>)}
              </Select>
            </Field></div>
            <Button type="submit" disabled={busy || !email || !roleId}><MailPlus size={16} /> {tx({ fr: 'Créer l\'invitation', en: 'Create invitation', ar: 'إنشاء الدعوة' })}</Button>
          </form>
          {link && (
            <div className="mt-4 rounded-xl bg-[#E3F6EE] p-3 text-sm ring-1 ring-[#BFE8D7]">
              <p className="mb-2 font-semibold text-[#0E7C66]">{tx({ fr: 'Invitation prête. Envoyez ce lien à la personne : il est valable 14 jours et ne sert qu\'avec son adresse e-mail.', en: 'Invitation ready. Send this link to the person: it is valid for 14 days and only works with their email address.', ar: 'الدعوة جاهزة. أرسل هذا الرابط إلى الشخص: صالح 14 يوماً ولا يعمل إلا مع بريده.' })}</p>
              <div className="flex items-center gap-2">
                <code className="min-w-0 flex-1 truncate rounded-lg bg-white px-2 py-1.5 text-xs text-ink ring-1 ring-line">{link}</code>
                <Button variant="ghost" type="button" onClick={() => void navigator.clipboard?.writeText(link)}><Copy size={14} /> {tx({ fr: 'Copier', en: 'Copy', ar: 'نسخ' })}</Button>
              </div>
            </div>
          )}
        </Card>
      )}

      <Card title={tx({ fr: 'Membres', en: 'Members', ar: 'الأعضاء' })} className="mb-5">
        {!data ? <p className="text-sm text-muted">…</p> : data.members.length === 0 ? <p className="text-sm text-muted">{tx({ fr: 'Aucun membre.', en: 'No members.', ar: 'لا يوجد أعضاء.' })}</p> : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="text-xs text-muted uppercase">
                <tr className="border-b border-line">
                  <th className="py-2 text-start font-semibold">{tx({ fr: 'Personne', en: 'Person', ar: 'الشخص' })}</th>
                  <th className="py-2 text-start font-semibold">{tx({ fr: 'Rôle', en: 'Role', ar: 'الدور' })}</th>
                  <th className="py-2 text-start font-semibold">{tx({ fr: 'État', en: 'Status', ar: 'الحالة' })}</th>
                  <th className="py-2" />
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {data.members.map(m => {
                  const p = data.profiles.get(m.user_id)
                  const me = m.user_id === auth.session?.user.id
                  return (
                    <tr key={m.id}>
                      <td className="py-2.5 pe-3">
                        <p className="font-semibold text-ink">{p?.full_name || p?.email || '—'}{me && <span className="ms-2 text-xs font-normal text-muted">({tx({ fr: 'vous', en: 'you', ar: 'أنت' })})</span>}</p>
                        {p?.full_name && <p className="text-xs text-muted">{p.email}</p>}
                      </td>
                      <td className="py-2.5 pe-3">
                        {canManage ? (
                          <Select className="max-w-48 py-1.5" value={m.role_id} disabled={busy}
                            onChange={e => void run(() => supabase!.from('tenant_members').update({ role_id: e.target.value }).eq('id', m.id))}>
                            {data.roles.map(r => <option key={r.id} value={r.id}>{loc(r.label, lang) || r.key}</option>)}
                          </Select>
                        ) : roleName(m.role_id)}
                      </td>
                      <td className="py-2.5 pe-3">
                        <span className={m.status === 'active' ? 'text-[#0E7C66]' : 'text-[#B42318]'}>
                          {m.status === 'active' ? tx({ fr: 'Actif', en: 'Active', ar: 'نشط' }) : m.status === 'suspended' ? tx({ fr: 'Suspendu', en: 'Suspended', ar: 'موقوف' }) : tx({ fr: 'Invité', en: 'Invited', ar: 'مدعو' })}
                        </span>
                      </td>
                      <td className="py-2.5 text-end whitespace-nowrap">
                        {canManage && (
                          <>
                            <Button variant="ghost" className="py-1.5" disabled={busy}
                              onClick={() => void run(() => supabase!.from('tenant_members').update({ status: m.status === 'active' ? 'suspended' : 'active' }).eq('id', m.id))}>
                              {m.status === 'active' ? tx({ fr: 'Suspendre', en: 'Suspend', ar: 'إيقاف' }) : tx({ fr: 'Réactiver', en: 'Reactivate', ar: 'إعادة التفعيل' })}
                            </Button>
                            <Button variant="danger" className="ms-2 py-1.5" disabled={busy}
                              onClick={() => { if (confirm(tx({ fr: 'Retirer cette personne de l\'établissement ?', en: 'Remove this person from the institution?', ar: 'إزالة هذا الشخص من المؤسسة؟' }))) void run(() => supabase!.from('tenant_members').delete().eq('id', m.id)) }}>
                              <Trash2 size={14} />
                            </Button>
                          </>
                        )}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <Card title={tx({ fr: 'Invitations en attente', en: 'Pending invitations', ar: 'الدعوات المعلقة' })}>
        {!data ? <p className="text-sm text-muted">…</p> : data.invites.length === 0 ? <p className="text-sm text-muted">{tx({ fr: 'Aucune invitation en attente.', en: 'No pending invitations.', ar: 'لا توجد دعوات معلقة.' })}</p> : (
          <ul className="divide-y divide-line text-sm">
            {data.invites.map(i => {
              const expired = new Date(i.expires_at) < new Date()
              return (
                <li key={i.id} className="flex flex-wrap items-center gap-3 py-2.5">
                  <Link2 size={16} className="text-muted" />
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold text-ink">{i.email}</p>
                    <p className="text-xs text-muted">{roleName(i.role_id)} · {expired ? tx({ fr: 'expirée', en: 'expired', ar: 'منتهية' }) : `${tx({ fr: 'expire le', en: 'expires', ar: 'تنتهي في' })} ${fmtDate(i.expires_at, lang)}`}</p>
                  </div>
                  {canManage && (
                    <>
                      <Button variant="ghost" className="py-1.5" disabled={busy} onClick={() => void invite(i.email, i.role_id)}><RotateCw size={14} /> {tx({ fr: 'Nouveau lien', en: 'New link', ar: 'رابط جديد' })}</Button>
                      <Button variant="danger" className="py-1.5" disabled={busy} onClick={() => void run(() => supabase!.from('invitations').delete().eq('id', i.id))}>{tx({ fr: 'Annuler', en: 'Cancel', ar: 'إلغاء' })}</Button>
                    </>
                  )}
                </li>
              )
            })}
          </ul>
        )}
      </Card>
    </>
  )
}
