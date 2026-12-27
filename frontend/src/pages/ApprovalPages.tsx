import { useState, type FormEvent } from 'react'
import { useSearchParams } from 'react-router'
import * as approvals from '../api/approvals'
import { useUser } from '../auth/authContext'
import { BackLink } from '../components/BackLink'
import { ApprovalBadge, StatusBadge } from '../components/Badge'
import { Banner, Callout } from '../components/Banner'
import { Button, ButtonLink } from '../components/Button'
import { Card } from '../components/Card'
import { DataTable, Pager } from '../components/DataTable'
import { ConfirmDialog, ReasonDialog } from '../components/Dialog'
import { SearchInput, TextField } from '../components/Field'
import { FilterSelect } from '../components/FilterSelect'
import { PageHeader } from '../components/PageHeader'
import { LoadState } from '../components/LoadState'
import { TicketCell } from '../components/TeamTicketTable'
import { TicketCard } from '../components/TicketCard'
import { MobileSummary, TeamDetail } from '../components/TicketDetail'
import { useApprovals, useSupervisedTeams } from '../hooks/queries'
import { useCategoryOptions } from '../hooks/useCategoryOptions'
import { useDebounced } from '../hooks/useDebounced'
import { useDetailAction } from '../hooks/useDetailAction'
import { usePaging } from '../hooks/usePaging'
import { daysAgo, formatDate, formatShortDate, formatTime } from '../lib/format'
import { useIsMobile } from '../lib/hooks'
import { DATE_RANGES, PRIORITY_LABEL } from '../lib/labels'
import { href } from '../lib/router'
import { canDecide, requestSummary } from '../lib/tickets'
import type { TicketApproval, TicketDetails } from '../types'

const TABS = {
  pending: 'Pending',
  approved: 'Approved',
  rejected: 'Rejected',
  all: 'All',
}

