import type { Paging } from '../hooks/usePaging'
import { formatDateTime } from '../lib/format'
import { actionLabel } from '../lib/labels'
import type { AuditEvent } from '../types'
import { DataTable, type Loadable } from './DataTable'

interface Props {
  events?: AuditEvent[]
  query: Loadable
  /** Left out for a short list without a footer. */
  paging?: Paging
}

export function AuditTable({ events, query, paging }: Props) {
  return (
    <DataTable
      label="System events"
      variant="admin"
      query={query}
      paginated={Boolean(paging)}
      paging={paging}
      rows={events}
      rowKey={(event) => event.id}
      empty="No events match your filters."
      noun={paging?.total === 1 ? 'event' : 'events'}
      columns={[
        {
          header: 'Record ID',
          width: 128,
          cell: (event) => (
            <span className="font-semibold text-ink">
              AL-{String(event.id).padStart(4, '0')}
            </span>
          ),
        },
        {
          header: 'Actor',
          width: 165,
          cell: (event) => event.actorName ?? 'Unknown',
        },
        {
          header: 'Action',
          width: 214,
          cell: (event) => actionLabel(event.action),
        },
        { header: 'Entity type', width: 160, cell: (event) => event.entityType },
        {
          header: 'Entity ID',
          width: 100,
          cell: (event) => event.entityId ?? '—',
        },
        {
          header: 'Created at ↓',
          cell: (event) => formatDateTime(event.createdAt),
        },
      ]}
    />
  )
}
