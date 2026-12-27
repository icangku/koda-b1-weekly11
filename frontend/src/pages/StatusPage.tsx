import { Brand } from '../components/Brand'
import { Button, ButtonLink } from '../components/Button'
import { useIsMobile } from '../lib/hooks'

const STATUS = {
  registered: {
    eyebrow: 'Account created',
    title: 'Registration Complete',
    text: 'Your Requester account is ready. Sign in to continue.',
    action: 'Back to Sign In',
  },
  expired: {
    eyebrow: '401',
    title: 'Session Expired',
    text: 'Sign in again to continue working in KodaDesk.',
    action: 'Back to Sign In',
  },
  forbidden: {
    eyebrow: '403',
    title: 'Access Denied',
    text: 'You don’t have permission to view this resource.',
    action: 'Back to Dashboard',
  },
  notFound: {
    eyebrow: '404',
    title: 'Not Found',
    text: 'This resource was not found or is no longer available.',
    action: 'Back to Dashboard',
  },
  offline: {
    eyebrow: 'Network error',
    title: 'Couldn’t Load Workspace',
    text: 'Check your connection and try again.',
    action: 'Retry',
  },
}

export interface StatusPageProps {
  status: keyof typeof STATUS
  /** Where the button leads. */
  href?: string
  /** Runs instead of following a link. */
  onAction?: () => void
}

/** Full-page message; on mobile it sits inside the app frame. */
export function StatusPage({
  status,
  href = '#/',
  onAction,
}: StatusPageProps) {
  const isMobile = useIsMobile()
  const { eyebrow, title, text, action } = STATUS[status]
  const button = onAction ? (
    <Button onClick={onAction}>{action}</Button>
  ) : (
    <ButtonLink href={href}>{action}</ButtonLink>
  )

  if (isMobile) {
    return (
      <div className="flex flex-col items-start gap-3.5">
        <h1 className="text-[26px]/9 font-semibold">{title}</h1>
        <p className="text-sm/[19px] text-secondary">{text}</p>
        {button}
      </div>
    )
  }

  return (
    <main className="flex min-h-screen items-center justify-center p-8">
      <div className="flex w-[480px] flex-col items-start gap-3.5 rounded-xl border border-line bg-surface p-[42px]">
        <Brand />
        <p className="text-[13px]/[19px] font-semibold text-primary uppercase">
          {eyebrow}
        </p>
        <h1 className="text-[28px]/10 font-semibold">{title}</h1>
        <p className="text-sm/5 text-secondary">{text}</p>
        {button}
      </div>
    </main>
  )
}
