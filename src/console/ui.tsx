import type { ButtonHTMLAttributes, InputHTMLAttributes, ReactNode, SelectHTMLAttributes } from 'react'
import { useCallback, useEffect, useState } from 'react'
import type { Lang } from '@/i18n/dict'
import { useI18n, type Text } from '@/i18n/I18nProvider'
import { cn } from '@/lib/cn'

/** Libellé multilingue stocké en base ({fr, en, ar}). */
export type Label = Partial<Record<Lang, string>>
export const loc = (l: Label | null | undefined, lang: Lang) => l?.[lang] || l?.fr || l?.en || ''

export const SUB_STATUSES = ['trial', 'active', 'grace', 'suspended', 'cancelled'] as const
export type SubStatus = (typeof SUB_STATUSES)[number]

export const statusText: Record<SubStatus, Text> = {
  trial: { fr: 'Essai', en: 'Trial', ar: 'تجربة' },
  active: { fr: 'Actif', en: 'Active', ar: 'نشط' },
  grace: { fr: 'Délai de grâce', en: 'Grace period', ar: 'فترة سماح' },
  suspended: { fr: 'Suspendu', en: 'Suspended', ar: 'موقوف' },
  cancelled: { fr: 'Résilié', en: 'Cancelled', ar: 'ملغى' },
}
const statusStyle: Record<SubStatus, string> = {
  trial: 'bg-[#E8F1FF] text-[#2563D6] ring-[#C9DDFF]',
  active: 'bg-[#E3F6EE] text-[#0E7C66] ring-[#BFE8D7]',
  grace: 'bg-[#FFF4DE] text-[#9A6200] ring-[#F7DDA6]',
  suspended: 'bg-[#FDE8E8] text-[#B42318] ring-[#F6C9C6]',
  cancelled: 'bg-[#EEF1F4] text-[#5D6B77] ring-[#DCE2E7]',
}

export function SubBadge({ status }: { status: string }) {
  const { tx } = useI18n()
  const s = (SUB_STATUSES as readonly string[]).includes(status) ? (status as SubStatus) : 'cancelled'
  return (
    <span className={cn('inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ring-1', statusStyle[s])}>
      <span className="size-1.5 rounded-full bg-current" />
      {tx(statusText[s])}
    </span>
  )
}

export const modeText: Record<'academic' | 'formation', Text> = {
  academic: { fr: 'Académique', en: 'Academic', ar: 'أكاديمي' },
  formation: { fr: 'Formation', en: 'Training', ar: 'تدريب' },
}

export const limitText: Record<string, Text> = {
  max_users: { fr: 'Utilisateurs', en: 'Users', ar: 'المستخدمون' },
  max_courses: { fr: 'Cours', en: 'Courses', ar: 'الدورات' },
  storage_gb: { fr: 'Stockage (Go)', en: 'Storage (GB)', ar: 'التخزين (غيغابايت)' },
  live_sessions_per_month: { fr: 'Classes virtuelles / mois', en: 'Live sessions / month', ar: 'الجلسات المباشرة / شهر' },
  max_campuses: { fr: 'Campus', en: 'Campuses', ar: 'الحرم' },
}
export const LIMIT_KEYS = Object.keys(limitText)

export function Card({ title, action, children, className }: { title?: ReactNode; action?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={cn('glass rounded-2xl p-5', className)}>
      {(title || action) && (
        <div className="mb-4 flex items-center gap-3">
          {title && <h2 className="font-display text-base font-bold text-ink">{title}</h2>}
          {action && <div className="ms-auto">{action}</div>}
        </div>
      )}
      {children}
    </section>
  )
}

export function Button({ variant = 'primary', className, ...props }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'ghost' | 'danger' }) {
  return (
    <button
      {...props}
      className={cn(
        'inline-flex items-center justify-center gap-2 rounded-xl px-3.5 py-2 text-sm font-semibold transition-colors disabled:opacity-50',
        variant === 'primary' && 'bg-ink text-white hover:bg-ink/90',
        variant === 'ghost' && 'bg-white text-ink ring-1 ring-line hover:bg-black/5',
        variant === 'danger' && 'bg-white text-[#B42318] ring-1 ring-[#F6C9C6] hover:bg-[#FDE8E8]',
        className,
      )}
    />
  )
}

export function Field({ label, children, hint }: { label: string; children: ReactNode; hint?: string }) {
  return (
    <label className="block text-sm">
      <span className="mb-1 block font-medium text-ink-2">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-xs text-muted">{hint}</span>}
    </label>
  )
}

const inputCls = 'w-full rounded-xl bg-white px-3 py-2 text-sm text-ink ring-1 ring-line outline-none focus:ring-2 focus:ring-kgreen'
export const Input = (p: InputHTMLAttributes<HTMLInputElement>) => <input {...p} className={cn(inputCls, p.className)} />
export const Select = (p: SelectHTMLAttributes<HTMLSelectElement>) => <select {...p} className={cn(inputCls, p.className)} />

export function Notice({ kind = 'error', children }: { kind?: 'error' | 'ok'; children: ReactNode }) {
  return (
    <p className={cn('rounded-xl px-3 py-2 text-sm ring-1', kind === 'error' ? 'bg-[#FDE8E8] text-[#B42318] ring-[#F6C9C6]' : 'bg-[#E3F6EE] text-[#0E7C66] ring-[#BFE8D7]')}>
      {children}
    </p>
  )
}

/** Charge des données et permet de les recharger après une modification. */
export function useLoad<T>(fn: () => Promise<T>, deps: unknown[] = []) {
  const [data, setData] = useState<T | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const run = useCallback(fn, deps)
  const reload = useCallback(async () => {
    setLoading(true)
    try { setData(await run()); setError(null) } catch (e) { setError(e instanceof Error ? e.message : String(e)) }
    setLoading(false)
  }, [run])
  useEffect(() => { void reload() }, [reload])
  return { data, error, loading, reload }
}

/** Lève l'erreur Supabase pour qu'elle soit affichée. */
export function must<T>(res: { data: T | null; error: { message: string } | null }): T {
  if (res.error) throw new Error(res.error.message)
  return res.data as T
}

export function fmtDate(v: string | null | undefined, lang: Lang, withTime = false) {
  if (!v) return '—'
  const locale = lang === 'ar' ? 'ar-DJ' : lang === 'en' ? 'en-GB' : 'fr-FR'
  return new Intl.DateTimeFormat(locale, withTime ? { dateStyle: 'medium', timeStyle: 'short' } : { dateStyle: 'medium' }).format(new Date(v))
}

export function fmtMoney(amount: number, currency: string, lang: Lang) {
  const locale = lang === 'ar' ? 'ar-DJ' : lang === 'en' ? 'en-GB' : 'fr-FR'
  return new Intl.NumberFormat(locale, { style: 'currency', currency, maximumFractionDigits: currency === 'DJF' ? 0 : 2 }).format(amount)
}
