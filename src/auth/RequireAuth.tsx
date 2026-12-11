import { LogOut } from 'lucide-react'
import type { ReactNode } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { useI18n } from '@/i18n/I18nProvider'
import { useAuth } from './AuthProvider'

/**
 * Protège les pages : sans session, retour à la connexion.
 * En mode démonstration (base non reliée), les pages restent ouvertes avec les données d'exemple.
 */
export function RequireAuth({ children }: { children: ReactNode }) {
  const { configured, loading, session, access, signOut } = useAuth()
  const { t } = useI18n()
  const location = useLocation()

  if (!configured) return <>{children}</>
  if (loading) {
    return <div className="grid min-h-screen place-items-center text-sm text-muted">{t('auth.loading')}</div>
  }
  if (!session) return <Navigate to="/connexion" replace state={{ from: location.pathname }} />

  const hasSpace = access?.is_platform_admin || (access?.memberships ?? []).some(m => m.status === 'active')
  if (access && !hasSpace) {
    return (
      <div className="grid min-h-screen place-items-center px-4">
        <div className="glass w-full max-w-md rounded-3xl p-8 text-center">
          <h1 className="font-display text-xl font-bold">{t('auth.noSpaceTitle')}</h1>
          <p className="mt-2 text-sm text-muted">{t('auth.noSpaceText')}</p>
          <p className="mt-3 text-xs text-muted">{session.user.email}</p>
          <button onClick={() => void signOut()} className="mt-6 inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2 text-sm font-semibold ring-1 ring-line hover:bg-black/5">
            <LogOut size={16} /> {t('auth.signOut')}
          </button>
        </div>
      </div>
    )
  }
  return <>{children}</>
}
