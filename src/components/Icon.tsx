import { iconPaths, type IconName } from '@/data/icons'

export function Icon({ name, size = 24, stroke = 'currentColor', width = 2, className }: { name: IconName; size?: number; stroke?: string; width?: number; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke={stroke} strokeWidth={width} strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <path d={iconPaths[name]} />
    </svg>
  )
}
