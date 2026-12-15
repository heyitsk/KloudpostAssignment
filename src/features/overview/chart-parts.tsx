/** Top-right legend from the design: a dot in the series colour, the name in text colour. */
export function SeriesLegend({ items }: { items: { label: string; color: string }[] }) {
  return (
    <ul className="flex items-center gap-3 text-xs text-muted-foreground">
      {items.map(({ label, color }) => (
        <li key={label} className="flex items-center gap-1.5">
          <span aria-hidden="true" className="size-2 rounded-full" style={{ backgroundColor: color }} />
          {label}
        </li>
      ))}
    </ul>
  )
}
