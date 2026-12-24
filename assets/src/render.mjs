// Redraws the README images: node assets/src/render.mjs   (needs ffmpeg and Playwright's browser)
import { chromium } from "playwright";
import { execFileSync } from "node:child_process";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { fileURLToPath } from "node:url";

const here = (p) => fileURLToPath(new URL(p, import.meta.url));
const FPS = 20;
const browser = await chromium.launch({ channel: process.env.CHANNEL });

const frames = mkdtempSync(`${tmpdir()}/ig-frames-`);
const page = await browser.newPage({ viewport: { width: 1200, height: 675 } });
await page.goto(`file://${here("./demo.html")}#render`);
const total = Math.round((await page.evaluate("DURATION")) * FPS);
for (let i = 0; i < total; i++) {
  await page.evaluate((t) => render(t), i / FPS);
  await page.screenshot({ path: `${frames}/${String(i).padStart(4, "0")}.png` });
}
execFileSync("ffmpeg", ["-v", "error", "-y", "-framerate", String(FPS), "-i", `${frames}/%04d.png`,
  "-vf", "split[a][b];[a]palettegen=max_colors=64[p];[b][p]paletteuse=dither=none", here("../demo.gif")]);

const figures = await browser.newPage({ viewport: { width: 1200, height: 800 }, deviceScaleFactor: 2 });
await figures.goto(`file://${here("./figures.html")}`);
for (const fig of await figures.locator(".fig").all()) {
  await fig.screenshot({ path: here(`../quietroom-${await fig.getAttribute("id")}.png`) });
}
await browser.close();
console.log(`${total} frames → assets/demo.gif, plus assets/quietroom-*.png`);
