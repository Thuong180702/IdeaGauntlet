/** Screenshot a self-contained HTML card. Uses installed Chrome or Edge, or Playwright's own Chromium. */
export async function renderPng(html: string): Promise<Uint8Array> {
  const { chromium } = await import("playwright");
  let lastError: unknown;
  for (const channel of ["chrome", "msedge", undefined]) {
    try {
      const browser = await chromium.launch({ headless: true, channel });
      try {
        const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 2 });
        await page.setContent(html);
        return await page.locator(".card").screenshot();
      } finally {
        await browser.close();
      }
    } catch (err) {
      lastError = err;
    }
  }
  throw lastError;
}
