import type { LucideIcon } from 'lucide-react'
import { pad } from '../lib/format'
import { Icon } from './Icon'

export interface Metric {
  label: string
  /** Undefined while loading. */
  value?: number
  icon: LucideIcon
  href: string
  warning?: boolean
}

export function Metrics({ items }: { items: Metric[] }) {
  return (
    <ul className="grid grid-cols-2 gap-x-2 gap-y-4 lg:grid-cols-4 lg:gap-4">
      {items.map(({ label, value, icon, href, warning }) => (
        <li key={label} className="max-lg:last:odd:col-span-2">
          <a
            href={href}
            className="flex flex-col items-start gap-[7px] rounded-xl border border-line bg-surface px-[18px] py-3.5 hover:border-primary/40"
          >
            <span
              className={`rounded-lg px-1 py-[3px] ${warning ? 'bg-warning-bg text-warning' : 'bg-primary-soft text-primary'}`}
            >
              <Icon as={icon} size={24} />
            </span>
            <span className="text-[30px]/[43px] font-semibold">
              {value === undefined ? '—' : pad(value)}
            </span>
            <span className="text-[13px]/[18px] font-medium text-gray">
              {label}
            </span>
          </a>
        </li>
      ))}
    </ul>
  )
}
