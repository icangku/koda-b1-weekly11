import { Eye, EyeOff, Headset } from 'lucide-react'
import { useState, type FormEvent, type ReactNode } from 'react'
import { register } from '../api/auth'
import { ApiError, errorMessage } from '../api/client'
import { useAuth } from '../auth/authContext'
import { Brand } from '../components/Brand'
import { Button, ButtonLink } from '../components/Button'
import { TextField } from '../components/Field'
import { Icon } from '../components/Icon'
import { useAction } from '../hooks/useAction'
import { useGo } from '../hooks/useGo'
import { useIsMobile } from '../lib/hooks'

export function SignInPage() {
  const isMobile = useIsMobile()
  const { signIn } = useAuth()
  const { run, pending, error, setError } = useAction()

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const username = String(form.get('username')).trim()
    const password = String(form.get('password'))
    if (!username || !password) {
      setError('Enter your username and password.')
      return
    }
    void run(
      () => signIn(username, password),
      (cause) =>
        setError(
          cause instanceof ApiError && cause.status === 401
            ? 'Unable to sign in. Check your credentials and try again.'
            : errorMessage(cause),
        ),
    )
  }

  return (
    <AuthLayout
      eyebrow="Secure sign-in"
      title="Sign in to KodaDesk"
      subtitle="Use your company credentials to access your workspace."
      onSubmit={handleSubmit}
    >
      <TextField
        label="Username"
        name="username"
        required
        autoComplete="username"
        placeholder="Enter your username"
      />
      <PasswordField
        label="Password"
        name="password"
        autoComplete="current-password"
        placeholder="Enter your password"
      />
      <FormError>{error}</FormError>
      <Button
        type="submit"
        disabled={pending}
        className="justify-start max-lg:justify-center"
      >
        {pending ? 'Signing In…' : 'Sign In'}
      </Button>
      <ButtonLink
        href="#/register"
        variant="ghost"
        className="justify-start max-lg:justify-center"
      >
        Register (Development)
      </ButtonLink>
      {isMobile && (
        <p className="text-xs/[17px] text-secondary">Internal use only</p>
      )}
    </AuthLayout>
  )
}

function FormError({ children }: { children: string }) {
  return (
    children && (
      <p
        role="alert"
        className="rounded-xl border border-line bg-danger-bg px-2.5 py-[9px] text-xs/5 text-danger"
      >
        {children}
      </p>
    )
  )
}

type Errors = Partial<Record<string, string>>

const DUPLICATES: Record<string, Errors> = {
  DUPLICATE_USERNAME: { username: 'This username is already taken.' },
  DUPLICATE_EMAIL: { email: 'This email is already registered.' },
  DUPLICATE_EMPLOYEE_NUMBER: {
    employeeNumber: 'This employee number is already registered.',
  },
}

function validate(values: Record<string, string>): Errors {
  const errors: Errors = {}
  for (const [name, value] of Object.entries(values))
    if (!value) errors[name] = 'This field is required.'
  const { email, password, confirmPassword } = values
  if (!errors.email && !/^[^\s@]+@[^\s@]+$/.test(email))
    errors.email = 'Enter a valid email address, such as name@company.com.'
  if (!errors.password && password.length < 8)
    errors.password = 'Use at least 8 characters.'
  if (!errors.confirmPassword && confirmPassword !== password)
    errors.confirmPassword = 'Passwords don’t match.'
  return errors
}

export function RegisterPage() {
  const { go } = useGo()
  const { run, pending, error, setError } = useAction()
  const [errors, setErrors] = useState<Errors>({})

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = event.currentTarget
    const data = new FormData(form)
    const text = (name: string) => String(data.get(name) ?? '').trim()
    const values = {
      fullName: text('fullName'),
      employeeNumber: text('employeeNumber'),
      username: text('username'),
      email: text('email'),
      // Spaces can be part of a password, so these are not trimmed.
      password: String(data.get('password') ?? ''),
      confirmPassword: String(data.get('confirmPassword') ?? ''),
    }
    const show = (found: Errors) => {
      setErrors(found)
      const first = Object.keys(values).find((name) => found[name])
      if (first)
        form.querySelector<HTMLInputElement>(`[name="${first}"]`)?.focus()
      return Boolean(first)
    }
    if (show(validate(values))) return
    const { fullName, employeeNumber, username, email, password } = values
    void run(
      async () => {
        await register({ fullName, employeeNumber, username, email, password })
        go('/registered')
      },
      (cause) => {
        const found =
          cause instanceof ApiError
            ? (DUPLICATES[cause.code] ?? cause.fieldErrors)
            : {}
        if (!show(found)) setError(errorMessage(cause))
      },
    )
  }

  return (
    <AuthLayout
      eyebrow="Development registration"
      title="Create an account"
      subtitle="Development registration creates a Requester account."
      onSubmit={handleSubmit}
    >
      <TextField
        label="Full name"
        name="fullName"
        required
        maxLength={120}
        autoComplete="name"
        placeholder="Enter your full name"
        error={errors.fullName}
      />
      <TextField
        label="Employee number"
        name="employeeNumber"
        required
        maxLength={30}
        placeholder="Enter your employee number"
        error={errors.employeeNumber}
      />
      <TextField
        label="Username"
        name="username"
        required
        maxLength={50}
        autoComplete="username"
        placeholder="Choose a username"
        error={errors.username}
      />
      <TextField
        label="Email"
        name="email"
        type="email"
        required
        maxLength={150}
        autoComplete="email"
        placeholder="name@company.com"
        error={errors.email}
      />
      <PasswordField
        label="Password"
        name="password"
        autoComplete="new-password"
        placeholder="Enter your password"
        error={errors.password}
      />
      <TextField
        label="Confirm password"
        name="confirmPassword"
        type="password"
        required
        maxLength={100}
        autoComplete="new-password"
        placeholder="Re-enter your password"
        error={errors.confirmPassword}
      />
      <FormError>{error}</FormError>
      <Button
        type="submit"
        disabled={pending}
        className="justify-start max-lg:justify-center"
      >
        {pending ? 'Creating Account…' : 'Create Account'}
      </Button>
      <ButtonLink
        href="#/sign-in"
        variant="ghost"
        className="justify-start max-lg:justify-center"
      >
        Back to Sign In
      </ButtonLink>
    </AuthLayout>
  )
}

