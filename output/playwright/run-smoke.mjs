import { readFile } from 'node:fs/promises'
import { chromium } from 'playwright'

async function loadSmokeFunction(path) {
  const source = await readFile(path, 'utf8')
  return Function(`return (${source})`)()
}

const browser = await chromium.launch({ headless: true })
const context = await browser.newContext({ viewport: { width: 1280, height: 800 } })
const page = await context.newPage()

try {
  const fullSmoke = await loadSmokeFunction('output/playwright/pw-full-smoke.js')
  const scenarioSmoke = await loadSmokeFunction('output/playwright/pw-scenarios-smoke.js')

  const night1 = await fullSmoke(page)
  const scenarios = await scenarioSmoke(page)

  console.log(JSON.stringify({ night1, scenarios }, null, 2))
} finally {
  await browser.close()
}
