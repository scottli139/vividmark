import { invoke } from '@tauri-apps/api/core'
import { open, save } from '@tauri-apps/plugin-dialog'
import i18n from '../i18n'
import { flushAndGetDocument, useEditorStore } from '../stores/editorStore'
import {
  beginWatchWrite,
  isWatchConflictPending,
  markFileContentKnown,
  waitForWatchRead,
} from './fileWatcher'
import { fileOpsLogger } from './logger'
import { isWindows } from './platform'

// 获取当前语言的翻译
function t(key: string): string {
  return i18n.t(key) as string
}

interface FileInfo {
  path: string
  content: string
  name: string
}

interface SaveResult {
  success: boolean
  error: string | null
}

// 每个文档窗口有独立的 JS 上下文。后一次打开即使失败，也不能让前一次接管编辑器。
let latestOpen = 0

function beginOpen() {
  const request = ++latestOpen
  const { documentId, revision } = useEditorStore.getState()
  return () => {
    if (request !== latestOpen || useEditorStore.getState().documentId !== documentId) return false
    return flushAndGetDocument().revision === revision
  }
}

// 打开文件
export async function openFile(): Promise<void> {
  const isCurrent = beginOpen()
  const selected = await open({
    multiple: false,
    filters: [
      { name: t('file.filters.markdown'), extensions: ['md', 'markdown', 'txt'] },
      { name: t('file.filters.allFiles'), extensions: ['*'] },
    ],
  })

  if (selected && typeof selected === 'string' && isCurrent()) {
    await openFileByPath(selected)
  }
}

// 打开文件（多窗口路由：已打开→聚焦 / 干净空窗口→复用 / 否则新建窗口）。
// 原生菜单 file-open 专用；浏览器 dev 走 openFile 本窗口打开。
export async function openFileSmart(): Promise<void> {
  const selected = await open({
    multiple: false,
    filters: [
      { name: t('file.filters.markdown'), extensions: ['md', 'markdown', 'txt'] },
      { name: t('file.filters.allFiles'), extensions: ['*'] },
    ],
  })

  if (selected && typeof selected === 'string') {
    await invoke('route_open', { paths: [selected] })
  }
}

// 同一窗口按请求顺序写入。另存为成功后，排队中的保存跟随新路径；
// 打开或新建文档则令旧请求失效（即使路径相同）。
let saveTarget = { documentId: -1 }
let pendingSave: Promise<boolean> | null = null

function queueSave(saveAs: boolean, canSave?: () => boolean): Promise<boolean> {
  const { documentId } = useEditorStore.getState()
  if (saveTarget.documentId !== documentId) saveTarget = { documentId }
  const target = saveTarget
  const run = () => writeFile(target, saveAs, canSave)
  const result = pendingSave ? pendingSave.then(run, run) : run()
  pendingSave = result
  const clear = () => {
    if (pendingSave === result) pendingSave = null
  }
  result.then(clear, clear)
  return result
}

async function writeFile(
  target: { documentId: number },
  saveAs: boolean,
  canSave?: () => boolean
): Promise<boolean> {
  if (canSave) await waitForWatchRead()
  const { documentId, revision, content, filePath, fileName } = flushAndGetDocument()
  if (target.documentId !== documentId || (canSave && !canSave())) return false

  const sameDocument = () => {
    const current = useEditorStore.getState()
    return current.documentId === documentId && current.filePath === filePath
  }
  let path = filePath
  if (saveAs || !path) {
    const selected = await save({
      defaultPath: fileName,
      filters: [
        { name: t('file.filters.markdown'), extensions: ['md'] },
        { name: t('file.filters.text'), extensions: ['txt'] },
      ],
    })
    if (!selected || typeof selected !== 'string' || !sameDocument()) return false
    path = selected
  }

  fileOpsLogger.time('save')
  fileOpsLogger.debug('Saving file:', { path, size: content.length })
  const finish = beginWatchWrite(path, content)
  try {
    const result = await invoke<SaveResult>('save_file', { path, content })
    if (!result.success) {
      fileOpsLogger.error('Save failed:', result.error)
      return false
    }

    fileOpsLogger.info('File saved:', { path })
    if (!sameDocument()) return true
    const current = flushAndGetDocument()
    if (path !== filePath) {
      current.setFilePath(path)
      current.setFileName(path.split(isWindows() ? /[\\/]/ : '/').pop() || fileName)
      target.documentId = useEditorStore.getState().documentId
    }
    // 监听器要识别实际写入的版本，即使此时编辑器里已有更新的内容。
    markFileContentKnown(content)
    // 若磁盘又被别处修改，点「保留我的更改」后仍需保存。
    if (current.revision === revision && current.content === content && !isWatchConflictPending()) {
      current.setDirty(false)
    }
    return true
  } finally {
    finish()
    fileOpsLogger.timeEnd('save')
  }
}

// 自动保存需要在排队结束、真正写入前再检查一次定时器和冲突状态。
export function saveFile(canSave?: () => boolean): Promise<boolean> {
  return queueSave(false, canSave)
}

export function saveFileAs(): Promise<boolean> {
  return queueSave(true)
}

// 新建文件
export function newFile(): void {
  const store = useEditorStore.getState()
  store.resetDocument()
}

// 通过路径打开文件 (用于拖放打开和最近文件)
export async function openFileByPath(path: string): Promise<boolean> {
  const isCurrent = beginOpen()
  fileOpsLogger.time('open')
  fileOpsLogger.debug('Opening file:', { path })

  try {
    const fileInfo = await invoke<FileInfo>('read_file', { path })
    // 调用方已处理放弃修改的确认，等待期间的新输入不在确认范围内。
    if (!isCurrent()) return false
    const store = useEditorStore.getState()

    // 注意：不要把 preprocessImages 的结果写入 store —— base64 会在保存时污染源文件。
    // 图片预处理只发生在渲染管线（parseMarkdownAsync）中。
    store.loadDocument(fileInfo.path, fileInfo.name, fileInfo.content)
    markFileContentKnown(fileInfo.content)
    // 添加到最近文件列表
    store.addRecentFile(fileInfo.path, fileInfo.name)

    fileOpsLogger.timeEnd('open')
    fileOpsLogger.info('File opened:', {
      path: fileInfo.path,
      name: fileInfo.name,
      size: fileInfo.content.length,
    })
    return true
  } catch (error) {
    fileOpsLogger.error('Failed to open file:', error)
    return false
  }
}
