import { cn } from '@/lib/cn'

/** Signature Kayddo : « kay[dd]o », les deux d en vert. */
export function Wordmark({ className, light = false }: { className?: string; light?: boolean }) {
  return (
    <span className={cn('font-display font-bold tracking-tight', light ? 'text-white' : 'text-ink', className)}>
      kay<span className="text-kgreen">dd</span>o
    </span>
  )
}

export function PoweredBy({ label, light = false }: { label: string; light?: boolean }) {
  return (
    <p className={cn('text-xs', light ? 'text-white/55' : 'text-muted')}>
      {label} <Wordmark light={light} className="text-xs" />.
    </p>
  )
}
