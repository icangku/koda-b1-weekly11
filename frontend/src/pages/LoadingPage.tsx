import { Card } from '../components/Card'
import { PageHeader } from '../components/PageHeader'

export function LoadingPage() {
  return (
    <>
      <PageHeader
        title="Loading Workspace"
        subtitle="Retrieving your latest data…"
      />
      <Card
        aria-busy="true"
        aria-label="Loading"
        className="flex flex-col gap-3 p-6 *:rounded-lg *:bg-line motion-safe:*:animate-pulse"
      >
        <div className="h-[18px]" />
        {[1, 2, 3, 4, 5].map((row) => (
          <div key={row} className="h-11" />
        ))}
      </Card>
    </>
  )
}
