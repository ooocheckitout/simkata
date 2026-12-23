import { test, expect } from '@playwright/test'

test('complete lock-to-lock drill', async ({ page }) => {
  await page.addInitScript(() => {
    (globalThis as any).__FIREBASE_DEFAULTS__ = { emulatorHosts: { auth: '127.0.0.1:9099', firestore: '127.0.0.1:8085' } }
    const pad = { id: 'MOZA R9 Base (Vendor: 346e Product: 0002)', index: 0, mapping: '', axes: [0, -1, -1, -1, -1, -1], buttons: [] }
      ; (window as any).steer = (x: number) => { pad.axes[0] = x }
    navigator.getGamepads = () => [pad as any]
    Object.defineProperty(navigator, 'hid', { value: undefined })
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
  await page.getByText('No scores yet').waitFor()
  await screenshot('1-home')

  await page.getByRole('button', { name: 'Lock to Lock' }).click()
  await page.getByRole('button', { name: 'Start', exact: true }).click()
  await page.getByText('Sign in to start').waitFor()
  await screenshot('2-sign-in')
  const popupOpened = page.waitForEvent('popup')
  await page.getByRole('button', { name: 'Sign in with Google' }).last().click()
  const popup = await popupOpened
  await popup.waitForLoadState()
  await popup.getByText('Add new account').click()
  await popup.getByText('Auto-generate user information').click()
  await popup.getByText('Sign in with Google.com').click()
  await page.getByText('Sign in to start').waitFor({ state: 'hidden' })
  await page.getByRole('button', { name: 'Device settings' }).press('Enter')
  await page.getByRole('heading', { name: 'Devices' }).waitFor()
  await screenshot('3-devices')
  await page.getByRole('button', { name: 'Done' }).click()
  await page.getByText('Hold at either lock').waitFor()
  await page.getByRole('status').getByText('Moza R9').waitFor()
  await screenshot('4-drill')

  await steer(-1, 0)
  await page.getByText('HOLD AT THE LOCK').waitFor()
  await screenshot('5-countdown')
  await page.getByText('5 LOCKS TO GO').waitFor()
  for (const x of [1, -1, 1, -1, 1]) await steer(x)
  await page.getByText('Just now').waitFor()
  await screenshot('6-result')

  await expect(page.getByRole('heading', { level: 1 })).toHaveText(/\d+\.\d{3} s/)

  await page.getByRole('link', { name: 'All drills', exact: true }).click()
  await page.getByRole('region', { name: 'Leaderboard' }).getByText(/\d+\.\d{3} s/).waitFor()
  await screenshot('7-home-after-run')
})
