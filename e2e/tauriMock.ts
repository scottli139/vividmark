import type { Page } from '@playwright/test'

type Write = { path: string; content: string }
type FileOptions = {
  files: Record<string, string>
  openPath: string | null
  savePath: string | null
  failSave?: boolean
}
type FileState = FileOptions & { writes: Write[]; dialogs: string[] }

declare global {
  interface Window {
    fileMock: FileState
  }
}

// Install before navigation: App registers the open-with listener during startup.
export async function mockTauriFiles(page: Page, options: FileOptions) {
  await page.addInitScript((initial) => {
    const state: FileState = { ...initial, writes: [], dialogs: [] }
    window.fileMock = state
    const callbacks = new Map<number, (event: unknown) => void>()
    const listeners = new Map<number, string>()
    let nextId = 0
    function remove(id: number) {
      listeners.delete(id)
      callbacks.delete(id)
    }

    Object.assign(window, {
      __TAURI_EVENT_PLUGIN_INTERNALS__: {
        unregisterListener: (_event: string, id: number) => remove(id),
      },
      __TAURI_INTERNALS__: {
        metadata: { currentWindow: { label: 'main' }, currentWebview: { label: 'main' } },
        transformCallback(callback: (event: unknown) => void) {
          callbacks.set(++nextId, callback)
          return nextId
        },
        unregisterCallback: remove,
        async invoke(cmd: string, args: Record<string, unknown> = {}) {
          switch (cmd) {
            case 'plugin:event|listen':
              listeners.set(Number(args.handler), String(args.event))
              return args.handler
            case 'plugin:event|unlisten':
              return remove(Number(args.eventId))
            case 'plugin:window|is_focused':
              return true
            case 'take_startup_open_files':
              return []
            case 'plugin:dialog|open':
              state.dialogs.push('open')
              return state.openPath
            case 'plugin:dialog|save':
              state.dialogs.push('save')
              return state.savePath
            case 'route_open':
              // Simulate reuse of an empty main window, not a second Tauri process.
              for (const [id, event] of listeners) {
                if (event === 'file-open-request')
                  callbacks.get(id)?.({ event, id, payload: args.paths })
              }
              return null
            case 'read_file': {
              const path = String(args.path)
              if (!Object.hasOwn(state.files, path)) throw new Error('Unknown file: ' + path)
              return { path, name: path.split(/[\\/]/).pop(), content: state.files[path] }
            }
            case 'save_file': {
              const { path, content } = args as Write
              state.writes.push({ path, content })
              if (state.failSave) return { success: false, error: 'Simulated write failure' }
              state.files[path] = content
              return { success: true, error: null }
            }
            default:
              return null
          }
        },
      },
    })
  }, options)
}
