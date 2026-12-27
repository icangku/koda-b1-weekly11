import { useState, type ReactNode } from 'react'
import { useLocation } from 'react-router'
import { errorMessage } from '../api/client'
import {
  addComment,
  assignTicket,
  changeTicket,
  uploadAttachment,
} from '../api/tickets'
import { useUser } from '../auth/authContext'
import { BackLink } from '../components/BackLink'
import { Banner, Callout } from '../components/Banner'
import { Button, ButtonLink } from '../components/Button'
import { ConfirmDialog, Dialog, ReasonDialog } from '../components/Dialog'
import { SelectField } from '../components/Field'
import { PageHeader } from '../components/PageHeader'
import { LoadState } from '../components/LoadState'
import type { SendMessage } from '../components/ReplyComposer'
import {
  useRefresh,
  useSupervisedTeams,
  useTeamMembers,
} from '../hooks/queries'
import { useDetailAction } from '../hooks/useDetailAction'
import { useIsMobile } from '../lib/hooks'
import { canAssign, canDecide } from '../lib/tickets'
import type { Role, Ticket, TicketDetails } from '../types'
import {
  DesktopDetail,
  MobileDetail,
  TeamDetail,
} from '../components/TicketDetail'
import { TicketCreatedPage } from './CreateTicketPage'

type TicketDialog =
  | 'hold'
  | 'resolve'
  | 'cancel'
  | 'confirm'
  | 'reopen'
  | 'assign'

function allowedDialogs(ticket: Ticket, role: Role): TicketDialog[] {
  const { status } = ticket
  switch (role) {
    case 'REQUESTER':
      if (status === 'OPEN') return ['cancel']
      return status === 'RESOLVED' ? ['reopen', 'confirm'] : []
    case 'AGENT':
      return status === 'IN_PROGRESS' ? ['hold', 'resolve'] : []
    case 'SUPERVISOR':
      if (status !== 'OPEN') return []
      return canAssign(ticket) ? ['cancel', 'assign'] : ['cancel']
    case 'ADMIN':
      return []
  }
}

const BACK: Record<Role, [label: string, path: string]> = {
  REQUESTER: ['My Tickets', '/tickets'],
  AGENT: ['My Assigned Tickets', '/tickets'],
  SUPERVISOR: ['Team Tickets', '/tickets'],
  ADMIN: ['Reports', '/reports'],
}

interface Props {
  ticket: TicketDetails
  /** Last part of the URL, e.g. "confirm" in /tickets/12/confirm. */
  action?: string
}

