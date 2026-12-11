import { LogOut } from 'lucide-react'
import type { ReactNode } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { useI18n } from '@/i18n/I18nProvider'
import { OPEN_STATUSES, useTenant } from '@/tenant/TenantProvider'
import { useAuth } from './AuthProvider'

/**
 * Protège les pages : sans session, retour à la connexion.
 * En mode démonstration (base non reliée), les pages restent ouvertes avec les données d'exemple.
 */
export function RequireAuth({ children }: { children: ReactNode }) {
  const { configured, loading, session, access, signOut } = useAuth()
  const { t, tx } = useI18n()
  const location = useLocation()
  const tenant = useTenant()

  if (!configured) return <>{children}</>
  if (loading || tenant.resolving) {
    return <div className="grid min-h-screen place-items-center text-sm text-muted">{t('auth.loading')}</div>
  }
  if (!session) return <Navigate to="/connexion" replace state={{ from: location.pathname }} />

  const blocked = (title: string, text: string) => (
    <div className="grid min-h-screen place-items-center px-4">
      <div className="glass w-full max-w-md rounded-3xl p-8 text-center">
        <h1 className="font-display text-xl font-bold">{title}</h1>
        <p className="mt-2 text-sm text-muted">{text}</p>
        <p className="mt-3 text-xs text-muted">{session.user.email}</p>
        <button onClick={() => void signOut()} className="mt-6 inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2 text-sm font-semibold ring-1 ring-line hover:bg-black/5">
          <LogOut size={16} /> {t('auth.signOut')}
        </button>
      </div>
    </div>
  )

  const hasSpace = access?.is_platform_admin || (access?.memberships ?? []).some(m => m.status === 'active')
  if (access && !hasSpace) return blocked(t('auth.noSpaceTitle'), t('auth.noSpaceText'))

  // adresse d'un autre établissement : aucune donnée n'est chargée
  if (tenant.denied) {
    return blocked(
      tx({ fr: 'Accès non autorisé', en: 'Access not allowed', ar: 'الدخول غير مسموح' }),
      tx({
        fr: `Votre compte n'a pas accès à l'espace ${tenant.name}. Demandez une invitation à son administrateur.`,
        en: `Your account has no access to the ${tenant.name} space. Ask its administrator for an invitation.`,
        ar: `ليس لحسابك وصول إلى مساحة ${tenant.name}. اطلب دعوة من مسؤولها.`,
      }),
    )
  }

  // espace suspendu ou résilié : seul l'administrateur garde l'accès (pour régler l'abonnement)
  if (tenant.ctx && !OPEN_STATUSES.includes(tenant.ctx.tenant.status) && !tenant.ctx.is_admin) {
    return blocked(
      tx({ fr: 'Espace momentanément fermé', en: 'Space temporarily closed', ar: 'المساحة مغلقة مؤقتًا' }),
      tx({
        fr: `L'espace ${tenant.name} est suspendu. Contactez l'administration de votre établissement.`,
        en: `The ${tenant.name} space is suspended. Please contact your institution's administration.`,
        ar: `مساحة ${tenant.name} موقوفة. يرجى التواصل مع إدارة مؤسستك.`,
      }),
    )
  }
  return <>{children}</>
}
