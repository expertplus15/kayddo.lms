import { useAuth } from '@/auth/AuthProvider'
import { useI18n } from '@/i18n/I18nProvider'
import type { Lang } from '@/i18n/dict'
import { cn } from '@/lib/cn'
import { supabase } from '@/lib/supabase'
import { MANUAL_LANG } from '@/tenant/TenantProvider'

const langs: { id: Lang; label: string }[] = [
  { id: 'fr', label: 'FR' },
  { id: 'en', label: 'EN' },
  { id: 'ar', label: 'عربي' },
]

export function LangSwitch({ dark = false }: { dark?: boolean }) {
  const { lang, setLang } = useI18n()
  const { session } = useAuth()
  // le choix de la personne est gardé dans son profil et l'emporte sur la langue du client
  const choose = (l: Lang) => {
    setLang(l)
    localStorage.setItem(MANUAL_LANG, '1')
    if (supabase && session) void supabase.from('profiles').update({ locale: l }).eq('id', session.user.id).then(() => undefined)
  }
  return (
    <div className={cn('flex rounded-full p-0.5 text-xs font-semibold', dark ? 'bg-white/10' : 'bg-white/70 ring-1 ring-line')}>
      {langs.map(l => (
        <button
          key={l.id}
          onClick={() => choose(l.id)}
          className={cn('rounded-full px-2.5 py-1 transition-colors', lang === l.id ? 'bg-ink text-white' : dark ? 'text-white/70 hover:text-white' : 'text-ink-2 hover:text-ink')}
          aria-pressed={lang === l.id}
        >
          {l.label}
        </button>
      ))}
    </div>
  )
}
