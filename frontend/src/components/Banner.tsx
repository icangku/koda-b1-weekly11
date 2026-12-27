import { Check, Info } from 'lucide-react'
import type { ReactNode } from 'react'
import { Icon } from './Icon'

const TONES = {
  info: 'bg-primary-soft text-primary',
  success: 'bg-green-bg text-green',
  warning: 'bg-warning-bg text-warning',
  danger: 'bg-danger-bg text-danger',
}

type Tone = keyof typeof TONES

interface BannerProps {
  tone: Tone
  title?: string
  /** Warnings show "!" unless the design uses the info icon. */
  infoIcon?: boolean
  action?: ReactNode
  children: ReactNode
}

/** Full-width message with an icon. */
export function Banner({
  tone,
  title,
  infoIcon = tone === 'info',
  action,
  children,
}: BannerProps) {
  return (
    <div
      role={tone === 'danger' ? 'alert' : 'status'}
      className={`flex items-center gap-2.5 rounded-lg p-3 text-[13px]/5 ${TONES[tone]}`}
    >
      {infoIcon ? (
        <Icon as={Info} />
      ) : tone === 'success' ? (
        <Icon as={Check} />
      ) : (
        <span aria-hidden="true" className="px-0.5 text-base font-bold">
          !
        </span>
      )}
      <div className="min-w-0 flex-1 wrap-anywhere">
        {title && <p className="font-semibold">{title}</p>}
        <p className={title ? '' : 'font-medium'}>{children}</p>
      </div>
      {action}
    </div>
  )
}

interface CalloutProps {
  tone: Tone
  title: string
  children: ReactNode
}

/** Boxed message used inside pages, mostly on mobile. */
export function Callout({ tone, title, children }: CalloutProps) {
  return (
    <section
      className={`flex flex-col gap-1 rounded-xl border border-line p-[13px] text-[13px]/[18px] ${TONES[tone]}`}
    >
      <h3 className="font-semibold">{title}</h3>
      <p className="wrap-anywhere whitespace-pre-line">{children}</p>
    </section>
  )
}
