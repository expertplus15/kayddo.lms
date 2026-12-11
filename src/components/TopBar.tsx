import { Bell, Building2, ChevronDown, LayoutGrid, LogOut, MapPin, Menu, Moon } from 'lucide-react'
import { initialsOf, useAuth } from '@/auth/AuthProvider'
import { Link } from 'react-router-dom'
import { client } from '@/config/client'
import { useI18n } from '@/i18n/I18nProvider'
import { useTenant } from '@/tenant/TenantProvider'
import { LangSwitch } from './LangSwitch'
import { Wordmark } from './Wordmark'

function today(lang: string) {
  const locale = lang === 'ar' ? 'ar-DJ' : lang === 'en' ? 'en-GB' : 'fr-FR'
  return new Intl.DateTimeFormat(locale, { weekday: 'short', day: 'numeric', month: 'short' }).format(new Date())
}

/** Barre du haut. `variant="home"` pour l'accueil, `"module"` dans un module. */
export function TopBar({ variant, notifications, onMenu }: { variant: 'home' | 'module'; notifications: number; onMenu?: () => void }) {
  const { t, tx, lang } = useI18n()
  const auth = useAuth()
  const tenant = useTenant()
  // choix de l'établissement : seulement hors adresse de client et hors impersonation
  const canSwitch = tenant.hostKind === 'generic' && !auth.access?.impersonation && tenant.choices.length > 1
  return (
    <header className="glass sticky top-0 z-30 flex h-16 items-center gap-3 border-x-0 border-t-0 px-4 sm:px-6">
      {onMenu && (
        <button onClick={onMenu} className="rounded-xl p-2 text-ink-2 hover:bg-black/5 lg:hidden" aria-label={t('top.menu')}>
          <Menu size={20} />
        </button>
      )}

      {variant === 'home' ? (
        <Link to="/" className="flex items-center gap-2">
          <Wordmark className="text-xl" />
          <span className="h-5 w-px bg-line" />
          <span className="font-display text-sm font-semibold text-ink-2">{t('app.lms')}</span>
        </Link>
      ) : null}
      {variant === 'home' && canSwitch ? (
        <select
          aria-label={tx({ fr: 'Établissement', en: 'Institution', ar: 'المؤسسة' })}
          value={tenant.activeId ?? ''}
          onChange={e => tenant.setActive(e.target.value)}
          className="hidden max-w-[220px] truncate rounded-full bg-white/80 px-3 py-1.5 text-sm font-semibold text-ink ring-1 ring-line outline-none md:block"
        >
          {tenant.choices.map(c => <option key={c.tenant_id} value={c.tenant_id}>{c.name}</option>)}
        </select>
      ) : null}
      {variant === 'home' ? null : (
        <button className="flex items-center gap-2.5 rounded-full bg-white/80 py-1 pe-3 ps-1 ring-1 ring-line hover:bg-white">
          <span className="grid size-8 place-items-center rounded-full bg-kgreen text-white"><MapPin size={16} /></span>
          <span className="text-start leading-tight">
            <span className="block text-[10px] font-semibold tracking-wider text-muted uppercase">{t('top.campus')}</span>
            <span className="block text-sm font-semibold text-ink">{client.campuses[0]}</span>
          </span>
          <ChevronDown size={16} className="text-muted" />
        </button>
      )}

      <div className="ms-auto flex items-center gap-1.5 sm:gap-2">
        {variant === 'home' && (
          <>
            <label className="hidden items-center gap-2 rounded-full bg-white/80 px-3 py-1.5 text-sm ring-1 ring-line md:flex">
              <span className="text-muted">{t('top.year')}</span>
              <select className="bg-transparent font-semibold text-ink outline-none" defaultValue={client.currentYear}>
                {client.academicYears.map(y => <option key={y}>{y}</option>)}
              </select>
            </label>
            <span className="hidden rounded-full bg-white/80 px-3 py-1.5 text-sm text-ink-2 ring-1 ring-line lg:inline">{today(lang)}</span>
          </>
        )}
        {variant === 'module' && (
          <Link to="/" className="rounded-xl p-2 text-ink-2 hover:bg-black/5" aria-label={t('top.modules')}>
            <LayoutGrid size={20} />
          </Link>
        )}
        <div className="hidden sm:block"><LangSwitch /></div>
        <button className="relative rounded-xl p-2 text-ink-2 hover:bg-black/5" aria-label={t('top.notifications')}>
          <Bell size={20} />
          {notifications > 0 && (
            <span className="absolute -end-0.5 -top-0.5 grid min-w-[18px] place-items-center rounded-full bg-[#E5484D] px-1 text-[10px] font-bold text-white">{notifications}</span>
          )}
        </button>
        <button className="rounded-xl p-2 text-ink-2 hover:bg-black/5" aria-label={t('top.darkMode')}>
          <Moon size={20} />
        </button>
        {tenant.ctx?.is_admin && (
          <Link to="/admin" className="hidden items-center gap-1.5 rounded-full bg-white/80 px-3 py-1.5 text-sm font-semibold text-ink ring-1 ring-line hover:bg-white md:flex">
            <Building2 size={15} /> {tx({ fr: 'Administration', en: 'Administration', ar: 'الإدارة' })}
          </Link>
        )}
        {auth.access?.is_platform_admin && (
          <Link to="/console" className="hidden rounded-full bg-ink px-2.5 py-1 text-[11px] font-bold tracking-wide text-white hover:bg-ink/85 md:inline">{t('auth.superAdmin')}</Link>
        )}
        <span className="grid size-9 place-items-center rounded-full bg-ink font-display text-sm font-bold text-white" title={auth.session?.user.email ?? t('top.account')}>
          {auth.session ? initialsOf(auth.session) : 'DS'}
        </span>
        {auth.session && (
          <button onClick={() => void auth.signOut()} className="rounded-xl p-2 text-ink-2 hover:bg-black/5" aria-label={t('auth.signOut')} title={t('auth.signOut')}>
            <LogOut size={20} />
          </button>
        )}
      </div>
    </header>
  )
}
