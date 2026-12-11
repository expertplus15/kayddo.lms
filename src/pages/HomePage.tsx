import { useState } from 'react'
import { Clock, Search } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Icon } from '@/components/Icon'
import { KalyFloating } from '@/components/KalyRobot'
import { KpiCard } from '@/components/KpiCard'
import { Tile3D } from '@/components/Tile3D'
import { TopBar } from '@/components/TopBar'
import { PoweredBy } from '@/components/Wordmark'
import { client } from '@/config/client'
import { homeKpis } from '@/data/mock'
import { allModules, findModule, moduleGroups, recentModuleIds, type ModuleDef } from '@/data/modules'
import { useI18n } from '@/i18n/I18nProvider'
import { cn } from '@/lib/cn'

/** « Mon espace » ouvre l'espace étudiant ; les autres modules ouvrent leur tableau de bord. */
const moduleHref = (id: string) => (id === 'my-space' ? '/etudiant' : `/modules/${id}`)

function ModuleTile({ m }: { m: ModuleDef }) {
  const { t } = useI18n()
  return (
    <Link to={moduleHref(m.id)} className="group flex w-[120px] flex-col items-center gap-2.5 text-center outline-none">
      <span className="relative">
        <Tile3D colors={m.colors} size={96} radius={26}><Icon name={m.icon} size={40} stroke="#fff" width={1.9} /></Tile3D>
        {m.badge && (
          <span className="absolute -end-1.5 -top-1.5 grid min-w-6 place-items-center rounded-full bg-[#E5484D] px-1.5 py-0.5 text-[11px] font-bold text-white ring-2 ring-white">{m.badge}</span>
        )}
      </span>
      <span className="rounded-full bg-white px-2.5 py-1 text-[12.5px] leading-tight font-semibold text-ink shadow-[0_2px_8px_rgba(19,28,38,.06)] group-focus-visible:ring-2 group-focus-visible:ring-kgreen">
        {t(m.label)}
      </span>
    </Link>
  )
}

export function HomePage() {
  const { t } = useI18n()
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
              <p className="text-sm font-semibold text-kgreen-deep">{t('home.space')} {client.name}</p>
              <h1 className="font-display text-3xl font-bold tracking-tight">{t('home.hello', { name: 'Dr Djilani' })}</h1>
              <p className="text-ink-2">{t('home.subtitle')}</p>
            </div>
          </div>
          <div className="mt-6 grid gap-3 sm:grid-cols-3">
            <KpiCard label={t('kpi.publishedCourses')} value={homeKpis.publishedCourses} icon="book" />
            <KpiCard label={t('kpi.users')} value={homeKpis.users} icon="users" />
            <KpiCard label={t('kpi.activeExams')} value={homeKpis.activeExams} icon="exam" />
          </div>
        </section>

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
                <section key={g.id} className="glass rounded-3xl p-5" style={{ backgroundColor: undefined, backgroundImage: `linear-gradient(${g.tint}, ${g.tint})` }}>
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
