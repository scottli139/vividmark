import { expect, test, type Page } from '@playwright/test'
import { presetSourceMode } from './sourceMode'
import { mockTauriFiles } from './tauriMock'

// Windows desktop exposes both the in-app File menu and the toolbar dirty mark.
test.use({ userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/131.0.0.0' })
const original = 'C:\\notes\\原稿.md'
const copy = 'C:\\drafts\\第二 版.md'
const before = '# 原稿\n\n第一段'
const after = before + ' **保留 Markdown**'
const snapshot = (page: Page) => page.evaluate(() => window.fileMock)

async function edit(page: Page, savePath: string | null = copy, failSave = false) {
  await presetSourceMode(page)
  await page.addInitScript(() => Object.defineProperty(navigator, 'platform', { value: 'Win32' }))
  await mockTauriFiles(page, {
    files: { [original]: before },
    openPath: original,
    savePath,
    failSave,
  })
  // Freeze timers so the 2s auto-save cannot mask or race the keyboard shortcuts under test.
  await page.clock.install({ time: new Date('2027-01-01T00:00:00Z') })
  await page.clock.pauseAt(new Date('2027-01-01T00:00:00Z'))
  await page.goto('/')
  const editor = page.locator('.cm-content')
  await expect(editor).toBeVisible()
  await page.getByTestId('menu-bar').getByRole('button', { name: 'File', exact: true }).click()
  await page.getByRole('menu').getByText('Open…', { exact: true }).click()
  await expect(page.getByText('原稿.md', { exact: true })).toBeVisible()
  await expect(editor.locator('.cm-line')).toHaveText(['# 原稿', '', '第一段'])
  await editor.click()
  await page.keyboard.press('Control+End')
  await page.keyboard.insertText(after.slice(before.length))
  await expect(page.getByText('原稿.md ●', { exact: true })).toBeVisible()
}

test('Open and Ctrl+S save the exact edited Markdown to the original path', async ({ page }) => {
  await edit(page)
  await page.keyboard.press('Control+s')
  await expect(page.getByText('原稿.md', { exact: true })).toBeVisible()
  expect(await snapshot(page)).toMatchObject({
    dialogs: ['open'],
    writes: [{ path: original, content: after }],
    files: { [original]: after },
  })
})

test('Save As updates the Windows basename and leaves the original intact', async ({ page }) => {
  await edit(page)
  await page.keyboard.press('Control+Shift+s')
  await expect(page.getByText('第二 版.md', { exact: true })).toBeVisible()
  expect(await snapshot(page)).toMatchObject({
    dialogs: ['open', 'save'],
    writes: [{ path: copy, content: after }],
    files: { [original]: before, [copy]: after },
  })
})

for (const fail of [false, true]) {
  test(`Save As ${fail ? 'failure' : 'cancellation'} keeps the edit and original save target`, async ({
    page,
  }) => {
    await edit(page, fail ? copy : null, fail)
    await page.keyboard.press('Control+Shift+s')
    const attempts = fail ? [{ path: copy, content: after }] : []
    await expect
      .poll(() => snapshot(page))
      .toMatchObject({ dialogs: ['open', 'save'], writes: attempts })
    expect((await snapshot(page)).files).toEqual({ [original]: before })
    await expect(page.getByText('原稿.md ●', { exact: true })).toBeVisible()
    await page.evaluate(() => {
      window.fileMock.failSave = false
    })
    await page.keyboard.press('Control+s')
    await expect(page.getByText('原稿.md', { exact: true })).toBeVisible()
    expect((await snapshot(page)).writes).toEqual([...attempts, { path: original, content: after }])
    expect((await snapshot(page)).files).toEqual({ [original]: after })
  })
}
