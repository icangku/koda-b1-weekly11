import { useState, type ReactNode } from 'react'
import { errorMessage } from '../api/client'
import type { Paging } from '../hooks/usePaging'
import { Button } from './Button'
import { Card } from './Card'

const STYLES = {
  ticket: {
    head: 'bg-subtle text-xs/[17px] text-muted [&_th]:h-10',
    body: 'text-muted [&_td]:h-12',
    edge: '[&_:is(td,th):first-child]:pl-[18px]',
    footer: 'p-3.5 text-xs/[17px] text-muted',
  },
  team: {
    head: 'bg-subtle text-xs/[17px] text-gray [&_th]:h-[42px]',
    body: 'text-secondary [&_td]:h-[62px]',
    edge: '[&_:is(td,th):first-child]:pl-5',
    footer: 'px-5 py-3 text-[13px]/[19px] text-secondary',
  },
  admin: {
    head: 'bg-field text-[11px]/4 text-gray uppercase [&_th]:h-[45px]',
    body: 'text-gray [&_td]:h-[57px]',
    edge: '[&_:is(td,th):first-child]:pl-4',
    footer: 'px-[18px] py-3 text-[13px]/[19px] text-secondary',
  },
}

export type TableStyle = keyof typeof STYLES

export interface Column<T> {
  header: string
  /** Width in the design; the last column takes the remaining space. */
  width?: number
  cell: (row: T) => ReactNode
}

/** The parts of a query result needed to show its loading and error state. */
export interface Loadable {
  isPending: boolean
  isError: boolean
  error: unknown
  refetch: () => unknown
}

interface Props<T> {
  label: string
  variant: TableStyle
  columns: Column<T>[]
  /** Undefined until loaded. */
  rows?: T[]
  query?: Loadable
  /** Set when the backend pages the rows; otherwise the table does it. */
  paging?: Paging
  rowKey: (row: T) => string | number
  empty: string
  /** Footer text after "Showing 1–4 of 4". */
  noun: string
  header?: ReactNode
  /** Adds a hover state for rows that contain a full-row link. */
  linkedRows?: boolean
  paginated?: boolean
}

export function DataTable<T>({
  label,
  variant,
  columns,
  rows = [],
  query,
  paging,
  rowKey,
  empty,
  noun,
  header,
  linkedRows = false,
  paginated = true,
}: Props<T>) {
  const [requestedPage, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)
  const {
    page: wantedPage,
    pageSize: size,
    total,
    onPage,
    onPageSize,
  } = paging ?? {
    page: requestedPage,
    pageSize,
    total: rows.length,
    onPage: setPage,
    onPageSize(next: number) {
      setPageSize(next)
      setPage(1)
    },
  }
  const pages = Math.max(1, Math.ceil(total / size))
  const page = Math.min(wantedPage, pages)
  const start = (page - 1) * size
  const visible =
    paginated && !paging ? rows.slice(start, start + size) : rows
  let message: ReactNode = empty
  if (query?.isError)
    message = (
      <span role="alert" className="flex items-center gap-3 py-2 text-danger">
        {errorMessage(query.error)}
        <Button variant="secondary" onClick={() => query.refetch()}>
          Retry
        </Button>
      </span>
    )
  else if (query?.isPending) message = 'Loading…'
  const style = STYLES[variant]

  return (
    <Card className="overflow-hidden">
      {header}
      <div className="overflow-x-auto">
        <table
          aria-label={label}
          className={`w-full min-w-[1060px] table-fixed border-separate border-spacing-0 text-left text-[13px]/[19px] [&_td]:border-b [&_td]:border-line [&_th]:border-b [&_th]:border-line ${style.edge} ${paginated ? '' : '[&_tr:last-child_td]:border-b-0'}`}
        >
          <thead className={style.head}>
            <tr>
              {columns.map(({ header: text, width }) => (
                <th
                  key={text}
                  scope="col"
                  style={{ width }}
                  className="font-semibold"
                >
                  {text}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className={style.body}>
            {visible.map((row) => (
              <tr
                key={rowKey(row)}
                className={linkedRows ? 'relative hover:bg-subtle' : ''}
              >
                {columns.map((column) => (
                  <td key={column.header} className="pr-1">
                    {column.cell(row)}
                  </td>
                ))}
              </tr>
            ))}
            {visible.length === 0 && (
              <tr>
                <td colSpan={columns.length}>{message}</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      {paginated && (
        <div className={`flex items-center gap-3 ${style.footer}`}>
          <p role="status" className="flex-1">
            {visible.length > 0
              ? `Showing ${start + 1}–${start + visible.length} of ${total}${noun && ` ${noun}`}`
              : !query?.isPending && 'No results'}
          </p>
          <Pagination
            {...{ variant, page, pages, onPage, onPageSize }}
            pageSize={size}
          />
        </div>
      )}
    </Card>
  )
}

/** Pagination under a list of cards; hidden when there is one page. */
export function Pager({ paging }: { paging: Paging }) {
  const { total, ...props } = paging
  const pages = Math.ceil(total / props.pageSize)
  return pages > 1 ? (
    <div className="flex justify-center">
      <Pagination variant="ticket" pages={pages} {...props} />
    </div>
  ) : null
}

interface PaginationProps {
  variant: TableStyle
  page: number
  pages: number
  pageSize: number
  onPage: (page: number) => void
  onPageSize: (size: number) => void
}

const PAGER = {
  ticket: {
    gap: 'gap-2',
    button: 'min-w-4 text-[13px]/[19px] font-medium',
    active: '',
    idle: '',
  },
  team: {
    gap: 'gap-3',
    button: 'h-[26px] w-6 rounded-md text-[11px]/4 font-semibold',
    active: 'bg-primary-soft text-primary',
    idle: 'bg-subtle text-gray',
  },
  admin: {
    gap: 'gap-2',
    button: 'h-[46px] w-10 rounded-lg text-sm/5 font-semibold',
    active: 'bg-primary text-surface',
    idle: 'border border-line bg-surface text-gray',
  },
}

function Pagination({
  variant,
  page,
  pages,
  pageSize,
  onPage,
  onPageSize,
}: PaginationProps) {
  const { gap, button, active, idle } = PAGER[variant]
  // A window of up to five pages around the current one.
  const first = Math.max(1, Math.min(page - 2, pages - 4))
  const numbers = Array.from(
    { length: Math.min(5, pages) },
    (_, index) => first + index,
  )

  return (
    <nav aria-label="Pagination" className={`flex items-center ${gap}`}>
      {variant !== 'ticket' && (
        <label className="flex items-center text-xs/[17px] text-gray">
          {variant === 'team' ? 'Rows per page:' : 'Rows:'}
          <select
            value={pageSize}
            onChange={(event) => onPageSize(Number(event.target.value))}
            className="ml-0.5"
          >
            {[10, 25, 50].map((size) => (
              <option key={size}>{size}</option>
            ))}
          </select>
        </label>
      )}
      <button
        type="button"
        aria-label="Previous page"
        disabled={page === 1}
        onClick={() => onPage(page - 1)}
        className={`${button} ${idle}`}
      >
        ‹
      </button>
      {numbers.map((number) => (
        <button
          key={number}
          type="button"
          aria-label={`Page ${number}`}
          aria-current={number === page ? 'page' : undefined}
          onClick={() => onPage(number)}
          className={`${button} ${number === page ? active : idle}`}
        >
          {number}
        </button>
      ))}
      <button
        type="button"
        aria-label="Next page"
        disabled={page === pages}
        onClick={() => onPage(page + 1)}
        className={`${button} ${idle}`}
      >
        ›
      </button>
    </nav>
  )
}
