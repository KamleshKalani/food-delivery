import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import ConfirmDialog from './ConfirmDialog'

function renderDialog(props = {}) {
  const onCancel = vi.fn()
  const onConfirm = vi.fn()
  const utils = render(
    <>
      <button type="button">Behind the dialog</button>
      <ConfirmDialog open title="Cancel this order?" confirmLabel="Yes, cancel" onCancel={onCancel} onConfirm={onConfirm} {...props}>
        The restaurant will be told.
      </ConfirmDialog>
    </>,
  )
  return { ...utils, onCancel, onConfirm }
}

describe('ConfirmDialog', () => {
  it('starts on Cancel and keeps Tab inside the dialog', async () => {
    const user = userEvent.setup()
    renderDialog()
    expect(screen.getByRole('button', { name: 'Cancel' })).toHaveFocus()
    await user.tab()
    expect(screen.getByRole('button', { name: 'Yes, cancel' })).toHaveFocus()
    await user.tab()
    expect(screen.getByRole('button', { name: 'Cancel' })).toHaveFocus()
    await user.tab({ shift: true })
    expect(screen.getByRole('button', { name: 'Yes, cancel' })).toHaveFocus()
  })

  it('closes with Escape, but not while busy', async () => {
    const user = userEvent.setup()
    const { onCancel, rerender } = renderDialog()
    await user.keyboard('{Escape}')
    expect(onCancel).toHaveBeenCalledTimes(1)

    rerender(
      <ConfirmDialog open busy title="Cancel this order?" onCancel={onCancel} onConfirm={vi.fn()}>Busy</ConfirmDialog>,
    )
    await user.keyboard('{Escape}')
    expect(onCancel).toHaveBeenCalledTimes(1)
    expect(screen.getByRole('alertdialog')).toHaveFocus() // focus is not lost to the page behind
  })

  it('does not move focus back to Cancel when the parent re-renders', async () => {
    const user = userEvent.setup()
    const { onConfirm, rerender } = renderDialog()
    await user.tab()
    rerender(
      <>
        <button type="button">Behind the dialog</button>
        <ConfirmDialog open title="Cancel this order?" confirmLabel="Yes, cancel" onCancel={() => {}} onConfirm={onConfirm}>
          The restaurant will be told.
        </ConfirmDialog>
      </>,
    )
    expect(screen.getByRole('button', { name: 'Yes, cancel' })).toHaveFocus()
  })
})
