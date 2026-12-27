import { Component, useEffect, useState } from 'react'

export function ErrorState({ message, onRetry }) {
  return (
    <div role="alert" className="px-4 py-3 m-4 rounded-lg bg-danger/10 border border-danger/25 text-red-400 text-sm flex items-center justify-between gap-4">
      <span>{message}</span>
      {onRetry && <button onClick={onRetry} className="btn-ghost px-3 py-1.5 text-xs shrink-0">Try again</button>}
    </div>
  )
}

// Shows messages sent with showError()
export function Toaster() {
  const [message, setMessage] = useState('')

  useEffect(() => {
    let timer
    const show = (e) => {
      setMessage(e.detail)
      clearTimeout(timer)
      timer = setTimeout(() => setMessage(''), 6000)
    }
    window.addEventListener('app-error', show)
    return () => { window.removeEventListener('app-error', show); clearTimeout(timer) }
  }, [])

  if (!message) return null
  return (
    <div role="alert" onClick={() => setMessage('')}
      className="fixed bottom-4 left-1/2 -translate-x-1/2 z-[100] max-w-[90vw] px-4 py-3 rounded-lg bg-card border border-danger/40 text-sm text-red-400 cursor-pointer">
      {message}
    </div>
  )
}

// Stops one crashing screen from leaving a blank page
export class ErrorBoundary extends Component {
  state = { failed: false }
  static getDerivedStateFromError() { return { failed: true } }
  render() {
    if (!this.state.failed) return this.props.children
    return <ErrorState message="This screen crashed." onRetry={() => window.location.reload()} />
  }
}
