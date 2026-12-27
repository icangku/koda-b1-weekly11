import { FileText } from 'lucide-react'
import type { ReactNode } from 'react'
import { formatFileSize } from '../lib/format'
import { Icon } from './Icon'

interface Props {
  name: string
  /** Bytes. */
  size: number
  action: ReactNode
}

export function AttachmentRow({ name, size, action }: Props) {
  return (
    <div className="flex items-center gap-[11px] rounded-lg border border-line bg-subtle p-2.5">
      <Icon as={FileText} className="text-primary" />
      <div className="flex min-w-0 flex-1 flex-col gap-px">
        <p className="truncate text-[13px]/[19px] font-medium">{name}</p>
        <p className="text-xs/[17px] text-muted">{formatFileSize(size)}</p>
      </div>
      {action}
    </div>
  )
}
