import { Component } from 'react'
import type { ReactNode } from 'react'

type S = { error: Error | null }

export class ErrorBoundary extends Component<{ children: ReactNode }, S> {
    state: S = { error: null }

    static getDerivedStateFromError(error: Error): S {
        return { error }
    }

    render() {
        if (this.state.error) {
            return (
                <div style={{ padding: 24 }}>
                    <h3>Có lỗi xảy ra</h3>
                    <pre style={{ whiteSpace: 'pre-wrap', opacity: 0.8 }}>{this.state.error.message}</pre>
                    <button onClick={() => this.setState({ error: null })}>Thử lại</button>
                </div>
            )
        }
        return this.props.children
    }
}