import { useState, type FormEvent } from 'react'
import { useSearchParams } from 'react-router'
import { saveCategory } from '../api/admin'
import { ActiveBadge } from '../components/Badge'
import { BackLink } from '../components/BackLink'
import { Banner, Callout } from '../components/Banner'
import { Button, ButtonLink } from '../components/Button'
import { Card } from '../components/Card'
import { DataTable } from '../components/DataTable'
import { Dialog } from '../components/Dialog'
import { SelectField, SwitchField, TextField } from '../components/Field'
import { FilterBar } from '../components/FilterBar'
import { PageHeader } from '../components/PageHeader'
import { useCategories, useRefresh, useTeams } from '../hooks/queries'
import { useAction } from '../hooks/useAction'
import { useGo } from '../hooks/useGo'
import { useIsMobile } from '../lib/hooks'
import type { Category } from '../types'

interface Props {
  categories: Category[]
  /** The category being edited, "new", or undefined for the plain list. */
  editing?: Category | 'new'
}

export function CategoriesPage({ categories, editing }: Props) {
  const isMobile = useIsMobile()
  // Id of the category that was just saved.
  const saved = useSearchParams()[0].get('saved')
  const { data: teams = [] } = useTeams()
  const [search, setSearch] = useState('')
  const [team, setTeam] = useState('')
  const [approval, setApproval] = useState('')
  const [status, setStatus] = useState('')
  const savedCategory = categories.find(
    (category) => String(category.id) === saved,
  )
  const category = editing === 'new' ? undefined : editing

  if (isMobile) {
    if (editing)
      return <MobileCategoryForm key={category?.id} category={category} />
    return (
      <>
        <PageHeader
          title="Categories"
          subtitle="Manage ticket routing and approval."
        />
        {savedCategory && (
          <Callout tone="success" title="Category saved">
            Changes apply to new tickets only.
          </Callout>
        )}
        {categories.map((item) => (
          <Card key={item.id} className="flex flex-col items-start gap-2 p-4">
            <h2 className="text-[15px]/[22px] font-semibold">{item.name}</h2>
            <p className="text-[13px]/[18px] whitespace-pre-wrap text-secondary">
              {`${item.supportTeamName}  ·  ${item.isActive ? 'Active' : 'Inactive'}`}
            </p>
            <p className="text-xs/[17px] text-secondary">
              Requires approval: {item.requiresApproval ? 'Yes' : 'No'}
            </p>
            <ButtonLink variant="secondary" href={`#/categories/${item.id}`}>
              Edit {item.name}
            </ButtonLink>
          </Card>
        ))}
      </>
    )
  }

  const query = search.trim().toLowerCase()
  const visible = categories.filter(
    (item) =>
      (!team || String(item.supportTeamId) === team) &&
      (!approval || item.requiresApproval === (approval === 'yes')) &&
      (!status || item.isActive === (status === 'active')) &&
      item.name.toLowerCase().includes(query),
  )

  return (
    <>
      <PageHeader
        title="Categories"
        subtitle="Configure ticket routing and supervisor approval requirements."
        action={
          <ButtonLink href="#/categories/new">
            <span aria-hidden="true">+</span> Create Category
          </ButtonLink>
        }
      />
      {savedCategory && (
        <Banner tone="success" title="Category saved">
          {savedCategory.name}{' '}
          {savedCategory.requiresApproval ? 'requires' : 'does not require'}{' '}
          approval for new tickets. Existing approvals are unchanged.
        </Banner>
      )}
      <FilterBar
        search={search}
        placeholder="Search categories"
        onSearch={setSearch}
        onReset={() => {
          setSearch('')
          setTeam('')
          setApproval('')
          setStatus('')
        }}
      >
        <SelectField
          size="sm"
          label="Support team"
          fieldClassName="w-[168px]"
          placeholder="All teams"
          options={Object.fromEntries(
            teams.map((item) => [item.id, item.name]),
          )}
          value={team}
          onChange={(event) => setTeam(event.target.value)}
        />
        <SelectField
          size="sm"
          label="Approval required"
          fieldClassName="w-[168px]"
          placeholder="Any"
          options={{ yes: 'Yes', no: 'No' }}
          value={approval}
          onChange={(event) => setApproval(event.target.value)}
        />
        <SelectField
          size="sm"
          label="Status"
          fieldClassName="w-[142px]"
          placeholder="All statuses"
          options={{ active: 'Active', inactive: 'Inactive' }}
          value={status}
          onChange={(event) => setStatus(event.target.value)}
        />
      </FilterBar>
      <DataTable
        label="Categories"
        variant="admin"
        rows={visible}
        rowKey={(item) => item.id}
        empty="No categories match your search or filters."
        noun={visible.length === 1 ? 'category' : 'categories'}
        columns={[
          {
            header: 'Category name',
            width: 261,
            cell: (item) => (
              <span className="block truncate pr-2 font-semibold text-ink">
                {item.name}
              </span>
            ),
          },
          {
            header: 'Support team',
            width: 226,
            cell: (item) => item.supportTeamName,
          },
          {
            header: 'Approval required',
            width: 196,
            cell: (item) => (item.requiresApproval ? 'Yes' : 'No'),
          },
          {
            header: 'Status',
            width: 130,
            cell: (item) => <ActiveBadge active={item.isActive} />,
          },
          {
            header: 'Action',
            cell: (item) => (
              <ButtonLink
                variant="ghost"
                href={`#/categories/${item.id}`}
                aria-label={`Edit ${item.name}`}
              >
                Edit
              </ButtonLink>
            ),
          },
        ]}
      />
      {editing && <CategoryDialog key={category?.id} category={category} />}
    </>
  )
}

