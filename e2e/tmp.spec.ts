import { test } from '@playwright/test'
import { writeFileSync } from 'node:fs'
test('trace', async ({ page, request }) => {
  test.setTimeout(60_000)
  await page.addInitScript(() => {
    (globalThis as any).__FIREBASE_DEFAULTS__ = { emulatorHosts: { auth: '127.0.0.1:9099', firestore: '127.0.0.1:8085' } }
    const pad = { id: 'MOZA R9 Base (Vendor: 346e Product: 0002)', index: 0, axes: [0, -1, -1, -1, -1, -1] }
    navigator.getGamepads = () => { pad.axes[2] = (window as any).go ? 2 * (0.4 + 0.12 * Math.sin(performance.now() / 300)) - 1 : -1; return [pad as any] }
    Object.defineProperty(navigator, 'hid', { value: undefined })
  })
  await page.goto('/drills/slot-track-monza')
  const popupOpened = page.waitForEvent('popup')
  await page.getByRole('button', { name: 'Sign in with Google' }).last().click()
  const popup = await popupOpened
  await popup.getByText('Add new account').click()
  await popup.getByText('Auto-generate user information').click()
  await popup.getByText('Sign in with Google.com').click()
  await page.getByText('Hold the throttle').waitFor()
  await page.evaluate(() => { (window as any).go = true })
  await page.getByText('Just now').waitFor({ timeout: 45_000 })
  await page.waitForTimeout(500)
  const url = 'http://127.0.0.1:8085/v1/projects/simkata-21627/databases/(default)/documents/traces'
  writeFileSync('C:/Users/feelsgood/AppData/Local/Temp/claude/s/490085267576/scratchpad/phys/etrace.json', await (await request.get(url, { headers: { Authorization: 'Bearer owner' } })).text())
})
