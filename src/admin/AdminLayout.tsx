import { ArrowLeft, Building2, CreditCard, Globe, Menu, ScrollText, ShieldCheck, Users, X } from 'lucide-react'
import { useState } from 'react'
import { Link, NavLink, Navigate, Outlet } from 'react-router-dom'
import { useAuth } from '@/auth/AuthProvider'
import { LangSwitch } from '@/components/LangSwitch'
import { useI18n } from '@/i18n/I18nProvider'
import { cn } from '@/lib/cn'
import { useTenant } from '@/tenant/TenantProvider'

const nav = [
  { to: '/admin', end: true, icon: Building2, label: { fr: 'Établissement', en: 'Institution', ar: 'المؤسسة' } },
  { to: '/admin/utilisateurs', end: false, icon: Users, label: { fr: 'Utilisateurs', en: 'Users', ar: 'المستخدمون' } },
  { to: '/admin/roles', end: false, icon: ShieldCheck, label: { fr: 'Rôles', en: 'Roles', ar: 'الأدوار' } },
  { to: '/admin/abonnement', end: false, icon: CreditCard, label: { fr: 'Abonnement', en: 'Subscription', ar: 'الاشتراك' } },
  { to: '/admin/adresses', end: false, icon: Globe, label: { fr: 'Adresses web', en: 'Web addresses', ar: 'عناوين الويب' } },
  { to: '/admin/journal', end: false, icon: ScrollText, label: { fr: 'Journal', en: 'Audit log', ar: 'السجل' } },
]

/** Espace d'administration d'un client : réservé à ses administrateurs (vérifié aussi par la base). */
export function AdminLayout() {
  const auth = useAuth()
  const tenant = useTenant()
  const { tx } = useI18n()
  const [open, setOpen] = useState(false)

  if (!auth.configured) return <Navigate to="/" replace />
  if (auth.loading || (auth.session && !auth.access) || tenant.resolving || tenant.ctxLoading) {
    return <div className="grid min-h-screen place-items-center text-sm text-muted">…</div>
  }
  if (!auth.session) return <Navigate to="/connexion" replace state={{ from: '/admin' }} />
  if (!tenant.ctx?.is_admin) return <Navigate to="/" replace />

  const ctx = tenant.ctx
  const sidebar = (
    <nav className="flex h-full flex-col gap-1 p-4">
      <div className="mb-6 flex items-center gap-2.5 px-2 pt-1">
        {ctx.branding.logo_url
          ? <img src={ctx.branding.logo_url} alt="" className="size-9 rounded-lg bg-white object-contain p-1" />
          : <span className="grid size-9 place-items-center rounded-lg font-display text-sm font-bold text-white" style={{ background: ctx.branding.accent_color }}>{tenant.shortName.slice(0, 2)}</span>}
        <div className="min-w-0">
          <p className="truncate font-display text-sm font-bold text-white">{tenant.name}</p>
          <p className="text-[10px] font-bold tracking-wider text-white/60 uppercase">{tx({ fr: 'Administration', en: 'Administration', ar: 'الإدارة' })}</p>
        </div>
      </div>
      {nav.map(n => (
        <NavLink
          key={n.to}
          to={n.to}
          end={n.end}
          onClick={() => setOpen(false)}
          className={({ isActive }) => cn('flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors',
            isActive ? 'bg-white/12 text-white' : 'text-white/65 hover:bg-white/6 hover:text-white')}
        >
          <n.icon size={18} /> {tx(n.label)}
        </NavLink>
      ))}
      <div className="mt-auto space-y-3 border-t border-white/10 pt-4">
        <Link to="/" className="flex items-center gap-2 px-1 text-sm text-white/70 hover:text-white">
          <ArrowLeft size={16} className="rtl:rotate-180" /> {tx({ fr: 'Retour aux modules', en: 'Back to modules', ar: 'العودة إلى الوحدات' })}
        </Link>
        <LangSwitch dark />
        <p className="truncate px-1 text-xs text-white/55">{auth.session.user.email}</p>
      </div>
    </nav>
  )

  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[248px_1fr]">
      <aside className="sticky top-0 hidden h-screen bg-ink lg:block">{sidebar}</aside>
      {open && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div className="absolute inset-0 bg-black/40" onClick={() => setOpen(false)} />
          <aside className="absolute inset-y-0 start-0 w-64 bg-ink">
            <button onClick={() => setOpen(false)} className="absolute end-3 top-3 text-white/70" aria-label={tx({ fr: 'Fermer', en: 'Close', ar: 'إغلاق' })}><X size={20} /></button>
            {sidebar}
          </aside>
        </div>
      )}
      <div className="min-w-0">
        <header className="flex h-14 items-center gap-3 px-4 lg:hidden">
          <button onClick={() => setOpen(true)} className="rounded-xl p-2 hover:bg-black/5" aria-label="Menu"><Menu size={20} /></button>
          <span className="truncate font-display font-bold">{tenant.name}</span>
        </header>
        <main className="mx-auto max-w-5xl px-4 py-6 sm:px-8 sm:py-8"><Outlet /></main>
      </div>
    </div>
  )
}
