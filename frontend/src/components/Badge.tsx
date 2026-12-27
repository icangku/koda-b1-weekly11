import type {
  ApprovalStatus,
  Role,
  TicketPriority,
  TicketStatus,
} from '../types'
import {
  APPROVAL_LABEL,
  PRIORITY_LABEL,
  ROLE_LABEL,
  STATUS_LABEL,
} from '../lib/labels'

const TONES = {
  blue: 'bg-open-bg text-open',
  indigo: 'bg-progress-bg text-progress',
  green: 'bg-green-bg text-green',
  amber: 'bg-warning-bg text-warning',
  red: 'bg-danger-bg text-danger',
  gray: 'bg-line text-gray',
  light: 'bg-field text-gray',
}

type Tone = keyof typeof TONES

const STATUS_TONE: Record<TicketStatus, Tone> = {
  OPEN: 'blue',
  IN_PROGRESS: 'indigo',
  PENDING: 'amber',
  RESOLVED: 'green',
  CLOSED: 'gray',
  CANCELLED: 'red',
}

const APPROVAL_TONE: Record<ApprovalStatus | 'NOT_REQUIRED', Tone> = {
  PENDING: 'amber',
  APPROVED: 'green',
  REJECTED: 'red',
  NOT_REQUIRED: 'light',
}

const PRIORITY_TONE: Record<TicketPriority, Tone> = {
  LOW: 'light',
  MEDIUM: 'blue',
  HIGH: 'amber',
  CRITICAL: 'red',
}

function Badge({ tone, label }: { tone: Tone; label: string }) {
  return (
    <span
      className={`inline-flex shrink-0 items-center gap-[5px] rounded-[20px] px-2 py-1 align-middle whitespace-nowrap ${TONES[tone]}`}
    >
      <span aria-hidden="true" className="text-[8px]/[11px] font-bold">
        ●
      </span>
      <span className="text-xs/[17px] font-medium">{label}</span>
    </span>
  )
}

export const StatusBadge = ({ value }: { value: TicketStatus }) => (
  <Badge tone={STATUS_TONE[value]} label={STATUS_LABEL[value]} />
)

export const ApprovalBadge = ({
  value,
}: {
  value: ApprovalStatus | 'NOT_REQUIRED'
}) => (
  <Badge tone={APPROVAL_TONE[value]} label={APPROVAL_LABEL[value]} />
)

export const PriorityBadge = ({ value }: { value: TicketPriority }) => (
  <Badge tone={PRIORITY_TONE[value]} label={PRIORITY_LABEL[value]} />
)

export const RoleBadge = ({ value }: { value: Role }) => (
  <Badge tone="indigo" label={ROLE_LABEL[value]} />
)

export const ActiveBadge = ({ active }: { active: boolean }) => (
  <Badge
    tone={active ? 'green' : 'light'}
    label={active ? 'Active' : 'Inactive'}
  />
)
