import { ArrowLeft, LifeBuoy, Trash2 } from 'lucide-react'
import { useEffect, useState, type FormEvent } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useAuth } from '@/auth/AuthProvider'
import { useI18n, type Text } from '@/i18n/I18nProvider'
import { supabase } from '@/lib/supabase'
import { ConsoleTitle } from './ConsoleLayout'
import {
  Button, Card, Field, Input, LIMIT_KEYS, Notice, Select, SUB_STATUSES, SubBadge, fmtDate, fmtMoney, limitText, loc, modeText,
  must, statusText, useLoad, type Label, type SubStatus,
} from './ui'

type Tenant = {
  id: string; slug: string; name: string; short_name: string | null; status: string; default_locale: string
  formation_enabled: boolean; academic_enabled: boolean; created_at: string
}
type Sub = {
  id: string; plan_id: string; price_id: string | null; status: string; trial_ends_at: string | null
  current_period_end: string | null; grace_ends_at: string | null; cancelled_at: string | null; created_at: string
}
type Plan = { id: string; mode: 'academic' | 'formation'; label: Label; limits: { limit_key: string; value: number | null }[] }
type Price = { id: string; plan_id: string; currency: string; interval: string; amount: number; is_active: boolean }

export function ClientDetailPage() {
  const { id = '' } = useParams()
  const { tx, lang } = useI18n()
  const { data, error, reload } = useLoad(async () => {
    const db = supabase!
    const [tenant, branding, domains, subs, plans, prices, usage, invitations] = await Promise.all([
      db.from('tenants').select('*').eq('id', id).single(),
      db.from('tenant_branding').select('*').eq('tenant_id', id).maybeSingle(),
      db.from('tenant_domains').select('id, hostname, is_primary, verified_at').eq('tenant_id', id).order('created_at'),
      db.from('subscriptions').select('*').eq('tenant_id', id).order('created_at', { ascending: false }),
      db.from('plans').select('id, mode, label, limits:plan_limits(limit_key, value)').order('sort_order'),
      db.from('prices').select('*'),
      db.from('usage_counters').select('limit_key, used').eq('tenant_id', id),
      db.from('invitations').select('id, email, accepted_at, expires_at, created_at').eq('tenant_id', id).order('created_at', { ascending: false }),
    ])
    return {
      tenant: must(tenant) as Tenant,
      branding: must(branding) as { accent_color: string; logo_url: string | null; login_photo_url: string | null } | null,
      domains: must(domains) as { id: string; hostname: string; is_primary: boolean; verified_at: string | null }[],
      subs: must(subs) as Sub[],
      plans: must(plans) as unknown as Plan[],
      prices: must(prices) as Price[],
      usage: must(usage) as { limit_key: string; used: number }[],
      invitations: must(invitations) as { id: string; email: string; accepted_at: string | null; expires_at: string }[],
    }
  }, [id])

  if (error) return <Notice>{error}</Notice>
  if (!data) return <p className="text-sm text-muted">…</p>
  const { tenant } = data
  const current = data.subs.find(s => s.status !== 'cancelled') ?? data.subs[0]
  const plan = data.plans.find(p => p.id === current?.plan_id)

  return (
    <>
      <Link to="/console/clients" className="mb-3 inline-flex items-center gap-1.5 text-sm text-muted hover:text-ink">
        <ArrowLeft size={16} className="rtl:rotate-180" /> {tx({ fr: 'Clients', en: 'Clients', ar: 'العملاء' })}
      </Link>
      <ConsoleTitle title={tenant.name} subtitle={data.domains.find(d => d.is_primary)?.hostname} action={<SubBadge status={tenant.status} />} />

      <div className="grid gap-6 lg:grid-cols-2">
        <SubscriptionCard tenantId={tenant.id} subs={data.subs} plans={data.plans} prices={data.prices} onChange={reload} />
        <UsageCard plan={plan} usage={data.usage} />
        <TenantCard tenant={tenant} onChange={reload} />
        <BrandingCard tenantId={tenant.id} branding={data.branding} onChange={reload} />
        <DomainsCard tenantId={tenant.id} domains={data.domains} onChange={reload} />
        <SupportCard tenant={tenant} />
        <Card title={tx({ fr: 'Invitations', en: 'Invitations', ar: 'الدعوات' })} className="lg:col-span-2">
          {data.invitations.length === 0 ? <p className="text-sm text-muted">{tx({ fr: 'Aucune invitation.', en: 'No invitation.', ar: 'لا توجد دعوات.' })}</p> : (
            <ul className="divide-y divide-line text-sm">
              {data.invitations.map(i => (
                <li key={i.id} className="flex items-center gap-3 py-2">
                  <span className="text-ink">{i.email}</span>
                  <span className="ms-auto text-muted">
                    {i.accepted_at
                      ? `${tx({ fr: 'Acceptée le', en: 'Accepted on', ar: 'قُبلت في' })} ${fmtDate(i.accepted_at, lang)}`
                      : `${tx({ fr: 'Valable jusqu’au', en: 'Valid until', ar: 'صالحة حتى' })} ${fmtDate(i.expires_at, lang)}`}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </>
  )
}

function useSaver(onChange: () => void) {
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState<string | null>(null)
  const [ok, setOk] = useState(false)
  async function run(fn: () => PromiseLike<{ error: { message: string } | null }>) {
    setBusy(true); setErr(null); setOk(false)
    const { error } = await fn()
    setBusy(false)
    if (error) setErr(error.message); else { setOk(true); onChange() }
  }
  return { busy, err, ok, run }
}

const savedText: Text = { fr: 'Enregistré.', en: 'Saved.', ar: 'تم الحفظ.' }
const saveText: Text = { fr: 'Enregistrer', en: 'Save', ar: 'حفظ' }

function SubscriptionCard({ tenantId, subs, plans, prices, onChange }: { tenantId: string; subs: Sub[]; plans: Plan[]; prices: Price[]; onChange: () => void }) {
  const { tx, lang } = useI18n()
  const s = useSaver(onChange)
  const sub = subs.find(x => x.status !== 'cancelled') ?? subs[0]
  const [planId, setPlanId] = useState(sub?.plan_id ?? plans[0]?.id ?? '')
  const [priceId, setPriceId] = useState(sub?.price_id ?? '')
  useEffect(() => { setPlanId(sub?.plan_id ?? plans[0]?.id ?? ''); setPriceId(sub?.price_id ?? '') }, [sub?.id, sub?.plan_id, sub?.price_id, plans])
  const planPrices = prices.filter(p => p.plan_id === planId && p.is_active)
  const intervalText = (i: string) => tx(i === 'year' ? { fr: 'par an', en: 'per year', ar: 'سنويًا' } : { fr: 'par mois', en: 'per month', ar: 'شهريًا' })

  function setStatus(status: SubStatus) {
    if (!sub) return
    if ((status === 'suspended' || status === 'cancelled') &&
      !window.confirm(tx({ fr: `Passer cet abonnement en « ${tx(statusText[status])} » ? Le client perd l’accès.`, en: `Set this subscription to “${tx(statusText[status])}”? The client loses access.`, ar: 'تغيير حالة الاشتراك؟ سيفقد العميل الوصول.' }))) return
    void s.run(() => supabase!.rpc('admin_set_subscription_status', { p_subscription: sub.id, p_status: status }))
  }

  return (
    <Card title={tx({ fr: 'Abonnement', en: 'Subscription', ar: 'الاشتراك' })} action={sub && <SubBadge status={sub.status} />}>
      {!sub ? (
        <div className="space-y-3">
          <p className="text-sm text-muted">{tx({ fr: 'Aucun abonnement.', en: 'No subscription.', ar: 'لا يوجد اشتراك.' })}</p>
          <Select value={planId} onChange={e => setPlanId(e.target.value)}>
            {plans.map(p => <option key={p.id} value={p.id}>{loc(p.label, lang)} · {tx(modeText[p.mode])}</option>)}
          </Select>
          <Button disabled={s.busy} onClick={() => void s.run(() => supabase!.from('subscriptions').insert({ tenant_id: tenantId, plan_id: planId, status: 'trial', trial_ends_at: new Date(Date.now() + 14 * 86400000).toISOString() }))}>
            {tx({ fr: 'Démarrer un essai', en: 'Start a trial', ar: 'بدء فترة تجربة' })}
          </Button>
        </div>
      ) : (
        <div className="space-y-4 text-sm">
          <dl className="grid grid-cols-2 gap-x-4 gap-y-2">
            <dt className="text-muted">{tx({ fr: 'Fin de l’essai', en: 'Trial ends', ar: 'نهاية التجربة' })}</dt><dd>{fmtDate(sub.trial_ends_at, lang)}</dd>
            <dt className="text-muted">{tx({ fr: 'Fin de la période payée', en: 'Paid period ends', ar: 'نهاية الفترة المدفوعة' })}</dt><dd>{fmtDate(sub.current_period_end, lang)}</dd>
            <dt className="text-muted">{tx({ fr: 'Fin du délai de grâce', en: 'Grace period ends', ar: 'نهاية فترة السماح' })}</dt><dd>{fmtDate(sub.grace_ends_at, lang)}</dd>
          </dl>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label={tx({ fr: 'Plan', en: 'Plan', ar: 'الخطة' })}>
              <Select value={planId} onChange={e => { setPlanId(e.target.value); setPriceId('') }}>
                {plans.map(p => <option key={p.id} value={p.id}>{loc(p.label, lang)} · {tx(modeText[p.mode])}</option>)}
              </Select>
            </Field>
            <Field label={tx({ fr: 'Prix', en: 'Price', ar: 'السعر' })} hint={planPrices.length ? undefined : tx({ fr: 'Aucun prix pour ce plan : ajoute-le dans Plans et prix.', en: 'No price for this plan yet: add it in Plans and prices.', ar: 'لا يوجد سعر لهذه الخطة بعد.' })}>
              <Select value={priceId} onChange={e => setPriceId(e.target.value)}>
                <option value="">—</option>
                {planPrices.map(p => <option key={p.id} value={p.id}>{fmtMoney(Number(p.amount), p.currency, lang)} {intervalText(p.interval)}</option>)}
              </Select>
            </Field>
          </div>
          <Button variant="ghost" disabled={s.busy || (planId === sub.plan_id && (priceId || null) === sub.price_id)}
            onClick={() => void s.run(() => supabase!.from('subscriptions').update({ plan_id: planId, price_id: priceId || null }).eq('id', sub.id))}>
            {tx({ fr: 'Changer de plan ou de prix', en: 'Change plan or price', ar: 'تغيير الخطة أو السعر' })}
          </Button>
          <div className="border-t border-line pt-4">
            <p className="mb-2 font-medium text-ink-2">{tx({ fr: 'Changer le statut', en: 'Change status', ar: 'تغيير الحالة' })}</p>
            <div className="flex flex-wrap gap-2">
              {SUB_STATUSES.map(st => (
                <Button key={st} variant={st === 'suspended' || st === 'cancelled' ? 'danger' : 'ghost'} disabled={s.busy}
                  onClick={() => setStatus(st)}>
                  {st === 'trial' && sub.status === 'trial' ? tx({ fr: 'Prolonger l’essai de 14 jours', en: 'Extend trial by 14 days', ar: 'تمديد التجربة 14 يومًا' })
                    : st === 'active' ? tx({ fr: 'Activer (paiement reçu)', en: 'Activate (payment received)', ar: 'تفعيل (تم الدفع)' })
                    : tx(statusText[st])}
                </Button>
              ))}
            </div>
            <p className="mt-2 text-xs text-muted">{tx({ fr: 'Chaque nuit, la base passe d’elle-même un essai ou une période échue en délai de grâce, puis en suspendu.', en: 'Every night the database moves an expired trial or period to grace, then to suspended.', ar: 'كل ليلة تنقل القاعدة الفترات المنتهية إلى السماح ثم الإيقاف.' })}</p>
          </div>
          {s.err && <Notice>{s.err}</Notice>}
          {s.ok && <Notice kind="ok">{tx(savedText)}</Notice>}
        </div>
      )}
    </Card>
  )
}

function UsageCard({ plan, usage }: { plan?: Plan; usage: { limit_key: string; used: number }[] }) {
  const { tx } = useI18n()
  return (
    <Card title={tx({ fr: 'Quotas du plan', en: 'Plan quotas', ar: 'حصص الخطة' })}>
      {!plan ? <p className="text-sm text-muted">—</p> : (
        <ul className="space-y-3 text-sm">
          {LIMIT_KEYS.filter(k => plan.limits.some(l => l.limit_key === k)).map(k => {
            const limit = plan.limits.find(l => l.limit_key === k)?.value ?? null
            const used = usage.find(u => u.limit_key === k)?.used
            const pct = limit && used != null ? Math.min(100, Math.round((used / limit) * 100)) : 0
            return (
              <li key={k}>
                <div className="flex justify-between">
                  <span className="text-ink-2">{tx(limitText[k])}</span>
                  <span className="font-semibold text-ink">{used ?? '—'} / {limit ?? tx({ fr: 'illimité', en: 'unlimited', ar: 'غير محدود' })}</span>
                </div>
                {limit != null && <div className="mt-1 h-1.5 rounded-full bg-line"><div className="h-full rounded-full bg-kgreen" style={{ width: `${pct}%` }} /></div>}
              </li>
            )
          })}
        </ul>
      )}
      <p className="mt-3 text-xs text-muted">{tx({ fr: 'Le nombre d’utilisateurs est bloqué par la base au-delà du quota. Les autres compteurs arrivent avec les modules.', en: 'The database blocks users beyond the quota. Other counters come with the modules.', ar: 'تمنع القاعدة تجاوز حصة المستخدمين.' })}</p>
    </Card>
  )
}

function TenantCard({ tenant, onChange }: { tenant: Tenant; onChange: () => void }) {
  const { tx } = useI18n()
  const s = useSaver(onChange)
  const [f, setF] = useState({ name: tenant.name, short_name: tenant.short_name ?? '', default_locale: tenant.default_locale, academic_enabled: tenant.academic_enabled, formation_enabled: tenant.formation_enabled })
  function submit(e: FormEvent) {
    e.preventDefault()
    void s.run(() => supabase!.from('tenants').update({ ...f, short_name: f.short_name || null }).eq('id', tenant.id))
  }
  return (
    <Card title={tx({ fr: 'Fiche du client', en: 'Client details', ar: 'بيانات العميل' })}>
      <form onSubmit={submit} className="space-y-3">
        <Field label={tx({ fr: 'Nom', en: 'Name', ar: 'الاسم' })}><Input required value={f.name} onChange={e => setF({ ...f, name: e.target.value })} /></Field>
        <Field label={tx({ fr: 'Nom court', en: 'Short name', ar: 'الاسم المختصر' })}><Input value={f.short_name} onChange={e => setF({ ...f, short_name: e.target.value })} /></Field>
        <Field label={tx({ fr: 'Langue par défaut', en: 'Default language', ar: 'اللغة الافتراضية' })}>
          <Select value={f.default_locale} onChange={e => setF({ ...f, default_locale: e.target.value })}>
            <option value="fr">Français</option><option value="en">English</option><option value="ar">العربية</option>
          </Select>
        </Field>
        <div className="flex gap-4 text-sm">
          <label className="flex items-center gap-2"><input type="checkbox" checked={f.academic_enabled} onChange={e => setF({ ...f, academic_enabled: e.target.checked })} /> {tx(modeText.academic)}</label>
          <label className="flex items-center gap-2"><input type="checkbox" checked={f.formation_enabled} onChange={e => setF({ ...f, formation_enabled: e.target.checked })} /> {tx(modeText.formation)}</label>
        </div>
        {s.err && <Notice>{s.err}</Notice>}
        {s.ok && <Notice kind="ok">{tx(savedText)}</Notice>}
        <Button disabled={s.busy}>{tx(saveText)}</Button>
      </form>
    </Card>
  )
}

function BrandingCard({ tenantId, branding, onChange }: { tenantId: string; branding: { accent_color: string; logo_url: string | null; login_photo_url: string | null } | null; onChange: () => void }) {
  const { tx } = useI18n()
  const s = useSaver(onChange)
  const [f, setF] = useState({ accent_color: branding?.accent_color ?? '#14A37F', logo_url: branding?.logo_url ?? '', login_photo_url: branding?.login_photo_url ?? '' })
  function submit(e: FormEvent) {
    e.preventDefault()
    void s.run(() => supabase!.from('tenant_branding').upsert({ tenant_id: tenantId, accent_color: f.accent_color, logo_url: f.logo_url || null, login_photo_url: f.login_photo_url || null }))
  }
  return (
    <Card title={tx({ fr: 'Image de marque', en: 'Branding', ar: 'الهوية' })}>
      <form onSubmit={submit} className="space-y-3">
        <Field label={tx({ fr: 'Couleur d’accent', en: 'Accent colour', ar: 'لون التمييز' })}>
          <div className="flex items-center gap-2">
            <input type="color" value={f.accent_color} onChange={e => setF({ ...f, accent_color: e.target.value.toUpperCase() })} className="h-9 w-12 rounded-lg ring-1 ring-line" />
            <Input pattern="#[0-9A-Fa-f]{6}" value={f.accent_color} onChange={e => setF({ ...f, accent_color: e.target.value })} />
          </div>
        </Field>
        <Field label={tx({ fr: 'Lien du logo', en: 'Logo link', ar: 'رابط الشعار' })}><Input type="url" value={f.logo_url} onChange={e => setF({ ...f, logo_url: e.target.value })} /></Field>
        <Field label={tx({ fr: 'Lien de la photo de connexion', en: 'Sign-in photo link', ar: 'رابط صورة الدخول' })}><Input type="url" value={f.login_photo_url} onChange={e => setF({ ...f, login_photo_url: e.target.value })} /></Field>
        {s.err && <Notice>{s.err}</Notice>}
        {s.ok && <Notice kind="ok">{tx(savedText)}</Notice>}
        <Button disabled={s.busy}>{tx(saveText)}</Button>
      </form>
    </Card>
  )
}

function DomainsCard({ tenantId, domains, onChange }: { tenantId: string; domains: { id: string; hostname: string; is_primary: boolean; verified_at: string | null }[]; onChange: () => void }) {
  const { tx } = useI18n()
  const s = useSaver(onChange)
  const [host, setHost] = useState('')
  return (
    <Card title={tx({ fr: 'Adresses', en: 'Domains', ar: 'النطاقات' })}>
      <ul className="mb-4 divide-y divide-line text-sm">
        {domains.map(d => (
          <li key={d.id} className="flex items-center gap-2 py-2">
            <span className="text-ink">{d.hostname}</span>
            {d.is_primary && <span className="rounded-full bg-mint px-2 py-0.5 text-[11px] font-semibold text-kgreen-deep">{tx({ fr: 'principale', en: 'primary', ar: 'رئيسي' })}</span>}
            {d.verified_at
              ? <span className="text-[11px] font-semibold text-[#0E7C66]">{tx({ fr: 'vérifiée', en: 'verified', ar: 'تم التحقق' })}</span>
              : (
                <button className="rounded-full bg-[#FFF4DE] px-2 py-0.5 text-[11px] font-semibold text-[#9A6200] hover:bg-[#F7DDA6]"
                  title={tx({ fr: 'À faire une fois le réglage DNS du client constaté', en: 'Do this once the client’s DNS setting is in place', ar: 'بعد التأكد من إعداد DNS لدى العميل' })}
                  onClick={() => { if (window.confirm(tx({ fr: `Marquer ${d.hostname} comme vérifiée ? L'espace du client s'ouvrira à cette adresse.`, en: `Mark ${d.hostname} as verified? The client's workspace will open at this address.`, ar: `تأكيد ${d.hostname}؟ ستفتح مساحة العميل على هذا العنوان.` }))) void s.run(() => supabase!.from('tenant_domains').update({ verified_at: new Date().toISOString() }).eq('id', d.id)) }}>
                  {tx({ fr: 'à vérifier', en: 'to verify', ar: 'للتحقق' })}
                </button>
              )}
            {!d.is_primary && (
              <button className="ms-auto text-muted hover:text-[#B42318]" aria-label={tx({ fr: 'Retirer', en: 'Remove', ar: 'إزالة' })}
                onClick={() => { if (window.confirm(tx({ fr: `Retirer ${d.hostname} ?`, en: `Remove ${d.hostname}?`, ar: `إزالة ${d.hostname}؟` }))) void s.run(() => supabase!.from('tenant_domains').delete().eq('id', d.id)) }}>
                <Trash2 size={16} />
              </button>
            )}
          </li>
        ))}
      </ul>
      <form className="flex gap-2" onSubmit={e => { e.preventDefault(); void s.run(() => supabase!.from('tenant_domains').insert({ tenant_id: tenantId, hostname: host.trim().toLowerCase(), verified_at: host.trim().toLowerCase().endsWith('.lms.kayddo.com') ? new Date().toISOString() : null })).then(() => setHost('')) }}>
        <Input placeholder="lms.ecole.com" pattern="[a-zA-Z0-9.-]+" required value={host} onChange={e => setHost(e.target.value)} />
        <Button variant="ghost" disabled={s.busy}>{tx({ fr: 'Ajouter', en: 'Add', ar: 'إضافة' })}</Button>
      </form>
      <p className="mt-2 text-xs text-muted">{tx({ fr: 'Une adresse propre au client devra aussi être réglée chez son hébergeur de domaine puis être marquée vérifiée ici.', en: 'A custom domain must also be set up at the client’s DNS host, then marked verified here.', ar: 'يجب ضبط النطاق الخاص لدى مزود النطاق أيضًا.' })}</p>
      {s.err && <div className="mt-2"><Notice>{s.err}</Notice></div>}
    </Card>
  )
}

function SupportCard({ tenant }: { tenant: Tenant }) {
  const { tx, lang } = useI18n()
  const { access, refreshAccess } = useAuth()
  const [reason, setReason] = useState('')
  const [minutes, setMinutes] = useState(30)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState<string | null>(null)
  const active = access?.impersonation?.tenant_id === tenant.id ? access.impersonation : null

  async function start(e: FormEvent) {
    e.preventDefault()
    setBusy(true); setErr(null)
    const { error } = await supabase!.rpc('start_impersonation', { p_tenant: tenant.id, p_reason: reason, p_minutes: minutes })
    setBusy(false)
    if (error) setErr(error.message); else { setReason(''); await refreshAccess() }
  }
  async function stop() {
    setBusy(true)
    await supabase!.rpc('stop_impersonation')
    setBusy(false)
    await refreshAccess()
  }

  return (
    <Card title={<span className="inline-flex items-center gap-2"><LifeBuoy size={18} /> {tx({ fr: 'Agir pour le client', en: 'Act for the client', ar: 'العمل نيابة عن العميل' })}</span>}>
      {active ? (
        <div className="space-y-3 text-sm">
          <Notice kind="ok">{tx({ fr: 'Accès en cours jusqu’à', en: 'Access active until', ar: 'الوصول نشط حتى' })} {fmtDate(active.expires_at, lang, true)}. {tx({ fr: 'Motif', en: 'Reason', ar: 'السبب' })} : {active.reason}</Notice>
          <Button variant="danger" disabled={busy} onClick={() => void stop()}>{tx({ fr: 'Terminer l’accès', en: 'End access', ar: 'إنهاء الوصول' })}</Button>
        </div>
      ) : (
        <form onSubmit={start} className="space-y-3">
          <p className="text-sm text-muted">{tx({ fr: 'Tu agis comme administrateur de ce client pour une durée limitée. Chaque action est notée dans le journal avec ton nom.', en: 'You act as this client’s administrator for a limited time. Every action is logged with your name.', ar: 'تعمل كمسؤول لهذا العميل لمدة محدودة، وتُسجَّل كل الإجراءات باسمك.' })}</p>
          <Field label={tx({ fr: 'Motif (obligatoire)', en: 'Reason (required)', ar: 'السبب (إلزامي)' })}>
            <Input required minLength={5} value={reason} onChange={e => setReason(e.target.value)} />
          </Field>
          <Field label={tx({ fr: 'Durée', en: 'Duration', ar: 'المدة' })}>
            <Select value={minutes} onChange={e => setMinutes(Number(e.target.value))}>
              {[15, 30, 60, 120].map(m => <option key={m} value={m}>{m} min</option>)}
            </Select>
          </Field>
          {err && <Notice>{err}</Notice>}
          <Button disabled={busy}>{tx({ fr: 'Commencer', en: 'Start', ar: 'ابدأ' })}</Button>
        </form>
      )}
    </Card>
  )
}
