import { useMemo, useState } from 'react'
import { BookOpen, ChevronLeft, ChevronRight, FileSpreadsheet, MoreHorizontal, Plus, Search } from 'lucide-react'
import type { Course, CourseStatus } from '@/data/mock'
import { useI18n } from '@/i18n/I18nProvider'
import { StatusBadge } from './StatusBadge'
import { Tile3D } from './Tile3D'

const PAGE = 5

/** Tableau de données, style Caisse Kayddo Commerce. */
export function CoursesTable({ rows }: { rows: Course[] }) {
  const { t } = useI18n()
  const [query, setQuery] = useState('')
  const [status, setStatus] = useState<'all' | CourseStatus>('all')
  const [page, setPage] = useState(0)

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return rows.filter(r =>
      (status === 'all' || r.status === status) &&
      (!q || `${r.title} ${r.code} ${r.teacher}`.toLowerCase().includes(q)))
  }, [rows, query, status])

  const pages = Math.max(1, Math.ceil(filtered.length / PAGE))
  const current = Math.min(page, pages - 1)
  const visible = filtered.slice(current * PAGE, current * PAGE + PAGE)
  const from = filtered.length ? current * PAGE + 1 : 0
  const to = current * PAGE + visible.length

  return (
    <section className="glass overflow-hidden rounded-2xl">
      <div className="flex flex-wrap items-center gap-3 border-b border-line px-5 py-4">
        <h2 className="flex items-center gap-2 font-display text-lg font-bold">
          <BookOpen size={20} className="text-kgreen" /> {t('table.courses')}
          <span className="rounded-full bg-mint px-2 py-0.5 text-xs font-semibold text-kgreen-deep">{rows.length}</span>
        </h2>
        <div className="ms-auto flex flex-wrap items-center gap-2">
          <label className="flex items-center gap-2 rounded-xl bg-white px-3 py-2 text-sm ring-1 ring-line">
            <Search size={16} className="text-muted" />
            <input value={query} onChange={e => { setQuery(e.target.value); setPage(0) }} placeholder={t('table.searchCourse')} className="w-40 bg-transparent outline-none placeholder:text-muted" />
          </label>
          <select value={status} onChange={e => { setStatus(e.target.value as typeof status); setPage(0) }} className="rounded-xl bg-white px-3 py-2 text-sm ring-1 ring-line outline-none">
            <option value="all">{t('table.allStatuses')}</option>
            <option value="published">{t('status.published')}</option>
            <option value="draft">{t('status.draft')}</option>
            <option value="archived">{t('status.archived')}</option>
          </select>
          <button className="flex items-center gap-2 rounded-xl bg-white px-3 py-2 text-sm font-semibold text-ink-2 ring-1 ring-line hover:bg-page">
            <FileSpreadsheet size={16} className="text-kgreen" /> {t('table.import')}
          </button>
          <button className="brand-3d flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-sm font-semibold text-white">
            <Plus size={16} /> {t('table.newCourse')}
          </button>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[760px] text-sm">
          <thead>
            <tr className="bg-[#F6F9F8] text-start text-[11px] font-semibold tracking-wider text-muted uppercase">
              <th className="px-5 py-3 text-start">{t('table.col.course')}</th>
              <th className="px-3 py-3 text-start">{t('table.col.teacher')}</th>
              <th className="px-3 py-3 text-start">{t('table.col.progress')}</th>
              <th className="px-3 py-3 text-start">{t('table.col.hours')}</th>
              <th className="px-3 py-3 text-start">{t('table.col.status')}</th>
              <th className="px-5 py-3 text-end">{t('table.col.actions')}</th>
            </tr>
          </thead>
          <tbody>
            {visible.map(r => (
              <tr key={r.id} className="border-t border-line/70 hover:bg-white/60">
                <td className="px-5 py-3">
                  <div className="flex items-center gap-3">
                    <Tile3D colors={r.colors} size={38} radius={12}><BookOpen size={17} /></Tile3D>
                    <div>
                      <p className="font-semibold text-ink">{r.title}</p>
                      <p className="text-xs text-muted">{r.code}</p>
                    </div>
                  </div>
                </td>
                <td className="px-3 py-3 text-ink-2">{r.teacher}</td>
                <td className="px-3 py-3">
                  {r.progress === null ? (
                    <span className="text-xs text-muted">{t('table.notOpened')}</span>
                  ) : (
                    <div className="flex items-center gap-2">
                      <span className="h-1.5 w-24 overflow-hidden rounded-full bg-line">
                        <span className="block h-full rounded-full bg-kgreen" style={{ width: `${r.progress}%` }} />
                      </span>
                      <span className="text-xs font-semibold text-ink-2">{r.progress}%</span>
                    </div>
                  )}
                </td>
                <td className="px-3 py-3 text-ink-2">{r.hours} h</td>
                <td className="px-3 py-3"><StatusBadge status={r.status} /></td>
                <td className="px-5 py-3 text-end">
                  <button className="rounded-lg p-1.5 text-muted hover:bg-black/5" aria-label={t('table.col.actions')}><MoreHorizontal size={18} /></button>
                </td>
              </tr>
            ))}
            {!visible.length && (
              <tr><td colSpan={6} className="px-5 py-10 text-center text-muted">{t('table.empty')}</td></tr>
            )}
          </tbody>
        </table>
      </div>

      <div className="flex items-center justify-between border-t border-line px-5 py-3 text-sm text-muted">
        <span>{t('table.showing', { from, to, total: filtered.length })}</span>
        <div className="flex items-center gap-1">
          <button disabled={current === 0} onClick={() => setPage(current - 1)} className="rounded-lg p-1.5 hover:bg-black/5 disabled:opacity-40" aria-label={t('table.prev')}>
            <ChevronLeft size={16} className="rtl:rotate-180" />
          </button>
          {Array.from({ length: pages }, (_, i) => (
            <button key={i} onClick={() => setPage(i)} className={i === current ? 'size-8 rounded-lg bg-ink font-semibold text-white' : 'size-8 rounded-lg hover:bg-black/5'}>{i + 1}</button>
          ))}
          <button disabled={current >= pages - 1} onClick={() => setPage(current + 1)} className="rounded-lg p-1.5 hover:bg-black/5 disabled:opacity-40" aria-label={t('table.next')}>
            <ChevronRight size={16} className="rtl:rotate-180" />
          </button>
        </div>
      </div>
    </section>
  )
}
