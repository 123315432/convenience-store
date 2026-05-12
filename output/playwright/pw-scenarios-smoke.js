async (page) => {
  const out = { scenarios: [], errors: [], failedRequests: [] }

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
    localStorage.setItem('convenience-store.cross-scenario.v1', JSON.stringify({
      night1_store: { ending: 'death', awareness: 40, flags: ['fatal_event'] },
      night2_hospital: { ending: 'redemption', awareness: 72, flags: ['old_man_acknowledged'] },
      night3_funeral: { ending: 'redemption', awareness: 74, flags: ['n3_old_man_released'] },
    }))
  })
  await page.reload({ waitUntil: 'networkidle' })

  async function closeFlowchartIfPresent(scenarioOut) {
    if (await page.locator('.flowchart-overlay').count()) {
      scenarioOut.steps.push({ flowchart: await page.locator('.flowchart-header h2').textContent().catch(() => 'flowchart') })
      await page.locator('.flowchart-continue').click()
      await page.waitForTimeout(120)
    }
  }

  async function runScenario(id) {
    const scenarioOut = { id, steps: [] }
    await page.goto('http://127.0.0.1:4173/', { waitUntil: 'networkidle' })
    await page.locator(`[data-scenario="${id}"][data-mode="new"]`).click()
    await page.waitForTimeout(200)

    for (let i = 0; i < 100; i += 1) {
      await closeFlowchartIfPresent(scenarioOut)
      if (await page.locator('.ending-card').count()) break

      const eventTitle = await page.locator('.story-panel h1').first().textContent().catch(() => null)
      const choices = await page.locator('.choice-button').count()
      const image = await page.locator('.scene-visual img').first().evaluate((element) => {
        const img = element
        return { src: img.getAttribute('src'), complete: img.complete, width: img.naturalWidth }
      }).catch(() => null)
      const unknown = (await page.locator('text=找不到事件').count()) > 0

      scenarioOut.steps.push({ i, eventTitle, choices, image, unknown })
      if (unknown) throw new Error(`${id}: unknown event at ${eventTitle}`)
      if (!choices) throw new Error(`${id}: no visible choices at ${eventTitle}`)
      if (!image?.complete || !image.width) throw new Error(`${id}: image not loaded at ${eventTitle}: ${image?.src}`)

      await page.locator('.choice-button').first().click()
      await page.waitForTimeout(90)
    }

    scenarioOut.endingTitle = await page.locator('.ending-card h1').first().textContent().catch(() => null)
    if (!scenarioOut.endingTitle) throw new Error(`${id}: did not reach ending`)
    out.scenarios.push(scenarioOut)
    await page.locator('[data-game-action="title"]').click()
    await page.waitForTimeout(200)
  }

  await runScenario('night2_hospital')
  await runScenario('night3_funeral')
  await runScenario('night4_archive')

  return out
}
