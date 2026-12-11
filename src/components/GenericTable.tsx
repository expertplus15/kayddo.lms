import { useMemo, useState } from 'react'
import { ChevronLeft, ChevronRight, FileSpreadsheet, MoreHorizontal, Plus, Search } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import type { TableDef, Tone } from '@/data/moduleConfigs'
import { useI18n } from '@/i18n/I18nProvider'
import { cn } from '@/lib/cn'
import { Tile3D } from './Tile3D'

const PAGE = 5

const tones: Record<Tone, string> = {
  green: 'bg-[#E3F6EE] text-[#0E7C66] ring-[#BFE8D7]',
  amber: 'bg-[#FFF4DE] text-[#9A6200] ring-[#F7DDA6]',
  gray: 'bg-[#EEF1F4] text-[#5D6B77] ring-[#DCE2E7]',
  blue: 'bg-[#EAF1FF] text-[#2563D6] ring-[#C9DAFB]',
  red: 'bg-[#FDECEC] text-[#C2362F] ring-[#F6C9C7]',
}

export function Pill({ tone, children }: { tone: Tone; children: string }) {
  return (
    <span className={cn('inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold whitespace-nowrap ring-1', tones[tone])}>
      <span className="size-1.5 rounded-full bg-current" />{children}
    </span>
  )
}

/** Tableau de données générique, même style que le tableau des cours. */
export function GenericTable({ def, icon: RowIcon, colors }: { def: TableDef; icon: LucideIcon; colors: [string, string] }) {
  const { t, tx } = useI18n()
  const [query, setQuery] = useState('')
  const [status, setStatus] = useState('all')
  const [page, setPage] = useState(0)

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return def.rows.filter(r =>
      (status === 'all' || r.status === status) &&
      (!q || [r.title, r.sub, ...r.cols].join(' ').toLowerCase().includes(q)))
  }, [def.rows, query, status])

  const pages = Math.max(1, Math.ceil(filtered.length / PAGE))
  const current = Math.min(page, pages - 1)
  const visible = filtered.slice(current * PAGE, current * PAGE + PAGE)
  const from = filtered.length ? current * PAGE + 1 : 0
  const to = current * PAGE + visible.length
  const colCount = 3 + def.cols.length + (def.progressCol ? 1 : 0)

  return (
    <section className="glass overflow-hidden rounded-2xl">
      <div className="flex flex-wrap items-center gap-3 border-b border-line px-5 py-4">
        <h2 className="flex items-center gap-2 font-display text-lg font-bold">
          <RowIcon size={20} className="text-kgreen" /> {tx(def.title)}
          <span className="rounded-full bg-mint px-2 py-0.5 text-xs font-semibold text-kgreen-deep">{def.rows.length}</span>
        </h2>
        <div className="ms-auto flex flex-wrap items-center gap-2">
          <label className="flex items-center gap-2 rounded-xl bg-white px-3 py-2 text-sm ring-1 ring-line">
            <Search size={16} className="text-muted" />
            <input value={query} onChange={e => { setQuery(e.target.value); setPage(0) }} placeholder={t('mod.activity.search')} className="w-36 bg-transparent outline-none placeholder:text-muted" />
          </label>
          <select value={status} onChange={e => { setStatus(e.target.value); setPage(0) }} className="rounded-xl bg-white px-3 py-2 text-sm ring-1 ring-line outline-none">
            <option value="all">{t('table.allStatuses')}</option>
            {Object.entries(def.statuses).map(([k, s]) => <option key={k} value={k}>{tx(s.label)}</option>)}
          </select>
          {def.importable && (
            <button className="flex items-center gap-2 rounded-xl bg-white px-3 py-2 text-sm font-semibold text-ink-2 ring-1 ring-line hover:bg-page">
              <FileSpreadsheet size={16} className="text-kgreen" /> {t('table.import')}
            </button>
          )}
          {def.newLabel && (
            <button className="brand-3d flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-sm font-semibold text-white">
              <Plus size={16} /> {tx(def.newLabel)}
            </button>
          )}
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[760px] text-sm">
          <thead>
            <tr className="bg-[#F6F9F8] text-[11px] font-semibold tracking-wider text-muted uppercase">
              <th className="px-5 py-3 text-start">{tx(def.firstCol)}</th>
              {def.cols.map((c, i) => <th key={i} className="px-3 py-3 text-start">{tx(c)}</th>)}
              {def.progressCol && <th className="px-3 py-3 text-start">{tx(def.progressCol)}</th>}
              <th className="px-3 py-3 text-start">{t('table.col.status')}</th>
              <th className="px-5 py-3 text-end">{t('table.col.actions')}</th>
            </tr>
          </thead>
          <tbody>
            {visible.map((r, i) => {
              const s = def.statuses[r.status]
              return (
                <tr key={i} className="border-t border-line/70 hover:bg-white/60">
                  <td className="px-5 py-3">
                    <div className="flex items-center gap-3">
                      <Tile3D colors={r.colors ?? colors} size={38} radius={12}><RowIcon size={17} /></Tile3D>
                      <div className="min-w-0">
                        <p className="font-semibold text-ink">{r.title}</p>
                        <p className="text-xs text-muted">{r.sub}</p>
                      </div>
                    </div>
                  </td>
                  {r.cols.map((c, j) => <td key={j} className="px-3 py-3 text-ink-2">{c}</td>)}
                  {def.progressCol && (
                    <td className="px-3 py-3">
                      {r.progress == null ? <span className="text-xs text-muted">-</span> : (
                        <div className="flex items-center gap-2">
                          <span className="h-1.5 w-24 overflow-hidden rounded-full bg-line"><span className="block h-full rounded-full bg-kgreen" style={{ width: `${r.progress}%` }} /></span>
                          <span className="text-xs font-semibold text-ink-2">{r.progress}%</span>
                        </div>
                      )}
                    </td>
                  )}
                  <td className="px-3 py-3">{s ? <Pill tone={s.tone}>{tx(s.label)}</Pill> : null}</td>
                  <td className="px-5 py-3 text-end">
                    <button className="rounded-lg p-1.5 text-muted hover:bg-black/5" aria-label={t('table.col.actions')}><MoreHorizontal size={18} /></button>
                  </td>
                </tr>
              )
            })}
            {!visible.length && <tr><td colSpan={colCount} className="px-5 py-10 text-center text-muted">{t('table.noResult')}</td></tr>}
          </tbody>
        </table>
      </div>

      <div className="flex items-center justify-between border-t border-line px-5 py-3 text-sm text-muted">
        <span>{t('table.showingGeneric', { from, to, total: filtered.length })}</span>
        <div className="flex items-center gap-1">
          <button disabled={current === 0} onClick={() => setPage(current - 1)} className="rounded-lg p-1.5 hover:bg-black/5 disabled:opacity-40" aria-label={t('table.prev')}><ChevronLeft size={16} className="rtl:rotate-180" /></button>
          {Array.from({ length: pages }, (_, i) => (
            <button key={i} onClick={() => setPage(i)} className={i === current ? 'size-8 rounded-lg bg-ink font-semibold text-white' : 'size-8 rounded-lg hover:bg-black/5'}>{i + 1}</button>
          ))}
          <button disabled={current >= pages - 1} onClick={() => setPage(current + 1)} className="rounded-lg p-1.5 hover:bg-black/5 disabled:opacity-40" aria-label={t('table.next')}><ChevronRight size={16} className="rtl:rotate-180" /></button>
        </div>
      </div>
    </section>
  )
}
