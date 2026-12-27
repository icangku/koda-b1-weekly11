import { FileText, Upload, X } from 'lucide-react'
import { useRef, useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router'
import { ApiError, errorMessage } from '../api/client'
import { createTicket, uploadAttachment } from '../api/tickets'
import { AttachmentRow } from '../components/AttachmentRow'
import { BackLink } from '../components/BackLink'
import { Banner, Callout } from '../components/Banner'
import { Button, ButtonLink } from '../components/Button'
import { Card } from '../components/Card'
import { SelectField, TextAreaField, TextField } from '../components/Field'
import { Icon } from '../components/Icon'
import { LoadState } from '../components/LoadState'
import { PageHeader } from '../components/PageHeader'
import { useCategories, useRefresh } from '../hooks/queries'
import { useAction } from '../hooks/useAction'
import { ACCEPTED_FILES, fileError } from '../lib/files'
import { useIsMobile } from '../lib/hooks'
import { PRIORITY_LABEL, TYPE_LABEL } from '../lib/labels'
import type { Ticket, TicketPriority, TicketType } from '../types'

// Length limits match the backend's CreateTicketRequest.
function validate(values: Record<string, string>) {
  const errors: Record<string, string> = {}
  for (const [name, value] of Object.entries(values))
    if (!value) errors[name] = 'This field is required.'
  if (values.title && values.title.length < 5)
    errors.title = 'Use at least 5 characters.'
  if (values.description && values.description.length < 10)
    errors.description = 'Use at least 10 characters.'
  return errors
}

export function CreateTicketPage() {
  const isMobile = useIsMobile()
  const navigate = useNavigate()
  const refresh = useRefresh()
  const { run, pending, error, setError } = useAction()
  const categoryList = useCategories()
  const [values, setValues] = useState({
    title: '',
    ticketType: '',
    categoryId: '',
    priority: '',
    description: '',
  })
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [files, setFiles] = useState<File[]>([])
  const [fileErrors, setFileErrors] = useState<string[]>([])
  const [dragging, setDragging] = useState(false)
  const form = useRef<HTMLFormElement>(null)
  const fileInput = useRef<HTMLInputElement>(null)

  const categories = categoryList.data?.filter((item) => item.isActive) ?? []
  const category = categories.find(
    (item) => String(item.id) === values.categoryId,
  )
  const team = category?.supportTeamName ?? ''

  const field = (name: keyof typeof values) => ({
    name,
    required: true,
    value: values[name],
    error: errors[name],
    onChange: (event: { target: { value: string } }) => {
      setValues({ ...values, [name]: event.target.value })
      setErrors({ ...errors, [name]: '' })
    },
  })

  function addFiles(list: FileList | null) {
    const added = [...(list ?? [])]
    setFileErrors(added.map(fileError).filter(Boolean))
    setFiles([...files, ...added.filter((file) => !fileError(file))])
  }

  /** Marks the wrong fields and moves to the first one. */
  function show(found: Record<string, string>) {
    setErrors(found)
    const first = Object.keys(values).find((name) => found[name])
    if (first)
      form.current?.querySelector<HTMLElement>(`[name="${first}"]`)?.focus()
    return Boolean(first)
  }

  async function create(input: typeof values) {
    const ticket = await createTicket({
      title: input.title,
      description: input.description,
      ticketType: input.ticketType as TicketType,
      priority: input.priority as TicketPriority,
      categoryId: Number(input.categoryId),
    })
    // The ticket exists from here on, so a failed upload must not undo that:
    // the ticket page tells which files are missing.
    const uploads = await Promise.allSettled(
      files.map((file) => uploadAttachment(ticket.id, file)),
    )
    const failedFiles = uploads.flatMap((upload, index) =>
      upload.status === 'rejected'
        ? [`${files[index].name}: ${errorMessage(upload.reason)}`]
        : [],
    )
    void refresh('tickets')
    void navigate(`/tickets/${ticket.id}/created`, { state: { failedFiles } })
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault()
    const trimmed = {
      ...values,
      title: values.title.trim(),
      description: values.description.trim(),
    }
    if (show(validate(trimmed))) return
    void run(
      () => create(trimmed),
      (cause) => {
        if (!(cause instanceof ApiError) || !show(cause.fieldErrors))
          setError(errorMessage(cause))
      },
    )
  }

  const title = (
    <TextField
      label="Title / Subject"
      maxLength={150}
      placeholder="Briefly describe the request"
      {...field('title')}
    />
  )
  const type = (
    <SelectField
      label="Ticket Type"
      placeholder="Select a type"
      options={TYPE_LABEL}
      {...field('ticketType')}
    />
  )
  const categoryField = (
    <SelectField
      label="Category"
      placeholder={
        categoryList.isPending ? 'Loading categories…' : 'Select a category'
      }
      options={Object.fromEntries(categories.map((c) => [c.id, c.name]))}
      {...field('categoryId')}
    />
  )
  const priority = (
    <SelectField
      label="Priority"
      placeholder="Select a priority"
      options={PRIORITY_LABEL}
      {...field('priority')}
    />
  )
  const supportTeam = (
    <TextField
      label="Support Team"
      disabled
      value={team}
      placeholder="Set by the category"
    />
  )
  const approvalNotice = category?.requiresApproval && (
    <Banner tone="info">
      This request requires supervisor approval before work can begin.
    </Banner>
  )
  const problem = categoryList.isError ? (
    <LoadState query={categoryList} />
  ) : (
    error && <Banner tone="danger">{error}</Banner>
  )
  const submit = (
    <Button type="submit" disabled={pending}>
      {pending ? 'Submitting…' : 'Submit Ticket'}
    </Button>
  )
  const input = (
    <input
      ref={fileInput}
      type="file"
      multiple
      hidden
      accept={ACCEPTED_FILES}
      onChange={(event) => {
        addFiles(event.target.files)
        event.target.value = ''
      }}
    />
  )
  const browse = (
    <Button variant="secondary" onClick={() => fileInput.current?.click()}>
      Browse Files
    </Button>
  )
  const fileList = (
    <>
      {fileErrors.map((message) => (
        <p key={message} role="alert" className="text-xs/[17px] text-danger">
          {message}
        </p>
      ))}
      {files.map((file, index) => (
        <AttachmentRow
          key={index}
          name={file.name}
          size={file.size}
          action={
            <button
              type="button"
              aria-label={`Remove ${file.name}`}
              disabled={pending}
              onClick={() => setFiles(files.filter((item) => item !== file))}
              className="p-0.5 text-primary"
            >
              <Icon as={X} />
            </button>
          }
        />
      ))}
    </>
  )

  if (isMobile) {
    return (
      <>
        <BackLink href="#/tickets" label="My Tickets" />
        <PageHeader
          title="Create Ticket"
          subtitle="Tell us what you need help with."
        />
        <form
          ref={form}
          noValidate
          onSubmit={handleSubmit}
          className="flex flex-col gap-4"
        >
          <Card className="flex flex-col gap-3 p-4">
            <h2 className="text-[17px]/6 font-semibold">Request details</h2>
            {title}
            {type}
            {categoryField}
            {priority}
            {supportTeam}
          </Card>
          {approvalNotice}
          <Card className="flex flex-col gap-2.5 p-4">
            <TextAreaField
              label="Description"
              maxLength={2000}
              placeholder="Explain what you need and why"
              className="min-h-[82px]"
              {...field('description')}
            />
            <div className="flex flex-col items-start gap-2 rounded-xl border border-line bg-canvas p-[13px]">
              <h2 className="flex items-center gap-2.5 text-[13px]/[18px] font-semibold">
                <Icon as={FileText} className="text-muted" />
                Optional attachments
              </h2>
              <p className="text-xs/[17px] text-secondary">
                JPG, JPEG, PNG or PDF · Max 5 MB / file
              </p>
              {browse}
            </div>
            {fileList}
          </Card>
          {input}
          {problem}
          {submit}
        </form>
      </>
    )
  }

  return (
    <>
      <PageHeader
        title="Create Ticket"
        subtitle="Tell us what you need so we can route your request to the right team."
      />
      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,704fr)_minmax(0,400fr)]">
        <Card>
          <form
            ref={form}
            noValidate
            onSubmit={handleSubmit}
            className="flex flex-col gap-4 p-[22px]"
          >
            <h2 className="text-lg/[26px] font-semibold">Request details</h2>
            {title}
            <div className="grid grid-cols-2 gap-x-3 gap-y-4">
              {type}
              {categoryField}
              {priority}
              {supportTeam}
            </div>
            {approvalNotice}
            <TextAreaField
              label="Description"
              maxLength={2000}
              placeholder="Explain what you need and why"
              {...field('description')}
            />
            {problem}
            <div className="flex justify-end gap-2">
              <ButtonLink variant="secondary" href="#/tickets">
                Cancel
              </ButtonLink>
              {submit}
            </div>
          </form>
        </Card>
        <Card className="flex flex-col gap-4 p-5">
          <h2 className="text-lg/[26px] font-semibold">Attachments</h2>
          <p className="text-[13px]/[19px] text-muted">
            Optional · JPG, JPEG, PNG or PDF. Maximum 5 MB per file.
          </p>
          <div
            onDragOver={(event) => {
              event.preventDefault()
              setDragging(true)
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={(event) => {
              event.preventDefault()
              setDragging(false)
              addFiles(event.dataTransfer.files)
            }}
            className={`flex flex-col items-center gap-2.5 rounded-lg border p-4 ${dragging ? 'border-primary bg-primary-soft' : 'border-line bg-subtle'}`}
          >
            <Icon as={Upload} size={24} className="text-primary" />
            <p className="text-[13px]/[19px] font-medium">
              Drag and drop files here
            </p>
            {browse}
          </div>
          {input}
          {fileList}
          <hr className="border-line" />
          <h3 className="text-sm/5 font-semibold">What happens next?</h3>
          <p className="text-[13px]/[19px] text-muted">
            {category?.requiresApproval
              ? `${team} receives the request. Work starts only after supervisor approval and assignment.`
              : `${team || 'The support team'} receives the ticket. You’ll see updates in My Tickets and Notifications.`}
          </p>
        </Card>
      </div>
    </>
  )
}

/** Mobile confirmation; desktop goes straight to the new ticket. */
export function TicketCreatedPage({ ticket }: { ticket: Ticket }) {
  return (
    <>
      <PageHeader
        title="Ticket Created"
        subtitle={`Your request was sent to ${ticket.supportTeamName}.`}
      />
      <Callout tone="success" title={`Ticket ${ticket.ticketNumber} created`}>
        {ticket.approval
          ? 'Your ticket is Open and awaiting supervisor approval.'
          : 'Your ticket is Open and does not require approval.'}
      </Callout>
      <ButtonLink href="#/tickets">View My Tickets</ButtonLink>
      <ButtonLink variant="secondary" href={`#/tickets/${ticket.id}`}>
        Open {ticket.ticketNumber}
      </ButtonLink>
    </>
  )
}
