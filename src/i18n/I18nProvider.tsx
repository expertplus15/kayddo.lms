import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { dictionaries, type Key, type Lang } from './dict'

type Ctx = { lang: Lang; setLang: (l: Lang) => void; t: (k: Key, vars?: Record<string, string | number>) => string; dir: 'ltr' | 'rtl' }
const I18nContext = createContext<Ctx | null>(null)

export function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, setLang] = useState<Lang>(() => (localStorage.getItem('kayddo.lang') as Lang) || 'fr')
  const dir = lang === 'ar' ? 'rtl' : 'ltr'

  useEffect(() => {
    localStorage.setItem('kayddo.lang', lang)
    document.documentElement.lang = lang
    document.documentElement.dir = dir
  }, [lang, dir])

  const value = useMemo<Ctx>(() => ({
    lang,
    setLang,
    dir,
    t: (k, vars) => {
      let s = dictionaries[lang][k] ?? dictionaries.fr[k] ?? k
      if (vars) for (const [name, v] of Object.entries(vars)) s = s.replace(`{${name}}`, String(v))
      return s
    },
  }), [lang, dir])

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>
}

export function useI18n() {
  const ctx = useContext(I18nContext)
  if (!ctx) throw new Error('useI18n doit être utilisé dans I18nProvider')
  return ctx
}
