import { chromium } from "playwright";
import { resolve } from "node:path";
import assert from "node:assert/strict";
const b = await chromium.launch();
try {
  const pg = await b.newPage({ viewport: { width: 1420, height: 960 } });
  const errors = [];
  pg.on("pageerror", (e) => {
    console.error(e);
    errors.push(e);
  });
  pg.on("console", (msg) => {
    if (msg.type() === "error") errors.push(msg.text());
  });
  await pg.route("http://local.test/**", (r) =>
    r.fulfill({
      path: resolve(
        "dist",
        decodeURIComponent(new URL(r.request().url()).pathname.slice(1)) ||
          "index.html",
      ),
    }),
  );
  await pg.goto("http://local.test/");
  await pg.waitForSelector(".barrow", { timeout: 5000 });
  await pg.evaluate(() => document.fonts.ready);
  if (process.env.SHOT) await pg.screenshot({ path: "/tmp/site.png" });
  await pg.getByText("Build details", { exact: true }).click();
  await pg.getByLabel("Tower", { exact: true }).selectOption("BananaFarm");
  await pg.keyboard.press("Escape");
  await pg.locator(".search input").fill("ninja 4-0-2");
  assert.equal(await pg.locator("tbody tr").count(), 1);
  const dl = pg.waitForEvent("download");
  await pg.getByText("Export CSV").click();
  assert.equal((await dl).suggestedFilename(), "PopIndex.csv");
  await pg.setViewportSize({ width: 390, height: 840 });
  for (const name of [
    "Round analyzer",
    "Best value",
    "Wombo combos",
    "Tower explorer",
  ]) {
    await pg.getByText(name, { exact: true }).first().click();
    await pg.locator("h1").filter({ hasText: name }).waitFor({ timeout: 4000 });
    if (name === "Round analyzer")
      await pg.getByLabel("Round", { exact: true }).selectOption("90");
    assert(
      await pg.evaluate(() => document.body.scrollWidth <= innerWidth),
      name,
    );
  }
  await pg.goto("file://" + resolve("dist/PopIndex.html"));
  await pg.waitForSelector(".barrow", { timeout: 4000 });
  assert(await pg.locator(".scene img").evaluate((el) => el.naturalWidth > 0));
  await pg.getByText("Tower builder", { exact: true }).click();
  await pg.locator(".unit").first().waitFor({ timeout: 3000 });
  assert.equal(await pg.locator(".unit").count(), 27);
  await pg.locator(".unit").filter({ hasText: "Ninja Monkey" }).click();
  assert.equal(await pg.locator(".showcase .path").innerText(), "0-0-0");
  await pg.getByText("Bloonjitsu", { exact: true }).click();
  await pg.getByText("Caltrops", { exact: true }).click();
  assert.equal(await pg.locator(".showcase .path").innerText(), "4-0-2");
  assert.equal(await pg.locator(".lane button:disabled").count(), 8);
  if (process.env.SHOT)
    await pg.screenshot({ path: "/tmp/mobile.png", fullPage: true });
  await pg.setViewportSize({ width: 1350, height: 890 });
  if (process.env.SHOT) await pg.screenshot({ path: "/tmp/builder.png" });
  for (const button of await pg.locator(".results button").all()) {
    await button.click();
    await pg.getByRole("dialog").waitFor({ timeout: 3000 });
    assert(
      await pg
        .locator(".modal")
        .innerText()
        .then((s) => s.includes("5,500") || s.includes("48.36")),
    );
    await pg.keyboard.press("Escape");
  }
  await pg.getByText("Reset upgrades").click();
  assert.equal(await pg.locator(".showcase .path").innerText(), "0-0-0");
  assert.deepEqual(errors, []);
} finally {
  await b.close();
}
