import { X } from 'lucide-react'
import { useRef, useState, type FormEvent } from 'react'
import { useUser } from '../auth/authContext'
import { useAction } from '../hooks/useAction'
import { ACCEPTED_FILES, fileError } from '../lib/files'
import { formatFileSize } from '../lib/format'
import { Button } from './Button'
import { Icon } from './Icon'

export interface NewMessage {
  content: string
  isInternal: boolean
  file: File | null
}

/** Resolves with a warning when the message was sent without its file. */
export type SendMessage = (message: NewMessage) => Promise<string | undefined>

export function ReplyComposer({ onSend }: { onSend: SendMessage }) {
  const { role } = useUser()
  const supervisor = role === 'SUPERVISOR'
  const [isInternal, setIsInternal] = useState(false)
  const [content, setContent] = useState('')
  const [file, setFile] = useState<File | null>(null)
  const { run, pending, error, setError } = useAction()
  const fileInput = useRef<HTMLInputElement>(null)

  function handleSubmit(event: FormEvent) {
    event.preventDefault()
    if (!content.trim()) {
      setError('Write a message first.')
      return
    }
    void run(async () => {
      const warning = await onSend({ content: content.trim(), isInternal, file })
      setContent('')
      setFile(null)
      if (warning) setError(warning)
    })
  }

  const chooseFile = () => fileInput.current?.click()

  return (
    <form
      noValidate
      onSubmit={handleSubmit}
      className={`flex flex-col ${supervisor ? 'gap-3' : 'gap-2.5'}`}
    >
      {role === 'REQUESTER' ? (
        // Requesters can only write public replies, so there is nothing to pick.
        <p className="px-4 py-3 text-sm/5 font-semibold text-primary">
          Public Reply
        </p>
      ) : (
        <div role="group" aria-label="Message type" className="flex gap-2">
          {[false, true].map((internal) => {
            const label = internal ? 'Internal Note' : 'Public Reply'
            const selected = internal === isInternal
            return supervisor ? (
              <button
                key={label}
                type="button"
                aria-pressed={selected}
                onClick={() => setIsInternal(internal)}
                className={`rounded-md px-[9px] py-[5px] text-[11px]/4 font-semibold ${selected ? 'bg-primary-soft text-primary' : 'bg-subtle text-gray'}`}
              >
                {label}
              </button>
            ) : (
              <Button
                key={label}
                variant={selected ? 'ghost' : 'secondary'}
                aria-pressed={selected}
                onClick={() => setIsInternal(internal)}
              >
                {label}
              </Button>
            )
          })}
        </div>
      )}
      <textarea
        rows={1}
        required
        aria-label={isInternal ? 'Internal note' : 'Public reply'}
        aria-invalid={Boolean(error)}
        placeholder={
          isInternal ? 'Write an internal note…' : 'Write a public reply…'
        }
        value={content}
        readOnly={pending}
        onChange={(event) => {
          setContent(event.target.value)
          setError('')
        }}
        className={`field-sizing-content w-full resize-none rounded-lg border border-line text-[13px]/[19px] placeholder:text-muted focus-visible:outline-offset-0 ${supervisor ? 'min-h-[66px] bg-subtle p-3' : 'p-2.5'}`}
      />
      {error && (
        <p role="alert" className="text-xs/[17px] text-danger">
          {error}
        </p>
      )}
      <input
        ref={fileInput}
        type="file"
        hidden
        accept={ACCEPTED_FILES}
        onChange={(event) => {
          const chosen = event.target.files?.[0]
          event.target.value = ''
          if (!chosen) return
          const problem = fileError(chosen)
          setError(problem)
          if (!problem) setFile(chosen)
        }}
      />
      <div className="flex flex-wrap items-center justify-end gap-2">
        {supervisor && (
          <button
            type="button"
            onClick={chooseFile}
            className="text-[13px]/[19px] font-semibold text-primary hover:underline"
          >
            ＋ Attach file
          </button>
        )}
        <span className="mr-auto flex min-w-0 items-center gap-2 text-[13px]/[19px] text-muted">
          {file && (
            <>
              <span className="truncate">
                {file.name} · {formatFileSize(file.size)}
              </span>
              <button
                type="button"
                aria-label={`Remove ${file.name}`}
                onClick={() => setFile(null)}
                className="p-1 text-primary"
              >
                <Icon as={X} />
              </button>
            </>
          )}
        </span>
        {!supervisor && (
          <Button variant="secondary" onClick={chooseFile}>
            Attach File
          </Button>
        )}
        <Button type="submit" disabled={pending}>
          {pending ? 'Sending…' : isInternal ? 'Add Internal Note' : 'Send Reply'}
        </Button>
      </div>
    </form>
  )
}
