import type { ReactNode } from 'react'

/** En-tête de page de module : titre, trait vert, sous-titre, action à droite. */
export function PageHeader({ title, subtitle, action }: { title: string; subtitle: string; action?: ReactNode }) {
  return (
    <section className="glass flex flex-wrap items-center gap-4 rounded-2xl px-6 py-5">
      <div className="min-w-0 flex-1">
        <h1 className="font-display text-2xl font-bold">{title}</h1>
        <span className="mt-1.5 block h-1 w-12 rounded-full bg-kgreen" />
        <p className="mt-2 text-sm text-muted">{subtitle}</p>
      </div>
      {action}
    </section>
  )
}
