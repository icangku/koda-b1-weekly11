import { ChevronDown, Search } from 'lucide-react'
import { useId, type ComponentProps, type ReactNode } from 'react'
import { Icon } from './Icon'

interface FieldProps {
  label: string
  error?: string
  /** "sm" is the compact style of the administration pages. */
  size?: 'md' | 'sm'
  fieldClassName?: string
}

const box = (size: 'md' | 'sm', error?: string) =>
  `w-full rounded-lg border bg-surface outline-offset-0 placeholder:text-muted disabled:bg-field disabled:text-muted ${
    error ? 'border-danger' : 'border-line'
  } ${size === 'sm' ? 'h-11 px-3 text-[13px]/[19px] font-medium' : 'h-[46px] px-3 text-sm/5'}`

function Field({
  label,
  error,
  size = 'md',
  fieldClassName = '',
  required,
  errorId,
  children,
}: FieldProps & {
  required?: boolean
  errorId: string
  children: ReactNode
}) {
  return (
    <div className={`flex min-w-0 flex-col gap-1.5 ${fieldClassName}`}>
      <label
        className={`flex flex-col gap-1.5 ${size === 'sm' ? 'text-xs/[17px] font-semibold' : 'text-[13px]/[19px] font-medium'}`}
      >
        <span>
          {label}
          {required && ' *'}
        </span>
        {children}
      </label>
      {error && (
        <p id={errorId} className="text-xs/[17px] text-danger">
          {error}
        </p>
      )}
    </div>
  )
}

export function TextField({
  label,
  error,
  size = 'md',
  fieldClassName,
  className = '',
  ...props
}: FieldProps & Omit<ComponentProps<'input'>, 'size'>) {
  const errorId = useId()
  return (
    <Field {...{ label, error, size, fieldClassName, errorId }} required={props.required}>
      <input
        aria-invalid={Boolean(error)}
        aria-describedby={error ? errorId : undefined}
        className={`${box(size, error)} ${className}`}
        {...props}
      />
    </Field>
  )
}

export function TextAreaField({
  label,
  error,
  size = 'md',
  fieldClassName,
  className = 'min-h-[100px]',
  ...props
}: FieldProps & ComponentProps<'textarea'>) {
  const errorId = useId()
  return (
    <Field {...{ label, error, size, fieldClassName, errorId }} required={props.required}>
      <textarea
        aria-invalid={Boolean(error)}
        aria-describedby={error ? errorId : undefined}
        className={`w-full resize-none rounded-lg border p-[13px] text-sm/5 font-normal outline-offset-0 placeholder:text-muted ${error ? 'border-danger' : 'border-line'} ${className}`}
        {...props}
      />
    </Field>
  )
}

export function SelectField({
  label,
  error,
  size = 'md',
  fieldClassName,
  placeholder,
  options,
  ...props
}: FieldProps &
  Omit<ComponentProps<'select'>, 'size'> & {
    /** Text of the empty option. */
    placeholder?: string
    options: Record<string, string>
  }) {
  const errorId = useId()
  return (
    <Field {...{ label, error, size, fieldClassName, errorId }} required={props.required}>
      <span className="relative block">
        <select
          aria-invalid={Boolean(error)}
          aria-describedby={error ? errorId : undefined}
          className={`${box(size, error)} appearance-none truncate pr-9 ${props.value === '' ? 'text-muted' : 'text-ink'}`}
          {...props}
        >
          {placeholder && <option value="">{placeholder}</option>}
          {Object.entries(options).map(([value, text]) => (
            <option key={value} value={value} className="text-ink">
              {text}
            </option>
          ))}
        </select>
        <Icon
          as={ChevronDown}
          className="pointer-events-none absolute top-1/2 right-[11px] -translate-y-1/2 text-muted"
        />
      </span>
    </Field>
  )
}

/** Search box; the caller supplies the visible label where there is one. */
export function SearchInput({
  label,
  className = '',
  ...props
}: ComponentProps<'input'> & { label: string }) {
  return (
    <span
      className={`flex min-w-0 items-center gap-2 rounded-lg border border-line bg-surface px-3 text-[13px]/[19px] has-focus-visible:outline-2 has-focus-visible:outline-primary ${className}`}
    >
      <Icon as={Search} className="text-muted" />
      <input
        type="search"
        aria-label={label}
        className="min-w-0 flex-1 self-stretch outline-none placeholder:text-muted"
        {...props}
      />
    </span>
  )
}

interface SwitchProps {
  title: string
  description: string
  checked: boolean
  onChange: (checked: boolean) => void
}

export function SwitchField({
  title,
  description,
  checked,
  onChange,
}: SwitchProps) {
  const descriptionId = useId()
  return (
    <label
      className={`flex cursor-pointer items-center gap-3 rounded-lg p-3 ${checked ? 'bg-primary-soft' : 'bg-field'}`}
    >
      <span className="flex flex-1 flex-col gap-1">
        <span className="text-sm/5 font-semibold">{title}</span>
        <span id={descriptionId} className="text-xs/4 text-gray">
          {description}
        </span>
      </span>
      <input
        type="checkbox"
        role="switch"
        aria-label={title}
        aria-describedby={descriptionId}
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
        className="relative h-5 w-[34px] shrink-0 cursor-pointer appearance-none rounded-full bg-secondary transition-colors after:absolute after:top-[3px] after:left-[3px] after:size-3.5 after:rounded-full after:bg-surface after:transition-transform checked:bg-primary checked:after:translate-x-3.5"
      />
    </label>
  )
}
