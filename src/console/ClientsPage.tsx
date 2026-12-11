import { Plus } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useI18n } from '@/i18n/I18nProvider'
import { supabase } from '@/lib/supabase'
import { ConsoleTitle } from './ConsoleLayout'
import { Button, Card, Field, Input, Notice, Select, SubBadge, fmtDate, loc, modeText, must, useLoad, type Label } from './ui'

type Tenant = {
  id: string; slug: string; name: string; status: string; created_at: string
  formation_enabled: boolean; academic_enabled: boolean
  domains: { hostname: string; is_primary: boolean }[]
  subscriptions: { status: string; plan: { label: Label } | null }[]
}
type Plan = { id: string; key: string; mode: 'academic' | 'formation'; label: Label; is_active: boolean }

export function ClientsPage() {
  const { tx, lang } = useI18n()
  const [creating, setCreating] = useState(false)
  const [q, setQ] = useState('')
  const { data, error, reload } = useLoad(async () => {
    const db = supabase!
    const [tenants, plans] = await Promise.all([
      db.from('tenants').select('id, slug, name, status, created_at, formation_enabled, academic_enabled, domains:tenant_domains(hostname, is_primary), subscriptions(status, plan:plans(label))').order('created_at', { ascending: false }),
      db.from('plans').select('id, key, mode, label, is_active').eq('is_active', true).order('sort_order'),
    ])
    return { tenants: must(tenants) as unknown as Tenant[], plans: must(plans) as Plan[] }
  })

  const list = (data?.tenants ?? []).filter(t => !q || `${t.name} ${t.slug}`.toLowerCase().includes(q.toLowerCase()))

  return (
    <>
      <ConsoleTitle
        title={tx({ fr: 'Clients', en: 'Clients', ar: 'العملاء' })}
        subtitle={tx({ fr: 'Chaque client est isolé des autres par la base', en: 'Each client is isolated from the others by the database', ar: 'كل عميل معزول عن الآخرين في قاعدة البيانات' })}
        action={<Button onClick={() => setCreating(v => !v)}><Plus size={16} /> {tx({ fr: 'Nouveau client', en: 'New client', ar: 'عميل جديد' })}</Button>}
      />
      {error && <Notice>{error}</Notice>}
      {creating && data && <CreateClient plans={data.plans} onDone={() => { setCreating(false); void reload() }} />}

      <Card>
        <Input placeholder={tx({ fr: 'Rechercher un client', en: 'Search a client', ar: 'ابحث عن عميل' })} value={q} onChange={e => setQ(e.target.value)} className="mb-4 max-w-sm" />
        {!data ? <p className="text-sm text-muted">…</p> : list.length === 0 ? (
          <p className="text-sm text-muted">{tx({ fr: 'Aucun client pour l’instant.', en: 'No client yet.', ar: 'لا يوجد عملاء بعد.' })}</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="text-start text-xs text-muted uppercase">
                <tr className="border-b border-line">
                  <th className="py-2 text-start font-semibold">{tx({ fr: 'Client', en: 'Client', ar: 'العميل' })}</th>
                  <th className="py-2 text-start font-semibold">{tx({ fr: 'Modes', en: 'Modes', ar: 'الأوضاع' })}</th>
                  <th className="py-2 text-start font-semibold">{tx({ fr: 'Plan', en: 'Plan', ar: 'الخطة' })}</th>
                  <th className="py-2 text-start font-semibold">{tx({ fr: 'Statut', en: 'Status', ar: 'الحالة' })}</th>
                  <th className="py-2 text-start font-semibold">{tx({ fr: 'Créé le', en: 'Created', ar: 'تاريخ الإنشاء' })}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {list.map(t => {
                  const sub = t.subscriptions.find(s => s.status !== 'cancelled') ?? t.subscriptions[0]
                  return (
                    <tr key={t.id}>
                      <td className="py-3">
                        <Link to={`/console/clients/${t.id}`} className="font-semibold text-ink hover:underline">{t.name}</Link>
                        <p className="text-xs text-muted">{t.domains.find(d => d.is_primary)?.hostname ?? t.slug}</p>
                      </td>
                      <td className="py-3 text-ink-2">
                        {[t.academic_enabled && tx(modeText.academic), t.formation_enabled && tx(modeText.formation)].filter(Boolean).join(' · ') || '—'}
                      </td>
                      <td className="py-3 text-ink-2">{loc(sub?.plan?.label, lang) || '—'}</td>
                      <td className="py-3"><SubBadge status={t.status} /></td>
                      <td className="py-3 text-muted">{fmtDate(t.created_at, lang)}</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </>
  )
}

function CreateClient({ plans, onDone }: { plans: Plan[]; onDone: () => void }) {
  const { tx, lang } = useI18n()
  const navigate = useNavigate()
  const [f, setF] = useState({ name: '', short: '', slug: '', plan: plans[0]?.id ?? '', locale: 'fr', academic: false, formation: true, accent: '#14A37F', admin: '' })
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState<string | null>(null)
  const set = (k: keyof typeof f, v: string | boolean) => setF(p => ({ ...p, [k]: v }))
  const slugify = (s: string) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40)

  async function submit(e: FormEvent) {
    e.preventDefault()
    if (!f.academic && !f.formation) { setErr(tx({ fr: 'Choisis au moins un mode.', en: 'Pick at least one mode.', ar: 'اختر وضعًا واحدًا على الأقل.' })); return }
    setBusy(true); setErr(null)
    const { data, error } = await supabase!.rpc('admin_create_tenant', {
      p_name: f.name, p_slug: f.slug, p_plan: f.plan, p_short_name: f.short || null, p_locale: f.locale,
      p_formation: f.formation, p_academic: f.academic, p_accent: f.accent, p_admin_email: f.admin || null,
    })
    setBusy(false)
    if (error) { setErr(error.message); return }
    onDone()
    navigate(`/console/clients/${data as string}`)
  }

  return (
    <Card title={tx({ fr: 'Nouveau client', en: 'New client', ar: 'عميل جديد' })} className="mb-6">
      <form onSubmit={submit} className="grid gap-4 sm:grid-cols-2">
        <Field label={tx({ fr: 'Nom de l’établissement', en: 'Institution name', ar: 'اسم المؤسسة' })}>
          <Input required value={f.name} onChange={e => { set('name', e.target.value); if (!f.slug || f.slug === slugify(f.name)) set('slug', slugify(e.target.value)) }} />
        </Field>
        <Field label={tx({ fr: 'Nom court', en: 'Short name', ar: 'الاسم المختصر' })}>
          <Input value={f.short} onChange={e => set('short', e.target.value)} />
        </Field>
        <Field label={tx({ fr: 'Adresse', en: 'Address', ar: 'العنوان' })} hint={`${f.slug || '…'}.lms.kayddo.com`}>
          <Input required pattern="[a-z0-9-]+" value={f.slug} onChange={e => set('slug', slugify(e.target.value))} />
        </Field>
        <Field label={tx({ fr: 'Plan', en: 'Plan', ar: 'الخطة' })} hint={tx({ fr: 'Le client démarre en essai.', en: 'The client starts on a trial.', ar: 'يبدأ العميل بفترة تجربة.' })}>
          <Select value={f.plan} onChange={e => set('plan', e.target.value)}>
            {plans.map(p => <option key={p.id} value={p.id}>{loc(p.label, lang)} · {tx(modeText[p.mode])}</option>)}
          </Select>
        </Field>
        <Field label={tx({ fr: 'Modes', en: 'Modes', ar: 'الأوضاع' })}>
          <div className="flex gap-4 pt-2">
            <label className="flex items-center gap-2"><input type="checkbox" checked={f.academic} onChange={e => set('academic', e.target.checked)} /> {tx(modeText.academic)}</label>
            <label className="flex items-center gap-2"><input type="checkbox" checked={f.formation} onChange={e => set('formation', e.target.checked)} /> {tx(modeText.formation)}</label>
          </div>
        </Field>
        <Field label={tx({ fr: 'Langue par défaut', en: 'Default language', ar: 'اللغة الافتراضية' })}>
          <Select value={f.locale} onChange={e => set('locale', e.target.value)}>
            <option value="fr">Français</option><option value="en">English</option><option value="ar">العربية</option>
          </Select>
        </Field>
        <Field label={tx({ fr: 'Couleur d’accent', en: 'Accent colour', ar: 'لون التمييز' })}>
          <div className="flex items-center gap-2">
            <input type="color" value={f.accent} onChange={e => set('accent', e.target.value.toUpperCase())} className="h-9 w-12 rounded-lg ring-1 ring-line" />
            <Input value={f.accent} pattern="#[0-9A-Fa-f]{6}" onChange={e => set('accent', e.target.value)} />
          </div>
        </Field>
        <Field label={tx({ fr: 'Adresse de son administrateur', en: 'Its administrator’s email', ar: 'بريد مسؤوله' })} hint={tx({ fr: 'Facultatif. Il obtient l’accès en créant son compte avec cette adresse.', en: 'Optional. They get access by signing up with this address.', ar: 'اختياري. يحصل على الوصول عند إنشاء حسابه بهذا البريد.' })}>
          <Input type="email" value={f.admin} onChange={e => set('admin', e.target.value)} />
        </Field>
        {err && <div className="sm:col-span-2"><Notice>{err}</Notice></div>}
        <div className="sm:col-span-2">
          <Button disabled={busy || !f.plan}>{tx({ fr: 'Créer le client', en: 'Create client', ar: 'إنشاء العميل' })}</Button>
        </div>
      </form>
    </Card>
  )
}
