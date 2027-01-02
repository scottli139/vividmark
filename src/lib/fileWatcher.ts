import { invoke } from '@tauri-apps/api/core'
import { listen, type UnlistenFn } from '@tauri-apps/api/event'
import i18n from '../i18n'
import { flushAndGetDocument, useEditorStore } from '../stores/editorStore'
import { useDialogStore, type DialogRequest } from '../stores/dialogStore'
import { isTauri } from './imageSrc'
import { createLogger } from './logger'

const logger = createLogger('FileWatcher')

/**
 * 文件变更监控（外部修改自动重载）
 *
 * Rust 侧 file_watch.rs 按窗口监听当前文档（父目录过滤 + 300ms 防抖），
 * 事件经 `file-watch-event` 定向推回本窗口；本模块负责决策与执行：
 *
 * - 磁盘内容 == lastKnownContent → 自己保存的回声，忽略
 * - 外部修改 + 缓冲区干净 → 静默重载（对齐 VS Code / Typora）
 * - 外部修改 + 有未保存更改 → 冲突弹窗「重新加载 / 保留我的更改」，
 *   未决期间 useAutoSave 暂停（防 2s 定时器静默覆盖外部版本）
 * - 外部删除/移动 → 提示一次；内容保留，下次保存重建文件
 *
 * lastKnownContent 用于回声抑制，在 open / save 成功 / reload /
 * 冲突选「保留」四个时机更新（fileOps.ts 埋点 markFileContentKnown）。
 */

interface FileWatchPayload {
  path: string
  kind: 'changed' | 'removed'
}

interface FileInfo {
  path: string
  content: string
  name: string
}

export type WatchAction = 'ignore' | 'reload' | 'conflict' | 'deleted'

/** 事件 → 动作 纯决策（单测主体） */
export function decideWatchAction(input: {
  kind: 'changed' | 'removed'
  diskContent: string | null
  lastKnown: string | null
  isDirty: boolean
  conflictPending: boolean
  removedNotified: boolean
}): WatchAction {
  if (input.conflictPending) return 'ignore'
  if (input.kind === 'removed') return input.removedNotified ? 'ignore' : 'deleted'
  if (input.diskContent === input.lastKnown) return 'ignore'
  return input.isDirty ? 'conflict' : 'reload'
}

// ---------- 模块级簿记（单文档窗口，无需按路径分桶） ----------

let lastKnownContent: string | null = null
let removedNotified = false

// 每次事件持有独立对象，异步返回后仅当前请求可以更新编辑器或清理冲突。
interface WatchRequest {
  payload: FileWatchPayload
  read?: Promise<string | null>
  conflictDisk?: string
  queued?: FileWatchPayload
}
let currentRequest: WatchRequest | null = null
let watchDialog: DialogRequest | null = null

// fileOps 在单个窗口中串行写盘。匹配正在写入的内容时先等回执，避免误暂停自动保存。
interface WatchWrite {
  path: string
  content: string
  echo?: WatchRequest
}
let pendingWrite: WatchWrite | null = null

export function beginWatchWrite(path: string, content: string): () => void {
  const write: WatchWrite = { path, content }
  pendingWrite = write
  return () => {
    if (pendingWrite !== write) return
    pendingWrite = null
    // 失败时没有 markFileContentKnown，重新核对尚未被其他事件取代的回声。
    if (write.echo && currentRequest === write.echo) void handleWatchEvent(write.echo.payload)
  }
}

/** 监听已收到变更、尚未读完时，自动保存应等到能判断是否有冲突。 */
export async function waitForWatchRead(): Promise<void> {
  while (currentRequest?.read) await currentRequest.read
}

/** 冲突弹窗未决期间自动保存必须暂停（防静默覆盖外部版本） */
export function isWatchConflictPending(): boolean {
  return currentRequest?.conflictDisk !== undefined
}

/** fileOps 埋点：open / save 成功后登记「我最后读过或写过的磁盘内容」 */
export function markFileContentKnown(content: string): void {
  lastKnownContent = content
  removedNotified = false

  // 同一文档的保存回执可能晚于监听事件。不能把其他外部版本误当成自己的回声。
  const request = currentRequest
  if (!request) return
  if (pendingWrite?.echo === request && pendingWrite.content === content) {
    currentRequest = null
    return
  }
  if (request.conflictDisk !== undefined && request.conflictDisk !== content) {
    request.queued ??= request.payload
    return
  }
  cancelRequest()
  void handleWatchEvent(request.queued ?? request.payload)
}

/** 结束旧文档/磁盘版本的监听工作，只关闭本模块自己的弹窗。 */
export function resetFileWatcherState(): void {
  lastKnownContent = null
  removedNotified = false
  pendingWrite = null
  cancelRequest()
}

