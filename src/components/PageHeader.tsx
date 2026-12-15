import type { ReactNode } from 'react'

/** Page title row: the heading on the left, page-level actions (e.g. a date picker) on the right. */
export function PageHeader({ title, actions }: { title: string; actions?: ReactNode }) {
  return (
    <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
      <h1 className="text-lg font-medium">{title}</h1>
      {actions}
    </div>
  )
}