interface PasswordFieldProps {
  label: string
  name: string
  autoComplete: string
  placeholder: string
  error?: string
}

function PasswordField(props: PasswordFieldProps) {
  const [visible, setVisible] = useState(false)
  return (
    <div className="flex items-start gap-2">
      <TextField
        {...props}
        type={visible ? 'text' : 'password'}
        required
        maxLength={100}
        fieldClassName="flex-1"
      />
      <Button
        variant="ghost"
        aria-pressed={visible}
        aria-label={`Show ${props.label.toLowerCase()}`}
        onClick={() => setVisible(!visible)}
        className="mt-[26px]"
      >
        <span className="max-lg:hidden">
          <Icon as={visible ? EyeOff : Eye} />
        </span>
        {visible ? 'Hide' : 'Show'}
      </Button>
    </div>
  )
}

interface LayoutProps {
  eyebrow: string
  title: string
  subtitle: string
  children: ReactNode
  onSubmit: (event: FormEvent<HTMLFormElement>) => void
}

function AuthLayout({
  eyebrow,
  title,
  subtitle,
  children,
  onSubmit,
}: LayoutProps) {
  const isMobile = useIsMobile()

  const form = (
    <form
      noValidate
      onSubmit={onSubmit}
      className="flex w-full flex-col gap-4 rounded-2xl border border-line bg-surface p-5 lg:w-[456px] lg:p-8"
    >
      <div className="flex flex-col gap-[5px]">
        {!isMobile && (
          <p className="text-[11px]/4 font-semibold text-primary uppercase">
            {eyebrow}
          </p>
        )}
        <h1 className="text-[26px]/9 font-semibold lg:text-[28px]/10">
          {title}
        </h1>
        <p className="text-sm/[19px] text-secondary">{subtitle}</p>
      </div>
      {children}
    </form>
  )

  if (isMobile) {
    return (
      <div className="min-h-screen">
        <header className="flex flex-col gap-[15px] bg-nav p-6 text-surface">
          <div className="flex items-center gap-2">
            <span className="flex h-[35px] w-6 items-center justify-center rounded-lg bg-primary">
              <Icon as={Headset} size={20} />
            </span>
            <span className="text-[17px]/[23px] font-bold">KodaDesk</span>
          </div>
          <p className="text-[11px]/[15px] font-semibold text-nav-text">
            EMPLOYEE WORKSPACE
          </p>
        </header>
        <main className="p-4">{form}</main>
      </div>
    )
  }

  return (
    <div className="flex min-h-screen">
      <aside className="flex w-[472px] shrink-0 flex-col justify-between bg-nav p-14 text-surface">
        <Brand className="text-surface" />
        <div className="flex flex-col">
          <p className="text-xs/[17px] font-semibold text-nav-text">
            INTERNAL SERVICE DESK
          </p>
          <p className="pt-4 text-[36px]/[51px] font-bold">
            Support that
            <br />
            keeps work moving.
          </p>
          <p className="max-w-[340px] pt-4 text-[15px]/[21px] text-nav-text">
            Submit requests, follow their progress, and connect with your
            support team in one place.
          </p>
          <span className="mt-4 h-[3px] w-[55px] bg-primary" />
        </div>
        <p className="text-[11px]/4 font-semibold whitespace-pre text-nav-text">
          {'KODADESK   /   EMPLOYEE WORKSPACE'}
        </p>
      </aside>
      <main className="flex flex-1 items-center justify-center p-8">{form}</main>
    </div>
  )
}