export function TicketDetailPage({ ticket, action }: Props) {
  const isMobile = useIsMobile()
  const { user, role } = useUser()
  const refresh = useRefresh()
  const supervised = useSupervisedTeams()
  const { state } = useLocation()
  const { ticketNumber } = ticket
  const path = `/tickets/${ticket.id}`
  const { run, pending, error, close, submit } = useDetailAction(path)
  // Others may read the ticket, e.g. colleagues in the same team.
  const responsible = {
    REQUESTER: ticket.requesterId === user.id,
    AGENT: ticket.assigneeId === user.id,
    SUPERVISOR: supervised.some((team) => team.id === ticket.supportTeamId),
    ADMIN: false,
  }[role]
  const allowed = responsible ? allowedDialogs(ticket, role) : []
  const open = allowed.find((name) => name === action)
  const linkTo = (name: TicketDialog) => `#${path}/${name}`
  // Set by the create page when the ticket was made but a file was refused.
  const failedFiles: string[] = state?.failedFiles ?? []
  const missingFiles = failedFiles.length > 0 && (
    <Banner tone="warning" title="Some files weren’t attached">
      You can attach them again in a reply. {failedFiles.join('; ')}
    </Banner>
  )

  if (isMobile && action === 'created' && role === 'REQUESTER')
    return (
      <>
        <TicketCreatedPage ticket={ticket} />
        {missingFiles}
      </>
    )
  if (isMobile && (open === 'confirm' || open === 'reopen'))
    return (
      <MobilePrompt
        ticket={ticket}
        action={open}
        pending={pending}
        error={error}
        onCancel={close}
        onConfirm={() => run(() => changeTicket(ticket, open))}
      />
    )

  let actions: ReactNode = null
  let banner: ReactNode = null
  if (role === 'REQUESTER') {
    if (allowed.includes('confirm'))
      actions = isMobile ? (
        <>
          <ButtonLink href={linkTo('confirm')}>Confirm Resolution</ButtonLink>
          <ButtonLink variant="secondary" href={linkTo('reopen')}>
            Reopen Ticket
          </ButtonLink>
        </>
      ) : (
        <>
          <ButtonLink variant="secondary" href={linkTo('reopen')}>
            Reopen
          </ButtonLink>
          <ButtonLink href={linkTo('confirm')}>Confirm Resolution</ButtonLink>
        </>
      )
    else if (allowed.includes('cancel'))
      actions = (
        <ButtonLink variant="danger" href={linkTo('cancel')}>
          Cancel Ticket
        </ButtonLink>
      )
    if (canDecide(ticket))
      banner = isMobile ? (
        <Callout tone="warning" title="Awaiting approval">
          Work can’t begin until a supervisor approves this request.
        </Callout>
      ) : (
        <Banner tone="info">
          Ticket {ticketNumber} is open. Work is blocked until supervisor
          approval.
        </Banner>
      )
    else if (!isMobile && canAssign(ticket) && !ticket.assigneeId)
      banner = (
        <Banner tone="info">
          Ticket {ticketNumber} is open. {ticket.supportTeamName} will assign
          an agent.
        </Banner>
      )
    else if (!isMobile && ticket.status === 'CLOSED')
      banner = (
        <Banner tone="success">
          Resolution confirmed. This ticket is now closed.
        </Banner>
      )
  } else if (role === 'AGENT' && responsible) {
    if (ticket.status === 'OPEN')
      actions = (
        <Button
          disabled={pending || !canAssign(ticket)}
          onClick={() => run(() => changeTicket(ticket, 'start'))}
        >
          Start Working
        </Button>
      )
    else if (ticket.status === 'IN_PROGRESS')
      actions = (
        <>
          <ButtonLink variant="secondary" href={linkTo('hold')}>
            Hold
          </ButtonLink>
          <ButtonLink href={linkTo('resolve')}>Resolve</ButtonLink>
        </>
      )
    else if (ticket.status === 'PENDING')
      actions = (
        <Button
          disabled={pending}
          onClick={() => run(() => changeTicket(ticket, 'continue'))}
        >
          Continue
        </Button>
      )
    if (canDecide(ticket))
      banner = (
        <Banner tone="warning">
          Start Working is disabled while supervisor approval is pending.
        </Banner>
      )
  } else if (
    role === 'SUPERVISOR' &&
    responsible &&
    ticket.status === 'OPEN'
  ) {
    actions = (
      <>
        <ButtonLink variant="secondary" href={linkTo('cancel')}>
          Cancel Ticket
        </ButtonLink>
        {allowed.includes('assign') && (
          <ButtonLink href={linkTo('assign')}>
            {ticket.assigneeId ? 'Reassign Agent' : 'Assign Agent'}
          </ButtonLink>
        )}
        {canDecide(ticket) && (
          <ButtonLink href={`#/approvals/${ticket.id}`}>
            Review Approval
          </ButtonLink>
        )}
      </>
    )
    if (ticket.assigneeId)
      banner = (
        <Banner tone="success">
          {ticket.assigneeName} was assigned to {ticketNumber}. The ticket
          remains Open.
        </Banner>
      )
  }

  const [backLabel, backPath] = BACK[role]
  const back = <BackLink href={`#${backPath}`} label={backLabel} />
  const closed = ticket.status === 'CLOSED' || ticket.status === 'CANCELLED'
  const send: SendMessage = async ({ content, isInternal, file }) => {
    const comment = await addComment(ticket.id, content, isInternal)
    let warning
    if (file)
      try {
        await uploadAttachment(ticket.id, file, comment.id)
      } catch (cause) {
        warning = `Your message was sent without ${file.name}. ${errorMessage(cause)}`
      }
    await refresh('tickets')
    return warning
  }
  const layout = {
    ticket,
    back,
    actions,
    banner: (
      <>
        {error && !open && <Banner tone="danger">{error}</Banner>}
        {missingFiles}
        {banner}
      </>
    ),
    onSend: closed || role === 'ADMIN' ? undefined : send,
  }

  const confirm = (type: 'cancel' | 'confirm' | 'reopen') => () =>
    submit(() => changeTicket(ticket, type))

  return (
    <>
      {isMobile ? (
        <MobileDetail {...layout} />
      ) : role === 'SUPERVISOR' || role === 'ADMIN' ? (
        <TeamDetail
          {...layout}
          eyebrow={`${backLabel} / ${ticketNumber}`}
          subtitle={`Ticket detail · ${ticket.supportTeamName}`}
        />
      ) : (
        <DesktopDetail {...layout} />
      )}

      {open === 'hold' && (
        <ReasonDialog
          title="Hold Ticket"
          description={`Pause work on ${ticketNumber}. The requester can see the reason.`}
          fieldLabel="Pending Reason"
          placeholder="Waiting for the requester to confirm their device details."
          submitLabel="Place On Hold"
          onClose={close}
          onSubmit={(reason) =>
            submit(() => changeTicket(ticket, 'hold', reason))
          }
        />
      )}
      {open === 'resolve' && (
        <ReasonDialog
          title="Resolve Ticket"
          description={`Summarize the work completed on ${ticketNumber}. The requester will be asked to confirm the resolution.`}
          fieldLabel="Resolution Summary"
          placeholder="Akses VPN berhasil dikonfigurasi dan koneksi telah diuji."
          submitLabel="Resolve Ticket"
          onClose={close}
          onSubmit={(summary) =>
            submit(() => changeTicket(ticket, 'resolve', summary))
          }
        />
      )}
      {open === 'cancel' && (
        <ConfirmDialog
          title={
            ticket.ticketType === 'SERVICE_REQUEST'
              ? `Cancel ${ticket.categoryName}`
              : 'Cancel Ticket'
          }
          description={
            canDecide(ticket)
              ? `Cancel ${ticketNumber}? Its approval will no longer be actionable.`
              : `Cancel ${ticketNumber}? This ticket can’t be worked on after it’s cancelled.`
          }
          submitLabel="Cancel Ticket"
          danger
          onClose={close}
          onConfirm={confirm('cancel')}
        />
      )}
      {open === 'confirm' && (
        <ConfirmDialog
          title="Confirm Resolution"
          description={`Confirm that the issue is fixed. ${ticketNumber} will be closed.`}
          submitLabel="Confirm Resolution"
          onClose={close}
          onConfirm={confirm('confirm')}
        />
      )}
      {open === 'reopen' && (
        <ConfirmDialog
          title="Reopen Ticket"
          description={`Reopen ${ticketNumber} if the issue still isn’t fixed. This returns it to In Progress.`}
          submitLabel="Reopen Ticket"
          onClose={close}
          onConfirm={confirm('reopen')}
        />
      )}
      {open === 'assign' && (
        <AssignDialog
          ticket={ticket}
          onClose={close}
          onAssign={(agentId) => submit(() => assignTicket(ticket, agentId))}
        />
      )}
    </>
  )
}

