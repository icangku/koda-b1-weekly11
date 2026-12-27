import { ArrowDown, Clock3, FileText } from 'lucide-react'
import type { ReactNode } from 'react'
import { useUser } from '../auth/authContext'
import {
  formatDate,
  formatDateTime,
  formatFileSize,
  formatShortDate,
  formatTime,
} from '../lib/format'
import { actionLabel, PRIORITY_LABEL, TYPE_LABEL } from '../lib/labels'
import { approvalStatus, UNASSIGNED } from '../lib/tickets'
import type { Attachment, Message, Ticket, TicketDetails } from '../types'
import { AttachmentRow } from './AttachmentRow'
import { Avatar } from './Avatar'
import { ApprovalBadge, PriorityBadge, StatusBadge } from './Badge'
import { Banner, Callout } from './Banner'
import { Card } from './Card'
import { FileDownload } from './FileDownload'
import { Icon } from './Icon'
import { PageHeader } from './PageHeader'
import { ReplyComposer, type SendMessage } from './ReplyComposer'

interface LayoutProps {
  ticket: TicketDetails
  back: ReactNode
  actions: ReactNode
  banner: ReactNode
  /** Left out when the conversation is read-only. */
  onSend?: SendMessage
}

/** Requesters never see internal notes. */
function useMessages(ticket: TicketDetails) {
  const { role } = useUser()
  return ticket.messages.filter(
    (message) => role !== 'REQUESTER' || !message.isInternal,
  )
}

function FileLink({ file }: { file: Attachment }) {
  return (
    <FileDownload
      file={file}
      className="self-start text-left font-medium wrap-anywhere text-primary hover:underline"
    >
      {file.originalFilename} · {formatFileSize(file.fileSize)}
    </FileDownload>
  )
}

