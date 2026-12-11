import { ChevronDown, Plus, Trash2 } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { moduleGroups } from '@/data/modules'
import { useI18n } from '@/i18n/I18nProvider'
import { cn } from '@/lib/cn'
import { supabase } from '@/lib/supabase'
import { ConsoleTitle } from './ConsoleLayout'
import { Button, Card, Field, Input, LIMIT_KEYS, Notice, Select, fmtMoney, limitText, loc, modeText, must, useLoad, type Label } from './ui'

type Plan = {
  id: string; key: string; mode: 'academic' | 'formation'; label: Label; trial_days: number; grace_days: number
  is_public: boolean; is_active: boolean; sort_order: number
  features: { module_key: string }[]
  limits: { limit_key: string; value: number | null }[]
  prices: { id: string; currency: string; interval: string; amount: number; is_active: boolean }[]
}

export function PlansPage() {
  const { tx } = useI18n()
  const [adding, setAdding] = useState(false)
  const { data, error, reload } = useLoad(async () =>
    must(await supabase!.from('plans').select('*, features:plan_features(module_key), limits:plan_limits(limit_key, value), prices(id, currency, interval, amount, is_active)').order('sort_order')) as unknown as Plan[])

  return (
    <>
      <ConsoleTitle
        title={tx({ fr: 'Plans et prix', en: 'Plans and prices', ar: 'الخطط والأسعار' })}
        subtitle={tx({ fr: 'Tout se règle ici : rien n’est écrit en dur dans l’application', en: 'Everything is set here: nothing is hard-coded in the app', ar: 'كل شيء يُضبط هنا' })}
        action={<Button onClick={() => setAdding(v => !v)}><Plus size={16} /> {tx({ fr: 'Nouveau plan', en: 'New plan', ar: 'خطة جديدة' })}</Button>}
      />
      {error && <Notice>{error}</Notice>}
      {adding && <NewPlan onDone={() => { setAdding(false); void reload() }} />}
      {(['formation', 'academic'] as const).map(mode => (
        <div key={mode} className="mb-8">
          <h2 className="mb-3 font-display text-lg font-bold text-ink">{tx(modeText[mode])}</h2>
          <div className="space-y-3">
            {(data ?? []).filter(p => p.mode === mode).map(p => <PlanEditor key={p.id} plan={p} onChange={reload} />)}
          </div>
        </div>
      ))}
    </>
  )
}

function NewPlan({ onDone }: { onDone: () => void }) {
  const { tx } = useI18n()
  const [f, setF] = useState({ key: '', mode: 'formation', fr: '', en: '', ar: '' })
  const [err, setErr] = useState<string | null>(null)
  async function submit(e: FormEvent) {
    e.preventDefault()
    const { error } = await supabase!.from('plans').insert({ key: f.key, mode: f.mode, label: { fr: f.fr, en: f.en || f.fr, ar: f.ar || f.en || f.fr }, sort_order: 100 })
    if (error) setErr(error.message); else onDone()
  }
  return (
    <Card title={tx({ fr: 'Nouveau plan', en: 'New plan', ar: 'خطة جديدة' })} className="mb-6">
      <form onSubmit={submit} className="grid gap-3 sm:grid-cols-3">
        <Field label={tx({ fr: 'Identifiant', en: 'Key', ar: 'المعرّف' })} hint="ex. premium"><Input required pattern="[a-z0-9_]+" value={f.key} onChange={e => setF({ ...f, key: e.target.value })} /></Field>
        <Field label={tx({ fr: 'Mode', en: 'Mode', ar: 'الوضع' })}>
          <Select value={f.mode} onChange={e => setF({ ...f, mode: e.target.value })}>
            <option value="formation">{tx(modeText.formation)}</option><option value="academic">{tx(modeText.academic)}</option>
          </Select>
        </Field>
        <span />
        <Field label="Nom (FR)"><Input required value={f.fr} onChange={e => setF({ ...f, fr: e.target.value })} /></Field>
        <Field label="Name (EN)"><Input value={f.en} onChange={e => setF({ ...f, en: e.target.value })} /></Field>
        <Field label="الاسم (AR)"><Input dir="rtl" value={f.ar} onChange={e => setF({ ...f, ar: e.target.value })} /></Field>
        {err && <div className="sm:col-span-3"><Notice>{err}</Notice></div>}
        <div className="sm:col-span-3"><Button>{tx({ fr: 'Créer le plan', en: 'Create plan', ar: 'إنشاء الخطة' })}</Button></div>
      </form>
    </Card>
  )
}