function useCategoryForm(category?: Category) {
  const { data: allTeams = [] } = useTeams()
  const { data: categories = [] } = useCategories()
  const { redirect } = useGo()
  const refresh = useRefresh()
  const [values, setValues] = useState({
    name: category?.name ?? '',
    description: category?.description ?? '',
    teamId: category ? String(category.supportTeamId) : '',
    requiresApproval: category?.requiresApproval ?? false,
    isActive: category?.isActive ?? true,
  })
  const name = values.name.trim()
  const description = values.description.trim()

  const taken = categories.some(
    (item) =>
      item.id !== category?.id &&
      item.name.toLowerCase() === name.toLowerCase(),
  )
  const changed =
    !category ||
    name !== category.name ||
    description !== (category.description ?? '') ||
    values.teamId !== String(category.supportTeamId) ||
    values.requiresApproval !== category.requiresApproval ||
    values.isActive !== category.isActive
  // An inactive team stays listed only for the category that already uses it.
  const teams = allTeams.filter(
    (team) => team.isActive || team.id === category?.supportTeamId,
  )

  return {
    values,
    set: (changes: Partial<typeof values>) =>
      setValues({ ...values, ...changes }),
    nameError: taken ? 'A category with this name already exists.' : undefined,
    valid: Boolean(name && values.teamId) && !taken && changed,
    teamOptions: Object.fromEntries(teams.map((team) => [team.id, team.name])),
    async save() {
      const { requiresApproval, isActive, teamId } = values
      const { id } = await saveCategory(category, {
        name,
        description,
        supportTeamId: Number(teamId),
        requiresApproval,
        isActive,
      })
      await refresh('categories')
      redirect('/categories', { saved: String(id) })
    },
  }
}

const APPROVAL_HELP =
  'New tickets in this category must be approved by an authorized supervisor before work begins.'

function CategoryDialog({ category }: { category?: Category }) {
  const form = useCategoryForm(category)
  const { values, set } = form
  const { redirect } = useGo()
  const close = () => redirect('/categories')

  return (
    <Dialog
      admin
      title={category ? 'Edit Category' : 'Create Category'}
      description={
        category
          ? 'Changes affect new tickets only. Existing approvals remain unchanged.'
          : 'Configure a ticket category and its support team.'
      }
      onClose={close}
      onSubmit={() => (form.valid ? form.save() : undefined)}
      footer={
        <>
          <Button variant="secondary" onClick={close}>
            Cancel
          </Button>
          <Button type="submit" disabled={!form.valid}>
            {category ? 'Save Changes' : 'Create Category'}
          </Button>
        </>
      }
    >
      <TextField
        size="sm"
        label="Category Name"
        required
        maxLength={100}
        placeholder="Enter a category name"
        value={values.name}
        error={form.nameError}
        onChange={(event) => set({ name: event.target.value })}
      />
      <TextField
        size="sm"
        label="Description"
        maxLength={255}
        placeholder="Optional description"
        value={values.description}
        onChange={(event) => set({ description: event.target.value })}
      />
      <SelectField
        size="sm"
        label="Support Team"
        required
        placeholder="Select an active team"
        options={form.teamOptions}
        value={values.teamId}
        onChange={(event) => set({ teamId: event.target.value })}
      />
      <SwitchField
        title="Requires Approval"
        description={APPROVAL_HELP}
        checked={values.requiresApproval}
        onChange={(requiresApproval) => set({ requiresApproval })}
      />
      <SwitchField
        title="Active"
        description="Available for new ticket requests."
        checked={values.isActive}
        onChange={(isActive) => set({ isActive })}
      />
    </Dialog>
  )
}

function MobileCategoryForm({ category }: { category?: Category }) {
  const form = useCategoryForm(category)
  const { values, set } = form
  const { run, pending, error } = useAction()

  function handleSubmit(event: FormEvent) {
    event.preventDefault()
    if (form.valid) void run(form.save)
  }

  return (
    <>
      <BackLink href="#/categories" label="Categories" />
      <PageHeader
        title={category ? 'Edit Category' : 'Create Category'}
        subtitle="Configure routing for new tickets."
      />
      <Card>
        <form
          noValidate
          onSubmit={handleSubmit}
          className="flex flex-col gap-3 p-4"
        >
          <TextField
            label="Category Name"
            required
            maxLength={100}
            value={values.name}
            error={form.nameError}
            onChange={(event) => set({ name: event.target.value })}
          />
          <SelectField
            label="Support Team"
            required
            placeholder="Select an active team"
            options={form.teamOptions}
            value={values.teamId}
            onChange={(event) => set({ teamId: event.target.value })}
          />
          <SelectField
            label="Requires Approval"
            options={{ on: 'On', off: 'Off' }}
            value={values.requiresApproval ? 'on' : 'off'}
            onChange={(event) =>
              set({ requiresApproval: event.target.value === 'on' })
            }
          />
          <p className="text-[13px]/[18px] text-secondary">{APPROVAL_HELP}</p>
          {error && <Banner tone="danger">{error}</Banner>}
          <Button type="submit" disabled={!form.valid || pending}>
            Save Changes
          </Button>
        </form>
      </Card>
    </>
  )
}
