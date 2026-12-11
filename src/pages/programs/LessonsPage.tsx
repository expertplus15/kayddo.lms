import { useState } from 'react'
import { FileText, Link2, ListChecks, Plus, PlayCircle } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { PageHeader } from '@/components/PageHeader'
import { Tile3D } from '@/components/Tile3D'
import { lessons, type LessonKind } from '@/data/mock'
import { useI18n } from '@/i18n/I18nProvider'
import { cn } from '@/lib/cn'

const kinds: Record<LessonKind, { icon: LucideIcon; colors: [string, string] }> = {
  video: { icon: PlayCircle, colors: ['#FF7EB6', '#D6336C'] },
  pdf: { icon: FileText, colors: ['#5BB8FF', '#2563D6'] },
  quiz: { icon: ListChecks, colors: ['#B18CFF', '#6D3FE0'] },
  link: { icon: Link2, colors: ['#4FD1C5', '#16867A'] },
}

export function LessonsPage() {
  const { t } = useI18n()
  const [filter, setFilter] = useState<'all' | LessonKind>('all')
  const rows = lessons.filter(l => filter === 'all' || l.kind === filter)
  return (
    <div className="mx-auto max-w-[1240px] space-y-6">
      <PageHeader
        title={t('side.lessons')}
        subtitle={t('page.lessons.subtitle')}
        action={<button className="brand-3d flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-sm font-semibold text-white"><Plus size={16} /> {t('page.lessons.add')}</button>}
      />
      <div className="glass flex w-fit flex-wrap rounded-2xl p-1 text-sm font-semibold">
        {(['all', 'video', 'pdf', 'quiz', 'link'] as const).map(k => (
          <button key={k} onClick={() => setFilter(k)} className={cn('rounded-xl px-4 py-2', filter === k ? 'bg-ink text-white' : 'text-ink-2 hover:text-ink')}>
            {k === 'all' ? t('page.lessons.all') : t(`kind.${k}`)}
          </button>
        ))}
      </div>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {rows.map(l => {
          const k = kinds[l.kind]
          return (
            <article key={l.id} className="glass flex gap-4 rounded-2xl p-4">
              <Tile3D colors={k.colors} size={48} radius={14}><k.icon size={22} /></Tile3D>
              <div className="min-w-0">
                <p className="font-semibold leading-snug">{l.title}</p>
                <p className="truncate text-xs text-muted">{l.course}</p>
                <p className="mt-2 text-xs text-ink-2">{t(`kind.${l.kind}`)} · {l.duration} · {t('page.lessons.updated', { d: l.updated })}</p>
              </div>
            </article>
          )
        })}
      </div>
    </div>
  )
}
