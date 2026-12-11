import { Building2, LayoutDashboard, LogOut, Menu, ScrollText, Tags, X } from 'lucide-react'
import { useState } from 'react'
import { Link, NavLink, Navigate, Outlet } from 'react-router-dom'
import { useAuth } from '@/auth/AuthProvider'
import { LangSwitch } from '@/components/LangSwitch'
import { Wordmark } from '@/components/Wordmark'
import { useI18n } from '@/i18n/I18nProvider'
import { cn } from '@/lib/cn'

const nav = [
  { to: '/console', end: true, icon: LayoutDashboard, label: { fr: 'Tableau de bord', en: 'Dashboard', ar: 'لوحة القيادة' } },
  { to: '/console/clients', end: false, icon: Building2, label: { fr: 'Clients', en: 'Clients', ar: 'العملاء' } },
  { to: '/console/plans', end: false, icon: Tags, label: { fr: 'Plans et prix', en: 'Plans and prices', ar: 'الخطط والأسعار' } },
  { to: '/console/journal', end: false, icon: ScrollText, label: { fr: 'Journal', en: 'Audit log', ar: 'السجل' } },
]

/** Console du super admin : réservée au compte déclaré dans platform_admins (vérifié aussi par la base). */
export function ConsoleLayout() {
  const { configured, loading, session, access, signOut } = useAuth()
  const { tx } = useI18n()
  const [open, setOpen] = useState(false)

  if (!configured) {
    return <div className="grid min-h-screen place-items-center p-6 text-sm text-muted">{tx({ fr: 'La console a besoin de la base Supabase.', en: 'The console needs the Supabase database.', ar: 'تحتاج وحدة التحكم إلى قاعدة بيانات Supabase.' })}</div>
  }
  if (loading || (session && !access)) return <div className="grid min-h-screen place-items-center text-sm text-muted">…</div>
  if (!session) return <Navigate to="/connexion" replace state={{ from: '/console' }} />
  if (!access?.is_platform_admin) return <Navigate to="/" replace />

  const sidebar = (
    <nav className="flex h-full flex-col gap-1 p-4">
      <Link to="/console" className="mb-6 flex items-center gap-2 px-2 pt-1">
        <Wordmark className="text-xl" light />
        <span className="rounded-md bg-white/10 px-1.5 py-0.5 text-[10px] font-bold tracking-wider text-white/80 uppercase">Console</span>
      </Link>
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
        <LangSwitch dark />
        <p className="truncate px-1 text-xs text-white/55">{session.user.email}</p>
        <button onClick={() => void signOut()} className="flex items-center gap-2 px-1 text-sm text-white/70 hover:text-white">
          <LogOut size={16} /> {tx({ fr: 'Se déconnecter', en: 'Sign out', ar: 'تسجيل الخروج' })}
        </button>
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
            <button onClick={() => setOpen(false)} className="absolute end-3 top-3 text-white/70" aria-label="Fermer"><X size={20} /></button>
            {sidebar}
          </aside>
        </div>
      )}
      <div className="min-w-0">
        <header className="flex h-14 items-center gap-3 px-4 lg:hidden">
          <button onClick={() => setOpen(true)} className="rounded-xl p-2 hover:bg-black/5" aria-label="Menu"><Menu size={20} /></button>
          <span className="font-display font-bold">Console</span>
        </header>
        <main className="mx-auto max-w-6xl px-4 py-6 sm:px-8 sm:py-8"><Outlet /></main>
      </div>
    </div>
  )
}

export function ConsoleTitle({ title, subtitle, action }: { title: string; subtitle?: string; action?: React.ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end gap-3">
      <div>
        <h1 className="font-display text-2xl font-bold text-ink">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-muted">{subtitle}</p>}
      </div>
      {action && <div className="ms-auto">{action}</div>}
    </div>
  )
}
