import { useState } from 'react'
import { Building2, Clock, Lock, Search, ShieldCheck } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Icon } from '@/components/Icon'
import { KalyFloating } from '@/components/KalyRobot'
import { KpiCard } from '@/components/KpiCard'
import { Tile3D } from '@/components/Tile3D'
import { TopBar } from '@/components/TopBar'
import { PoweredBy } from '@/components/Wordmark'
import { homeKpis } from '@/data/mock'
import { allModules, findModule, moduleGroups, recentModuleIds, type ModuleDef } from '@/data/modules'
import { useI18n } from '@/i18n/I18nProvider'
import { cn } from '@/lib/cn'
import { useAuth } from '@/auth/AuthProvider'
import { OPEN_STATUSES, useTenant } from '@/tenant/TenantProvider'

/** « Mon espace » ouvre l'espace étudiant ; les autres modules ouvrent leur tableau de bord. */
const moduleHref = (id: string) => (id === 'my-space' ? '/etudiant' : `/modules/${id}`)

function ModuleTile({ m }: { m: ModuleDef }) {
  const { t, tx } = useI18n()
  const { moduleAllowed } = useTenant()
  const locked = !moduleAllowed(m.id)
  return (
    <Link
      to={locked ? `/modules/${m.id}` : moduleHref(m.id)}
      title={locked ? tx({ fr: 'Passez au plan supérieur', en: 'Upgrade your plan', ar: 'انتقل إلى خطة أعلى' }) : undefined}
      className={cn('group flex w-[120px] flex-col items-center gap-2.5 text-center outline-none', locked && 'opacity-60')}
    >
      <span className={cn('relative', locked && 'grayscale')}>
        <Tile3D colors={m.colors} size={96} radius={26} soft><Icon name={m.icon} size={40} stroke="#fff" width={1.9} /></Tile3D>
        {locked && (
          <span className="absolute -end-1.5 -bottom-1.5 grid size-8 place-items-center rounded-full bg-ink text-white ring-2 ring-white"><Lock size={14} /></span>
        )}
        {!locked && m.badge && (
          <span className="absolute -end-1.5 -top-1.5 grid min-w-6 place-items-center rounded-full bg-[#E5484D] px-1.5 py-0.5 text-[11px] font-bold text-white ring-2 ring-white">{m.badge}</span>
        )}
      </span>
      <span className="rounded-full bg-white px-2.5 py-1 text-[12.5px] leading-tight font-semibold text-ink shadow-[0_2px_8px_rgba(19,28,38,.06)] group-focus-visible:ring-2 group-focus-visible:ring-kgreen">
        {t(m.label)}
      </span>
    </Link>
  )
}

/** Bandeau d'état : super admin sans client, ou abonnement à régler (vu par l'administrateur). */
function SpaceNotice() {
  const { tx } = useI18n()
  const { access } = useAuth()
  const tenant = useTenant()
  if (access?.is_platform_admin && !tenant.activeId) {
    return (
      <div className="glass mt-4 flex flex-wrap items-center gap-3 rounded-2xl px-5 py-4 text-sm">
        <ShieldCheck size={20} className="text-kgreen-deep" />
        <span className="flex-1 text-ink-2">{tx({
          fr: "Vous n'êtes membre d'aucun client. Ouvrez la console, ou agissez pour un client depuis sa fiche (support).",
          en: "You aren't a member of any client. Open the console, or act for a client from its page (support).",
          ar: 'لست عضوًا في أي عميل. افتح وحدة التحكم، أو تصرف باسم عميل من صفحته (الدعم).',
        })}</span>
        <Link to="/console" className="rounded-xl bg-ink px-3.5 py-2 font-semibold text-white">Console</Link>
      </div>
    )
  }
  const status = tenant.ctx?.tenant.status
  if (tenant.ctx?.is_admin && status && status !== 'active' && status !== 'trial') {
    const closed = !OPEN_STATUSES.includes(status)
    return (
      <div className={cn('mt-4 flex flex-wrap items-center gap-3 rounded-2xl px-5 py-4 text-sm ring-1', closed ? 'bg-[#FDE8E8] text-[#B42318] ring-[#F6C9C6]' : 'bg-[#FFF4DE] text-[#9A6200] ring-[#F7DDA6]')}>
        <span className="flex-1">{closed
          ? tx({ fr: "L'espace est suspendu : vos utilisateurs n'y ont plus accès.", en: 'The space is suspended: your users can no longer sign in.', ar: 'المساحة موقوفة: لم يعد بإمكان مستخدميك الدخول.' })
          : tx({ fr: "L'abonnement est en délai de grâce : réglez-le pour éviter la suspension.", en: 'The subscription is in its grace period: settle it to avoid suspension.', ar: 'الاشتراك في فترة السماح: قم بتسويته لتجنب الإيقاف.' })}</span>
        <Link to="/admin/abonnement" className="rounded-xl bg-white px-3.5 py-2 font-semibold text-ink ring-1 ring-line">{tx({ fr: 'Voir l’abonnement', en: 'See subscription', ar: 'عرض الاشتراك' })}</Link>
      </div>
    )
  }
  return null
}

