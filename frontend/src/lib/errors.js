// Turns any request failure into a sentence the user can act on
export function errorMessage(err, fallback = 'Something went wrong. Please try again.') {
  if (err?.response?.data?.error) return err.response.data.error
  if (err?.code === 'ECONNABORTED') return 'The server took too long to answer. Please try again.'
  if (err?.request && !err.response) return "Can't reach the server. Check your connection."
  return fallback
}

export function showError(err, fallback) {
  window.dispatchEvent(new CustomEvent('app-error', { detail: errorMessage(err, fallback) }))
}
