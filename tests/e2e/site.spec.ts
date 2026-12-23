import { expect, test, type Page } from '@playwright/test'

const press = (page: Page, name: string | RegExp) => page.getByRole('button', { name }).click()

// Anything the page logs as an error fails the test, apart from the AI routes saying they have no key
test.beforeEach(({ page }) => {
  page.on('pageerror', (e) => { throw e })
  page.on('console', (m) => {
    if (m.type() === 'error' && !/501/.test(m.text())) throw new Error(`Console: ${m.text()}`)
  })
})

async function setUp(page: Page) {
  await page.goto('/plan')
  await page.getByLabel('Your name').fill('Jon')
  await page.getByLabel('Their name').fill('Alex')
  await press(page, /^Next/)
  await press(page, 'Buying a home')
  await press(page, 'That’s me')
  await press(page, 'A comfortable mortgage')
  await press(page, 'Outdoor space')
  await page.getByLabel('Add a priority').fill('Somewhere for the piano')
  await page.getByLabel('Add a priority').press('Enter')
}

test('two people go from an empty page to their results', async ({ page }) => {
  await setUp(page)
  await press(page, 'That’s enough for now')
  await expect(page.getByLabel('Link for Alex')).toHaveValue(/\/plan#z/)
  await press(page, 'Pass this device to Alex')

  await press(page, 'I’m Alex, let’s go')
  await press(page, 'That’s me')
  // Alex can't take away what Jon added
  await expect(page.getByRole('button', { name: 'Remove Outdoor space' })).toHaveCount(0)
  await press(page, 'Natural light')
  await press(page, 'Rank the list')
  await press(page, 'Lock in my order')
  await press(page, 'Pass this device to Jon')

  await expect(page.getByRole('heading', { name: /Welcome back, Jon/ })).toBeVisible()
  await expect(page.getByText('Alex added this')).toBeVisible()
  await press(page, 'Rank the list')
  await press(page, 'Lock it in and see')
  await expect(page.getByRole('heading', { name: 'Both lists, side by side' })).toBeVisible()
  await expect(page.getByText('It couldn’t sort some of yours')).toBeVisible()

  // The decision goes into the address, so it survives a reload
  await page.getByLabel('What you decided').fill('Look at three places in March')
  await press(page, 'Save it')
  await expect(page.getByRole('button', { name: 'Saved' })).toBeVisible()
  await page.reload()
  await expect(page.getByLabel('What you decided')).toHaveValue('Look at three places in March')
  await expect(page.getByText('hasn’t seen this yet')).toHaveCount(0)
})

test('ranking works by dragging and from the keyboard', async ({ page }) => {
  await setUp(page)
  await press(page, 'That’s enough for now')
  await press(page, 'Pass this device to Alex')
  await press(page, 'I’m Alex, let’s go')
  await press(page, 'That’s me')
  await press(page, 'Rank the list')
  const grips = page.getByRole('button', { name: /Use the up and down arrow keys/ })
  const names = async () => (await grips.evaluateAll((g) => g.map((x) => x.getAttribute('aria-label')!.split(', number')[0])))
  const before = await names()

  await grips.first().focus()
  await page.keyboard.press('ArrowDown')
  await expect.poll(names).toEqual([before[1], before[0], before[2]])
  await expect(grips.nth(1)).toBeFocused()

  await page.waitForTimeout(500)
  const from = (await grips.nth(0).boundingBox())!
  const to = (await grips.nth(2).boundingBox())!
  await page.mouse.move(from.x + 10, from.y + 20)
  await page.mouse.down()
  await page.mouse.move(to.x + 10, to.y + 34, { steps: 14 })
  await page.mouse.up()
  await expect.poll(names).toEqual([before[0], before[2], before[1]])
})

test('a half-finished turn survives a reload', async ({ page }) => {
  await setUp(page)
  await page.reload()
  await expect(page.getByText('Somewhere for the piano')).toBeVisible()
})

test('writing it all in one go: checks first, and keeps the text if the AI fails', async ({ page }) => {
  await setUp(page)
  await press(page, 'That’s enough for now')
  await press(page, 'Back')
  await page.getByRole('tab', { name: 'All in one go' }).click()
  const box = page.getByLabel('Write out what matters to you')
  await box.fill('I want a dog and to be near my sister')
  await press(page, /Turn it into a list/)
  await expect(page.getByText('The AI isn’t answering right now')).toBeVisible()
  await expect(box).toHaveValue(/near my sister/)

  await page.route('**/api/extract', (r) => r.fulfill({ json: { priorities: ['A dog', 'Being near my sister'] } }))
  await press(page, /Turn it into a list/)
  await page.getByLabel('Priority 1').fill('Two dogs')
  await press(page, 'Add 2')
  await expect(page.getByText('Two dogs')).toBeVisible()
  await expect(page.getByText('Being near my sister')).toBeVisible()
})

test('describing yourself changes only what you mentioned', async ({ page }) => {
  await page.route('**/api/character', (r) => r.fulfill({ json: { parts: { hair: 6, glasses: 1 } } }))
  await page.goto('/plan')
  await page.getByLabel('Your name').fill('Jon')
  await page.getByLabel('Their name').fill('Alex')
  await press(page, /^Next/)
  await press(page, 'Skip this')
  const before = await page.getByRole('button', { name: 'Pink', exact: true }).getAttribute('aria-pressed')
  await page.getByLabel('Or describe yourself').fill('Curly hair and round glasses')
  await press(page, 'Make me with AI')
  await expect(page.getByRole('button', { name: 'Curls' })).toHaveAttribute('aria-pressed', 'true')
  expect(await page.getByRole('button', { name: 'Pink', exact: true }).getAttribute('aria-pressed')).toBe(before)
  await page.getByRole('tab', { name: 'Face' }).click()
  await expect(page.getByRole('button', { name: 'Round glasses' })).toHaveAttribute('aria-pressed', 'true')
})

test('middle ground from AI goes out without names and comes back with them', async ({ page }) => {
  let sent = ''
  await page.route('**/api/talk', (r) => {
    sent = r.request().postData() ?? ''
    return r.fulfill({ json: { gaps: [{ question: '{B}, what would the first year look like?', middle: '{A} could read the plan.' }], draft: 'We’ll look at the plan in March.' } })
  })
  await page.goto('/example')
  await press(page, 'Find some middle ground with AI')
  await expect(page.getByText('Sam, what would the first year look like?')).toBeVisible()
  await expect(page.getByText('Robin could read the plan.')).toBeVisible()
  expect(sent).toContain('Starting a business')
  expect(sent).not.toMatch(/Robin|Sam/)
  await press(page, 'Draft one with AI')
  await expect(page.getByLabel('What you decided')).toHaveValue('We’ll look at the plan in March.')
})

test('without WebGL it all still works', async ({ page }) => {
  await page.addInitScript(() => {
    const get = HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, kind: string, ...rest: unknown[]) {
      return kind.startsWith('webgl') ? null : (get as (...a: unknown[]) => unknown).call(this, kind, ...rest)
    } as typeof get
  })
  page.removeAllListeners('console') // three.js reports the missing WebGL
  await page.goto('/example')
  await expect(page.getByText('68% the same order')).toBeVisible()
})

