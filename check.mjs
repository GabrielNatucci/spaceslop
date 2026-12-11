import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH,
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const page = await browser.newPage({
    viewport: { width: 1000, height: 650 },
  });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e));
  await page.goto(new URL("dist/index.html", import.meta.url).href);
  await page.waitForSelector("#view canvas");
  await page.keyboard.down("w");
  await page.waitForFunction(
    () => Number(document.getElementById("value").textContent) > 5,
  );
  await page.keyboard.up("w");
  await page.keyboard.press("Escape");
  await page.waitForSelector("dialog[open]");
  await page.keyboard.press("Escape");
  await page.keyboard.press("Tab");
  await page.locator("#list button").first().click();
  await page.waitForFunction(
    () => document.getElementById("count").textContent === "1 / 5",
    null,
    { timeout: 60000 },
  );
  await page.reload();
  await page.waitForSelector("#view canvas");
  assert.equal(await page.locator("#count").textContent(), "1 / 5");
  await page.setViewportSize({ width: 390, height: 844 });
  await page.screenshot({ path: "/tmp/portrait.png" });
  assert.deepEqual(errors, []);
  console.log("Flight, pause, map, approach and saved signal passed.");
} finally {
  await browser.close();
}
