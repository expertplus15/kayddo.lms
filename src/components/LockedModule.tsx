import { Lock } from 'lucide-react'
import { Link } from 'react-router-dom'
import type { ModuleDef } from '@/data/modules'
import { useI18n } from '@/i18n/I18nProvider'
import { useTenant } from '@/tenant/TenantProvider'
import { Icon } from './Icon'
import { Tile3D } from './Tile3D'

/** Module hors du plan du client : visible mais grisé, avec l'invitation à changer de plan. */
export function LockedModule({ module }: { module: ModuleDef }) {
  const { t, tx } = useI18n()
  const { ctx } = useTenant()
  return (
    <div className="grid min-h-[70vh] place-items-center px-4">
      <div className="glass w-full max-w-md rounded-3xl p-8 text-center">
        <span className="relative inline-block grayscale">
          <Tile3D colors={module.colors} size={88} radius={24} soft><Icon name={module.icon} size={38} stroke="#fff" width={1.9} /></Tile3D>
          <span className="absolute -end-2 -bottom-2 grid size-9 place-items-center rounded-full bg-ink text-white ring-4 ring-white"><Lock size={16} /></span>
        </span>
        <h1 className="mt-5 font-display text-xl font-bold">{t(module.label)}</h1>
        <p className="mt-2 text-sm text-muted">
          {tx({ fr: "Ce module n'est pas inclus dans le plan de votre établissement.", en: "This module isn't included in your institution's plan.", ar: 'هذه الوحدة غير مشمولة في خطة مؤسستك.' })}
        </p>
        <p className="mt-4 inline-flex rounded-full bg-mint px-3 py-1 text-sm font-semibold text-kgreen-deep">
          {tx({ fr: 'Passez au plan supérieur', en: 'Upgrade your plan', ar: 'انتقل إلى خطة أعلى' })}
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <Link to="/" className="rounded-xl bg-white px-4 py-2 text-sm font-semibold ring-1 ring-line hover:bg-black/5">
            {tx({ fr: 'Retour aux modules', en: 'Back to modules', ar: 'العودة إلى الوحدات' })}
          </Link>
          {ctx?.is_admin && (
            <Link to="/admin/abonnement" className="rounded-xl bg-ink px-4 py-2 text-sm font-semibold text-white hover:bg-ink/90">
              {tx({ fr: 'Voir mon abonnement', en: 'See my subscription', ar: 'عرض اشتراكي' })}
            </Link>
          )}
        </div>
      </div>
    </div>
  )
}
