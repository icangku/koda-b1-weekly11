import { useNavigate } from 'react-router'
import { pathTo, type Params } from '../lib/router'

export function useGo() {
  const navigate = useNavigate()
  return {
    go: (path: string, params?: Params) => void navigate(pathTo(path, params)),
    /** Adds no history entry, e.g. for filters and dialogs. */
    redirect: (path: string, params?: Params) =>
      void navigate(pathTo(path, params), { replace: true }),
  }
}
