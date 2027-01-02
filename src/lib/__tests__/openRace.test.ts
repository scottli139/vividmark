import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  mockInvoke,
  mockOpenDialog,
  mockSaveDialog,
  resetTauriMocks,
  setupDefaultTauriMocks,
} from '../../test/mocks/tauri'
import { useEditorStore } from '../../stores/editorStore'
import { newFile, openFile, openFileByPath, openFileSmart, saveFileAs } from '../fileOps'
import * as watcher from '../fileWatcher'

const a = { path: '/a.md', name: 'a.md', content: 'A0' }
const b = { path: '/b.md', name: 'b.md', content: 'B0' }

function startRead(file: typeof a) {
  let finish!: () => void
  mockInvoke.mockReturnValueOnce(
    new Promise((resolve) => {
      finish = () => resolve(file)
    })
  )
  return { result: openFileByPath(file.path), finish }
}

describe('opening files in the same window', () => {
  beforeEach(() => {
    resetTauriMocks()
    setupDefaultTauriMocks()
    newFile()
    useEditorStore.getState().clearRecentFiles()
    vi.spyOn(watcher, 'markFileContentKnown')
    vi.spyOn(console, 'debug').mockImplementation(() => {})
    vi.spyOn(console, 'info').mockImplementation(() => {})
    vi.spyOn(console, 'error').mockImplementation(() => {})
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('keeps edits to B when the earlier read of A finishes last', async () => {
    const first = startRead(a)
    mockInvoke.mockResolvedValueOnce(b)
    await expect(openFileByPath(b.path)).resolves.toBe(true)
    useEditorStore.getState().setContent('B1')

    first.finish()
    const opened = await first.result
    expect(useEditorStore.getState()).toMatchObject({
      filePath: b.path,
      fileName: b.name,
      content: 'B1',
      isDirty: true,
      recentFiles: [expect.objectContaining({ path: b.path })],
    })
    expect(watcher.markFileContentKnown).toHaveBeenCalledExactlyOnceWith(b.content)
    expect(opened).toBe(false)
  })

  it('does not briefly install A while B is still loading', async () => {
    const before = useEditorStore.getState()
    const first = startRead(a)
    const second = startRead(b)
    first.finish()
    await expect(first.result).resolves.toBe(false)
    expect(useEditorStore.getState()).toBe(before)
    expect(watcher.markFileContentKnown).not.toHaveBeenCalled()

    second.finish()
    await expect(second.result).resolves.toBe(true)
    expect(useEditorStore.getState()).toMatchObject({ filePath: b.path, isDirty: false })
  })

  it('keeps the original document if B fails, then allows retry', async () => {
    const before = useEditorStore.getState()
    const first = startRead(a)
    mockInvoke.mockRejectedValueOnce(new Error('missing'))
    await expect(openFileByPath(b.path)).resolves.toBe(false)
    first.finish()
    await expect(first.result).resolves.toBe(false)
    expect(useEditorStore.getState()).toBe(before)

    mockInvoke.mockResolvedValueOnce(b)
    await expect(openFileByPath(b.path)).resolves.toBe(true)
  })

  it('protects further edits even when the document was already dirty', async () => {
    useEditorStore.getState().setContent('draft')
    const read = startRead(a)
    useEditorStore.getState().setContent('draft + more')
    read.finish()
    await expect(read.result).resolves.toBe(false)
    expect(useEditorStore.getState()).toMatchObject({ content: 'draft + more', isDirty: true })
  })

  it('keeps a new untitled document even when it looks identical', async () => {
    const read = startRead(a)
    newFile()
    read.finish()
    await expect(read.result).resolves.toBe(false)
    expect(useEditorStore.getState()).toMatchObject({ content: '', filePath: null, isDirty: false })
  })

  it('keeps a completed Save As while a read is pending', async () => {
    const read = startRead(a)
    mockSaveDialog.mockResolvedValueOnce('/copy.md')
    await expect(saveFileAs()).resolves.toBe(true)
    read.finish()
    await expect(read.result).resolves.toBe(false)
    expect(useEditorStore.getState().filePath).toBe('/copy.md')
  })

  it('ignores a late picker result after another path was requested', async () => {
    mockOpenDialog.mockResolvedValueOnce(a.path)
    const picking = openFile()
    const read = startRead(b)
    await picking
    expect(mockInvoke).toHaveBeenCalledExactlyOnceWith('read_file', { path: b.path })
    read.finish()
    await expect(read.result).resolves.toBe(true)
  })

  it('allows consecutive opens, cursor movement and routing to another window', async () => {
    useEditorStore.getState().setContent('discard confirmed by caller')
    const first = startRead(a)
    useEditorStore.getState().setCursorPosition(1, 2)
    mockOpenDialog.mockResolvedValueOnce('/other.md')
    await openFileSmart()
    first.finish()
    await expect(first.result).resolves.toBe(true)

    mockInvoke.mockResolvedValueOnce(b)
    await expect(openFileByPath(b.path)).resolves.toBe(true)
    expect(useEditorStore.getState().recentFiles.map((file) => file.path)).toEqual([b.path, a.path])
  })
})
