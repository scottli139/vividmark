import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, render, waitFor } from '@testing-library/react'
import { createRef } from 'react'
import { editorViewCtx, serializerCtx, type Editor } from '@milkdown/kit/core'
import { getMarkdown } from '@milkdown/kit/utils'
import {
  mockInvoke,
  mockListen,
  mockOnCloseRequested,
  mockSaveResult,
  resetTauriMocks,
} from '../../../test/mocks/tauri'
import { useDialogStore } from '../../../stores/dialogStore'
import { useEditorStore } from '../../../stores/editorStore'
import { openFileByPath, saveFile } from '../../../lib/fileOps'
import { initFileWatcher } from '../../../lib/fileWatcher'
import { initWindowManager } from '../../../lib/windowManager'
import { WysiwygEditor } from '../WysiwygEditor'

const current = { path: '/notes.md', name: 'notes.md', content: 'draft\n' }
const other = { path: '/other.md', name: 'other.md', content: 'other\n' }

async function setup(content = current.content) {
  useEditorStore.setState({
    content,
    filePath: current.path,
    fileName: current.name,
    viewMode: 'wysiwyg',
    isDirty: false,
  })
  const editorRef = createRef<Editor | null>()
  render(<WysiwygEditor editorRef={editorRef} />)
  await waitFor(() => expect(editorRef.current).not.toBeNull())
  const editor = editorRef.current!
  const edit = () =>
    act(() => {
      editor.action((ctx) => {
        const view = ctx.get(editorViewCtx)
        view.dispatch(view.state.tr.insertText('!', 6))
      })
    })
  return { edit, editor }
}

describe('file operations during the Milkdown debounce', () => {
  beforeEach(() => {
    vi.stubGlobal('__TAURI_INTERNALS__', {})
    resetTauriMocks()
    mockInvoke.mockResolvedValue(undefined)
  })

  afterEach(() => {
    vi.unstubAllGlobals()
    useDialogStore.getState().answer(false)
  })

  it('keeps a keystroke between requesting and receiving another document', async () => {
    const { edit } = await setup()
    mockInvoke.mockResolvedValueOnce(other)
    const read = openFileByPath(other.path)
    edit()
    await act(async () => {
      await expect(read).resolves.toBe(false)
    })
    expect(useEditorStore.getState()).toMatchObject({
      content: 'draft!\n',
      filePath: current.path,
      isDirty: true,
    })
  })

  it('preserves unedited source formatting without reserializing the document', async () => {
    const raw = '-    item\n\n'
    const { editor } = await setup(raw)
    expect(editor.action(getMarkdown())).not.toBe(raw)
    const serialize = editor.action((ctx) => {
      const spy = vi.fn(ctx.get(serializerCtx))
      ctx.set(serializerCtx, spy)
      return spy
    })
    mockInvoke.mockResolvedValueOnce(mockSaveResult)
    await act(async () => {
      await expect(saveFile()).resolves.toBe(true)
    })
    expect(mockInvoke).toHaveBeenCalledWith('save_file', { path: current.path, content: raw })
    expect(useEditorStore.getState()).toMatchObject({ content: raw, isDirty: false })
    expect(serialize).not.toHaveBeenCalled()
  })

  it('saves the latest text but keeps edits made while the write was pending', async () => {
    const { edit } = await setup()
    mockInvoke.mockResolvedValueOnce(mockSaveResult)
    edit()
    await act(async () => {
      const writing = saveFile()
      edit()
      await writing
    })
    expect(mockInvoke).toHaveBeenCalledWith('save_file', {
      path: current.path,
      content: 'draft!\n',
    })
    expect(useEditorStore.getState()).toMatchObject({ content: 'draft!!\n', isDirty: true })
  })

  it('keeps a quick undo to the pre-save text after an immediate save', async () => {
    const { edit, editor } = await setup()
    mockInvoke.mockResolvedValueOnce(mockSaveResult)
    edit()
    await act(async () => {
      await saveFile()
    })
    expect(useEditorStore.getState()).toMatchObject({ content: 'draft!\n', isDirty: false })
    act(() => {
      window.dispatchEvent(new Event('editor-undo'))
    })
    expect(editor.action(getMarkdown())).toBe(current.content)
    await waitFor(() => {
      expect(useEditorStore.getState()).toMatchObject({ content: current.content, isDirty: true })
    })
  })

  it('asks before an external change can replace pending input', async () => {
    const { edit } = await setup()
    const cleanup = await initFileWatcher()
    try {
      const onWatch = mockListen.mock.calls.find(([name]) => name === 'file-watch-event')![1]
      mockInvoke.mockResolvedValueOnce({ ...current, content: 'external\n' })
      edit()
      await act(async () => {
        onWatch({ payload: { kind: 'changed', path: current.path } })
      })
      expect(useDialogStore.getState().current?.kind).toBe('confirm')
      expect(useEditorStore.getState().content).toBe('draft!\n')
    } finally {
      cleanup()
    }
  })

  it('asks before closing and honors cancellation', async () => {
    const { edit } = await setup()
    const cleanup = await initWindowManager()
    try {
      const close = mockOnCloseRequested.mock.calls[0][0]
      const preventDefault = vi.fn()
      edit()
      await act(async () => {
        const closing = close({ preventDefault })
        useDialogStore.getState().answer(false)
        await closing
      })
      expect(preventDefault).toHaveBeenCalledOnce()
      expect(useEditorStore.getState().content).toBe('draft!\n')
    } finally {
      cleanup()
    }
  })
})
