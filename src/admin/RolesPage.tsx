import { Lock, Plus, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { ConsoleTitle } from '@/console/ConsoleLayout'
import { Button, Card, Field, Input, Label, Notice, loc, must, useLoad } from '@/console/ui'
import { useI18n } from '@/i18n/I18nProvider'
import { supabase } from '@/lib/supabase'
import { useTenant } from '@/tenant/TenantProvider'
import { errText } from './errors'

type Role = { id: string; key: string; label: Label; tenant_id: string | null; is_system: boolean; role_permissions: { permission_key: string }[] }
type Perm = { key: string; label: Label }

/** Rôles : les modèles de Kayddo (lecture seule) et les rôles propres à l'établissement. */
export function RolesPage() {
  const tenant = useTenant()
  const { tx, lang } = useI18n()
  const id = tenant.ctx!.tenant.id
  const canManage = tenant.can('roles.manage')
  const [msg, setMsg] = useState<string | null>(null)
  const [key, setKey] = useState('')
  const [label, setLabel] = useState('')
  const [busy, setBusy] = useState(false)

  const { data, error, reload } = useLoad(async () => {
    const roles = must(await supabase!.from('roles').select('id, key, label, tenant_id, is_system, role_permissions(permission_key)')
      .or(`tenant_id.is.null,tenant_id.eq.${id}`).order('tenant_id', { nullsFirst: true }).order('key')) as Role[]
    const perms = must(await supabase!.from('permissions').select('key, label').order('key')) as Perm[]
    return { roles, perms }
  }, [id])

  async function act(p: PromiseLike<{ error: { message: string } | null }>) {
    setMsg(null); setBusy(true)
    const { error } = await p
    setBusy(false)
    if (error) setMsg(errText(error.message, tx))
    await reload()
  }

  async function create() {
    const k = key.trim().toLowerCase().replace(/[^a-z_]/g, '_')
    await act(supabase!.from('roles').insert({ tenant_id: id, key: k, label: { [lang]: label.trim() || k }, mode: 'both' }))
    setKey(''); setLabel('')
  }

  return (
    <>
      <ConsoleTitle
        title={tx({ fr: 'Rôles', en: 'Roles', ar: 'الأدوار' })}
        subtitle={tx({ fr: 'Les rôles de Kayddo sont fixes. Vous pouvez créer les vôtres et choisir leurs droits.', en: 'Kayddo roles are fixed. You can create your own and choose their rights.', ar: 'أدوار Kayddo ثابتة. يمكنك إنشاء أدوارك واختيار صلاحياتها.' })}
      />
      {msg && <div className="mb-4"><Notice>{msg}</Notice></div>}
      {error && <div className="mb-4"><Notice>{errText(error, tx)}</Notice></div>}

      {canManage && (
        <Card title={tx({ fr: 'Nouveau rôle', en: 'New role', ar: 'دور جديد' })} className="mb-5">
          <form className="flex flex-wrap items-end gap-3" onSubmit={e => { e.preventDefault(); void create() }}>
            <div className="min-w-48 flex-1"><Field label={tx({ fr: 'Nom affiché', en: 'Display name', ar: 'الاسم المعروض' })}><Input required value={label} onChange={e => setLabel(e.target.value)} maxLength={60} /></Field></div>
            <div className="min-w-40"><Field label={tx({ fr: 'Code', en: 'Code', ar: 'الرمز' })} hint="ex. chef_departement"><Input required value={key} pattern="[a-z_]+" onChange={e => setKey(e.target.value)} maxLength={40} /></Field></div>
            <Button type="submit" disabled={busy || !key || !label}><Plus size={16} /> {tx({ fr: 'Créer', en: 'Create', ar: 'إنشاء' })}</Button>
          </form>
        </Card>
      )}

      {!data ? <p className="text-sm text-muted">…</p> : (
        <div className="grid gap-4 md:grid-cols-2">
          {data.roles.map(r => {
            const fixed = r.tenant_id === null || r.is_system || !canManage
            const has = new Set(r.role_permissions.map(p => p.permission_key))
            return (
              <Card key={r.id}
                title={<span className="flex items-center gap-2">{loc(r.label, lang) || r.key}{r.tenant_id === null && <Lock size={14} className="text-muted" />}</span>}
                action={!fixed && (
                  <Button variant="danger" className="py-1.5" disabled={busy}
                    onClick={() => { if (confirm(tx({ fr: 'Supprimer ce rôle ?', en: 'Delete this role?', ar: 'حذف هذا الدور؟' }))) void act(supabase!.from('roles').delete().eq('id', r.id)) }}>
                    <Trash2 size={14} />
                  </Button>
                )}>
                <p className="-mt-2 mb-3 text-xs text-muted">{r.key}</p>
                <ul className="space-y-1.5 text-sm">
                  {data.perms.map(p => (
                    <li key={p.key}>
                      <label className="flex items-center gap-2">
                        <input type="checkbox" checked={has.has(p.key)} disabled={fixed || busy} className="accent-[var(--accent)]"
                          onChange={e => void act(e.target.checked
                            ? supabase!.from('role_permissions').insert({ role_id: r.id, permission_key: p.key })
                            : supabase!.from('role_permissions').delete().eq('role_id', r.id).eq('permission_key', p.key))} />
                        <span className={has.has(p.key) ? 'text-ink' : 'text-muted'}>{loc(p.label, lang) || p.key}</span>
                      </label>
                    </li>
                  ))}
                </ul>
              </Card>
            )
          })}
        </div>
      )}
    </>
  )
}
