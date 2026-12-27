import { X } from 'lucide-react'
import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
} from 'react'
import { useAction } from '../hooks/useAction'
import { Button } from './Button'
import { TextAreaField } from './Field'
import { Icon } from './Icon'

interface DialogProps {
  title: string
  description: string
  /** Administration dialogs are wider and separate their footer with a line. */
  admin?: boolean
  footer: ReactNode
  children?: ReactNode
  /** A returned promise keeps the dialog busy; its error is shown. */
  onSubmit: () => unknown
  onClose: () => void
}

/** Modal form that is open for as long as it is mounted. */
export function Dialog({
  title,
  description,
  admin = false,
  footer,
  children,
  onSubmit,
  onClose,
}: DialogProps) {
  const dialog = useRef<HTMLDialogElement>(null)
  const { run, pending, error } = useAction()

  useEffect(() => {
    const element = dialog.current
    element?.showModal()
    // showModal focuses the close button; prefer the first field to fill in.
    element
      ?.querySelector<HTMLElement>(
        'input:not([type=checkbox]), textarea, select',
      )
      ?.focus()
    return () => element?.close()
  }, [])

  function handleSubmit(event: FormEvent) {
    event.preventDefault()
    void run(onSubmit)
  }

  const close = (
    <button
      type="button"
      aria-label="Close"
      onClick={onClose}
      className="rounded-lg px-3 py-3.5 text-primary hover:bg-primary-soft"
    >
      <Icon as={X} />
    </button>
  )

  return (
    <dialog
      ref={dialog}
      aria-labelledby="dialog-title"
      aria-describedby="dialog-description"
      onCancel={(event) => {
        event.preventDefault()
        onClose()
      }}
      className={`m-auto max-w-[calc(100vw-2rem)] rounded-[14px] border border-line bg-surface p-6 text-ink backdrop:bg-nav/50 ${admin ? 'w-[520px]' : 'w-[500px]'}`}
    >
      <form noValidate onSubmit={handleSubmit} className="flex flex-col gap-3.5">
        {admin ? (
          <div className="flex items-center gap-2">
            <div className="flex flex-1 flex-col gap-[5px]">
              <h2 id="dialog-title" className="text-xl/7 font-semibold">
                {title}
              </h2>
              <p
                id="dialog-description"
                className="text-[13px]/[18px] text-secondary"
              >
                {description}
              </p>
            </div>
            {close}
          </div>
        ) : (
          <>
            <div className="flex items-center gap-2">
              <h2
                id="dialog-title"
                className="flex-1 text-[22px]/8 font-semibold"
              >
                {title}
              </h2>
              {close}
            </div>
            <p id="dialog-description" className="text-sm/5 text-muted">
              {description}
            </p>
          </>
        )}
        {children}
        {error && (
          <p
            role="alert"
            className="rounded-lg bg-danger-bg p-3 text-[13px]/5 text-danger"
          >
            {error}
          </p>
        )}
        <div
          aria-busy={pending}
          className={`flex flex-wrap items-center justify-end gap-2 ${pending ? 'pointer-events-none opacity-60' : ''} ${admin ? 'mt-0.5 border-t border-line pt-4' : ''}`}
        >
          {footer}
        </div>
      </form>
    </dialog>
  )
}

interface ReasonDialogProps {
  title: string
  description: string
  fieldLabel: string
  placeholder: string
  submitLabel: string
  danger?: boolean
  onSubmit: (reason: string) => unknown
  onClose: () => void
}

/** Dialog that asks for one required piece of text. */
export function ReasonDialog(props: ReasonDialogProps) {
  const [reason, setReason] = useState('')
  const [missing, setMissing] = useState(false)

  return (
    <Dialog
      title={props.title}
      description={props.description}
      onClose={props.onClose}
      onSubmit={() =>
        reason.trim() ? props.onSubmit(reason.trim()) : setMissing(true)
      }
      footer={
        <>
          <Button variant="secondary" onClick={props.onClose}>
            Back
          </Button>
          <Button
            type="submit"
            variant={props.danger ? 'danger' : 'primary'}
            disabled={missing}
          >
            {props.submitLabel}
          </Button>
        </>
      }
    >
      <TextAreaField
        label={props.fieldLabel}
        required
        placeholder={props.placeholder}
        value={reason}
        error={missing ? 'This field is required.' : undefined}
        onChange={(event) => {
          setReason(event.target.value)
          setMissing(false)
        }}
      />
    </Dialog>
  )
}

interface ConfirmDialogProps {
  title: string
  description: string
  submitLabel: string
  cancelLabel?: string
  danger?: boolean
  admin?: boolean
  children?: ReactNode
  onConfirm: () => unknown
  onClose: () => void
}

export function ConfirmDialog({
  submitLabel,
  cancelLabel = 'Back',
  danger,
  onConfirm,
  ...props
}: ConfirmDialogProps) {
  return (
    <Dialog
      {...props}
      onSubmit={onConfirm}
      footer={
        <>
          <Button variant="secondary" onClick={props.onClose}>
            {cancelLabel}
          </Button>
          <Button type="submit" variant={danger ? 'danger' : 'primary'}>
            {submitLabel}
          </Button>
        </>
      }
    />
  )
}
