import { useEffect, useRef } from 'react'

/**
 * Small modal used instead of window.confirm. Escape or the backdrop cancels (not while busy);
 * focus starts on Cancel, stays inside the dialog and returns to the trigger when it closes.
 */
export default function ConfirmDialog({ open, title, children, confirmLabel = 'Confirm', cancelLabel = 'Cancel', onConfirm, onCancel, busy = false }) {
  const dialogRef = useRef(null)
  const cancelRef = useRef(null)
  // Latest props in refs, so the open/close effect does not re-run (and move focus) on every render
  const onCancelRef = useRef(onCancel)
  const busyRef = useRef(busy)
  useEffect(() => {
    onCancelRef.current = onCancel
    busyRef.current = busy
  })

  useEffect(() => {
    if (!open) return undefined
    const previous = document.activeElement
    cancelRef.current?.focus()
    const onKey = (e) => {
      if (e.key === 'Escape') {
        if (!busyRef.current) onCancelRef.current()
        return
      }
      if (e.key !== 'Tab' || !dialogRef.current) return
      const focusable = [...dialogRef.current.querySelectorAll('button:not([disabled])')]
      if (focusable.length === 0) {
        e.preventDefault()
        dialogRef.current.focus()
        return
      }
      const first = focusable[0]
      const last = focusable[focusable.length - 1]
      const inside = dialogRef.current.contains(document.activeElement)
      if (e.shiftKey && (document.activeElement === first || !inside)) {
        e.preventDefault()
        last.focus()
      } else if (!e.shiftKey && (document.activeElement === last || !inside)) {
        e.preventDefault()
        first.focus()
      }
    }
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('keydown', onKey)
      previous?.focus?.()
    }
  }, [open])

  // While busy both buttons are disabled; keep focus on the dialog instead of losing it to the page behind
  useEffect(() => {
    if (open && busy) dialogRef.current?.focus()
  }, [open, busy])

  if (!open) return null
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-4 backdrop-blur-sm sm:items-center"
      onMouseDown={(e) => { if (e.target === e.currentTarget && !busy) onCancel() }}>
      <div ref={dialogRef} tabIndex={-1} role="alertdialog" aria-modal="true" aria-labelledby="confirm-title" aria-describedby="confirm-body"
        aria-busy={busy} className="w-full max-w-sm rounded-3xl bg-surface p-6 shadow-lift focus:outline-none">
        <h2 id="confirm-title" className="text-lg font-extrabold text-stone-900">{title}</h2>
        <div id="confirm-body" className="mt-2 text-sm text-stone-600">{children}</div>
        <div className="mt-6 flex justify-end gap-2">
          <button ref={cancelRef} type="button" className="btn-secondary" onClick={onCancel} disabled={busy}>{cancelLabel}</button>
          <button type="button" className="btn-primary" onClick={onConfirm} disabled={busy}>{busy ? 'Please wait…' : confirmLabel}</button>
        </div>
      </div>
    </div>
  )
}
