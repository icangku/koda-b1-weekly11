import type { ReactNode } from 'react'

interface Props {
  eyebrow?: string
  title: string
  subtitle: string
  action?: ReactNode
}

export function PageHeader({ eyebrow, title, subtitle, action }: Props) {
  return (
    <div className="flex items-center gap-2">
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        {eyebrow && (
          <p className="text-[11px]/4 font-semibold text-primary uppercase">
            {eyebrow}
          </p>
        )}
        <h1 className="text-[26px]/9 font-semibold wrap-anywhere lg:text-[28px]/9">
          {title}
        </h1>
        <p className="text-sm/[19px] text-secondary lg:leading-5">{subtitle}</p>
      </div>
      {action}
    </div>
  )
}

export function SectionHeader({
  title,
  subtitle,
  action,
}: Omit<Props, 'eyebrow'>) {
  return (
    <div className="flex items-center gap-4">
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <h2 className="text-lg/[26px] font-semibold">{title}</h2>
        <p className="text-[13px]/[19px] text-secondary">{subtitle}</p>
      </div>
      {action}
    </div>
  )
}
