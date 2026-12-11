import { CalendarDays } from 'lucide-react'
import { PageHeader } from '@/components/PageHeader'
import { tileBackground } from '@/components/Tile3D'
import { weekSessions } from '@/data/mock'
import { useI18n } from '@/i18n/I18nProvider'
import type { Key } from '@/i18n/dict'

const START = 8
const END = 18
const ROW = 52 // pixels par heure

export function SchedulePage() {
  const { t } = useI18n()
  const hours = Array.from({ length: END - START }, (_, i) => START + i)
  return (
    <div className="mx-auto max-w-[1240px] space-y-6">
      <PageHeader
        title={t('side.schedule')}
        subtitle={t('page.schedule.subtitle')}
        action={<span className="flex items-center gap-2 rounded-xl bg-white px-3 py-2 text-sm font-semibold text-ink-2 ring-1 ring-line"><CalendarDays size={16} className="text-kgreen" /> {t('page.schedule.week')}</span>}
      />
      <section className="glass overflow-x-auto rounded-2xl p-4">
        <div className="grid min-w-[760px]" style={{ gridTemplateColumns: '56px repeat(6, 1fr)' }}>
          <div />
          {Array.from({ length: 6 }, (_, d) => (
            <div key={d} className="pb-2 text-center text-xs font-semibold tracking-wider text-muted uppercase">{t(`day.${d}` as Key)}</div>
          ))}
          <div className="relative" style={{ height: (END - START) * ROW }}>
            {hours.map(h => (
              <span key={h} className="absolute end-2 -translate-y-1/2 text-[11px] text-muted" style={{ top: (h - START) * ROW }}>{h}:00</span>
            ))}
          </div>
          {Array.from({ length: 6 }, (_, d) => (
            <div key={d} className="relative border-s border-line" style={{ height: (END - START) * ROW }}>
              {hours.map(h => <span key={h} className="absolute inset-x-0 border-t border-line/70" style={{ top: (h - START) * ROW }} />)}
              {weekSessions.filter(s => s.day === d).map((s, i) => (
                <div
                  key={i}
                  className="absolute inset-x-1.5 overflow-hidden rounded-xl px-2.5 py-1.5 text-white shadow-[0_8px_16px_-8px_rgba(19,28,38,.45)]"
                  style={{ top: (s.start - START) * ROW + 2, height: (s.end - s.start) * ROW - 4, background: tileBackground(s.colors) }}
                >
                  <p className="text-xs leading-tight font-semibold">{s.course}</p>
                  <p className="text-[11px] text-white/85">{s.start}:00-{s.end}:00 · {s.room}</p>
                </div>
              ))}
            </div>
          ))}
        </div>
      </section>
    </div>
  )
}