export function HomePage() {
  const { t, tx } = useI18n()
  const { configured, session } = useAuth()
  const tenant = useTenant()
  const displayName = !configured ? 'Dr Djilani'
    : ((session?.user.user_metadata?.full_name as string | undefined) || session?.user.email?.split('@')[0] || '')
  const [view, setView] = useState<'groups' | 'all'>('groups')
  const [query, setQuery] = useState('')
  const q = query.trim().toLowerCase()
  const match = (m: ModuleDef) => !q || t(m.label).toLowerCase().includes(q)

  return (
    <div className="min-h-screen pb-28">
      <TopBar variant="home" notifications={3} />
      <main className="mx-auto max-w-[1280px] px-4 py-6 sm:px-6">
        <section className="relative overflow-hidden rounded-3xl border border-[#D3EEE2] bg-[linear-gradient(110deg,rgba(255,255,255,.9),rgba(221,242,234,.9))] px-6 py-6 shadow-[0_8px_24px_rgba(19,28,38,.05)] sm:px-8">
          <div className="flex flex-wrap items-center gap-5">
            <span className="brand-3d grid size-16 place-items-center rounded-2xl text-white"><Icon name="cap" size={32} stroke="#fff" /></span>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-kgreen-deep">{t('home.space')} {tenant.name}</p>
              <h1 className="font-display text-3xl font-bold tracking-tight">{t('home.hello', { name: displayName })}</h1>
              <p className="text-ink-2">{t('home.subtitle')}</p>
            </div>
          </div>
          <div className="mt-6 grid gap-3 sm:grid-cols-3">
            <KpiCard label={t('kpi.publishedCourses')} value={homeKpis.publishedCourses} icon="book" />
            <KpiCard label={t('kpi.users')} value={homeKpis.users} icon="users" />
            <KpiCard label={t('kpi.activeExams')} value={homeKpis.activeExams} icon="exam" />
          </div>
        </section>

        <SpaceNotice />
        {tenant.ctx?.is_admin && (
          <Link to="/admin" className="glass mt-4 flex items-center gap-3 rounded-2xl px-5 py-3 text-sm hover:bg-white">
            <Building2 size={18} className="text-kgreen-deep" />
            <span className="font-semibold text-ink">{tx({ fr: 'Administration de l’établissement', en: 'Institution administration', ar: 'إدارة المؤسسة' })}</span>
            <span className="text-muted">{tx({ fr: 'réglages, utilisateurs, abonnement', en: 'settings, users, subscription', ar: 'الإعدادات، المستخدمون، الاشتراك' })}</span>
          </Link>
        )}

        <div className="mt-6 flex flex-wrap items-center gap-3">
          <label className="glass flex min-w-[260px] flex-1 items-center gap-2 rounded-2xl px-4 py-3">
            <Search size={18} className="text-muted" />
            <input value={query} onChange={e => setQuery(e.target.value)} placeholder={t('top.search')} className="w-full bg-transparent outline-none placeholder:text-muted" />
          </label>
          <div className="glass flex rounded-2xl p-1 text-sm font-semibold">
            {(['groups', 'all'] as const).map(v => (
              <button key={v} onClick={() => setView(v)} className={cn('rounded-xl px-4 py-2', view === v ? 'bg-ink text-white' : 'text-ink-2 hover:text-ink')}>
                {t(v === 'groups' ? 'home.byCategory' : 'home.allModules')}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-2 text-sm">
          <span className="flex items-center gap-1.5 text-muted"><Clock size={15} /> {t('home.recent')}</span>
          {recentModuleIds.map(id => findModule(id)).filter((m): m is ModuleDef => !!m).map(m => (
            <Link key={m.id} to={moduleHref(m.id)} className="glass flex items-center gap-2 rounded-full py-1 pe-3 ps-1 hover:bg-white">
              <Tile3D colors={m.colors} size={24} radius={8}><Icon name={m.icon} size={13} stroke="#fff" /></Tile3D>
              <span className="font-semibold text-ink">{t(m.label)}</span>
            </Link>
          ))}
        </div>

        {view === 'groups' ? (
          <div className="mt-6 grid gap-5 lg:grid-cols-2">
            {moduleGroups.map(g => {
              const mods = g.modules.filter(match)
              if (!mods.length) return null
              return (
                <section key={g.id} className="glass glass-soft rounded-3xl p-5" style={{ backgroundImage: `linear-gradient(${g.tint}, ${g.tint})` }}>
                  <h2 className="font-display text-lg font-bold">{t(g.label)}</h2>
                  <p className="mb-4 text-sm text-muted">{t(g.hint)}</p>
                  <div className="flex flex-wrap gap-x-3 gap-y-5">{mods.map(m => <ModuleTile key={m.id} m={m} />)}</div>
                </section>
              )
            })}
          </div>
        ) : (
          <section className="glass mt-6 rounded-3xl p-6">
            <div className="flex flex-wrap gap-x-3 gap-y-5">{allModules.filter(match).map(m => <ModuleTile key={m.id} m={m} />)}</div>
          </section>
        )}

        <div className="mt-8 text-center"><PoweredBy label={t('common.poweredBy')} /></div>
      </main>
      <KalyFloating message={t('kaly.hello')} />
    </div>
  )
}
