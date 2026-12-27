interface Props {
  label: string
  value: string
  options: Record<string, string>
  size?: 'md' | 'sm'
  onChange: (value: string) => void
}

/** Native select drawn as the design's secondary button. */
export function FilterSelect({
  label,
  value,
  options,
  size = 'md',
  onChange,
}: Props) {
  return (
    <label
      className={`relative inline-flex shrink-0 rounded-lg border border-line bg-surface whitespace-pre has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-primary ${
        size === 'sm'
          ? 'px-[11px] py-2.5 text-[13px]/5 font-medium text-gray'
          : 'px-4 py-3 text-sm/5 font-semibold'
      }`}
    >
      <span aria-hidden="true">{`${options[value] ?? label}  ⌄`}</span>
      <select
        aria-label={label}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="absolute inset-0 size-full opacity-0"
      >
        <option value="">Any {label.toLowerCase()}</option>
        {Object.entries(options).map(([key, text]) => (
          <option key={key} value={key}>
            {text}
          </option>
        ))}
      </select>
    </label>
  )
}
