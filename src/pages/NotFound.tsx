import { Link } from 'react-router-dom'
import { KalyRobot } from '@/components/KalyRobot'
import { useI18n } from '@/i18n/I18nProvider'

export function NotFound() {
  const { t } = useI18n()
  return (
    <div className="grid min-h-screen place-items-center px-4">
      <div className="glass flex max-w-md flex-col items-center gap-4 rounded-3xl px-8 py-10 text-center">
        <KalyRobot size={80} />
        <p className="font-display text-5xl font-bold text-kgreen-deep">404</p>
        <Link to="/" className="brand-3d rounded-xl px-5 py-2.5 font-semibold text-white">{t('common.backHome')}</Link>
      </div>
    </div>
  )
}
