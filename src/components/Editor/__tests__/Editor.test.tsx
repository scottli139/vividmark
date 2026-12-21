import { act, render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { resetTauriMocks, setupDefaultTauriMocks } from '../../../test/mocks/tauri'
import { useEditorStore } from '../../../stores/editorStore'
import { Editor } from '../Editor'

vi.mock('../CodeMirrorEditor', () => ({
  CodeMirrorEditor: () => <div data-testid="source-editor" />,
}))

vi.mock('../WysiwygEditor', () => ({
  WysiwygEditor: () => <div data-testid="wysiwyg-editor" />,
}))

vi.mock('../../../lib/markdown/parser', () => ({
  parseMarkdownAsync: vi.fn(async () => '<h1>Preview heading</h1>'),
  renderPlantUmlPlaceholders: vi.fn(async () => {}),
  renderMermaidPlaceholders: vi.fn(async () => {}),
}))

describe('Editor view modes', () => {
  beforeEach(() => {
    resetTauriMocks()
    setupDefaultTauriMocks()
    useEditorStore.setState({ content: '# Preview heading', viewMode: 'wysiwyg', isDirty: false })
  })

  it('keeps both editor instances mounted while switching the visible panes', async () => {
    render(<Editor />)
    const source = screen.getByTestId('source-editor')
    const wysiwyg = screen.getByTestId('wysiwyg-editor')
    expect(source.parentElement).toHaveClass('hidden')
    expect(wysiwyg.parentElement).not.toHaveClass('hidden')
    expect(screen.queryByRole('heading', { name: 'Preview heading' })).not.toBeInTheDocument()

    act(() => useEditorStore.getState().setViewMode('source'))
    expect(source.parentElement).not.toHaveClass('hidden')
    expect(wysiwyg.parentElement).toHaveClass('hidden')
    expect(screen.queryByRole('heading', { name: 'Preview heading' })).not.toBeInTheDocument()

    act(() => useEditorStore.getState().setViewMode('split'))
    expect(screen.getByTestId('source-editor')).toBe(source)
    expect(source.parentElement).not.toHaveClass('hidden')
    expect(await screen.findByRole('heading', { name: 'Preview heading' })).toBeInTheDocument()

    act(() => useEditorStore.getState().setViewMode('preview'))
    expect(screen.getByTestId('source-editor')).toBe(source)
    expect(screen.getByTestId('wysiwyg-editor')).toBe(wysiwyg)
    expect(source.parentElement).toHaveClass('hidden')
    expect(wysiwyg.parentElement).toHaveClass('hidden')
    expect(screen.getByRole('heading', { name: 'Preview heading' })).toBeInTheDocument()

    act(() => useEditorStore.getState().setViewMode('wysiwyg'))
    expect(screen.getByTestId('wysiwyg-editor')).toBe(wysiwyg)
    expect(wysiwyg.parentElement).not.toHaveClass('hidden')
    expect(screen.queryByRole('heading', { name: 'Preview heading' })).not.toBeInTheDocument()
    expect(useEditorStore.getState().isDirty).toBe(false)
  })
  it('preserves unsaved text and its dirty flag across view changes', () => {
    render(<Editor />)
    const edited = '# Unsaved editing draft'
    act(() => useEditorStore.getState().setContent(edited))
    expect(useEditorStore.getState()).toMatchObject({ content: edited, isDirty: true })

    for (const mode of ['source', 'split', 'preview', 'wysiwyg'] as const) {
      act(() => useEditorStore.getState().setViewMode(mode))
      expect(useEditorStore.getState()).toMatchObject({
        content: edited,
        isDirty: true,
        viewMode: mode,
      })
    }
  })
})
