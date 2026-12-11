import { useI18n } from '@/i18n/I18nProvider'
import type { Lang } from '@/i18n/dict'
import { cn } from '@/lib/cn'

const langs: { id: Lang; label: string }[] = [
  { id: 'fr', label: 'FR' },
  { id: 'en', label: 'EN' },
  { id: 'ar', label: 'عربي' },
]

export function LangSwitch({ dark = false }: { dark?: boolean }) {
  const { lang, setLang } = useI18n()
  return (
    <div className={cn('flex rounded-full p-0.5 text-xs font-semibold', dark ? 'bg-white/10' : 'bg-white/70 ring-1 ring-line')}>
      {langs.map(l => (
        <button
          key={l.id}
          onClick={() => setLang(l.id)}
          className={cn('rounded-full px-2.5 py-1 transition-colors', lang === l.id ? 'bg-ink text-white' : dark ? 'text-white/70 hover:text-white' : 'text-ink-2 hover:text-ink')}
          aria-pressed={lang === l.id}
        >
          {l.label}
        </button>
      ))}
    </div>
  )
}
