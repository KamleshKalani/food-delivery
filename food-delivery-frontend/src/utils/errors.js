/** Reads the backend's ApiError JSON ({ message, fieldErrors }) into something a form can show. */
export function getErrorMessage(error, fallback = 'Something went wrong. Please try again.') {
  const unreachable = 'Cannot reach the server. Is the backend running?'
  if (!error?.response) return unreachable
  const message = error.response.data?.message
  if (message) return message
  // A proxy (Vite in dev, nginx in Docker) answers 502/503/504 when the backend is down.
  if ([502, 503, 504].includes(error.response.status)) return unreachable
  return fallback
}

export function getFieldErrors(error) {
  return error?.response?.data?.fieldErrors || {}
}
