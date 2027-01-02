import { act, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  mockInvoke,
  mockListen,
  mockOnCloseRequested,
  mockSaveDialog,
  mockSaveResult,
  resetTauriMocks,
  setupDefaultTauriMocks,
} from '../../test/mocks/tauri'
import { useAutoSave } from '../../hooks/useAutoSave'
import { useDialogStore } from '../../stores/dialogStore'
import { useEditorStore } from '../../stores/editorStore'
import { newFile, openFileByPath, saveFile, saveFileAs } from '../fileOps'
import { initFileWatcher, markFileContentKnown, resetFileWatcherState } from '../fileWatcher'
import { initWindowManager } from '../windowManager'

const state = useEditorStore.getState
const writes = () =>
  mockInvoke.mock.calls.filter(([cmd]) => cmd === 'save_file').map(([, arg]) => arg)
const edit = (content: string) => act(() => state().setContent(content))
const tick = (ms: number) =>
  act(async () => {
    await vi.advanceTimersByTimeAsync(ms)
  })

function notifyChange(path: string) {
  const watch = mockListen.mock.calls.find(([event]) => event === 'file-watch-event')![1]
  watch({ payload: { kind: 'changed', path } })
}

function deferred<T>() {
  let resolve!: (result: T) => void
  let reject!: (error: Error) => void
  const promise = new Promise<T>((done, fail) => {
    resolve = done
    reject = fail
  })
  return { promise, resolve, reject }
}

// Delay the first save_file reply independently of window reports and watch commands.
function delayWrite() {
  const reply = deferred<{ success: boolean; error: string | null }>()
  let first = true
  mockInvoke.mockImplementation(async (cmd, args) => {
    if (cmd === 'read_file') return { path: args.path, name: args.path.slice(1), content: 'A1' }
    if (cmd !== 'save_file') return null
    if (!first) return mockSaveResult
    first = false
    return reply.promise
  })
  return reply.resolve
}

