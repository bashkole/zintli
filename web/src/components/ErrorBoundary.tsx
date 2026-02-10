import { Component, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { Button } from '@/components/ui/button'

type Props = { children: ReactNode }
type State = { hasError: boolean; error: Error | null }

export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false, error: null }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error }
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="rounded-lg border border-destructive/50 bg-destructive/10 p-6 max-w-lg">
          <h2 className="text-lg font-semibold text-destructive mb-2">Something went wrong</h2>
          <p className="text-sm text-muted-foreground mb-4">
            {this.state.error?.message ?? 'An error occurred loading this section.'}
          </p>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={() => this.setState({ hasError: false, error: null })}>
              Try again
            </Button>
            <Link to="/">
              <Button variant="secondary" size="sm">Back to Dashboard</Button>
            </Link>
          </div>
        </div>
      )
    }
    return this.props.children
  }
}
