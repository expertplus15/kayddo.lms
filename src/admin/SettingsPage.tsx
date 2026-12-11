import { ImagePlus, Trash2 } from 'lucide-react'
import { useEffect, useState } from 'react'
import { ConsoleTitle } from '@/console/ConsoleLayout'
import { Button, Card, Field, Input, Notice, Select } from '@/console/ui'
import type { Lang } from '@/i18n/dict'
import { useI18n } from '@/i18n/I18nProvider'
import { supabase } from '@/lib/supabase'
import { useTenant } from '@/tenant/TenantProvider'
import { errText } from './errors'

const LANGS: { key: Lang; label: string }[] = [{ key: 'fr', label: 'Français' }, { key: 'en', label: 'English' }, { key: 'ar', label: 'العربية' }]
const MAX_BYTES = 2 * 1024 * 1024

/** Réglages de l'établissement : nom, langue par défaut, couleur, logo, photo et phrase d'accueil. */
export function SettingsPage() {
  const tenant = useTenant()
  const { tx } = useI18n()
  const ctx = tenant.ctx!
  const id = ctx.tenant.id

  const [name, setName] = useState(ctx.tenant.name)
  const [shortName, setShortName] = useState(ctx.tenant.short_name ?? '')
  const [locale, setLocale] = useState<Lang>(ctx.tenant.default_locale)
  const [accent, setAccent] = useState(ctx.branding.accent_color)
  const [logo, setLogo] = useState(ctx.branding.logo_url)
  const [photo, setPhoto] = useState(ctx.branding.login_photo_url)
  const [tagline, setTagline] = useState<Record<Lang, string>>({ fr: ctx.branding.login_tagline.fr ?? '', en: ctx.branding.login_tagline.en ?? '', ar: ctx.branding.login_tagline.ar ?? '' })
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null)

  useEffect(() => { setMsg(null) }, [id])

  async function upload(file: File, kind: 'logo' | 'photo') {
    setMsg(null)
    if (file.size > MAX_BYTES) { setMsg({ kind: 'error', text: tx({ fr: 'Le fichier dépasse 2 Mo.', en: 'The file is larger than 2 MB.', ar: 'حجم الملف يتجاوز 2 ميغابايت.' }) }); return }
    const ext = (file.name.split('.').pop() ?? 'png').toLowerCase()
    const path = `${id}/${kind}-${Date.now()}.${ext}`
    const { error } = await supabase!.storage.from('tenant-assets').upload(path, file, { upsert: false, contentType: file.type })
    if (error) { setMsg({ kind: 'error', text: errText(error.message, tx) }); return }
    const url = supabase!.storage.from('tenant-assets').getPublicUrl(path).data.publicUrl
    if (kind === 'logo') setLogo(url); else setPhoto(url)
  }

  async function save() {
    setBusy(true); setMsg(null)
    const a = await supabase!.rpc('client_update_tenant', { p_tenant: id, p_name: name.trim(), p_short_name: shortName.trim() || null, p_default_locale: locale })
    const b = a.error ? null : await supabase!.from('tenant_branding')
      .update({ accent_color: accent, logo_url: logo, login_photo_url: photo, login_tagline: Object.fromEntries(Object.entries(tagline).filter(([, v]) => v.trim())) })
      .eq('tenant_id', id)
    const err = a.error ?? b?.error
    setBusy(false)
    if (err) { setMsg({ kind: 'error', text: errText(err.message, tx) }); return }
    setMsg({ kind: 'ok', text: tx({ fr: 'Réglages enregistrés.', en: 'Settings saved.', ar: 'تم حفظ الإعدادات.' }) })
    await tenant.reload()
  }

  const canSettings = tenant.can('tenant.settings.manage')
  const canBrand = tenant.can('tenant.branding.manage')

  return (
    <>
      <ConsoleTitle
        title={tx({ fr: 'Établissement', en: 'Institution', ar: 'المؤسسة' })}
        subtitle={tx({ fr: 'Le nom, la langue et l\'image que voient vos utilisateurs.', en: 'The name, language and look your users see.', ar: 'الاسم واللغة والهوية التي يراها المستخدمون.' })}
        action={<Button onClick={() => void save()} disabled={busy || !name.trim() || (!canSettings && !canBrand)}>{tx({ fr: 'Enregistrer', en: 'Save', ar: 'حفظ' })}</Button>}
      />
      {msg && <div className="mb-4"><Notice kind={msg.kind}>{msg.text}</Notice></div>}
      <div className="grid gap-5 lg:grid-cols-2">
        <Card title={tx({ fr: 'Identité', en: 'Identity', ar: 'الهوية' })}>
          <div className="space-y-4">
            <Field label={tx({ fr: 'Nom de l\'établissement', en: 'Institution name', ar: 'اسم المؤسسة' })}>
              <Input value={name} onChange={e => setName(e.target.value)} disabled={!canSettings} maxLength={120} />
            </Field>
            <Field label={tx({ fr: 'Nom court', en: 'Short name', ar: 'الاسم المختصر' })} hint={tx({ fr: 'Affiché dans les menus.', en: 'Shown in menus.', ar: 'يظهر في القوائم.' })}>
              <Input value={shortName} onChange={e => setShortName(e.target.value)} disabled={!canSettings} maxLength={30} />
            </Field>
            <Field label={tx({ fr: 'Langue par défaut', en: 'Default language', ar: 'اللغة الافتراضية' })}>
              <Select value={locale} onChange={e => setLocale(e.target.value as Lang)} disabled={!canSettings}>
                {LANGS.map(l => <option key={l.key} value={l.key}>{l.label}</option>)}
              </Select>
            </Field>
            <p className="text-xs text-muted">{tx({ fr: 'Adresse de l\'espace', en: 'Workspace address', ar: 'عنوان المساحة' })} : <span className="font-semibold text-ink-2">{ctx.tenant.slug}.lms.kayddo.com</span></p>
          </div>
        </Card>

        <Card title={tx({ fr: 'Image', en: 'Branding', ar: 'الهوية البصرية' })}>
          <div className="space-y-4">
            <Field label={tx({ fr: 'Couleur principale', en: 'Main colour', ar: 'اللون الرئيسي' })}>
              <div className="flex items-center gap-2">
                <input type="color" value={accent} onChange={e => setAccent(e.target.value)} disabled={!canBrand} className="h-10 w-14 cursor-pointer rounded-lg bg-white ring-1 ring-line" />
                <Input value={accent} onChange={e => setAccent(e.target.value)} disabled={!canBrand} className="max-w-32" pattern="^#[0-9A-Fa-f]{6}$" />
              </div>
            </Field>
            <ImageField label={tx({ fr: 'Logo', en: 'Logo', ar: 'الشعار' })} url={logo} disabled={!canBrand} onFile={f => void upload(f, 'logo')} onClear={() => setLogo(null)} />
            <ImageField label={tx({ fr: 'Photo de la page de connexion', en: 'Sign-in page photo', ar: 'صورة صفحة الدخول' })} url={photo} disabled={!canBrand} onFile={f => void upload(f, 'photo')} onClear={() => setPhoto(null)} wide />
          </div>
        </Card>

        <Card title={tx({ fr: 'Phrase d\'accueil', en: 'Welcome line', ar: 'عبارة الترحيب' })} className="lg:col-span-2">
          <p className="mb-3 text-xs text-muted">{tx({ fr: 'Affichée sur la page de connexion, dans chaque langue.', en: 'Shown on the sign-in page, in each language.', ar: 'تظهر في صفحة الدخول بكل لغة.' })}</p>
          <div className="grid gap-3 md:grid-cols-3">
            {LANGS.map(l => (
              <Field key={l.key} label={l.label}>
                <Input dir={l.key === 'ar' ? 'rtl' : 'ltr'} value={tagline[l.key]} disabled={!canBrand} maxLength={160}
                  onChange={e => setTagline(t => ({ ...t, [l.key]: e.target.value }))} />
              </Field>
            ))}
          </div>
        </Card>
      </div>
    </>
  )
}

