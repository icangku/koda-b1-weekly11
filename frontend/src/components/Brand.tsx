import { Headset } from 'lucide-react'
import { Icon } from './Icon'

/** Wordmark of the signed-out and status pages, which use a narrow tile. */
export function Brand({ className = 'text-ink' }: { className?: string }) {
  return (
    <div className="flex items-center gap-2.5">
      <span className="flex h-10 w-7 items-center justify-center rounded-lg bg-primary text-surface">
        <Icon as={Headset} size={20} />
      </span>
      <span className={`text-xl/7 font-bold ${className}`}>KodaDesk</span>
    </div>
  )
}
