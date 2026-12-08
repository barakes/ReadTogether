import { expect, test, type Page } from '@playwright/test'

// The app as a child and a parent use it: pick a friend, play a world to its sticker, move up a level,
// open the parent area, and keep working offline.

test.beforeEach(async ({ page }) => {
  // No account and no server: the app has to work without them.
  await page.route('**/api/**', (route) => route.abort())
})

async function pickFriend(page: Page) {
  await page.goto('/')
  await expect(page.getByRole('heading', { name: 'מִי יְשַׂחֵק אִתְּכֶם?' })).toBeVisible()
  await page.locator('.world.friend').first().click()
  await expect(page.getByText('בְּאֵיזֶה עוֹלָם מְשַׂחֲקִים?')).toBeVisible()
}

const openWorld = (page: Page, title: string) => page.locator('.world', { hasText: title }).click()
const finished = (page: Page) => page.getByRole('heading', { name: 'סִיַּמְתֶּם!' })

/** Cards are tried one after another, the way a child who doesn't know would: a wrong one fades, so the right one is found. */
async function playCardsToTheEnd(page: Page) {
  const until = Date.now() + 70_000
  while (Date.now() < until && !(await finished(page).isVisible())) {
    if (await page.locator('.card.right').isVisible()) {
      await page.waitForTimeout(200) // "well done!", then the next round
      continue
    }
    const card = page.locator('.cards .card:not(.faded)').first()
    if (await card.isEnabled().catch(() => false)) await card.click({ timeout: 2000 }).catch(() => {})
    await page.waitForTimeout(150)
  }
  await expect(finished(page)).toBeVisible()
}

test('a first visit: pick a friend, and the worlds are there in their groups', async ({ page }) => {
  await pickFriend(page)
  await expect(page.locator('.world-group')).toHaveCount(3)
  await expect(page.locator('.world-group .world')).toHaveCount(9)
  // The friend is remembered.
  await page.reload()
  await expect(page.getByText('בְּאֵיזֶה עוֹלָם מְשַׂחֲקִים?')).toBeVisible()
})

test('listen and pick: from the first syllable to a sticker in the album', async ({ page }) => {
  await pickFriend(page)
  await openWorld(page, 'שׁוֹמְעִים וּבוֹחֲרִים')
  await expect(page.locator('.cards .card')).toHaveCount(3)
  await playCardsToTheEnd(page)
  await expect(page.getByLabel('מדבקה חדשה')).toBeVisible()
  await expect(page.getByRole('button', { name: 'לָאַלְבּוֹם (1)' })).toBeVisible()

  // The sticker is kept.
  await page.reload()
  await page.locator('.album-button').click()
  await expect(page.getByText('1 מַדְבֵּקוֹת')).toBeVisible()
})

test('read aloud: every word read right, and the next practice is a level up', async ({ page }) => {
  await pickFriend(page)
  const tile = page.locator('.world', { hasText: 'קוֹרְאִים בְּקוֹל' })
  await expect(tile).toContainText('שָׁלָב 1')
  await tile.click()
  const right = page.getByRole('button', { name: '✓ קרא נכון' })
  for (let word = 0; word < 6; word++) {
    await expect(right).toBeEnabled({ timeout: 15_000 })
    await right.click()
  }
  await expect(finished(page)).toBeVisible({ timeout: 15_000 })
  await expect(page.getByText('עֲלִיתֶם לְשָׁלָב 2!')).toBeVisible()
  await page.getByRole('button', { name: 'לְכָל הָעוֹלָמוֹת' }).click()
  await expect(tile).toContainText('שָׁלָב 2')
})

test('read aloud: "again" splits the word into syllables, then the word is heard', async ({ page }) => {
  await pickFriend(page)
  await openWorld(page, 'קוֹרְאִים בְּקוֹל')
  const again = page.getByRole('button', { name: '↻ עוד פעם' })
  await again.click()
  await expect(page.locator('.read-word .part').first()).toBeVisible()
  expect(await page.locator('.read-word .part').count()).toBeGreaterThanOrEqual(2)
  await again.click()
  await expect(page.getByText('שמעתם את המילה.')).toBeVisible()
})

test('the parent area opens only when held, and links to the privacy page', async ({ page }) => {
  await pickFriend(page)
  const gate = page.getByRole('button', { name: 'אזור ההורים: להחזיק לחוץ שתי שניות' })

  // A quick tap (a child's) does nothing.
  await gate.click()
  await page.waitForTimeout(500)
  await expect(page.getByText('על "קוראים ביחד"')).toBeHidden()

  // Held for two seconds, it opens.
  await gate.hover()
  await page.mouse.down()
  await page.waitForTimeout(2300)
  await page.mouse.up()
  await expect(page.getByText('על "קוראים ביחד"')).toBeVisible()

  await page.getByRole('link', { name: 'כל הפרטים: מה נשמר, איפה ואיך מוחקים' }).click()
  await expect(page.getByRole('heading', { name: 'פרטיות', level: 1 })).toBeVisible()
  await expect(page.getByRole('link', { name: 'korimbeyachad@gmail.com' })).toBeVisible()
})

