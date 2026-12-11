import { Plus, UserRound } from 'lucide-react'
import { Icon } from '@/components/Icon'
import { PageHeader } from '@/components/PageHeader'
import { Tile3D } from '@/components/Tile3D'
import { programs } from '@/data/mock'
import { useI18n } from '@/i18n/I18nProvider'

export function ProgramsPage() {
  const { t } = useI18n()
  return (
    <div className="mx-auto max-w-[1240px] space-y-6">
      <PageHeader
        title={t('side.programs')}
        subtitle={t('page.programs.subtitle')}
        action={<button className="brand-3d flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-sm font-semibold text-white"><Plus size={16} /> {t('page.programs.new')}</button>}
      />
      <div className="grid gap-4 md:grid-cols-2">
        {programs.map(p => (
          <article key={p.id} className="glass group flex gap-4 rounded-2xl p-5 transition-shadow hover:shadow-[0_10px_24px_rgba(19,28,38,.08)]">
            <Tile3D colors={p.colors} size={60} radius={18}><Icon name="layers" size={28} stroke="#fff" /></Tile3D>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold text-kgreen-deep">{p.level} · {p.code}</p>
              <h2 className="font-display text-lg leading-snug font-bold">{p.title}</h2>
              <div className="mt-3 flex flex-wrap gap-2 text-xs">
                <span className="rounded-full bg-mint px-2.5 py-1 font-semibold text-kgreen-deep">{t('page.programs.courses', { n: p.courses })}</span>
                <span className="rounded-full bg-[#EAF1FF] px-2.5 py-1 font-semibold text-[#2563D6]">{t('page.programs.learners', { n: p.learners })}</span>
                <span className="flex items-center gap-1 rounded-full bg-white px-2.5 py-1 text-ink-2 ring-1 ring-line"><UserRound size={12} /> {t('page.programs.coordinator')} : {p.coordinator}</span>
              </div>
            </div>
          </article>
        ))}
      </div>
    </div>
  )
}