export function ApprovalsPage() {
  const isMobile = useIsMobile()
  const show = useSearchParams()[0].get('show') ?? ''
  const teams = useSupervisedTeams()
  const categories = useCategoryOptions()
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('')
  const [team, setTeam] = useState('')
  const [range, setRange] = useState('')
  const [priority, setPriority] = useState('')
  const [showMore, setShowMore] = useState(false)

  const tab = Object.hasOwn(TABS, show) ? (show as keyof typeof TABS) : 'pending'
  const filters = {
    search: useDebounced(search),
    categoryId: category,
    supportTeamId: team,
    priority,
    requestedFrom: daysAgo(range),
  }
  const query = {
    ...filters,
    status: tab === 'all' ? undefined : tab.toUpperCase(),
  }
  const { page, size, paging } = usePaging(query)
  const list = useApprovals({ ...query, page, size })
  const requests = list.data?.items
  const total = list.data?.totalItems ?? 0
  const scope = teams.map((item) => item.name).join(', ') || 'your team'
  const nothingPending =
    tab === 'pending' &&
    requests?.length === 0 &&
    !Object.values(filters).some(Boolean)

  if (isMobile) {
    return (
      <>
        <PageHeader
          title="Approval Requests"
          subtitle={`Review requests for ${scope}.`}
        />
        <nav aria-label="Approval status" className="flex gap-2">
          {(['pending', 'all'] as const).map((value) => (
            <ButtonLink
              key={value}
              href={href('/approvals', { show: value })}
              variant={value === tab ? 'primary' : 'secondary'}
              aria-current={value === tab ? 'true' : undefined}
            >
              {TABS[value]}
            </ButtonLink>
          ))}
        </nav>
        <LoadState query={list} />
        {requests?.map((request) => (
          <TicketCard
            key={request.id}
            summary={requestSummary(request)}
            href={`#/approvals/${request.ticketId}`}
          />
        ))}
        <Pager paging={paging(total)} />
        {requests?.length === 0 && (
          <Callout
            tone="info"
            title={tab === 'pending' ? 'No pending requests' : 'No requests'}
          >
            There are no {tab === 'pending' && 'actionable '}requests for {scope}.
          </Callout>
        )}
      </>
    )
  }

  return (
    <>
      <PageHeader
        eyebrow={`${scope} / Approval queue`}
        title="Approval Requests"
        subtitle="Review requests in your support team. Ticket and approval statuses are shown separately."
      />
      <Card aria-label="Search and filters" className="flex flex-col gap-3 p-4">
        <div className="flex items-center gap-2.5">
          <SearchInput
            label="Search by ticket number or title"
            placeholder="Search by ticket number or title…"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            className="h-[45px] flex-1"
          />
          <FilterSelect
            size="sm"
            label="Category"
            value={category}
            options={categories}
            onChange={setCategory}
          />
          <FilterSelect
            size="sm"
            label="Team"
            value={team}
            options={Object.fromEntries(
              teams.map((item) => [item.id, item.name]),
            )}
            onChange={setTeam}
          />
          <FilterSelect
            size="sm"
            label="Date range"
            value={range}
            options={DATE_RANGES}
            onChange={setRange}
          />
          <button
            type="button"
            aria-expanded={showMore}
            onClick={() => setShowMore(!showMore)}
            className="rounded-lg border border-line px-[11px] py-2.5 text-[13px]/5 font-medium whitespace-pre text-gray hover:bg-subtle"
          >
            {'Filters  ⌄'}
          </button>
        </div>
        <nav aria-label="Approval status" className="flex gap-[7px]">
          {Object.entries(TABS).map(([value, label]) => (
            <a
              key={value}
              href={href('/approvals', { show: value })}
              aria-current={value === tab ? 'true' : undefined}
              className={`rounded-md px-[9px] py-[5px] text-[11px]/4 font-semibold ${value === tab ? 'bg-primary-soft text-primary' : 'text-gray hover:bg-subtle'}`}
            >
              {label}
            </a>
          ))}
        </nav>
        {showMore && (
          <div className="flex justify-end">
            <FilterSelect
              label="Priority"
              value={priority}
              options={PRIORITY_LABEL}
              onChange={setPriority}
            />
          </div>
        )}
      </Card>
      {nothingPending ? (
        <Card className="flex flex-col items-center gap-2 px-6 py-12 text-center">
          <h2 className="text-lg/[26px] font-semibold">No pending requests</h2>
          <p className="text-sm/5 text-secondary">
            There are no actionable requests for {scope}.
          </p>
          <ButtonLink variant="ghost" href="#/approvals?show=all">
            View All Requests
          </ButtonLink>
        </Card>
      ) : (
        <DataTable
          label="Approval requests"
          variant="team"
          rows={requests}
          query={list}
          paging={paging(total)}
          rowKey={(request) => request.id}
          empty="No requests match your search or filters."
          noun={total === 1 ? 'request' : 'requests'}
          columns={[
            {
              header: 'Ticket',
              width: 246,
              cell: ({ ticketNumber, ticketTitle }) => (
                <TicketCell ticketNumber={ticketNumber} title={ticketTitle} />
              ),
            },
            {
              header: 'Requester',
              width: 87,
              cell: (request) => request.requestedByName,
            },
            {
              header: 'Category / Team',
              width: 147,
              cell: (request) => (
                <>
                  <span className="block text-ink">
                    {request.categoryName}
                  </span>
                  <span className="block text-xs/[17px]">
                    {request.supportTeamName}
                  </span>
                </>
              ),
            },
            {
              header: 'Approval status',
              width: 147,
              cell: (request) => <ApprovalBadge value={request.status} />,
            },
            {
              header: 'Ticket status',
              width: 96,
              cell: (request) => <StatusBadge value={request.ticketStatus} />,
            },
            {
              header: 'Requested at',
              width: 128,
              cell: ({ requestedAt }) =>
                `${formatShortDate(requestedAt)}, ${formatTime(requestedAt)} WIB`,
            },
            {
              header: 'Decision',
              width: 109,
              cell: ({ decidedByName, decidedAt }) =>
                decidedAt ? (
                  <>
                    <span className="block font-medium text-ink">
                      {decidedByName}
                    </span>
                    <span className="block text-xs/[17px]">
                      {formatShortDate(decidedAt)}, {formatTime(decidedAt)}
                    </span>
                  </>
                ) : (
                  '—'
                ),
            },
            {
              header: 'Action',
              cell: (request) => {
                const label =
                  request.status === 'PENDING' &&
                  request.ticketStatus === 'OPEN'
                    ? 'Review'
                    : 'View'
                return (
                  <a
                    href={`#/approvals/${request.ticketId}`}
                    aria-label={`${label} ${request.ticketNumber}`}
                    className="font-semibold text-primary hover:underline"
                  >
                    {label} →
                  </a>
                )
              },
            },
          ]}
        />
      )}
    </>
  )
}

