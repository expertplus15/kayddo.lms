import { BookOpen, Pencil, Send } from 'lucide-react'
import { PageHeader } from '@/components/PageHeader'
import { StatusBadge } from '@/components/StatusBadge'
import { Tile3D } from '@/components/Tile3D'
import { courses } from '@/data/mock'
import { useI18n } from '@/i18n/I18nProvider'

export function DraftsPage() {
  const { t } = useI18n()
  const drafts = courses.filter(c => c.status === 'draft')
  return (
    <div className="mx-auto max-w-[1240px] space-y-6">
      <PageHeader title={t('side.drafts')} subtitle={t('page.drafts.subtitle')} />
      {drafts.length === 0 ? (
        <p className="glass rounded-2xl px-6 py-10 text-center text-muted">{t('page.drafts.empty')}</p>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {drafts.map(c => (
            <article key={c.id} className="glass flex flex-wrap items-center gap-4 rounded-2xl p-5">
              <Tile3D colors={c.colors} size={52} radius={16}><BookOpen size={22} /></Tile3D>
              <div className="min-w-0 flex-1">
                <p className="font-display text-lg font-bold">{c.title}</p>
                <p className="text-xs text-muted">{c.code} · {c.teacher} · {c.hours} h</p>
                <div className="mt-2"><StatusBadge status={c.status} /></div>
              </div>
              <div className="flex gap-2">
                <button className="flex items-center gap-1.5 rounded-xl bg-white px-3 py-2 text-sm font-semibold text-ink-2 ring-1 ring-line hover:bg-page"><Pencil size={15} /> {t('page.drafts.edit')}</button>
                <button className="brand-3d flex items-center gap-1.5 rounded-xl px-3 py-2 text-sm font-semibold text-white"><Send size={15} className="rtl:-scale-x-100" /> {t('page.drafts.publish')}</button>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  )
}
