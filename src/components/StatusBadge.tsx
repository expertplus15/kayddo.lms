import type { CourseStatus } from '@/data/mock'
import { useI18n } from '@/i18n/I18nProvider'
import { cn } from '@/lib/cn'

const styles: Record<CourseStatus, string> = {
  published: 'bg-[#E3F6EE] text-[#0E7C66] ring-[#BFE8D7]',
  draft: 'bg-[#FFF4DE] text-[#9A6200] ring-[#F7DDA6]',
  archived: 'bg-[#EEF1F4] text-[#5D6B77] ring-[#DCE2E7]',
}

export function StatusBadge({ status }: { status: CourseStatus }) {
  const { t } = useI18n()
  return (
    <span className={cn('inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ring-1', styles[status])}>
      <span className="size-1.5 rounded-full bg-current" />
      {t(`status.${status}`)}
    </span>
  )
}