interface DetailProps {
  ticket: TicketDetails & { approval: TicketApproval }
  /** "approve" or "reject" while that step is open. */
  action?: string
}

export function ApprovalDetailPage({ ticket, action }: DetailProps) {
  const isMobile = useIsMobile()
  const { user } = useUser()
  const supervised = useSupervisedTeams()
  const { ticketNumber, approval } = ticket
  const path = `/approvals/${ticket.id}`
  const { pending: busy, error, close, run, submit } = useDetailAction(path)
  const pending =
    canDecide(ticket) &&
    supervised.some((team) => team.id === ticket.supportTeamId)
  const ownRequest = ticket.requesterId === user.id
  const approving = action === 'approve' && pending && !ownRequest
  const rejecting = action === 'reject' && pending && !ownRequest

  const approve = () => approvals.approve(approval)
  const failure = error && !approving && !rejecting && (
    <Banner tone="danger">{error}</Banner>
  )

  const approveButton = ownRequest ? (
    <Button disabled>Approve</Button>
  ) : (
    <ButtonLink href={`#${path}/approve`}>Approve</ButtonLink>
  )
  const rejectVariant = isMobile ? 'danger' : 'secondary'
  const rejectButton = ownRequest ? (
    <Button variant={rejectVariant} disabled>
      Reject
    </Button>
  ) : (
    <ButtonLink variant={rejectVariant} href={`#${path}/reject`}>
      Reject
    </ButtonLink>
  )

  if (isMobile) {
    if (approving || rejecting) {
      return (
        <>
          <BackLink href={`#${path}`} label="Approval Detail" />
          <PageHeader
            title={approving ? 'Approve Request' : 'Reject Request'}
            subtitle={`${ticketNumber} · ${ticket.title}`}
          />
          {error && <Banner tone="danger">{error}</Banner>}
          {approving ? (
            <Card className="flex flex-col gap-3 p-4">
              <h2 className="text-[15px]/[21px] font-semibold">
                Approve this request?
              </h2>
              <p className="text-[13px]/[18px] text-secondary">
                This approves the request and keeps the ticket Open.
              </p>
              <Button disabled={busy} onClick={() => run(approve)}>
                Approve Request
              </Button>
              <Button variant="secondary" onClick={close}>
                Cancel
              </Button>
            </Card>
          ) : (
            <MobileRejectForm
              busy={busy}
              onReject={(reason) =>
                run(() => approvals.reject(approval, reason))
              }
              onCancel={close}
            />
          )}
        </>
      )
    }
    return (
      <>
        <BackLink href="#/approvals" label="Approval Requests" />
        <PageHeader
          title="Approval Detail"
          subtitle={`${ticket.supportTeamName} · Approval #${approval.id}`}
        />
        {failure}
        <MobileSummary ticket={ticket} />
        <Card className="flex flex-col gap-2 p-4 text-[13px]/[18px] text-secondary">
          <h2 className="text-[15px]/[21px] font-semibold text-ink">
            Request description
          </h2>
          <p className="wrap-anywhere whitespace-pre-line">
            {ticket.description}
          </p>
          <p className="text-xs/[17px] whitespace-pre-wrap">
            {`Requested by ${ticket.requesterName}  ·  ${formatDate(approval.requestedAt)}, WIB`}
          </p>
        </Card>
        {pending && ownRequest && (
          <Banner tone="warning">
            You cannot decide on a request you submitted.
          </Banner>
        )}
        {pending && (
          <>
            {approveButton}
            {rejectButton}
          </>
        )}
        {approval.status === 'APPROVED' && (
          <Callout tone="success" title="Approved">
            {`Decision recorded by ${approval.decidedByName}.${ticket.status === 'OPEN' ? ' Ticket status remains Open.' : ''}`}
          </Callout>
        )}
        {approval.status === 'REJECTED' && (
          <Callout tone="danger" title="Rejected">
            {`Decision recorded by ${approval.decidedByName}.${ticket.status === 'OPEN' ? ' Ticket status remains Open.' : ''}\nReason: ${approval.rejectionReason}`}
          </Callout>
        )}
      </>
    )
  }

  let banner = null
  if (pending && ownRequest)
    banner = (
      <Banner tone="warning">You cannot decide on a request you submitted.</Banner>
    )
  else if (ticket.status === 'OPEN' && approval.status === 'APPROVED')
    banner = (
      <Banner tone="success">
        Request approved. The ticket remains Open until an assigned agent starts
        work.
      </Banner>
    )
  else if (ticket.status === 'OPEN' && approval.status === 'REJECTED')
    banner = (
      <Banner tone="warning">
        Request rejected. The ticket remains Open; work cannot begin.
      </Banner>
    )

  return (
    <>
      <TeamDetail
        ticket={ticket}
        eyebrow={`Approval request / ${ticketNumber}`}
        subtitle={`Review the request and its approval history · ${ticket.supportTeamName}`}
        descriptionTitle="Request Description"
        banner={
          <>
            {failure}
            {banner}
          </>
        }
        actions={
          pending ? (
            <>
              {rejectButton}
              {approveButton}
            </>
          ) : (
            <ButtonLink variant="secondary" href="#/approvals">
              Back to Requests
            </ButtonLink>
          )
        }
      />
      {approving && (
        <ConfirmDialog
          title="Approve Request"
          description={`Approve ${ticketNumber}? The ticket stays Open until an assigned agent starts work.`}
          submitLabel="Approve Request"
          onClose={close}
          onConfirm={() => submit(approve)}
        />
      )}
      {rejecting && (
        <ReasonDialog
          title="Reject Request"
          description={`Tell ${ticket.requesterName} why ${ticketNumber} can’t be approved.`}
          fieldLabel="Rejection Reason"
          placeholder="Enter a rejection reason"
          submitLabel="Reject Request"
          danger
          onClose={close}
          onSubmit={(reason) =>
            submit(() => approvals.reject(approval, reason))
          }
        />
      )}
    </>
  )
}

function MobileRejectForm({
  busy,
  onReject,
  onCancel,
}: {
  busy: boolean
  onReject: (reason: string) => void
  onCancel: () => void
}) {
  const [reason, setReason] = useState('')
  const [missing, setMissing] = useState(false)

  function handleSubmit(event: FormEvent) {
    event.preventDefault()
    if (reason.trim()) onReject(reason.trim())
    else setMissing(true)
  }

  return (
    <Card>
      <form
        noValidate
        onSubmit={handleSubmit}
        className="flex flex-col gap-3 p-4"
      >
        <TextField
          label="Rejection Reason"
          required
          placeholder="Enter a rejection reason"
          value={reason}
          error={missing ? 'This field is required.' : undefined}
          onChange={(event) => {
            setReason(event.target.value)
            setMissing(false)
          }}
        />
        <Button type="submit" variant="danger" disabled={missing || busy}>
          Reject Request
        </Button>
        <Button variant="secondary" onClick={onCancel}>
          Cancel
        </Button>
      </form>
    </Card>
  )
}
