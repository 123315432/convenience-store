async (page) => {
  await page.goto('http://127.0.0.1:4173/')
  return await page.title()
}
