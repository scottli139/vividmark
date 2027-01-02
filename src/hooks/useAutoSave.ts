import { useEffect, useRef } from 'react'
import { useEditorStore } from '../stores/editorStore'
import { saveFile } from '../lib/fileOps'
import { isWatchConflictPending } from '../lib/fileWatcher'
import { autoSaveLogger } from '../lib/logger'

const AUTO_SAVE_DELAY = 2000 // 2 秒后自动保存

/**
 * 自动保存 Hook
 *
 * 当内容变化后，延迟一段时间自动保存到文件
 * 只有在有文件路径时才会触发自动保存
 */
export function useAutoSave() {
  const { documentId, revision, content, filePath, isDirty } = useEditorStore()
  const pending = useRef(Promise.resolve())

  useEffect(() => {
    if (!filePath || !isDirty) return
    let cancelled = false
    const canSave = () => {
      const current = useEditorStore.getState()
      return (
        !cancelled &&
        current.documentId === documentId &&
        current.revision === revision &&
        current.content === content &&
        current.filePath === filePath &&
        current.isDirty &&
        !isWatchConflictPending()
      )
    }

    // 到期时若上次写入尚未完成，等它结束后再检查。期间再次编辑会取消本次请求。
    const timer = setTimeout(() => {
      if (isWatchConflictPending()) return
      pending.current = pending.current.then(async () => {
        if (!canSave()) return
        try {
          if (await saveFile(canSave)) autoSaveLogger.info('Auto-saved successfully')
        } catch (error) {
          autoSaveLogger.error('Auto-save failed:', error)
        }
      })
    }, AUTO_SAVE_DELAY)

    return () => {
      cancelled = true
      clearTimeout(timer)
    }
  }, [documentId, revision, content, filePath, isDirty])
}
