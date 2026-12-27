import type { ReactNode } from 'react'
import { Button } from './Button'
import { Card } from './Card'
import { SearchInput } from './Field'

interface Props {
  search: string
  placeholder: string
  onSearch: (value: string) => void
  onReset: () => void
  children: ReactNode
}

/** Search and filters above the administration tables. */
export function FilterBar({
  search,
  placeholder,
  onSearch,
  onReset,
  children,
}: Props) {
  return (
    <Card
      aria-label="Search and filters"
      className="flex flex-wrap items-end gap-3 p-4"
    >
      <div className="flex min-w-60 flex-1 flex-col gap-1.5">
        <span aria-hidden="true" className="text-xs/[17px] font-semibold">
          Search
        </span>
        <SearchInput
          label={placeholder}
          placeholder={placeholder}
          value={search}
          onChange={(event) => onSearch(event.target.value)}
          className="h-11"
        />
      </div>
      {children}
      <Button variant="ghost" onClick={onReset}>
        Reset
      </Button>
    </Card>
  )
}
