import { test, expect } from '@playwright/test'

test('complete lock-to-lock drill', async ({ page }) => {
  await page.addInitScript(() => {
    (globalThis as any).__FIREBASE_DEFAULTS__ = { emulatorHosts: { auth: '127.0.0.1:9099', firestore: '127.0.0.1:8085' } }
    const pad = { id: 'G29 (Vendor: 046d Product: c24f)', index: 0, axes: [0] }
    ;(window as any).steer = (x: number) => { pad.axes[0] = x }
    navigator.getGamepads = () => [pad as any]
  })

  const steer = async (x: number, ms = 150) => {
    await page.evaluate((x) => (window as any).steer(x), x)
    await page.waitForTimeout(ms)
  }

  const screenshot = async (name: string) => {
    await page.evaluate(() => document.fonts.ready)
    await page.screenshot({ path: `e2e/screenshots/${name}.png`, style: '.firebase-emulator-warning { display: none }' })
  }

  await page.goto('/')
  await page.getByText('No times yet').waitFor()
  await screenshot('1-home')

  await page.getByRole('button', { name: 'Lock-to-Lock' }).click()
  await page.getByRole('button', { name: 'Start' }).click()
  const popupOpened = page.waitForEvent('popup')
  await page.getByRole('button', { name: 'Sign in with Google' }).last().click()
  const popup = await popupOpened
  await popup.getByText('Add new account').click()
  await popup.getByText('Auto-generate user information').click()
  await popup.getByText('Sign in with Google.com').click()
  await page.getByText('Hold at either lock').waitFor()
  await page.getByText('Logitech G29').waitFor()
  await screenshot('2-drill')

  await steer(-1, 3_800)
  for (const x of [1, -1, 1, -1, 1]) await steer(x)
  await page.getByText('Just now').waitFor()
  await screenshot('3-result')

  await expect(page.getByRole('heading', { level: 1 })).toHaveText(/\d+\.\d{3} s/)
})
