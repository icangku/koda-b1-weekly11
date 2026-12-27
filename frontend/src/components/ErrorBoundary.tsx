import { Component, type ReactNode } from 'react'
import { Button } from './Button'

/** Last resort for unexpected errors, instead of a blank page. */
export class ErrorBoundary extends Component<
  { children: ReactNode },
  { failed: boolean }
> {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  render() {
    if (!this.state.failed) return this.props.children
    return (
      <main
        role="alert"
        className="flex min-h-screen flex-col items-center justify-center gap-3.5 p-8 text-center"
      >
        <h1 className="text-[26px]/9 font-semibold">Something went wrong</h1>
        <p className="text-sm/5 text-secondary">
          Reload the page to continue working.
        </p>
        <Button onClick={() => window.location.reload()}>Reload Page</Button>
      </main>
    )
  }
}
