import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH,
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const page = await browser.newPage({
    viewport: { width: 560, height: 350 },
  });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e));
  await page.goto(new URL("dist/index.html", import.meta.url).href);
  await page.waitForSelector("#view canvas");
  assert.equal(await page.locator("body").getAttribute("data-phase"), "pad");
  await page.keyboard.down("w");
  await page.waitForSelector('body[data-phase="ascent"]', {
    state: "attached",
  });
  await page.waitForFunction(
    () => Number(document.getElementById("value").textContent) > 5,
  );
  await page.keyboard.up("w");
  await page.keyboard.press("Escape");
  await page.waitForSelector("dialog[open]");
  await page.keyboard.press("Escape");
  await page.waitForSelector('body[data-phase="flight"]', {
    state: "attached",
    timeout: 60000,
  });
  await page.keyboard.down("Space");
  await page.waitForFunction(
    () => document.getElementById("value").textContent === "000",
  );
  await page.keyboard.up("Space");
  const heading = () =>
    page
      .locator(".label")
      .nth(2)
      .evaluate((el) => parseFloat(el.style.left));
  const start = await heading();
  // A finger moving right turns right. Holding it still must not keep turning.
  const session = await page.context().newCDPSession(page);
  const touch = (type, x) =>
    session.send("Input.dispatchTouchEvent", {
      type,
      touchPoints: x ? [{ x, y: 220 }] : [],
    });
  await touch("touchStart", 320);
  await touch("touchMove", 365);
  const frames = () =>
    page.evaluate(async () => {
      for (let i = 0; i < 8; i++) await new Promise(requestAnimationFrame);
    });
  await frames();
  const turned = await heading();
  assert.ok(turned < start - 20);
  await frames();
  assert.ok(Math.abs((await heading()) - turned) < 1);
  await touch("touchEnd");
  await page.keyboard.press("Tab");
  await page.locator("#list button").first().click();
  await page.waitForFunction(
    () => document.getElementById("count").textContent === "1 / 8",
    null,
    { state: "attached", timeout: 60000 },
  );
  await page.keyboard.press("l");
  await page.waitForSelector("body.landed", { state: "attached" });
  await page.keyboard.down("w");
  await page.waitForFunction(
    () => JSON.parse(localStorage.relics || "[]").includes(0),
    null,
    { timeout: 60000 },
  );
  await page.keyboard.up("w");
  await page.keyboard.press("l");
  assert.equal(await page.locator("body.landed").count(), 0);
  await page.keyboard.press("p");
  await page.locator("input[type=range]").fill("125");
  await page.getByText("Voltar à plataforma").click();
  await page.waitForSelector('body[data-phase="pad"]', { state: "attached" });
  await page.reload();
  await page.waitForSelector("#view canvas");
  assert.equal(await page.locator("#count").textContent(), "1 / 8");
  await page.setViewportSize({ width: 390, height: 844 });
  await page.screenshot({ path: "/tmp/portrait.png" });
  await page.locator("#depart").click();
  await page.waitForSelector('body[data-phase="ascent"]', {
    state: "attached",
  });
  await page.keyboard.press("p");
  assert.equal(await page.locator("output").textContent(), "125%");
  assert.deepEqual(errors, []);
  console.log(
    "Launch, touch steering, pause, map, saved signal, restart and sensitivity passed.",
  );
} finally {
  await browser.close();
}
