export default function ErrorMessage({ message, onRetry }) {
  if (!message) return null
  return (
    <div className="flex items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800" role="alert">
      <span>{message}</span>
      {onRetry && <button type="button" onClick={onRetry} className="btn-secondary btn-sm">Retry</button>}
    </div>
  )
}