test('links from when this was Align still open', async ({ page }) => {
  const old = Buffer.from(JSON.stringify({ v: 1, goal: '', names: ['Kit', 'Lee'], items: [{ id: '1', text: 'A shed', by: 0 }], ranks: [null, null], avatars: ['01010', null] })).toString('base64url')
  await page.goto(`/align?demo#j${old}`)
  await expect(page.getByRole('heading', { name: /Hi Lee/ })).toBeVisible()
  expect(new URL(page.url()).pathname).toBe('/plan')
})

test('a cut-off link says so and offers a way on', async ({ page }) => {
  await page.goto('/plan#zdDBC')
  await expect(page.getByRole('heading', { name: 'That link is missing something' })).toBeVisible()
  await press(page, 'Start a new one')
  await expect(page.getByLabel('Your name')).toBeVisible()
})

test('an occasion page carries its goal into the plan', async ({ page }) => {
  await page.goto('/for/renovating')
  await page.getByRole('main').getByRole('link', { name: 'Start your two lists' }).first().click()
  await page.getByLabel('Your name').fill('Jon')
  await page.getByLabel('Their name').fill('Alex')
  await press(page, /^Next/)
  await expect(page.getByLabel('What you’re planning for')).toHaveValue('Renovating our home')
})

test('the PDF downloads', async ({ page }) => {
  await page.goto('/example')
  const download = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Download as a PDF' }).first().click()
  expect((await download).suggestedFilename()).toBe('two-lists-the-next-5-years.pdf')
  const mono = page.waitForEvent('download')
  await press(page, 'Black and white version')
  expect((await mono).suggestedFilename()).toBe('two-lists-the-next-5-years-black-and-white.pdf')
})

test('every page loads and fits the screen', async ({ page }) => {
  for (const path of ['/', '/how-it-works', '/example', '/privacy', '/for/a-big-move', '/plan']) {
    await page.goto(path)
    await expect(page.locator('h1')).toBeVisible()
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), path).toBeLessThanOrEqual(0)
  }
})

test('the AI routes turn away other sites', async ({ request, baseURL }) => {
  // With no key set they answer 501 before anything else, and never 200
  const res = await request.post(`${baseURL}/api/ideas`, { data: { goal: 'x' }, headers: { origin: 'https://example.com' } })
  expect([403, 501]).toContain(res.status())
})

test('ribbons on the home page stay joined to a row while it’s dragged', async ({ page }) => {
  await page.goto('/')
  const grip = page.getByRole('button', { name: /^One big trip/ })
  await grip.scrollIntoViewIfNeeded()
  const at = (await grip.boundingBox())!
  await page.mouse.move(at.x + 12, at.y + 25)
  await page.mouse.down()
  await page.mouse.move(at.x + 12, at.y + 65, { steps: 6 })
  const gap = () =>
    page.evaluate(() => {
      const path = document.querySelector('path[data-id="trip"]')!
      const area = path.closest('svg')!.getBoundingClientRect()
      const pill = document.querySelector('[data-pill="0trip"]')!.getBoundingClientRect()
      const top = Number(path.getAttribute('d')!.match(/^M[0.]+,(-?[\d.]+)/)![1])
      return Math.abs(area.top + (top / 5) * area.height - pill.top)
    })
  await expect.poll(gap).toBeLessThan(0.5)
  await page.mouse.move(at.x + 12, at.y + 100, { steps: 4 })
  await expect.poll(gap).toBeLessThan(0.5)
  await page.mouse.up()
})
