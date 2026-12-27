import type { ComponentProps } from 'react'

const VARIANTS = {
  primary: 'bg-primary text-surface hover:bg-primary/90',
  secondary: 'border border-line bg-surface text-ink hover:bg-subtle',
  ghost: 'bg-surface text-primary hover:bg-primary-soft',
  danger: 'bg-danger text-surface hover:bg-danger/90',
}

const DISABLED = {
  primary: 'bg-line text-gray',
  secondary: 'border border-line bg-surface text-ink/50',
  ghost: 'bg-surface text-primary/50',
  danger: 'bg-danger/55 text-surface',
}

type Variant = keyof typeof VARIANTS

const base =
  'inline-flex shrink-0 items-center justify-center gap-2 rounded-lg px-4 py-3 text-sm/5 font-semibold whitespace-nowrap transition-colors'

export function Button({
  variant = 'primary',
  className = '',
  ...props
}: ComponentProps<'button'> & { variant?: Variant }) {
  return (
    <button
      type="button"
      className={`${base} ${props.disabled ? `cursor-not-allowed ${DISABLED[variant]}` : VARIANTS[variant]} ${className}`}
      {...props}
    />
  )
}

export function ButtonLink({
  variant = 'primary',
  className = '',
  ...props
}: ComponentProps<'a'> & { variant?: Variant }) {
  return (
    <a className={`${base} ${VARIANTS[variant]} ${className}`} {...props} />
  )
}
