import { invoke } from '@tauri-apps/api/core'
import { open, save } from '@tauri-apps/plugin-dialog'
import i18n from '../i18n'
import { useEditorStore } from '../stores/editorStore'
import { markFileContentKnown } from './fileWatcher'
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

// 打开文件
export async function openFile(): Promise<void> {
  const selected = await open({
    multiple: false,
    filters: [
      { name: t('file.filters.markdown'), extensions: ['md', 'markdown', 'txt'] },
      { name: t('file.filters.allFiles'), extensions: ['*'] },
    ],
  })

  if (selected && typeof selected === 'string') {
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

// 保存文件
export async function saveFile(): Promise<boolean> {
  const store = useEditorStore.getState()
  const { content, filePath } = store

  if (!filePath) {
    return saveFileAs()
  }

  fileOpsLogger.time('save')
  fileOpsLogger.debug('Saving file:', { path: filePath, size: content.length })

  const result = await invoke<SaveResult>('save_file', {
    path: filePath,
    content,
  })

  if (result.success) {
    fileOpsLogger.timeEnd('save')
    fileOpsLogger.info('File saved:', { path: filePath })
    store.setDirty(false)
    // 登记磁盘已知内容，抑制文件监听器对自己写入的回声
    markFileContentKnown(content)
    return true
  }

  fileOpsLogger.error('Save failed:', result.error)
  return false
}

// 另存为
export async function saveFileAs(): Promise<boolean> {
  const store = useEditorStore.getState()
  const { content, fileName } = store

  const selected = await save({
    defaultPath: fileName,
    filters: [
      { name: t('file.filters.markdown'), extensions: ['md'] },
      { name: t('file.filters.text'), extensions: ['txt'] },
    ],
  })

  if (selected && typeof selected === 'string') {
    fileOpsLogger.debug('Save as:', { path: selected })

    const result = await invoke<SaveResult>('save_file', {
      path: selected,
      content,
    })

    if (result.success) {
      const path = selected
      const name = path.split(isWindows() ? /[\\/]/ : '/').pop() || fileName

      store.setFilePath(path)
      store.setFileName(name)
      store.setDirty(false)
      markFileContentKnown(content)
      fileOpsLogger.info('File saved as:', { path })
      return true
    }

    fileOpsLogger.error('Save as failed:', result.error)
  }

  return false
}

// 新建文件
export function newFile(): void {
  const store = useEditorStore.getState()
  store.resetDocument()
}

// 通过路径打开文件 (用于拖放打开和最近文件)
export async function openFileByPath(path: string): Promise<boolean> {
  fileOpsLogger.time('open')
  fileOpsLogger.debug('Opening file:', { path })

  try {
    const fileInfo = await invoke<FileInfo>('read_file', { path })
    const store = useEditorStore.getState()

    // 注意：不要把 preprocessImages 的结果写入 store —— base64 会在保存时污染源文件。
    // 图片预处理只发生在渲染管线（parseMarkdownAsync）中。
    store.setContent(fileInfo.content)
    store.setFilePath(fileInfo.path)
    store.setFileName(fileInfo.name)
    store.setDirty(false)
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
