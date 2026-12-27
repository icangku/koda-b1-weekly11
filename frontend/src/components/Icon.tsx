import type { LucideIcon } from 'lucide-react'

interface Props {
  as: LucideIcon
  size?: 16 | 20 | 24
  className?: string
}

/** Lucide icon with the design's 1.8px stroke at every size. Decorative. */
export function Icon({ as: Glyph, size = 16, className = '' }: Props) {
  return (
    <Glyph
      aria-hidden="true"
      size={size}
      strokeWidth={1.8}
      absoluteStrokeWidth
      className={`shrink-0 ${className}`}
    />
  )
}
