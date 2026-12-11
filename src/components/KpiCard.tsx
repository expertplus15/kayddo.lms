import type { IconName } from '@/data/icons'
import { Icon } from './Icon'

/** Carte de chiffre clé, style Caisse Kayddo Commerce. */
export function KpiCard({ label, value, icon, hint }: { label: string; value: string | number; icon: IconName; hint?: string }) {
  return (
    <div className="kpi-card flex items-center gap-4 rounded-2xl px-5 py-4">
      <span className="grid size-14 shrink-0 place-items-center rounded-2xl bg-white shadow-[0_4px_12px_rgba(19,28,38,.06)]">
        <Icon name={icon} size={26} stroke="var(--accent)" width={1.8} />
      </span>
      <div className="min-w-0">
        <p className="text-[13px] text-ink-2">{label}</p>
        <p className="font-display text-2xl font-bold text-ink">{value}</p>
        {hint && <p className="text-xs text-muted">{hint}</p>}
      </div>
    </div>
  )
}
