import { Link, useOutletContext } from 'react-router-dom'
import { Icon } from '@/components/Icon'
import { KalyRobot } from '@/components/KalyRobot'
import { Tile3D } from '@/components/Tile3D'
import type { ModuleDef } from '@/data/modules'
import { useI18n } from '@/i18n/I18nProvider'

export function ComingSoon() {
  const module = useOutletContext<ModuleDef | undefined>()
  const { t } = useI18n()
  return (
    <div className="glass mx-auto mt-10 flex max-w-xl flex-col items-center gap-4 rounded-3xl px-8 py-10 text-center">
      {module ? (
        <Tile3D colors={module.colors} size={88}><Icon name={module.icon} size={38} stroke="#fff" /></Tile3D>
      ) : (
        <KalyRobot size={80} />
      )}
      {module && <h1 className="font-display text-2xl font-bold">{t(module.label)}</h1>}
      <p className="font-display text-lg font-semibold text-kgreen-deep">{t('common.soon')}</p>
      <p className="text-ink-2">{t('common.soonText')}</p>
      <Link to="/" className="brand-3d rounded-xl px-5 py-2.5 font-semibold text-white">{t('common.backHome')}</Link>
    </div>
  )
}
