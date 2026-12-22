import { describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import { Modal } from '../Modal'

describe('Modal', () => {
  it('closes on Escape and overlay clicks, but not card clicks', () => {
    const onClose = vi.fn()
    render(
      <Modal onClose={onClose} aria-label="Example">
        <p>Content</p>
      </Modal>
    )

    const dialog = screen.getByRole('dialog', { name: 'Example' })
    const overlay = dialog.parentElement!
    fireEvent.click(dialog)
    expect(onClose).not.toHaveBeenCalled()
    fireEvent.click(overlay)
    expect(onClose).toHaveBeenCalledOnce()
    fireEvent.keyDown(document, { key: 'Escape' })
    expect(onClose).toHaveBeenCalledTimes(2)
  })

  it('renders through a portal on document.body', () => {
    const { container } = render(
      <Modal onClose={() => {}} aria-label="Portal">
        <button type="button">Action</button>
      </Modal>
    )

    expect(container).toBeEmptyDOMElement()
    expect(screen.getByRole('dialog', { name: 'Portal' })).toHaveAttribute('aria-modal', 'true')
  })

  it('traps Tab focus inside the dialog and restores focus on unmount', () => {
    const opener = document.createElement('button')
    opener.textContent = 'Open'
    document.body.appendChild(opener)
    opener.focus()

    const { unmount } = render(
      <Modal onClose={() => {}} aria-label="Focus">
        <button type="button">First</button>
        <button type="button">Last</button>
      </Modal>
    )

    const first = screen.getByRole('button', { name: 'First' })
    const last = screen.getByRole('button', { name: 'Last' })
    expect(first).toHaveFocus()

    last.focus()
    fireEvent.keyDown(document, { key: 'Tab' })
    expect(first).toHaveFocus()

    first.focus()
    fireEvent.keyDown(document, { key: 'Tab', shiftKey: true })
    expect(last).toHaveFocus()

    unmount()
    expect(opener).toHaveFocus()
    opener.remove()
  })
})