describe('edits while saving', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.stubGlobal('__TAURI_INTERNALS__', {})
    resetTauriMocks()
    setupDefaultTauriMocks()
    resetFileWatcherState()
    mockSaveDialog.mockResolvedValue('/copy.md')
    useEditorStore.setState({ filePath: '/a.md', fileName: 'a.md', content: 'A1', isDirty: true })
  })

  afterEach(() => {
    useDialogStore.getState().answer(false)
    vi.unstubAllGlobals()
    vi.useRealTimers()
  })

  it.each([
    { save: saveFile, path: '/a.md', name: 'a.md' },
    { save: saveFileAs, path: '/copy.md', name: 'copy.md' },
  ])(
    'keeps newer edits dirty after writing $path, but ignores the save echo',
    async ({ save, path, name }) => {
      const stopWatching = await initFileWatcher()
      const stopWindow = await initWindowManager()
      try {
        const finish = delayWrite()
        const saving = save()
        await tick(0)
        expect(writes()).toEqual([{ path, content: 'A1' }])
        edit('A2')
        finish(mockSaveResult)
        expect(await saving).toBe(true)
        expect(state()).toMatchObject({
          filePath: path,
          fileName: name,
          content: 'A2',
          isDirty: true,
        })

        notifyChange(path)
        await tick(0)
        expect(mockInvoke).toHaveBeenCalledWith('read_file', { path })
        expect(useDialogStore.getState().current).toBeNull()
        expect(state().content).toBe('A2')

        const preventDefault = vi.fn()
        const closing = mockOnCloseRequested.mock.calls[0][0]({ preventDefault })
        expect(useDialogStore.getState().current?.kind).toBe('confirm')
        useDialogStore.getState().answer(false)
        await closing
        expect(preventDefault).toHaveBeenCalledOnce()
      } finally {
        stopWatching()
        stopWindow()
      }
    }
  )

  it.each([
    { action: 'save', save: saveFile },
    { action: 'save as', save: saveFileAs },
  ])('ignores a late $action reply after reopening the same path', async ({ save }) => {
    const finish = delayWrite()
    const saving = save()
    await tick(0)
    await openFileByPath('/b.md')
    await openFileByPath('/a.md')
    edit('A1')
    finish(mockSaveResult)
    await saving
    expect(state()).toMatchObject({ filePath: '/a.md', fileName: 'a.md', isDirty: true })
  })

  it('does not write a replacement document after a delayed Save As dialog', async () => {
    const choice = deferred<string>()
    mockSaveDialog.mockReturnValueOnce(choice.promise)
    newFile()
    edit('draft')
    const saving = saveFile()
    await tick(0)
    newFile()
    edit('draft')
    choice.resolve('/copy.md')
    expect(await saving).toBe(false)
    expect(writes()).toEqual([])
    expect(state()).toMatchObject({ filePath: null, isDirty: true })
  })

  it.each([null, '/copy.md'])(
    'leaves later edits intact when Save As fails or is cancelled (%s)',
    async (path) => {
      const choice = deferred<string | null>()
      mockSaveDialog.mockReturnValueOnce(choice.promise)
      mockInvoke.mockResolvedValueOnce({ success: false, error: 'disk full' })
      const saving = saveFileAs()
      await tick(0)
      edit('A2')
      choice.resolve(path)
      expect(await saving).toBe(false)
      expect(writes()).toHaveLength(path ? 1 : 0)
      expect(state()).toMatchObject({
        filePath: '/a.md',
        fileName: 'a.md',
        content: 'A2',
        isDirty: true,
      })
    }
  )

  it.each([
    { save: saveFile, path: '/a.md' },
    { save: saveFileAs, path: '/copy.md' },
  ])('serializes a second manual save to $path', async ({ save, path }) => {
    const finish = delayWrite()
    const first = save()
    await tick(0)
    edit('A2')
    const second = saveFile()
    await tick(0)
    const beforeReply = writes()
    finish(mockSaveResult)
    expect(await Promise.all([first, second])).toEqual([true, true])
    expect(beforeReply).toHaveLength(1)
    expect(writes()).toEqual([
      { path, content: 'A1' },
      { path, content: 'A2' },
    ])
    expect(state()).toMatchObject({ filePath: path, content: 'A2', isDirty: false })
  })

  it.each([500, 2500])(
    'saves the next edit even when the first auto-save takes %i ms',
    async (delay) => {
      const finish = delayWrite()
      renderHook(useAutoSave)
      await tick(2000)
      edit('A2')
      await tick(delay)
      expect(writes()).toHaveLength(1)
      finish(mockSaveResult)
      await tick(2000)
      expect(writes()).toEqual([
        { path: '/a.md', content: 'A1' },
        { path: '/a.md', content: 'A2' },
      ])
      expect(state().isDirty).toBe(false)
    }
  )

  it('does not let an expired auto-save timer bypass a newer debounce', async () => {
    const finish = delayWrite()
    renderHook(useAutoSave)
    await tick(2000)
    edit('A2')
    await tick(2000)
    edit('A3')
    finish(mockSaveResult)
    await tick(1999)
    expect(writes()).toHaveLength(1)
    await tick(1)
    expect(writes()[1]).toEqual({ path: '/a.md', content: 'A3' })
  })

  it.each(['external', 'original'])(
    'waits for an outstanding watch read of %s before auto-saving',
    async (disk) => {
      const stopWatching = await initFileWatcher()
      try {
        markFileContentKnown('original')
        renderHook(useAutoSave)
        const read = deferred<{ content: string }>()
        mockInvoke.mockReturnValueOnce(read.promise).mockResolvedValue(mockSaveResult)
        notifyChange('/a.md')
        await tick(2100)
        expect(writes()).toHaveLength(0)
        read.resolve({ content: disk })
        await tick(0)
        if (disk === 'external') {
          expect(useDialogStore.getState().current?.kind).toBe('confirm')
          expect(writes()).toHaveLength(0)
        } else {
          expect(writes()).toEqual([{ path: '/a.md', content: 'A1' }])
        }
      } finally {
        stopWatching()
      }
    }
  )

  it('does not interrupt auto-save when the watch echo arrives before the save reply', async () => {
    const stopWatching = await initFileWatcher()
    try {
      const finish = delayWrite()
      renderHook(useAutoSave)
      await tick(2000)
      edit('A2')
      notifyChange('/a.md')
      await tick(2500)
      const earlyDialog = useDialogStore.getState().current
      finish(mockSaveResult)
      await tick(0)
      expect(earlyDialog).toBeNull()
      expect(useDialogStore.getState().current).toBeNull()
      expect(writes()[1]).toEqual({ path: '/a.md', content: 'A2' })
      expect(state().isDirty).toBe(false)
    } finally {
      stopWatching()
    }
  })

  it.each(['failed', 'rejected'])(
    'rechecks a possible echo after a %s Save As',
    async (failure) => {
      const stopWatching = await initFileWatcher()
      try {
        const reply = deferred<{ success: boolean; error: string | null }>()
        mockSaveDialog.mockResolvedValueOnce('/a.md')
        mockInvoke.mockReturnValueOnce(reply.promise).mockResolvedValue({ content: 'A1' })
        const saving = saveFileAs()
        await tick(0)
        edit('A2')
        notifyChange('/a.md')
        await tick(0)
        const earlyDialog = useDialogStore.getState().current
        if (failure === 'rejected') {
          reply.reject(new Error('disk full'))
          await expect(saving).rejects.toThrow('disk full')
        } else {
          reply.resolve({ success: false, error: 'disk full' })
          expect(await saving).toBe(false)
        }
        await tick(0)
        expect(earlyDialog).toBeNull()
        expect(useDialogStore.getState().current?.kind).toBe('confirm')
        expect(state()).toMatchObject({ content: 'A2', isDirty: true })
      } finally {
        stopWatching()
      }
    }
  )

  it.each(['A1', 'A2'])(
    'keeps the external conflict when saving %s to the same path',
    async (text) => {
      const stopWatching = await initFileWatcher()
      try {
        mockSaveDialog.mockResolvedValueOnce('/a.md')
        const finish = delayWrite()
        const saving = saveFileAs()
        await tick(0)
        if (text !== state().content) edit(text)
        mockInvoke.mockResolvedValue({ content: 'external' })
        notifyChange('/a.md')
        await tick(0)
        const conflict = useDialogStore.getState().current
        finish(mockSaveResult)
        await saving
        expect(conflict?.kind).toBe('confirm')
        expect(useDialogStore.getState().current).toBe(conflict)
        useDialogStore.getState().answer(false)
        await tick(0)
        expect(state()).toMatchObject({ content: text, isDirty: true })
      } finally {
        stopWatching()
      }
    }
  )

  it('rechecks conflicts before writing an auto-save queued behind the path picker', async () => {
    const stopWatching = await initFileWatcher()
    try {
      const choice = deferred<string | null>()
      mockSaveDialog.mockReturnValueOnce(choice.promise)
      const saving = saveFileAs()
      renderHook(useAutoSave)
      await tick(2000)
      notifyChange('/a.md')
      await tick(0)
      expect(useDialogStore.getState().current?.kind).toBe('confirm')
      choice.resolve(null)
      await saving
      await tick(0)
      expect(writes()).toEqual([])
      useDialogStore.getState().answer(false)
      await tick(2000)
      expect(writes()).toEqual([])
      edit('A2')
      await tick(2000)
      expect(writes()).toEqual([{ path: '/a.md', content: 'A2' }])
    } finally {
      stopWatching()
    }
  })

  it('retries a rejected auto-save only on a new edit', async () => {
    mockInvoke.mockRejectedValueOnce(new Error('disk full'))
    renderHook(useAutoSave)
    await tick(10000)
    expect(state().isDirty).toBe(true)
    expect(writes()).toHaveLength(1)
    edit('A2')
    await tick(2000)
    expect(writes()[1]).toEqual({ path: '/a.md', content: 'A2' })
    expect(state().isDirty).toBe(false)
  })
})
