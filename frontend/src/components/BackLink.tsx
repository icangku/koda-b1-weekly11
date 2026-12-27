import { ArrowLeft } from 'lucide-react'
import { useIsMobile } from '../lib/hooks'
import { Icon } from './Icon'

export function BackLink({ href, label }: { href: string; label: string }) {
  return useIsMobile() ? (
    <a
      href={href}
      className="flex h-11 items-center gap-[7px] self-start pl-0.5 text-[13px]/[18px] font-semibold text-primary"
    >
      <Icon as={ArrowLeft} />
      {label}
    </a>
  ) : (
    <a
      href={href}
      className="self-start text-[13px]/[19px] font-semibold whitespace-pre text-primary hover:underline"
    >
      {`←  ${label}`}
    </a>
  )
}
