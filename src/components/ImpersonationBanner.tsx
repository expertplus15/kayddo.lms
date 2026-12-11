import { ShieldAlert } from 'lucide-react'
import { useAuth } from '@/auth/AuthProvider'
import { useI18n } from '@/i18n/I18nProvider'
import { supabase } from '@/lib/supabase'

/** Bandeau visible partout tant que le super admin agit pour un client. */
export function ImpersonationBanner() {
  const { access, refreshAccess } = useAuth()
  const { tx, lang } = useI18n()
  const imp = access?.impersonation
  if (!imp || new Date(imp.expires_at).getTime() < Date.now()) return null
  const until = new Intl.DateTimeFormat(lang === 'ar' ? 'ar-DJ' : lang === 'en' ? 'en-GB' : 'fr-FR', { timeStyle: 'short' }).format(new Date(imp.expires_at))
  return (
    <div className="sticky top-0 z-50 flex flex-wrap items-center gap-3 bg-[#9A6200] px-4 py-2 text-sm text-white">
      <ShieldAlert size={18} />
      <span>
        {tx({ fr: 'Tu agis pour', en: 'You are acting for', ar: 'أنت تعمل نيابة عن' })} <strong>{imp.name}</strong> {tx({ fr: 'jusqu’à', en: 'until', ar: 'حتى' })} {until} · {imp.reason}
      </span>
      <button
        onClick={async () => { await supabase?.rpc('stop_impersonation'); await refreshAccess() }}
        className="ms-auto rounded-lg bg-white/15 px-3 py-1 font-semibold hover:bg-white/25"
      >
        {tx({ fr: 'Terminer', en: 'End', ar: 'إنهاء' })}
      </button>
    </div>
  )
}
