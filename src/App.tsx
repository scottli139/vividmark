import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useEditorStore } from './stores/editorStore'
import { Editor } from './components/Editor/Editor'
import { Toolbar } from './components/Toolbar/Toolbar'
import { Sidebar } from './components/Sidebar/Sidebar'
import { StatusBar } from './components/StatusBar/StatusBar'
import { useKeyboardShortcuts } from './hooks/useKeyboardShortcuts'
import { useFileDragDrop } from './hooks/useFileDragDrop'
import { useAutoSave } from './hooks/useAutoSave'
import { initNativeMenu } from './lib/nativeMenu'
import { initOpenWith } from './lib/openWith'
import { initWindowManager } from './lib/windowManager'
import { initFileWatcher } from './lib/fileWatcher'
import { Dialog } from './components/Dialog'
import { ImageLightbox } from './components/ImageLightbox'
import { SettingsDialog } from './components/Settings/SettingsDialog'
import { AboutDialog } from './components/AboutDialog'
import { WindowResizeHandles } from './components/WindowResizeHandles'
import { isMacOSDesktop, isWindowsDesktop, isLinuxDesktop } from './lib/platform'
import './styles/globals.css'

function App() {
  const { t, i18n } = useTranslation()
  const { isDarkMode, language, setSystemDark } = useEditorStore()

  // 同步语言设置
  useEffect(() => {
    if (i18n.language !== language) {
      i18n.changeLanguage(language)
    }
  }, [language, i18n])

  // 把主题应用到根元素：Tailwind dark: 变体与 CSS 变量都以 .dark 为准
  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDarkMode)
  }, [isDarkMode])

  // 监听系统主题变化（store 内仅 themeMode 为 system 时生效）
  useEffect(() => {
    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)')
    const handleChange = (e: MediaQueryListEvent) => setSystemDark(e.matches)
    mediaQuery.addEventListener('change', handleChange)
    return () => mediaQuery.removeEventListener('change', handleChange)
  }, [setSystemDark])

  // 桌面平台标记：样式层据此应用平台约定（macOS 融合标题栏预留红绿灯区域、
  // Windows 标题栏按钮尺寸等）；浏览器 dev/E2E 不打标，沿用默认紧凑尺寸
  useEffect(() => {
    const root = document.documentElement
    const platformClass = isMacOSDesktop()
      ? 'is-macos'
      : isWindowsDesktop()
        ? 'is-windows'
        : isLinuxDesktop()
          ? 'is-linux'
          : null
    if (!platformClass) return
    root.classList.add(platformClass)
    return () => root.classList.remove(platformClass)
  }, [])

  // 注册全局快捷键
  useKeyboardShortcuts()

  // 系统原生菜单 / 文件关联 / 多窗口管理 / 文件变更监控（仅 Tauri 桌面端；浏览器 dev 为 no-op）
  //
  // 三个 init 都注册事件监听且返回异步 cleanup；React StrictMode 双挂载会让
  // 「cleanup 在 promise resolve 前执行」竞态导致首批 listener 泄漏（每个事件
  // 处理两次——多窗口下 open-recent 双调用会竞态建出重复窗口）。useRef 防重
  // 保证每次挂载周期只初始化一次；listener 生命周期跟随 webview 上下文，
  // 窗口销毁即释放，无需手动 cleanup。
  //
  // Editor 挂载门控：欢迎页是 store 初始 content，Editor 一挂载就渲染；
  // initOpenWith resolve 时启动待打开队列已取走并完成打开（双击文件启动场景
  // content 已是文件内容），此时再放行挂载，避免「先闪欢迎页再显示文件」。
  // StrictMode 第二轮 effect 提前返回，状态由首轮 promise 补齐（setState 稳定）。
  const [startupOpenChecked, setStartupOpenChecked] = useState(false)
  const tauriInitedRef = useRef(false)
  useEffect(() => {
    if (tauriInitedRef.current) return
    tauriInitedRef.current = true
    void initNativeMenu()
    void initOpenWith().finally(() => setStartupOpenChecked(true))
    void initWindowManager()
    void initFileWatcher()
  }, [])

  // 文件拖放支持
  const { isDragging } = useFileDragDrop()

  // 自动保存
  useAutoSave()

  return (
    <div className="h-screen flex flex-col overflow-hidden relative bg-background text-foreground">
      <Toolbar />
      <div className="flex-1 flex overflow-hidden relative">
        <Sidebar />
        <main className="flex-1 flex overflow-hidden">{startupOpenChecked && <Editor />}</main>

        {/* 拖放覆盖层 */}
        {isDragging && (
          <div className="absolute inset-0 z-modal flex items-center justify-center border-2 border-dashed border-accent bg-accent/10">
            <div className="rounded-lg bg-background p-8 text-center shadow-menu">
              <svg
                className="mx-auto mb-4 h-16 w-16 text-accent"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={1.5}
                  d="M9 13h6m-3-3v6m5 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                />
              </svg>
              <p className="text-lg font-medium">{t('app.dropTitle')}</p>
              <p className="text-sm opacity-60 mt-1">{t('app.dropFileTypes')}</p>
            </div>
          </div>
        )}
      </div>
      <StatusBar />
      <Dialog />
      <SettingsDialog />
      <AboutDialog />
      <ImageLightbox />
      {/* Linux/Windows 无边框窗口的边缘缩放手柄（其他平台不渲染） */}
      <WindowResizeHandles />
    </div>
  )
}

export default App