test('after the first visit it works offline: the page, and a world with its sounds', async ({ page, context }) => {
  await pickFriend(page)
  // Wait until the service worker has kept everything and runs the page.
  await page.evaluate(() => navigator.serviceWorker.ready)
  await page.reload()
  await expect.poll(() => page.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true)

  await context.setOffline(true)
  await page.reload()
  await expect(page.getByText('בְּאֵיזֶה עוֹלָם מְשַׂחֲקִים?')).toBeVisible()
  // A sound file comes from the device, not the internet.
  const ok = await page.evaluate(() => fetch('/audio/line-yes.mp3').then((r) => r.ok))
  expect(ok).toBe(true)
  await openWorld(page, 'קוֹרְאִים בְּקוֹל')
  await expect(page.locator('.read-word .word')).toBeVisible()
})

test("a signed-in child's levels, hidden worlds and album come from the server, as on their other devices", async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('readtogether.token', 'test-token')
    localStorage.setItem('readtogether.theme', 'animals')
  })
  const sent: string[] = []
  await page.route('**/api/**', async (route) => {
    const url = new URL(route.request().url())
    sent.push(`${route.request().method()} ${url.pathname}`)
    if (url.pathname === '/api/children') return route.fulfill({ json: [{ id: 1, nickname: 'נועה', theme: 'animals' }] })
    if (url.pathname === '/api/children/1/progress')
      return route.fulfill({
        json: { levels: { read: 3 }, album: [{ world: 'listen', theme: 'space' }, { world: 'twins', theme: null }], hidden: ['match'] },
      })
    return route.fulfill({ status: 204 })
  })
  await page.goto('/')
  await expect(page.getByText('שָׁלוֹם, נועה!')).toBeVisible()
  await expect(page.locator('.world', { hasText: 'קוֹרְאִים בְּקוֹל' })).toContainText('שָׁלָב 3')
  await expect(page.locator('.album-button')).toContainText('(2)')
  // The parent hid one world on another device.
  await expect(page.locator('.world-group .world')).toHaveCount(8)

  // A practice here: its sticker joins the album, and it's sent with the friend it was played with.
  await openWorld(page, 'קוֹרְאִים בְּקוֹל')
  const right = page.getByRole('button', { name: '✓ קרא נכון' })
  for (let word = 0; word < 6; word++) {
    await expect(right).toBeEnabled({ timeout: 15_000 })
    await right.click()
  }
  await expect(finished(page)).toBeVisible({ timeout: 15_000 })
  await expect(page.getByRole('button', { name: 'לָאַלְבּוֹם (3)' })).toBeVisible()
  await expect.poll(() => sent).toContain('POST /api/children/1/practices')
  // Every word right: a level up, sent too.
  await expect.poll(() => sent).toContain('PUT /api/children/1/levels/read')
})

test('signing in: a slow server says it is waking, and the only child is picked', async ({ page }) => {
  await page.route('**/api/**', async (route) => {
    const path = new URL(route.request().url()).pathname
    if (path === '/api/sessions') {
      await new Promise((r) => setTimeout(r, 5500)) // the server is asleep, and wakes
      return route.fulfill({ json: { token: 'test-token' } })
    }
    if (path === '/api/me') return route.fulfill({ json: { email: 'parent@example.com' } })
    if (path === '/api/children') return route.fulfill({ json: [{ id: 5, nickname: 'נועה', theme: 'sport' }] })
    if (path === '/api/children/5/progress') return route.fulfill({ json: { levels: {}, album: [] } })
    return route.fulfill({ status: 204 })
  })
  await pickFriend(page)
  const gate = page.getByRole('button', { name: 'אזור ההורים: להחזיק לחוץ שתי שניות' })
  await gate.hover()
  await page.mouse.down()
  await page.waitForTimeout(2300)
  await page.mouse.up()
  await page.getByLabel('מייל').fill('parent@example.com')
  await page.getByLabel('סיסמה').fill('a-good-password')
  await page.getByRole('button', { name: 'כניסה', exact: true }).click()
  // A slow answer explains itself, so the parent doesn't think it's stuck.
  await expect(page.getByText('השרת מתעורר אחרי מנוחה.')).toBeVisible({ timeout: 5000 })
  await expect(page.getByRole('button', { name: /נועה/ })).toHaveAttribute('aria-pressed', 'true')
  expect(await page.evaluate(() => localStorage.getItem('readtogether.child'))).toBe('5')
})