/** Requester and Agent layout. */
export function DesktopDetail({
  ticket,
  back,
  actions,
  banner,
  onSend,
}: LayoutProps) {
  const messages = useMessages(ticket)
  const { approval } = ticket
  const information = [
    ['Requester', ticket.requesterName],
    ['Category', ticket.categoryName],
    ['Ticket Type', TYPE_LABEL[ticket.ticketType]],
    ['Support Team', ticket.supportTeamName],
    ['Assigned Agent', ticket.assigneeName ?? UNASSIGNED],
    ['Created', formatDateTime(ticket.createdAt)],
    ['Last Updated', formatDateTime(ticket.updatedAt)],
  ]

  let approvalText = 'No approval required.'
  if (approval?.status === 'PENDING')
    approvalText = `Requested by ${ticket.requesterName} · ${formatDateTime(approval.requestedAt)}`
  else if (approval?.decidedAt)
    approvalText =
      approval.status === 'REJECTED'
        ? `${approval.decidedByName} · ${formatDateTime(approval.decidedAt)} · ${approval.rejectionReason}`
        : `Decided by ${approval.decidedByName} · ${formatDateTime(approval.decidedAt)}`

  return (
    <>
      <div className="flex items-center gap-2.5">
        <div className="flex min-w-0 flex-1 flex-col items-start gap-[7px]">
          {back}
          <h1 className="text-[28px]/9 font-semibold wrap-anywhere whitespace-pre-wrap">
            {`${ticket.ticketNumber}  /  ${ticket.title}`}
          </h1>
          <div className="flex items-center gap-2 text-xs/[17px] font-medium text-muted">
            <span>Ticket Status</span>
            <StatusBadge value={ticket.status} />
            <span>Approval Status</span>
            <ApprovalBadge value={approvalStatus(ticket)} />
            <PriorityBadge value={ticket.priority} />
          </div>
        </div>
        {actions}
      </div>
      {banner}
      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,716fr)_minmax(0,388fr)]">
        <div className="flex flex-col gap-4">
          <Card className="flex flex-col gap-2.5 p-[18px]">
            <h2 className="text-lg/[26px] font-semibold">Description</h2>
            <p className="text-sm/5 wrap-anywhere whitespace-pre-line">
              {ticket.description}
            </p>
            {ticket.attachments.map((file) => (
              <AttachmentRow
                key={file.id}
                name={file.originalFilename}
                size={file.fileSize}
                action={
                  <FileDownload file={file} className="p-0.5 text-primary">
                    <Icon as={ArrowDown} />
                  </FileDownload>
                }
              />
            ))}
          </Card>

          <Card className="flex flex-col gap-2.5 p-[18px]">
            <h2 className="text-lg/[26px] font-semibold">Conversation</h2>
            {messages.length === 0 && (
              <p className="text-[13px]/[19px] text-muted">
                No public replies yet.
              </p>
            )}
            {messages.map((message) => (
              <DesktopMessage key={message.id} message={message} />
            ))}
            {onSend && <ReplyComposer onSend={onSend} />}
          </Card>

          <Card className="flex flex-col gap-[7px] p-[18px]">
            <h2 className="text-base/[23px] font-semibold">Activity</h2>
            <ol className="flex flex-col gap-[7px] text-[13px]/[19px]">
              {ticket.history.map(({ id, action, actorName, createdAt }) => (
                <li key={id} className="flex gap-2">
                  <span className="flex-1 text-muted">
                    {actionLabel(action)} · {actorName}
                  </span>
                  <time dateTime={createdAt} className="font-medium">
                    {formatShortDate(createdAt)}, {formatTime(createdAt)} WIB
                  </time>
                </li>
              ))}
            </ol>
          </Card>
        </div>

        <div className="flex flex-col gap-4">
          <Card className="flex flex-col gap-[9px] p-[18px]">
            <h2 className="text-lg/[26px] font-semibold">Ticket information</h2>
            <dl className="flex flex-col gap-[9px] text-[13px]/[19px]">
              {information.map(([label, value]) => (
                <div key={label} className="flex gap-2">
                  <dt className="flex-1 text-muted">{label}</dt>
                  <dd className="font-medium">{value}</dd>
                </div>
              ))}
            </dl>
          </Card>

          <Card className="flex flex-col items-start gap-2 p-[18px]">
            <h2 className="text-[17px]/[25px] font-semibold">Approval</h2>
            <ApprovalBadge value={approvalStatus(ticket)} />
            <p className="text-[13px]/[19px] wrap-anywhere text-muted">
              {approvalText}
            </p>
          </Card>

          {ticket.pendingReason && (
            <NoteCard title="Pending reason" text={ticket.pendingReason} />
          )}
          {ticket.resolutionSummary && (
            <NoteCard
              title="Resolution summary"
              text={ticket.resolutionSummary}
            />
          )}
        </div>
      </div>
    </>
  )
}

function NoteCard({ title, text }: { title: string; text: string }) {
  return (
    <Card className="flex flex-col gap-[7px] p-[18px]">
      <h2 className="text-base/[23px] font-semibold">{title}</h2>
      <p className="text-[13px]/[19px] wrap-anywhere text-muted">{text}</p>
    </Card>
  )
}

function DesktopMessage({ message }: { message: Message }) {
  const attachments = message.attachments.map((file) => (
    <FileLink key={file.id} file={file} />
  ))

  if (message.isInternal) {
    return (
      <article className="flex flex-col gap-1.5 rounded-lg bg-warning-bg p-3 text-[13px]/[19px] text-warning">
        <h3 className="font-semibold">
          Internal note — visible to authorized staff
        </h3>
        <p className="wrap-anywhere whitespace-pre-line">
          {message.authorName} · {message.content}
        </p>
        {attachments}
      </article>
    )
  }

  return (
    <article className="flex flex-col gap-[7px] rounded-lg bg-subtle p-[11px] text-[13px]/[19px]">
      <div className="flex items-center gap-2">
        <Avatar name={message.authorName} />
        <h3 className="font-semibold">
          {message.authorName} · {message.authorRole}
        </h3>
        <time
          dateTime={message.createdAt}
          className="text-xs/[17px] text-muted"
        >
          {formatDateTime(message.createdAt)}
        </time>
      </div>
      <p className="wrap-anywhere whitespace-pre-line">{message.content}</p>
      {attachments}
    </article>
  )
}

