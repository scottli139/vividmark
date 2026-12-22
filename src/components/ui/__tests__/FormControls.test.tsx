import { describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import { Checkbox } from '../Checkbox'
import { Radio } from '../Radio'
import { SegmentedControl } from '../SegmentedControl'
import { Tabs } from '../Tabs'

describe('SegmentedControl', () => {
  it('marks the selected option and reports changes', () => {
    const onChange = vi.fn()
    render(
      <SegmentedControl
        aria-label="Appearance"
        options={[
          { value: 'light', label: 'Light' },
          { value: 'dark', label: 'Dark' },
        ]}
        value="light"
        onChange={onChange}
      />
    )

    const group = screen.getByRole('group', { name: 'Appearance' })
    expect(group).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Light' })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByRole('button', { name: 'Light' })).toHaveClass('bg-active')
    fireEvent.click(screen.getByRole('button', { name: 'Dark' }))
    expect(onChange).toHaveBeenCalledWith('dark')
  })
})

describe('Tabs', () => {
  it('exposes tab semantics and switches on click', () => {
    const onChange = vi.fn()
    render(
      <Tabs
        aria-label="Sidebar views"
        options={[
          { value: 'files', label: 'Files' },
          { value: 'outline', label: 'Outline' },
        ]}
        value="outline"
        onChange={onChange}
      />
    )

    const outline = screen.getByRole('tab', { name: 'Outline' })
    expect(outline).toHaveAttribute('aria-selected', 'true')
    expect(screen.getByRole('tab', { name: 'Files' })).toHaveAttribute('aria-selected', 'false')
    fireEvent.click(screen.getByRole('tab', { name: 'Files' }))
    expect(onChange).toHaveBeenCalledWith('files')
  })
})

describe('Checkbox and Radio', () => {
  it('wraps native inputs with accessible labels', () => {
    const onToggle = vi.fn()
    const onSelect = vi.fn()
    render(
      <>
        <Checkbox label="Show Sidebar" checked={false} onChange={onToggle} />
        <Radio name="lang" label="English" checked={false} onChange={onSelect} />
      </>
    )

    const checkbox = screen.getByRole('checkbox', { name: 'Show Sidebar' })
    fireEvent.click(checkbox)
    expect(onToggle).toHaveBeenCalledOnce()

    const radio = screen.getByRole('radio', { name: 'English' })
    expect(radio).not.toBeChecked()
    fireEvent.click(radio)
    expect(onSelect).toHaveBeenCalledOnce()
  })
})
