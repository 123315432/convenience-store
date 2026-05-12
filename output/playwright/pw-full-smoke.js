async (page) => {
  const out = { steps: [], errors: [], failedRequests: [] }

  page.on('pageerror', (error) => out.errors.push(`pageerror:${error.message}`))
  page.on('console', (message) => {
    if (message.type() === 'error' || message.type() === 'warning') {
      out.errors.push(`console:${message.type()}:${message.text()}`)
    }
  })
  page.on('requestfailed', (request) => {
    out.failedRequests.push(`${request.url()} ${request.failure()?.errorText ?? ''}`.trim())
  })

  await page.goto('http://127.0.0.1:4173/', { waitUntil: 'networkidle' })
  await page.evaluate(() => {
    localStorage.clear()
    sessionStorage.clear()
  })
  await page.reload({ waitUntil: 'networkidle' })

  out.steps.push({
    screen: 'title',
    cards: await page.locator('.scenario-card').count(),
    locked: await page.locator('.scenario-card.is-locked').count(),
    buttons: await page.locator('button').evaluateAll((buttons) => buttons.map((button) => ({
      text: button.textContent.trim(),
      disabled: button.disabled,
    }))),
  })

  await page.getByRole('button', { name: '新游戏' }).first().click()
  await page.waitForTimeout(250)

  for (let i = 0; i < 90; i += 1) {
    if (await page.locator('.flowchart-overlay').count()) {
      out.steps.push({
        i,
        flowchart: await page.locator('.flowchart-header h2').textContent().catch(() => 'flowchart'),
      })
      await page.locator('.flowchart-continue').click()
      await page.waitForTimeout(150)
    }

    if (await page.locator('.ending-card').count()) break
    const eventTitle = await page.locator('.story-panel h1').first().textContent().catch(() => null)
    const choices = await page.locator('.choice-button').count()
    const image = await page.locator('.scene-visual img').first().evaluate((element) => {
      const img = element
      return { src: img.getAttribute('src'), complete: img.complete, width: img.naturalWidth }
    }).catch(() => null)
    const unknown = (await page.locator('text=找不到事件').count()) > 0

    out.steps.push({ i, eventTitle, choices, image, unknown })
    if (unknown) throw new Error(`unknown event at ${eventTitle}`)
    if (!choices) throw new Error(`no visible choices at ${eventTitle}`)
    if (!image?.complete || !image.width) throw new Error(`image not loaded at ${eventTitle}: ${image?.src}`)

    await page.locator('.choice-button').first().click()
    await page.waitForTimeout(100)
  }

  const endingTitle = await page.locator('.ending-card h1').first().textContent().catch(() => null)
  out.steps.push({ endingTitle })
  if (!endingTitle) throw new Error('did not reach ending')

  await page.screenshot({ path: 'output/playwright/night1-ending.png', fullPage: true })
  await page.locator('[data-game-action="title"]').click()
  await page.waitForTimeout(350)
  out.steps.push({
    afterTitle: true,
    finalLocked: await page.locator('.scenario-card.is-locked').count(),
    finalButton: await page.getByRole('button', { name: '新游戏' }).nth(3).evaluate((button) => ({
      text: button.textContent.trim(),
      disabled: button.disabled,
    })).catch(() => null),
  })

  return out
}