function ImageField({ label, url, disabled, onFile, onClear, wide }: { label: string; url: string | null; disabled: boolean; onFile: (f: File) => void; onClear: () => void; wide?: boolean }) {
  const { tx } = useI18n()
  return (
    <Field label={label} hint={tx({ fr: 'PNG, JPEG, WebP ou SVG, 2 Mo au plus.', en: 'PNG, JPEG, WebP or SVG, 2 MB at most.', ar: 'PNG أو JPEG أو WebP أو SVG، بحد أقصى 2 ميغابايت.' })}>
      <div className="flex items-center gap-3">
        <div className={`grid shrink-0 place-items-center overflow-hidden rounded-xl bg-white ring-1 ring-line ${wide ? 'h-16 w-28' : 'size-16'}`}>
          {url ? <img src={url} alt="" className={wide ? 'size-full object-cover' : 'size-full object-contain p-1.5'} /> : <ImagePlus size={20} className="text-muted" />}
        </div>
        <label className={`inline-flex cursor-pointer items-center gap-2 rounded-xl bg-white px-3 py-2 text-sm font-semibold text-ink ring-1 ring-line hover:bg-black/5 ${disabled ? 'pointer-events-none opacity-50' : ''}`}>
          {tx({ fr: 'Choisir', en: 'Choose', ar: 'اختيار' })}
          <input type="file" accept="image/png,image/jpeg,image/webp,image/svg+xml" className="hidden" disabled={disabled}
            onChange={e => { const f = e.target.files?.[0]; if (f) onFile(f); e.target.value = '' }} />
        </label>
        {url && !disabled && (
          <button type="button" onClick={onClear} className="rounded-xl p-2 text-muted hover:bg-black/5" aria-label={tx({ fr: 'Retirer', en: 'Remove', ar: 'إزالة' })}><Trash2 size={16} /></button>
        )}
      </div>
    </Field>
  )
}
