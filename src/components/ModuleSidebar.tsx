import { ArrowLeft, BookOpen, CalendarDays, FileEdit, FolderTree, LayoutDashboard, Library, Settings, Sparkles } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { Link, NavLink } from 'react-router-dom'
import { client } from '@/config/client'
import type { ModuleDef } from '@/data/modules'
import { useI18n } from '@/i18n/I18nProvider'
import type { Key } from '@/i18n/dict'
import { cn } from '@/lib/cn'
import { Icon } from './Icon'
import { Tile3D } from './Tile3D'
import { PoweredBy } from './Wordmark'

type NavItem = { to: string; label: Key; icon: LucideIcon }
const sections: { title?: Key; items: NavItem[] }[] = [
  { items: [{ to: '', label: 'side.dashboard', icon: LayoutDashboard }] },
  { title: 'side.catalog', items: [
    { to: 'programmes', label: 'side.programs', icon: FolderTree },
    { to: 'cours', label: 'side.courses', icon: BookOpen },
    { to: 'lecons', label: 'side.lessons', icon: Library },
  ] },
  { title: 'side.publishing', items: [
    { to: 'brouillons', label: 'side.drafts', icon: FileEdit },
    { to: 'calendrier', label: 'side.schedule', icon: CalendarDays },
  ] },
]

export function ModuleSidebar({ module, open, onClose }: { module: ModuleDef; open: boolean; onClose: () => void }) {
  const { t } = useI18n()
  const base = `/modules/${module.id}`
  return (
    <>
      {open && <div className="fixed inset-0 z-40 bg-ink/40 lg:hidden" onClick={onClose} />}
      <aside className={cn(
        'side-panel fixed inset-y-0 start-0 z-50 flex w-[272px] flex-col text-white transition-transform lg:sticky lg:top-0 lg:h-screen lg:translate-x-0',
        open ? 'translate-x-0' : 'ltr:-translate-x-full rtl:translate-x-full',
      )}>
        <div className="px-4 pt-5">
          <div className="flex items-center gap-3">
            <Tile3D colors={module.colors} size={44} radius={14}><Icon name={module.icon} size={22} stroke="#fff" /></Tile3D>
            <div className="min-w-0">
              <p className="truncate font-display text-[15px] font-bold leading-tight">{t(module.label)}</p>
              <p className="text-xs text-white/55">{client.shortName} · LMS</p>
            </div>
          </div>
          <Link to="/" className="mt-4 flex items-center justify-center gap-2 rounded-xl border border-white/15 py-2 text-sm text-white/85 hover:bg-white/5">
            <ArrowLeft size={16} className="rtl:rotate-180" /> {t('side.back')}
          </Link>
          <p className="mt-5 mb-1.5 text-[11px] font-semibold tracking-wider text-white/45">{t('side.period')}</p>
          <label className="flex items-center justify-between rounded-xl bg-white/[.06] px-3 py-2 ring-1 ring-white/10">
            <select className="bg-transparent text-sm font-semibold outline-none [&>option]:text-ink" defaultValue={client.currentYear}>
              {client.academicYears.map(y => <option key={y}>{y}</option>)}
            </select>
            <span className="rounded-full bg-kgreen/25 px-2 py-0.5 text-[10px] font-semibold text-[#9FFFE0]">{t('side.current')}</span>
          </label>
        </div>

        <nav className="mt-4 flex-1 overflow-y-auto px-3">
          {sections.map((s, i) => (
            <div key={i} className="mb-3">
              {s.title && <p className="mb-1.5 px-3 text-[11px] font-semibold tracking-wider text-white/45">{t(s.title)}</p>}
              {s.items.map(item => (
                <NavLink
                  key={item.to}
                  to={item.to ? `${base}/${item.to}` : base}
                  end
                  onClick={onClose}
                  className={({ isActive }) => cn(
                    'mb-1 flex items-center gap-3 rounded-xl border border-transparent px-3 py-2.5 text-sm transition-colors',
                    isActive ? 'side-active font-semibold text-white' : 'text-white/70 hover:bg-white/5 hover:text-white',
                  )}
                >
                  <item.icon size={18} strokeWidth={1.8} /> {t(item.label)}
                </NavLink>
              ))}
            </div>
          ))}
        </nav>

        <div className="px-3 pb-4">
          <button className="mb-3 flex w-full items-center gap-2 rounded-xl bg-white/[.06] px-3 py-2.5 text-sm text-white/85 ring-1 ring-white/10 hover:bg-white/10">
            <Sparkles size={16} className="text-[#7FE0BE]" /> {t('kaly.ask')}
          </button>
          <div className="flex items-center gap-3 rounded-xl px-2 py-2">
            <span className="relative grid size-9 place-items-center rounded-full bg-white/10 font-display text-sm font-bold">
              DS<span className="absolute -bottom-0.5 -end-0.5 size-2.5 rounded-full bg-kgreen-light ring-2 ring-[#0F2620]" />
            </span>
            <div className="min-w-0 flex-1 leading-tight">
              <p className="truncate text-sm font-semibold">Dr Djilani</p>
              <p className="truncate text-xs text-white/50">{t('side.role.admin')} · kayddo LMS</p>
            </div>
            <Settings size={16} className="text-white/50" />
          </div>
          <div className="mt-2 px-2"><PoweredBy label={t('common.poweredBy')} light /></div>
        </div>
      </aside>
    </>
  )
}