const shortDateTime = (iso: string) =>
  `${formatShortDate(iso)}, ${formatTime(iso)} WIB`

const sentenceCase = (action: string) =>
  action === 'Created'
    ? 'Ticket created'
    : action.charAt(0) + action.slice(1).toLowerCase()

/** Supervisor layout, used for team tickets and approval requests. */
export function TeamDetail({
  ticket,
  eyebrow,
  subtitle,
  descriptionTitle = 'Description',
  actions,
  banner,
  onSend,
}: Omit<LayoutProps, 'back'> & {
  eyebrow: string
  subtitle: string
  descriptionTitle?: string
}) {
  const { approval } = ticket
  const information = [
    ['Requester', ticket.requesterName],
    ['Category', ticket.categoryName],
    ['Ticket type', TYPE_LABEL[ticket.ticketType]],
    ['Support team', ticket.supportTeamName],
    ['Assignee', ticket.assigneeName ?? UNASSIGNED],
    ['Created at', shortDateTime(ticket.createdAt)],
    ['Last updated', shortDateTime(ticket.updatedAt)],
  ]
  let decision: string[][] = []
  if (approval?.status === 'PENDING')
    decision = [
      ['Requested by', ticket.requesterName],
      ['Requested at', shortDateTime(approval.requestedAt)],
    ]
  else if (approval?.decidedAt)
    decision = [
      ['Decided by', approval.decidedByName ?? '—'],
      ['Decided at', shortDateTime(approval.decidedAt)],
    ]
  const notes = [
    ['Rejection Reason', approval?.rejectionReason],
    ['Pending Reason', ticket.pendingReason],
    ['Resolution Summary', ticket.resolutionSummary],
  ].filter(([, text]) => text)
  const card = 'flex flex-col gap-3 p-6'

  return (
    <>
      <PageHeader
        eyebrow={eyebrow}
        title={ticket.title}
        subtitle={subtitle}
        action={actions}
      />
      <div className="flex items-center gap-[30px] text-xs/[17px] font-semibold text-gray *:flex *:items-center *:gap-[9px]">
        <span>
          Ticket status <StatusBadge value={ticket.status} />
        </span>
        <span>
          Approval status <ApprovalBadge value={approvalStatus(ticket)} />
        </span>
        <span>
          Priority <PriorityBadge value={ticket.priority} />
        </span>
      </div>
      {banner}
      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
        <div className="flex flex-col gap-4">
          <Card className={card}>
            <h2 className="text-lg/[26px] font-semibold">{descriptionTitle}</h2>
            <p className="text-sm/5 wrap-anywhere whitespace-pre-line">
              {ticket.description}
            </p>
            {ticket.attachments.map((file) => (
              <div
                key={file.id}
                className="flex items-center gap-2.5 rounded-lg border border-line bg-subtle px-2.5 py-3.5 text-[13px]/[19px] font-medium"
              >
                <Icon as={FileText} className="text-primary" />
                <span className="min-w-0 flex-1 truncate whitespace-pre text-gray">
                  {`${file.originalFilename}  ·  ${formatFileSize(file.fileSize)}`}
                </span>
                <FileDownload
                  file={file}
                  className="font-semibold text-primary hover:underline"
                >
                  Download
                </FileDownload>
              </div>
            ))}
          </Card>

          {ticket.status === 'CANCELLED' && (
            <div className="flex flex-col gap-1 rounded-lg bg-danger-bg p-[15px] text-danger">
              <p className="text-sm/5 font-semibold">Ticket cancelled</p>
              <p className="text-[13px]/[19px]">
                No further workflow actions are available.
              </p>
            </div>
          )}

          {(onSend || ticket.messages.length > 0) && (
            <Card className={card}>
              <h2 className="text-lg/[26px] font-semibold">Conversation</h2>
              {ticket.messages.map((message) => (
                <TeamMessage key={message.id} message={message} />
              ))}
              {onSend && <ReplyComposer onSend={onSend} />}
            </Card>
          )}

          <Card className="flex flex-col p-6">
            <h2 className="text-lg/[26px] font-semibold">Activity</h2>
            <p className="pb-3 text-[13px]/[19px] text-secondary">
              Ticket and approval events visible to your team.
            </p>
            <ol className="flex flex-col">
              {ticket.history.toReversed().map((entry) => (
                <li
                  key={entry.id}
                  className="flex items-center gap-2.5 border-t border-line py-3 text-[13px]/[19px] font-medium last:pb-0"
                >
                  <span className="flex size-[26px] items-center justify-center rounded-md bg-primary-soft text-primary">
                    <Icon as={Clock3} />
                  </span>
                  <span className="flex-1">
                    {sentenceCase(actionLabel(entry.action))} · {entry.actorName}
                  </span>
                  <time
                    dateTime={entry.createdAt}
                    className="text-xs/[17px] font-normal text-secondary"
                  >
                    {shortDateTime(entry.createdAt)}
                  </time>
                </li>
              ))}
            </ol>
          </Card>
        </div>

        <div className="flex flex-col gap-4">
          <Card className={card}>
            <h2 className="text-lg/[26px] font-semibold">Ticket Information</h2>
            <Details items={information} />
          </Card>
          <Card className={card}>
            <h2 className="text-lg/[26px] font-semibold">Approval</h2>
            <div>
              <ApprovalBadge value={approvalStatus(ticket)} />
            </div>
            {decision.length > 0 ? (
              <Details items={decision} />
            ) : (
              <p className="border-t border-line pt-3 text-[13px]/[19px] text-gray">
                No approval required.
              </p>
            )}
            {notes.map(([title, text]) => (
              <div key={title} className="flex flex-col gap-2.5">
                <h3 className="text-[13px]/[19px] font-semibold">{title}</h3>
                <p className="text-[13px]/[18px] wrap-anywhere text-gray">
                  {text}
                </p>
              </div>
            ))}
          </Card>
        </div>
      </div>
    </>
  )
}

