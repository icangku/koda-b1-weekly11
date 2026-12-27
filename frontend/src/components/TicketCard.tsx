import { PRIORITY_LABEL } from '../lib/labels'
import type { TicketSummary } from '../lib/tickets'
import { ApprovalBadge, StatusBadge } from './Badge'

/** Ticket summary in mobile lists. */
export function TicketCard({
  summary,
  href,
}: {
  summary: TicketSummary
  href?: string
}) {
  const Tag = href ? 'a' : 'div'
  return (
    <Tag
      href={href}
      className="flex flex-col gap-2 rounded-xl border border-line bg-surface p-4"
    >
      <span className="flex justify-between text-xs/[17px]">
        <span className="font-semibold text-primary">
          {summary.ticketNumber}
        </span>
        <span className="text-secondary">{summary.category}</span>
      </span>
      <span className="text-base/[22px] font-semibold wrap-anywhere">
        {summary.title}
      </span>
      <span className="flex gap-2">
        <StatusBadge value={summary.status} />
        <ApprovalBadge value={summary.approval} />
      </span>
      <span className="text-xs/[17px] whitespace-pre text-secondary">
        {`${PRIORITY_LABEL[summary.priority]} priority  ·  ${summary.person}`}
      </span>
    </Tag>
  )
}
