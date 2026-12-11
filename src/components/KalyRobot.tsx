import { useId, useState } from 'react'
import { X } from 'lucide-react'
import { useI18n } from '@/i18n/I18nProvider'

/** Kaly, l'assistant : robot vert, sans texte, pour toutes les langues. */
export function KalyRobot({ size = 64 }: { size?: number }) {
  const id = useId().replace(/:/g, '')
  return (
    <svg viewBox="0 0 100 112" width={size} height={size * 1.12} aria-hidden="true">
      <defs>
        <linearGradient id={`kh${id}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#3EE0A6" />
          <stop offset=".55" stopColor="var(--accent)" />
          <stop offset="1" stopColor="#0E7C66" />
        </linearGradient>
        <radialGradient id={`ke${id}`}>
          <stop offset="0" stopColor="#CFFFF0" />
          <stop offset=".5" stopColor="#5EF0C0" />
          <stop offset="1" stopColor="#5EF0C0" stopOpacity="0" />
        </radialGradient>
      </defs>
      <line x1="50" y1="17" x2="50" y2="6" stroke="#0E7C66" strokeWidth="3" strokeLinecap="round" />
      <circle cx="50" cy="6" r="5" fill="#3EE0A6" />
      <rect x="6" y="40" width="9" height="20" rx="4.5" fill="#0E7C66" />
      <rect x="85" y="40" width="9" height="20" rx="4.5" fill="#0E7C66" />
      <rect x="12" y="17" width="76" height="62" rx="24" fill={`url(#kh${id})`} />
      <path d="M24 26c8-6 22-7 34-5" stroke="#fff" strokeOpacity=".45" strokeWidth="4" strokeLinecap="round" fill="none" />
      <rect x="22" y="32" width="56" height="34" rx="15" fill="#131C26" />
      <circle cx="38" cy="47" r="7" fill={`url(#ke${id})`} />
      <circle cx="62" cy="47" r="7" fill={`url(#ke${id})`} />
      <path d="M43 57c4 3.4 10 3.4 14 0" stroke="#9FFFE0" strokeWidth="2.6" strokeLinecap="round" fill="none" />
      <rect x="30" y="82" width="40" height="26" rx="12" fill={`url(#kh${id})`} />
      <circle cx="50" cy="95" r="4" fill="#CFFFF0" />
    </svg>
  )
}

/** Kaly flottant en bas de l'écran, avec sa bulle. */
export function KalyFloating({ message }: { message: string }) {
  const { t } = useI18n()
  const [open, setOpen] = useState(true)
  return (
    <div className="fixed bottom-5 end-5 z-40 flex items-end gap-3">
      {open && (
        <div className="glass relative mb-8 max-w-[260px] rounded-2xl rounded-ee-md px-4 py-3 text-sm text-ink">
          <button onClick={() => setOpen(false)} className="absolute end-2 top-2 rounded-full p-0.5 text-muted hover:bg-black/5" aria-label="Fermer">
            <X size={14} />
          </button>
          <p className="mb-0.5 font-display font-semibold text-kgreen-deep">{t('kaly.name')}</p>
          <p className="pe-3 leading-snug">{message}</p>
        </div>
      )}
      <button onClick={() => setOpen(o => !o)} className="transition-transform hover:-translate-y-1" aria-label={t('kaly.open')}>
        <KalyRobot size={64} />
      </button>
    </div>
  )
}
