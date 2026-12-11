import type { CSSProperties, ReactNode } from 'react'
import { cn } from '@/lib/cn'

const gloss = 'radial-gradient(circle at 28% 16%, rgba(255,255,255,.55) 0%, rgba(255,255,255,0) 46%)'
/** Reflet atténué, pour les tuiles du tableau de bord. */
const glossSoft = 'radial-gradient(circle at 28% 16%, rgba(255,255,255,.26) 0%, rgba(255,255,255,0) 46%)'

export function tileBackground([a, b]: [string, string], soft = false) {
  return `${soft ? glossSoft : gloss}, linear-gradient(145deg, ${a} 0%, ${b} 100%)`
}

/** Tuile en relief, utilisée sur l'accueil, dans les tableaux et le menu. */
export function Tile3D({ colors, size = 108, radius = 26, soft = false, children, className }: { colors: [string, string]; size?: number; radius?: number; soft?: boolean; children: ReactNode; className?: string }) {
  const style = {
    width: size,
    height: size,
    borderRadius: radius,
    background: tileBackground(colors, soft),
    '--glow': `${colors[1]}80`,
  } as CSSProperties
  return (
    <span className={cn('tile-3d', soft && 'tile-soft', 'relative grid shrink-0 place-items-center text-white', className)} style={style}>
      <span className="tile-gloss pointer-events-none absolute inset-x-1.5 top-1.5 h-[45%]" />
      <span className="relative drop-shadow-[0_2px_2px_rgba(0,0,0,.18)]">{children}</span>
    </span>
  )
}
