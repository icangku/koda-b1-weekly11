import type { TicketQuery } from '../api/tickets'
import { useTickets } from './queries'
import { usePaging } from './usePaging'

/** A page of tickets, as the props of a ticket table. */
export function useTicketList(filters: TicketQuery = {}) {
  const { page, size, paging } = usePaging(filters)
  const query = useTickets({ ...filters, page, size })
  return {
    tickets: query.data?.items,
    query,
    paging: paging(query.data?.totalItems ?? 0),
  }
}
