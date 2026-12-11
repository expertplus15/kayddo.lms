/** Histogramme simple en barres vertes à relief. */
export function BarChart({ data, height = 140 }: { data: { label: string; value: number }[]; height?: number }) {
  const max = Math.max(1, ...data.map(d => d.value))
  return (
    <div className="flex items-end gap-3" style={{ height: height + 52 }}>
      {data.map(d => (
        <div key={d.label} className="flex flex-1 flex-col items-center gap-2">
          <span className="text-xs font-semibold text-ink-2">{d.value}</span>
          <span
            className="w-full max-w-10 rounded-t-lg"
            style={{ height: `${(d.value / max) * height}px`, background: 'linear-gradient(180deg, #2BD39A 0%, var(--accent) 60%, #0E7C66 100%)', boxShadow: 'inset 0 1px 0 rgba(255,255,255,.45)' }}
          />
          <span className="text-xs text-muted">{d.label}</span>
        </div>
      ))}
    </div>
  )
}
