import type { ReactNode } from 'react'
import { downloadAttachment } from '../api/tickets'
import { useAction } from '../hooks/useAction'
import type { Attachment } from '../types'

interface Props {
  file: Attachment
  className: string
  children: ReactNode
}

/** Downloads an attachment; a plain link can't send the access token. */
export function FileDownload({ file, className, children }: Props) {
  const { run, pending, error } = useAction()
  return (
    <>
      <button
        type="button"
        aria-label={`Download ${file.originalFilename}`}
        aria-busy={pending}
        onClick={() => run(() => downloadAttachment(file))}
        className={`${className} aria-busy:opacity-60`}
      >
        {children}
      </button>
      {error && (
        <span role="alert" className="text-xs/[17px] text-danger">
          {error}
        </span>
      )}
    </>
  )
}
