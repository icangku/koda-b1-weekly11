import { errorMessage } from '../api/client'
import { useTicketChange } from './queries'
import { useAction } from './useAction'
import { useGo } from './useGo'

/**
 * Changes made on a ticket or approval page. The page shows `error` when no
 * dialog is open: a dialog closes if the refreshed ticket no longer allows it.
 */
export function useDetailAction(path: string) {
  const change = useTicketChange()
  const { redirect } = useGo()
  const { run, pending, error, setError } = useAction()

  function close() {
    setError('')
    redirect(path)
  }

  return {
    pending,
    error,
    close,
    run: (request: () => Promise<unknown>) => void run(() => change(request)),
    /** For dialogs: closes the dialog, or passes the error on to it. */
    async submit(request: () => Promise<unknown>) {
      setError('')
      try {
        await change(request)
      } catch (cause) {
        setError(errorMessage(cause))
        throw cause
      }
      close()
    },
  }
}
