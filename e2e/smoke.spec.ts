import { test, expect } from '@playwright/test'

const fakeAuth = `
export const getAuth = () => ({})
export class GoogleAuthProvider {}
export const onAuthStateChanged = (auth, callback) => callback({ uid: 'e2e', displayName: 'E2E', photoURL: null })
export const signInWithPopup = async () => ({})
export const signOut = async () => {}
`

const fakeFirestore = `
const noop = () => ({})
export const getFirestore = noop, collection = noop, doc = noop, query = noop, where = noop, orderBy = noop, limit = noop
export const onSnapshot = (query, callback) => { callback({ docs: [] }); return () => {} }
export const addDoc = async () => {}
export const setDoc = async () => {}
`

test('complete lock-to-lock drill', async ({ page }) => {
  await page.route(/\/deps\/firebase_auth\.js/, (route) => route.fulfill({ contentType: 'text/javascript', body: fakeAuth }))
  await page.route(/\/deps\/firebase_firestore\.js/, (route) => route.fulfill({ contentType: 'text/javascript', body: fakeFirestore }))
  await page.addInitScript(() => {
    const pad = { id: 'G29 (Vendor: 046d Product: c24f)', index: 0, axes: [0] }
    ;(window as any).steer = (x: number) => { pad.axes[0] = x }
    navigator.getGamepads = () => [pad as any]
  })

  const steer = async (x: number, ms = 150) => {
    await page.evaluate((x) => (window as any).steer(x), x)
    await page.waitForTimeout(ms)
  }

  await page.goto('/')
  await page.screenshot({ path: 'e2e/screenshots/1-home.png' })

  await page.getByRole('button', { name: 'Lock-to-Lock' }).click()
  await page.getByRole('button', { name: 'Start' }).click()
  await page.getByText('Hold at either lock').waitFor()
  await page.screenshot({ path: 'e2e/screenshots/2-drill.png' })

  await steer(-1, 3_800)
  for (const x of [1, -1, 1, -1, 1]) await steer(x)
  await page.getByRole('button', { name: 'Run again' }).waitFor()
  await page.screenshot({ path: 'e2e/screenshots/3-result.png' })

  await expect(page.getByRole('heading', { level: 1 })).toHaveText(/\d+\.\d{3} s/)
})
