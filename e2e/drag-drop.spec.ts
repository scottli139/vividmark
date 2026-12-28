import { test, expect } from '@playwright/test'

test.describe('File Drag and Drop', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/')
    // Wait for app to initialize
    await page.waitForTimeout(1500)
  })

  // 跳过：E2E 跑在无 Tauri 的浏览器环境（Vite dev server），Tauri 拖放事件与对话框
  // 需要注入 window.__TAURI_INTERNALS__ mock（含事件 listen）才能测；启用前还需更新下方旧选择器。
  test.skip('should show drag overlay when dragging file over window', async ({ page }) => {
    // Simulate drag enter using DataTransfer
    await page.evaluate(() => {
      const event = new DragEvent('dragenter', {
        bubbles: true,
        cancelable: true,
        dataTransfer: new DataTransfer(),
      })
      // @ts-expect-error - File constructor is available in browser
      event.dataTransfer.items.add(new File(['test'], 'test.md'))
      window.dispatchEvent(event)
    })

    // Check if overlay is visible
    await expect(page.locator('text=Drop Markdown file here')).toBeVisible()
  })

  // 跳过原因同上；下方 [title="Open File (Cmd+O)"] 与 filechooser 是旧 UI 选择器，启用前需按当前 Tauri dialog mock 重写。
  test.skip('should open dropped markdown file', async ({ page }) => {
    // Create a temporary markdown file for testing
    const testContent = '# Test Document\n\nThis is a test.'

    // Use file chooser API as alternative to drag-drop
    const fileChooserPromise = page.waitForEvent('filechooser')

    // Click the open button to trigger file dialog
    await page.click('[title="Open File (Cmd+O)"]')

    const fileChooser = await fileChooserPromise

    // Create a temporary file
    await fileChooser.setFiles([
      {
        name: 'test-drop.md',
        mimeType: 'text/markdown',
        buffer: Buffer.from(testContent),
      },
    ])

    // Verify file was opened (content should appear)
    await expect(page.locator('.cm-editor, .markdown-body')).toContainText('Test Document')
  })

  // 跳过原因同上：依赖 Tauri onDragDropEvent 事件链路，需浏览器端 Tauri 事件 mock 支持。
  test.skip('should reject non-markdown files', async ({ page }) => {
    // Simulate dropping a non-markdown file
    await page.evaluate(() => {
      const event = new DragEvent('drop', {
        bubbles: true,
        cancelable: true,
        dataTransfer: new DataTransfer(),
      })
      // @ts-expect-error - File constructor is available in browser
      event.dataTransfer.items.add(new File(['test'], 'image.png', { type: 'image/png' }))
      window.dispatchEvent(event)
    })

    // 自绘 React 弹窗（替代原生 alert）出现提示文案
    await expect(page.locator('.fixed.inset-0 >> text=Please drop a Markdown file')).toBeVisible()
    // 关闭弹窗
    await page.click('button:has-text("Close")')
    await expect(page.locator('.fixed.inset-0 >> text=Please drop a Markdown file')).toBeHidden()
  })
})
