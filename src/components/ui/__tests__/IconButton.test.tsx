import { describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import { IconButton } from '../IconButton'

describe('IconButton', () => {
  it('requires an accessible label and defaults to a non-submit button', () => {
    const onClick = vi.fn()
    render(
      <IconButton aria-label="Clear" onClick={onClick}>
        ×
      </IconButton>
    )

    const button = screen.getByRole('button', { name: 'Clear' })
    expect(button).toHaveAttribute('type', 'button')
    expect(button).toHaveClass('hover:bg-hover', 'h-control-sm', 'w-control-sm')
    fireEvent.click(button)
    expect(onClick).toHaveBeenCalledOnce()
  })

  it('supports active, size, and variant states', () => {
    render(
      <>
        <IconButton aria-label="Toggle" size="xs" active>
          i
        </IconButton>
        <IconButton aria-label="Close window" variant="danger" size="md" disabled>
          ×
        </IconButton>
      </>
    )

    expect(screen.getByRole('button', { name: 'Toggle' })).toHaveClass(
      'text-accent',
      'h-control-xs'
    )
    const close = screen.getByRole('button', { name: 'Close window' })
    expect(close).toBeDisabled()
    expect(close).toHaveClass('hover:bg-danger', 'hover:text-on-accent', 'h-control-md')
  })
})
