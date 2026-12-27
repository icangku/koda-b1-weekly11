export function Avatar({ name }: { name: string }) {
  return (
    <span
      aria-hidden="true"
      className="flex size-[34px] shrink-0 items-center justify-center rounded-full bg-primary-soft text-[13px]/[18px] font-semibold text-primary"
    >
      {name.charAt(0)}
    </span>
  )
}