/** Confirm and Reopen are full pages on mobile. */
function MobilePrompt({
  ticket,
  action,
  pending,
  error,
  onCancel,
  onConfirm,
}: {
  ticket: Ticket
  action: 'confirm' | 'reopen'
  pending: boolean
  error: string
  onCancel: () => void
  onConfirm: () => void
}) {
  const confirming = action === 'confirm'
  const title = confirming ? 'Confirm Resolution' : 'Reopen Ticket'
  return (
    <>
      <BackLink href={`#/tickets/${ticket.id}`} label="Ticket detail" />
      <PageHeader title={title} subtitle={`${ticket.ticketNumber} · ${ticket.title}`} />
      <Callout
        tone="info"
        title={confirming ? 'Close this ticket?' : 'Reopen this ticket?'}
      >
        {confirming
          ? 'Confirm that the issue is fixed. This ticket will move to Closed.'
          : 'This ticket will move to In Progress and the assigned agent will be notified.'}
      </Callout>
      {error && <Banner tone="danger">{error}</Banner>}
      <Button disabled={pending} onClick={onConfirm}>
        {title}
      </Button>
      {confirming && (
        <Button variant="secondary" onClick={onCancel}>
          Cancel
        </Button>
      )}
    </>
  )
}

function AssignDialog({
  ticket,
  onClose,
  onAssign,
}: {
  ticket: Ticket
  onClose: () => void
  onAssign: (agentId: number) => Promise<void>
}) {
  const members = useTeamMembers(ticket.supportTeamId)
  const agents = (members.data ?? []).filter(
    (member) =>
      member.isActive &&
      member.memberRole === 'AGENT' &&
      member.userId !== ticket.assigneeId,
  )
  const [assignee, setAssignee] = useState('')
  const [missing, setMissing] = useState(false)
  const label = ticket.assigneeId ? 'Reassign Agent' : 'Assign Agent'

  return (
    <Dialog
      title={label}
      description={`Choose an active agent from ${ticket.supportTeamName} for ${ticket.ticketNumber}. The ticket stays Open until they start work.`}
      onClose={onClose}
      onSubmit={() => {
        if (!assignee) {
          setMissing(true)
          return
        }
        return onAssign(Number(assignee))
      }}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Back
          </Button>
          <Button type="submit" disabled={agents.length === 0}>
            {label}
          </Button>
        </>
      }
    >
      {!members.isSuccess ? (
        <LoadState query={members} />
      ) : agents.length === 0 ? (
        <Banner tone="info">
          There are no other active agents in {ticket.supportTeamName}.
        </Banner>
      ) : (
        <SelectField
          label="Agent"
          required
          placeholder="Select an agent"
          options={Object.fromEntries(
            agents.map((user) => [user.userId, user.fullName]),
          )}
          value={assignee}
          error={missing ? 'This field is required.' : undefined}
          onChange={(event) => {
            setAssignee(event.target.value)
            setMissing(false)
          }}
        />
      )}
    </Dialog>
  )
}