function Details({ items }: { items: string[][] }) {
  return (
    <dl className="flex flex-col gap-3 border-t border-line pt-[13px] text-[13px]/[19px]">
      {items.map(([label, value]) => (
        <div key={label} className="flex gap-2">
          <dt className="flex-1 text-secondary">{label}</dt>
          <dd className="font-medium">{value}</dd>
        </div>
      ))}
    </dl>
  )
}

function TeamMessage({ message }: { message: Message }) {
  return (
    <article className="flex flex-col gap-3 text-sm/5">
      {message.isInternal ? (
        <Banner tone="warning">
          Internal note — visible to authorized staff
        </Banner>
      ) : (
        <h3 className="text-xs/[17px] font-semibold whitespace-pre-wrap text-secondary">
          {`${message.authorName}  ·  ${message.authorRole}  ·  ${formatDateTime(message.createdAt)}`}
        </h3>
      )}
      <p
        className={`wrap-anywhere whitespace-pre-line ${message.isInternal ? 'text-[13px]/[19px] text-gray' : ''}`}
      >
        {message.content}
      </p>
      {message.attachments.map((file) => (
        <FileLink key={file.id} file={file} />
      ))}
    </article>
  )
}

/** First card of every mobile ticket and approval page. */
export function MobileSummary({ ticket }: { ticket: Ticket }) {
  return (
    <Card className="flex flex-col gap-2 p-4">
      <div className="flex justify-between text-xs/[17px]">
        <span className="font-semibold text-primary">
          {ticket.ticketNumber}
        </span>
        <span className="text-secondary">{ticket.categoryName}</span>
      </div>
      <h2 className="text-base/[22px] font-semibold wrap-anywhere">
        {ticket.title}
      </h2>
      <div className="flex flex-wrap gap-x-5 gap-y-2 text-[11px]/[13px] font-medium text-secondary">
        <div className="flex flex-col items-start gap-1">
          <span>Ticket Status</span>
          <StatusBadge value={ticket.status} />
        </div>
        <div className="flex flex-col items-start gap-1">
          <span>Approval Status</span>
          <ApprovalBadge value={approvalStatus(ticket)} />
        </div>
      </div>
      <p className="text-xs/[17px] whitespace-pre-wrap text-secondary">
        {`${PRIORITY_LABEL[ticket.priority]} priority  ·  ${ticket.assigneeName ?? UNASSIGNED}`}
      </p>
    </Card>
  )
}

