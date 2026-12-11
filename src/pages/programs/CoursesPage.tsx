import { CoursesTable } from '@/components/CoursesTable'
import { PageHeader } from '@/components/PageHeader'
import { courses } from '@/data/mock'
import { useI18n } from '@/i18n/I18nProvider'

export function CoursesPage() {
  const { t } = useI18n()
  return (
    <div className="mx-auto max-w-[1240px] space-y-6">
      <PageHeader title={t('side.courses')} subtitle={t('page.courses.subtitle')} />
      <CoursesTable rows={courses} />
    </div>
  )
}
