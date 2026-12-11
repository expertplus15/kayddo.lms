import { useState, type FormEvent } from 'react'
import { Lock, Mail, User } from 'lucide-react'
import { Navigate, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '@/auth/AuthProvider'
import { Icon } from '@/components/Icon'
import { LangSwitch } from '@/components/LangSwitch'
import { PoweredBy } from '@/components/Wordmark'
import { useI18n } from '@/i18n/I18nProvider'
import { useTenant } from '@/tenant/TenantProvider'

type LoginState = { from?: string; email?: string; mode?: 'signin' | 'signup' } | null

export function LoginPage() {
  const { t, lang } = useI18n()
  const navigate = useNavigate()
  const location = useLocation()
  const st = location.state as LoginState
  const tenant = useTenant()
  const brand = tenant.publicTenant
  const [email, setEmail] = useState(st?.email ?? '')
  const [password, setPassword] = useState('')
  const [fullName, setFullName] = useState('')
  const [mode, setMode] = useState<'signin' | 'signup'>(st?.mode ?? 'signin')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const auth = useAuth()
  const from = st?.from || '/'
  const logo = brand?.logo_url
  const tagline = brand?.login_tagline?.[lang] || brand?.login_tagline?.fr || t('login.tagline')

  if (auth.configured && auth.session) return <Navigate to={from} replace />

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setError(''); setNotice('')
    if (!auth.configured) { navigate('/'); return }
    setBusy(true)
    if (mode === 'signin') {
      const res = await auth.signIn(email, password)
      setBusy(false)
      if (res.error === 'unconfirmed') setError(t('login.unconfirmed'))
      else if (res.error) setError(t('login.error'))
      else navigate(from, { replace: true })
    } else {
      const res = await auth.signUp(email, password, fullName)
      setBusy(false)
      if (res.error) setError(res.error)
      else { setNotice(t('login.signupDone')); setMode('signin'); setPassword('') }
    }
  }

  const forgot = async () => {
    setError(''); setNotice('')
    if (!email) { setError(t('login.resetNeedEmail')); return }
    await auth.resetPassword(email)
    setNotice(t('login.resetSent'))
  }

  return (
    <div className="grid min-h-screen lg:grid-cols-[1.1fr_1fr]">
      <aside className="side-panel relative hidden flex-col justify-between overflow-hidden p-10 text-white lg:flex">
        {brand?.login_photo_url && (
          <>
            <img src={brand.login_photo_url} alt="" className="absolute inset-0 size-full object-cover opacity-35" />
            <span className="absolute inset-0 bg-gradient-to-t from-ink/80 to-ink/30" />
          </>
        )}
        <div className="relative flex items-center gap-3">
          {logo
            ? <img src={logo} alt="" className="size-12 rounded-2xl bg-white object-contain p-1.5" />
            : <span className="brand-3d grid size-12 place-items-center rounded-2xl"><Icon name="cap" size={26} stroke="#fff" /></span>}
          <div>
            <p className="font-display text-lg font-bold">{tenant.name}</p>
            <p className="text-xs font-semibold tracking-wider text-white/55">{t('login.space')}</p>
          </div>
        </div>
        <p className="relative max-w-md font-display text-4xl leading-tight font-bold">{tagline}</p>
        <div className="relative"><PoweredBy label={t('common.poweredBy')} light /></div>
      </aside>

      <main className="flex flex-col items-center justify-center px-4 py-10">
        <div className="mb-6 self-end lg:absolute lg:end-6 lg:top-6"><LangSwitch /></div>
        <div className="mb-5 flex items-center gap-3 lg:hidden">
          {logo ? <img src={logo} alt="" className="size-10 rounded-xl bg-white object-contain p-1 ring-1 ring-line" /> : null}
          <p className="font-display text-lg font-bold">{tenant.name}</p>
        </div>
        <form onSubmit={submit} className="glass w-full max-w-[440px] rounded-3xl p-9">
          <h1 className="font-display text-2xl font-bold">{t(mode === 'signin' ? 'login.title' : 'login.signupTitle')}</h1>
          <p className="mt-1 text-sm text-muted">{t(mode === 'signin' ? 'login.intro' : 'login.signupIntro')}</p>

          {mode === 'signup' && (
            <>
              <label className="mt-6 block text-sm font-semibold text-ink-2">{t('login.fullName')}</label>
              <span className="mt-1.5 flex items-center gap-2 rounded-xl bg-white px-3 py-2.5 ring-1 ring-line focus-within:ring-2 focus-within:ring-kgreen">
                <User size={18} className="text-muted" />
                <input required value={fullName} onChange={e => setFullName(e.target.value)} className="w-full bg-transparent outline-none" autoComplete="name" />
              </span>
            </>
          )}

          <label className="mt-6 block text-sm font-semibold text-ink-2">{t('login.email')}</label>
          <span className="mt-1.5 flex items-center gap-2 rounded-xl bg-white px-3 py-2.5 ring-1 ring-line focus-within:ring-2 focus-within:ring-kgreen">
            <Mail size={18} className="text-muted" />
            <input type="email" required value={email} onChange={e => setEmail(e.target.value)} className="w-full bg-transparent outline-none" autoComplete="email" />
          </span>

          <label className="mt-4 block text-sm font-semibold text-ink-2">{t('login.password')}</label>
          <span className="mt-1.5 flex items-center gap-2 rounded-xl bg-white px-3 py-2.5 ring-1 ring-line focus-within:ring-2 focus-within:ring-kgreen">
            <Lock size={18} className="text-muted" />
            <input type="password" required minLength={mode === 'signup' ? 8 : undefined} value={password} onChange={e => setPassword(e.target.value)} className="w-full bg-transparent outline-none" autoComplete={mode === 'signin' ? 'current-password' : 'new-password'} />
          </span>
          {mode === 'signup' && <p className="mt-1 text-xs text-muted">{t('login.passwordRule')}</p>}

          {mode === 'signin' && (
            <div className="mt-3 text-end">
              <button type="button" onClick={() => void forgot()} className="text-sm font-semibold text-kgreen-deep hover:underline">{t('login.forgot')}</button>
            </div>
          )}

          {error && <p role="alert" className="mt-4 rounded-xl bg-[#FDECEC] px-3 py-2 text-sm text-[#B42318]">{error}</p>}
          {notice && <p role="status" className="mt-4 rounded-xl bg-[#E8F6F1] px-3 py-2 text-sm text-kgreen-deep">{notice}</p>}

          <button type="submit" disabled={busy} className="brand-3d mt-5 w-full rounded-xl py-3 font-display font-bold text-white disabled:opacity-60">
            {busy ? t('login.busy') : t(mode === 'signin' ? 'login.submit' : 'login.signup')}
          </button>

          {auth.configured ? (
            <p className="mt-4 text-center text-sm">
              <button type="button" onClick={() => { setMode(mode === 'signin' ? 'signup' : 'signin'); setError(''); setNotice('') }} className="font-semibold text-kgreen-deep hover:underline">
                {t(mode === 'signin' ? 'login.signup' : 'login.haveAccount')}
              </button>
            </p>
          ) : (
            <p className="mt-4 text-center text-xs text-muted">{t('login.notConfigured')}</p>
          )}
        </form>
      </main>
    </div>
  )
}
