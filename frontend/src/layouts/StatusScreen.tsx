import { useIsMobile } from '../lib/hooks'
import { StatusPage, type StatusPageProps } from '../pages/StatusPage'
import { AppShell } from './AppShell'

/** Status page of a signed-in account: full page, but inside the frame on mobile. */
export function StatusScreen(props: StatusPageProps) {
  return useIsMobile() ? (
    <AppShell crumbs={[]}>
      <StatusPage {...props} />
    </AppShell>
  ) : (
    <StatusPage {...props} />
  )
}
