import { errorMessage } from '../api/client'
import { Banner } from './Banner'
import { Button } from './Button'
import { Card } from './Card'
import type { Loadable } from './DataTable'

/** Loading and error message of a list that isn't a table. */
export function LoadState({ query }: { query: Loadable }) {
  if (query.isError)
    return (
      <Banner
        tone="danger"
        title="Couldn’t load this data"
        action={
          <Button variant="secondary" onClick={() => query.refetch()}>
            Retry
          </Button>
        }
      >
        {errorMessage(query.error)}
      </Banner>
    )
  return query.isPending ? (
    <Card className="p-4 text-[13px]/[18px] text-secondary">
      <p role="status">Loading…</p>
    </Card>
  ) : null
}
