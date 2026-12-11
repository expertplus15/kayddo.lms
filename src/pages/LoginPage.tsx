import { useState, type FormEvent } from 'react'
import { Lock, Mail } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { Icon } from '@/components/Icon'
import { LangSwitch } from '@/components/LangSwitch'
import { PoweredBy } from '@/components/Wordmark'
import { client } from '@/config/client'
import { useI18n } from '@/i18n/I18nProvider'

export function LoginPage() {
  const { t } = useI18n()
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')

  // Démo : aucune vérification. Supabase Auth prendra le relais plus tard.
  const submit = (e: FormEvent) => { e.preventDefault(); navigate('/') }

  return (
    <div className="grid min-h-screen lg:grid-cols-[1.1fr_1fr]">
      <aside className="side-panel relative hidden flex-col justify-between overflow-hidden p-10 text-white lg:flex">
        <div className="flex items-center gap-3">
          <span className="brand-3d grid size-12 place-items-center rounded-2xl"><Icon name="cap" size={26} stroke="#fff" /></span>
          <div>
            <p className="font-display text-lg font-bold">{client.name}</p>
            <p className="text-xs font-semibold tracking-wider text-white/55">{t('login.space')}</p>
          </div>
        </div>
        <p className="max-w-md font-display text-4xl leading-tight font-bold">{t('login.tagline')}</p>
        <PoweredBy label={t('common.poweredBy')} light />
      </aside>

      <main className="flex flex-col items-center justify-center px-4 py-10">
        <div className="mb-6 self-end lg:absolute lg:end-6 lg:top-6"><LangSwitch /></div>
        <form onSubmit={submit} className="glass w-full max-w-[440px] rounded-3xl p-9">
          <h1 className="font-display text-2xl font-bold">{t('login.title')}</h1>
          <p className="mt-1 text-sm text-muted">{t('login.intro')}</p>

          <label className="mt-6 block text-sm font-semibold text-ink-2">{t('login.email')}</label>
          <span className="mt-1.5 flex items-center gap-2 rounded-xl bg-white px-3 py-2.5 ring-1 ring-line focus-within:ring-2 focus-within:ring-kgreen">
            <Mail size={18} className="text-muted" />
            <input type="email" required value={email} onChange={e => setEmail(e.target.value)} className="w-full bg-transparent outline-none" autoComplete="email" />
          </span>

          <label className="mt-4 block text-sm font-semibold text-ink-2">{t('login.password')}</label>
          <span className="mt-1.5 flex items-center gap-2 rounded-xl bg-white px-3 py-2.5 ring-1 ring-line focus-within:ring-2 focus-within:ring-kgreen">
            <Lock size={18} className="text-muted" />
            <input type="password" required value={password} onChange={e => setPassword(e.target.value)} className="w-full bg-transparent outline-none" autoComplete="current-password" />
          </span>

          <div className="mt-3 text-end">
            <button type="button" className="text-sm font-semibold text-kgreen-deep hover:underline">{t('login.forgot')}</button>
          </div>

          <button type="submit" className="brand-3d mt-5 w-full rounded-xl py-3 font-display font-bold text-white">{t('login.submit')}</button>
          <p className="mt-4 text-center text-xs text-muted">{t('login.demo')}</p>
        </form>
      </main>
    </div>
  )
}