function PlanEditor({ plan, onChange }: { plan: Plan; onChange: () => void }) {
  const { tx, t, lang } = useI18n()
  const [open, setOpen] = useState(false)
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null)
  const [f, setF] = useState({
    fr: plan.label.fr ?? '', en: plan.label.en ?? '', ar: plan.label.ar ?? '',
    trial_days: plan.trial_days, grace_days: plan.grace_days, is_public: plan.is_public, is_active: plan.is_active, sort_order: plan.sort_order,
  })
  const [features, setFeatures] = useState(new Set(plan.features.map(x => x.module_key)))
  const [limits, setLimits] = useState<Record<string, string>>(
    Object.fromEntries(LIMIT_KEYS.map(k => { const l = plan.limits.find(x => x.limit_key === k); return [k, l ? (l.value == null ? '' : String(l.value)) : ''] })))
  const [newPrice, setNewPrice] = useState({ currency: 'USD', interval: 'month', amount: '' })
  const db = supabase!

  async function save() {
    setBusy(true); setMsg(null)
    try {
      must(await db.from('plans').update({
        label: { fr: f.fr, en: f.en, ar: f.ar }, trial_days: f.trial_days, grace_days: f.grace_days,
        is_public: f.is_public, is_active: f.is_active, sort_order: f.sort_order,
      }).eq('id', plan.id))
      const before = new Set(plan.features.map(x => x.module_key))
      const add = [...features].filter(k => !before.has(k))
      const remove = [...before].filter(k => !features.has(k))
      if (add.length) must(await db.from('plan_features').insert(add.map(module_key => ({ plan_id: plan.id, module_key }))))
      if (remove.length) must(await db.from('plan_features').delete().eq('plan_id', plan.id).in('module_key', remove))
      const rows = LIMIT_KEYS
        .filter(k => plan.limits.some(l => l.limit_key === k) || limits[k] !== '')
        .map(k => ({ plan_id: plan.id, limit_key: k, value: limits[k] === '' ? null : Number(limits[k]) }))
      if (rows.length) must(await db.from('plan_limits').upsert(rows))
      setMsg({ kind: 'ok', text: tx({ fr: 'Enregistré.', en: 'Saved.', ar: 'تم الحفظ.' }) })
      onChange()
    } catch (e) {
      setMsg({ kind: 'error', text: e instanceof Error ? e.message : String(e) })
    }
    setBusy(false)
  }

  async function priceAction(fn: () => PromiseLike<{ error: { message: string } | null }>) {
    setMsg(null)
    const { error } = await fn()
    if (error) setMsg({ kind: 'error', text: error.message }); else onChange()
  }

  const priceSummary = plan.prices.filter(p => p.is_active).map(p => `${fmtMoney(Number(p.amount), p.currency, lang)}/${p.interval === 'year' ? tx({ fr: 'an', en: 'yr', ar: 'سنة' }) : tx({ fr: 'mois', en: 'mo', ar: 'شهر' })}`).join(' · ')

  return (
    <div className="glass rounded-2xl">
      <button onClick={() => setOpen(v => !v)} className="flex w-full items-center gap-3 px-5 py-4 text-start">
        <span className="font-display font-bold text-ink">{loc(plan.label, lang)}</span>
        {!plan.is_active && <span className="rounded-full bg-[#EEF1F4] px-2 py-0.5 text-[11px] font-semibold text-muted">{tx({ fr: 'inactif', en: 'inactive', ar: 'غير نشط' })}</span>}
        <span className="text-sm text-muted">{plan.features.length} {tx({ fr: 'modules', en: 'modules', ar: 'وحدات' })}</span>
        <span className={cn('ms-auto text-sm', priceSummary ? 'text-ink-2' : 'text-[#9A6200]')}>{priceSummary || tx({ fr: 'Aucun prix', en: 'No price', ar: 'لا يوجد سعر' })}</span>
        <ChevronDown size={18} className={cn('text-muted transition-transform', open && 'rotate-180')} />
      </button>
      {open && (
        <div className="space-y-6 border-t border-line px-5 py-5">
          <div className="grid gap-3 sm:grid-cols-3">
            <Field label="Nom (FR)"><Input value={f.fr} onChange={e => setF({ ...f, fr: e.target.value })} /></Field>
            <Field label="Name (EN)"><Input value={f.en} onChange={e => setF({ ...f, en: e.target.value })} /></Field>
            <Field label="الاسم (AR)"><Input dir="rtl" value={f.ar} onChange={e => setF({ ...f, ar: e.target.value })} /></Field>
            <Field label={tx({ fr: 'Jours d’essai', en: 'Trial days', ar: 'أيام التجربة' })}><Input type="number" min={0} max={365} value={f.trial_days} onChange={e => setF({ ...f, trial_days: Number(e.target.value) })} /></Field>
            <Field label={tx({ fr: 'Jours de grâce', en: 'Grace days', ar: 'أيام السماح' })}><Input type="number" min={0} max={90} value={f.grace_days} onChange={e => setF({ ...f, grace_days: Number(e.target.value) })} /></Field>
            <Field label={tx({ fr: 'Ordre', en: 'Order', ar: 'الترتيب' })}><Input type="number" value={f.sort_order} onChange={e => setF({ ...f, sort_order: Number(e.target.value) })} /></Field>
          </div>
          <div className="flex gap-5 text-sm">
            <label className="flex items-center gap-2"><input type="checkbox" checked={f.is_active} onChange={e => setF({ ...f, is_active: e.target.checked })} /> {tx({ fr: 'Proposé aux nouveaux clients', en: 'Offered to new clients', ar: 'متاح للعملاء الجدد' })}</label>
            <label className="flex items-center gap-2"><input type="checkbox" checked={f.is_public} onChange={e => setF({ ...f, is_public: e.target.checked })} /> {tx({ fr: 'Visible publiquement', en: 'Publicly visible', ar: 'مرئي للعامة' })}</label>
          </div>

          <div>
            <p className="mb-2 text-sm font-medium text-ink-2">{tx({ fr: 'Modules inclus', en: 'Included modules', ar: 'الوحدات المضمّنة' })}</p>
            <div className="grid gap-x-4 gap-y-1.5 text-sm sm:grid-cols-3">
              {moduleGroups.flatMap(g => g.modules).map(m => (
                <label key={m.id} className="flex items-center gap-2">
                  <input type="checkbox" checked={features.has(m.id)} onChange={e => {
                    const next = new Set(features); if (e.target.checked) next.add(m.id); else next.delete(m.id); setFeatures(next)
                  }} />
                  {t(m.label)}
                </label>
              ))}
            </div>
          </div>

          <div>
            <p className="mb-2 text-sm font-medium text-ink-2">{tx({ fr: 'Quotas (vide = illimité)', en: 'Quotas (empty = unlimited)', ar: 'الحصص (فارغ = غير محدود)' })}</p>
            <div className="grid gap-3 sm:grid-cols-5">
              {LIMIT_KEYS.map(k => (
                <Field key={k} label={tx(limitText[k])}>
                  <Input type="number" min={0} value={limits[k]} placeholder="∞" onChange={e => setLimits({ ...limits, [k]: e.target.value })} />
                </Field>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-3">
            <Button disabled={busy} onClick={() => void save()}>{tx({ fr: 'Enregistrer le plan', en: 'Save plan', ar: 'حفظ الخطة' })}</Button>
            {msg && <Notice kind={msg.kind}>{msg.text}</Notice>}
          </div>

          <div className="border-t border-line pt-5">
            <p className="mb-2 text-sm font-medium text-ink-2">{tx({ fr: 'Prix', en: 'Prices', ar: 'الأسعار' })}</p>
            <ul className="mb-3 divide-y divide-line text-sm">
              {plan.prices.map(p => (
                <PriceRow key={p.id} price={p} onSave={amount => priceAction(() => db.from('prices').update({ amount }).eq('id', p.id))}
                  onToggle={() => priceAction(() => db.from('prices').update({ is_active: !p.is_active }).eq('id', p.id))}
                  onDelete={() => { if (window.confirm(tx({ fr: 'Supprimer ce prix ?', en: 'Delete this price?', ar: 'حذف هذا السعر؟' }))) void priceAction(() => db.from('prices').delete().eq('id', p.id)) }} />
              ))}
            </ul>
            <form className="flex flex-wrap items-end gap-2" onSubmit={e => {
              e.preventDefault()
              void priceAction(() => db.from('prices').insert({ plan_id: plan.id, currency: newPrice.currency, interval: newPrice.interval, amount: Number(newPrice.amount) }))
                .then(() => setNewPrice({ ...newPrice, amount: '' }))
            }}>
              <Select className="w-24" value={newPrice.currency} onChange={e => setNewPrice({ ...newPrice, currency: e.target.value })}>
                <option>USD</option><option>EUR</option><option>DJF</option>
              </Select>
              <Select className="w-32" value={newPrice.interval} onChange={e => setNewPrice({ ...newPrice, interval: e.target.value })}>
                <option value="month">{tx({ fr: 'par mois', en: 'per month', ar: 'شهريًا' })}</option>
                <option value="year">{tx({ fr: 'par an', en: 'per year', ar: 'سنويًا' })}</option>
              </Select>
              <Input className="w-32" type="number" min={0} step="0.01" required placeholder="0" value={newPrice.amount} onChange={e => setNewPrice({ ...newPrice, amount: e.target.value })} />
              <Button variant="ghost"><Plus size={16} /> {tx({ fr: 'Ajouter un prix', en: 'Add a price', ar: 'إضافة سعر' })}</Button>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}

function PriceRow({ price, onSave, onToggle, onDelete }: {
  price: Plan['prices'][number]; onSave: (amount: number) => void; onToggle: () => void; onDelete: () => void
}) {
  const { tx } = useI18n()
  const [amount, setAmount] = useState(String(price.amount))
  return (
    <li className="flex flex-wrap items-center gap-2 py-2">
      <span className="w-12 font-semibold text-ink">{price.currency}</span>
      <span className="w-24 text-muted">{price.interval === 'year' ? tx({ fr: 'par an', en: 'per year', ar: 'سنويًا' }) : tx({ fr: 'par mois', en: 'per month', ar: 'شهريًا' })}</span>
      <Input className="w-32" type="number" min={0} step="0.01" value={amount} onChange={e => setAmount(e.target.value)} />
      <Button variant="ghost" disabled={amount === String(price.amount)} onClick={() => onSave(Number(amount))}>{tx({ fr: 'Enregistrer', en: 'Save', ar: 'حفظ' })}</Button>
      <label className="flex items-center gap-1.5 text-xs text-muted"><input type="checkbox" checked={price.is_active} onChange={onToggle} /> {tx({ fr: 'actif', en: 'active', ar: 'نشط' })}</label>
      <button onClick={onDelete} className="ms-auto text-muted hover:text-[#B42318]" aria-label="Supprimer"><Trash2 size={16} /></button>
    </li>
  )
}