export function MobileDetail({
  ticket,
  back,
  actions,
  banner,
  onSend,
}: LayoutProps) {
  const { role } = useUser()
  const messages = useMessages(ticket)
  const actionBar = actions && (
    <div
      className={`flex gap-2 ${role === 'REQUESTER' ? 'flex-col gap-4' : 'flex-wrap *:flex-1'}`}
    >
      {actions}
    </div>
  )

  return (
    <>
      {back}
      <PageHeader
        title={`${ticket.ticketNumber} · Ticket Detail`}
        subtitle="Ticket information and conversation."
      />
      <MobileSummary ticket={ticket} />

      {role !== 'REQUESTER' && banner}
      {role !== 'REQUESTER' && actionBar}

      <Card className="flex flex-col gap-[7px] p-4 text-[13px]/[18px] text-secondary">
        <h2 className="text-base/[22px] font-semibold text-ink">
          Ticket information
        </h2>
        <p className="whitespace-pre-wrap">
          {`Requester: ${ticket.requesterName}  ·  Team: ${ticket.supportTeamName}`}
        </p>
        <p className="whitespace-pre-wrap">
          {`Assignee: ${ticket.assigneeName ?? UNASSIGNED}  ·  ${formatDate(ticket.updatedAt)}, WIB`}
        </p>
      </Card>

      {ticket.pendingReason && (
        <Callout tone="warning" title="Pending reason">
          {ticket.pendingReason}
        </Callout>
      )}
      {ticket.resolutionSummary && (
        <Callout tone="success" title="Resolution summary">
          {ticket.resolutionSummary}
        </Callout>
      )}
      {role === 'REQUESTER' && ticket.status === 'RESOLVED' && actionBar}

      <Card className="flex flex-col gap-2 p-4 text-[13px]/[18px]">
        <h2 className="text-[15px]/[21px] font-semibold">Description</h2>
        <p className="wrap-anywhere whitespace-pre-line text-secondary">
          {ticket.description}
        </p>
        {ticket.attachments.map((file) => (
          <FileDownload
            key={file.id}
            file={file}
            className="flex min-h-5 items-center gap-2.5 pl-0.5 text-left font-medium wrap-anywhere whitespace-pre-wrap text-primary"
          >
            <Icon as={FileText} />
            {`${file.originalFilename}  ·  ${formatFileSize(file.fileSize)}`}
          </FileDownload>
        ))}
      </Card>

      {ticket.approval?.rejectionReason && (
        <Callout tone="danger" title="Rejection reason">
          {ticket.approval.rejectionReason}
        </Callout>
      )}
      {role === 'REQUESTER' && banner}

      {(messages.length > 0 || onSend) && (
        <Card className="flex flex-col gap-2 p-4 text-[13px]/[18px]">
          <h2 className="text-[15px]/[21px] font-semibold">Conversation</h2>
          {messages.length === 0 && (
            <p className="text-secondary">No public replies yet.</p>
          )}
          {messages.map((message) =>
            message.isInternal ? (
              <Callout
                key={message.id}
                tone="warning"
                title="Internal note — visible to authorized staff"
              >
                {message.content}
              </Callout>
            ) : (
              <article key={message.id} className="flex flex-col gap-2">
                <h3 className="whitespace-pre-wrap text-secondary">
                  {`${message.authorName}  ·  ${message.authorRole}  ·  ${formatDate(message.createdAt)}`}
                </h3>
                <p className="wrap-anywhere whitespace-pre-line">
                  {message.content}
                </p>
                {message.attachments.map((file) => (
                  <FileLink key={file.id} file={file} />
                ))}
              </article>
            ),
          )}
          {onSend && <ReplyComposer onSend={onSend} />}
        </Card>
      )}
      {role === 'REQUESTER' && ticket.status === 'OPEN' && actionBar}
    </>
  )
}