function cancelRequest(): void {
  currentRequest = null
  const dialog = useDialogStore.getState()
  if (watchDialog && dialog.current === watchDialog) dialog.answer(false)
  watchDialog = null
}

function t(key: string): string {
  return i18n.t(key) as string
}

/** 重载磁盘内容进编辑器（复用打开文件的 store → 编辑器同步链） */
function applyReload(content: string): void {
  const store = useEditorStore.getState()
  if (!store.filePath) return
  store.loadDocument(store.filePath, store.fileName, content)
  markFileContentKnown(content)
  logger.info('Reloaded external changes')
}

async function readDisk(path: string): Promise<string | null> {
  try {
    const info = await invoke<FileInfo>('read_file', { path })
    return info.content
  } catch (error) {
    logger.warn('read_file failed on watch event:', error)
    return null
  }
}

async function handleWatchEvent(payload: FileWatchPayload): Promise<void> {
  // 定向 emit 理论只到本窗口，仍按当前文档校验一次
  if (payload.path !== useEditorStore.getState().filePath) return
  // 冲突期间不叠弹窗；仅保留最后一次通知，以免确认后的重读错过修改/删除。
  if (currentRequest?.conflictDisk !== undefined) {
    currentRequest.queued = payload
    return
  }
  const request: WatchRequest = { payload }
  currentRequest = request

  // changed 先读一次盘供决策与重载共用；读失败（权限/竞态删除）按兵不动
  let disk: string | null = null
  if (payload.kind === 'changed') {
    request.read = readDisk(payload.path)
    disk = await request.read
    request.read = undefined
  }
  if (request !== currentRequest) return
  if (pendingWrite?.path === payload.path && pendingWrite.content === disk) {
    pendingWrite.echo = request
    return
  }
  currentRequest = null
  if (payload.kind === 'changed' && disk === null) return

  const store = flushAndGetDocument()
  const action = decideWatchAction({
    kind: payload.kind,
    diskContent: disk,
    lastKnown: lastKnownContent,
    isDirty: store.isDirty,
    conflictPending: false, // 未决冲突已在读盘前排队
    removedNotified,
  })

  switch (action) {
    case 'ignore':
      return
    case 'deleted':
      removedNotified = true
      void useDialogStore.getState().ask('alert', t('dialog.fileDeletedExternal'))
      watchDialog = useDialogStore.getState().current
      return
    case 'reload':
      applyReload(disk!)
      return
    case 'conflict': {
      request.conflictDisk = disk!
      currentRequest = request
      try {
        const decision = useDialogStore
          .getState()
          .ask('confirm', t('dialog.externalChangeConflict'), {
            confirmLabel: t('dialog.reload'),
            cancelLabel: t('dialog.keepMine'),
          })
        watchDialog = useDialogStore.getState().current
        const reload = await decision
        if (request !== currentRequest) return
        if (reload) {
          // 若重读期间又有修改，仍需读最新一版。删除或读取失败不能回退到旧内容。
          let fresh: string | null
          do {
            if (request.queued?.kind === 'removed') return
            request.queued = undefined
            fresh = await readDisk(payload.path)
            if (request !== currentRequest) return
          } while (request.queued)
          if (fresh === null) return
          // 重新加载的授权只针对弹窗时的编辑版本，新输入需要重新确认。
          if (flushAndGetDocument().revision !== store.revision) {
            request.queued = payload
            return
          }
          applyReload(fresh)
        } else {
          // 保留我的版本：磁盘现状记为已知，下次保存覆盖之
          lastKnownContent = disk
        }
      } finally {
        if (currentRequest === request) {
          currentRequest = null
          if (request.queued) void handleWatchEvent(request.queued)
        }
      }
    }
  }
}

/**
 * 初始化文件变更监控（仅 Tauri 桌面端；返回 cleanup）
 * 跟随 store.filePath 切换 watcher；生命周期同窗口 webview。
 */
export async function initFileWatcher(): Promise<() => void> {
  if (!isTauri()) return () => {}

  const syncWatch = (path: string | null) => {
    const cmd = path ? invoke('watch_file', { path }) : invoke('unwatch_file')
    cmd.catch((e) => logger.warn('sync watcher failed:', e))
  }

  syncWatch(useEditorStore.getState().filePath)
  const unsubscribe = useEditorStore.subscribe((state, prev) => {
    if (state.filePath === prev.filePath && state.documentId === prev.documentId) return
    resetFileWatcherState()
    if (state.filePath !== prev.filePath) syncWatch(state.filePath)
  })

  let disposed = false
  const unlisten: UnlistenFn = await listen<FileWatchPayload>('file-watch-event', (event) => {
    if (!disposed) void handleWatchEvent(event.payload)
  })

  logger.info('File watcher initialized')
  return () => {
    disposed = true
    unsubscribe()
    unlisten()
    resetFileWatcherState()
  }
}
