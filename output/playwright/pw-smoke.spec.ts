import { test, expect } from '@playwright/test'

test('web full path smoke and final unlock', async ({ page }) => {
  const errors: string[] = []
  const failedRequests: string[] = []

  page.on('pageerror', (error) => errors.push(`pageerror:${error.message}`))
  page.on('console', (message) => {
    if (message.type() === 'error' || message.type() === 'warning') {
      errors.push(`console:${message.type()}:${message.text()}`)
    }
  })
  page.on('requestfailed', (request) => {
    failedRequests.push(`${request.url()} ${request.failure()?.errorText ?? ''}`.trim())
  })

  await page.goto('http://127.0.0.1:4173/', { waitUntil: 'networkidle' })
  await page.evaluate(() => {
    localStorage.clear()
    sessionStorage.clear()
  })
  await page.reload({ waitUntil: 'networkidle' })

  await expect(page.getByRole('heading', { name: '规则怪谈' })).toBeVisible()
  await expect(page.locator('.scenario-card')).toHaveCount(4)
  await expect(page.locator('.scenario-card.is-locked')).toHaveCount(1)

  await page.getByRole('button', { name: '新游戏' }).first().click()

  for (let i = 0; i < 90; i += 1) {
    if (await page.locator('.ending-card').count()) break
    await expect(page.locator('.story-panel h1')).toBeVisible()
    await expect(page.locator('.choice-button').first()).toBeVisible()

    const imageOk = await page.locator('.scene-visual img').evaluate((image) => {
      const img = image as HTMLImageElement
      return img.complete && img.naturalWidth > 0
    })
    expect(imageOk).toBeTruthy()

    await page.locator('.choice-button').first().click()
    await page.waitForTimeout(80)
  }

  await expect(page.locator('.ending-card h1')).toBeVisible()
  await page.screenshot({ path: 'output/playwright/night1-ending.png', fullPage: true })
  await page.locator('[data-game-action="title"]').click()
  await expect(page.locator('.scenario-card.is-locked')).toHaveCount(0)
  await expect(page.getByRole('button', { name: '新游戏' }).nth(3)).toBeEnabled()

  expect(failedRequests).toEqual([])
  expect(errors).toEqual([])
})
