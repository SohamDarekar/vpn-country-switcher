// Playwright screenshots of the prototype against tools/dev_server.py (fake stack).
//   node scripts/screenshots.mjs [baseUrl]      (SHOT_SIZE=iphone|laptop limits it to one size)
// Saves docs/screenshots/<size>-<theme>-<name>.png for iPhone (393x852 @3x) and laptop (1440x900).
import { chromium } from "playwright";
import { mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const base = process.argv[2] || "http://127.0.0.1:8765";
const out = join(dirname(fileURLToPath(import.meta.url)), "../../docs/screenshots");
mkdirSync(out, { recursive: true });

const SIZES = [
  { name: "iphone", viewport: { width: 393, height: 852 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true },
  { name: "laptop", viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 },
].filter((s) => !process.env.SHOT_SIZE || s.name === process.env.SHOT_SIZE);

async function api(page, path, body) {
  return page.evaluate(async ([p, b]) => {
    const r = await fetch(p, b === undefined ? {} : { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(b) });
    return r.json();
  }, [path, body]);
}

async function shot(page, size, name, full = false) {
  for (const theme of ["light", "dark"]) {
    await page.emulateMedia({ colorScheme: theme, reducedMotion: "reduce" });
    await page.waitForTimeout(150);
    await page.screenshot({ path: join(out, `${size}-${theme}-${name}.png`), fullPage: full });
  }
}

async function waitDone(page) {
  await page.waitForTimeout(1000);
  for (let i = 0; i < 180; i++) {
    const r = await api(page, "/api/status");
    if (!r.busy) break;
    await page.waitForTimeout(1000);
  }
  await page.waitForSelector(".result", { timeout: 10000 }).catch(() => undefined);
  await page.waitForTimeout(800);
}

async function switchTo(page, country, scenario) {
  await api(page, "/api/dev/scenario", { name: scenario });
  await page.goto(`${base}/locations`);
  await page.fill("#country-search", country);
  await page.locator(".row", { hasText: country }).first().click();
  await page.waitForSelector(".sheet");
  await page.locator(".sheet .btn-primary").click();
  await page.waitForURL(/\/switch/);
}

const exe = process.env.CHROMIUM || undefined;
const browser = await chromium.launch(exe ? { executablePath: exe } : {});
for (const s of SIZES) {
  const ctx = await browser.newContext({ ...s, colorScheme: "light", reducedMotion: "reduce" });
  const page = await ctx.newPage();
  await page.goto(base);
  await page.waitForSelector("#password");
  await shot(page, s.name, "01-login");
  await page.fill("#password", "devpassword");
  await page.click("button[type=submit]");
  await page.waitForSelector(".hero-country");
  await page.waitForSelector(".fact .small", { timeout: 15000 }).catch(() => undefined);
  await shot(page, s.name, "02-home", true);

  await page.goto(`${base}/locations`);
  await page.waitForSelector(".letter-group");
  await shot(page, s.name, "03-locations");
  await page.fill("#country-search", "ind");
  await shot(page, s.name, "04-search");

  // Confirmation for a virtual location
  await page.fill("#country-search", "India");
  await page.locator(".row", { hasText: "India" }).first().click();
  await page.waitForSelector(".sheet");
  await shot(page, s.name, "05-confirm-virtual");
  await page.locator(".sheet .btn-secondary").click();

  // Slow switch: progress mid-way, then virtual success
  await switchTo(page, "India", "slow");
  await page.waitForSelector(".stage.active", { timeout: 20000 });
  await page.waitForTimeout(4000);
  await shot(page, s.name, "06-progress-restarting");
  await page.waitForFunction(() => document.querySelector(".stage.active .stage-title")?.textContent?.startsWith("Checking"), null, { timeout: 60000 });
  await page.waitForTimeout(2500);
  await shot(page, s.name, "07-progress-verifying");
  await waitDone(page);
  await shot(page, s.name, "08-result-virtual", true);
  await page.locator("details.log summary").click();
  await shot(page, s.name, "09-result-details", true);

  await page.goto(base);
  await page.waitForSelector(".hero-country");
  await page.waitForTimeout(1500);
  await shot(page, s.name, "10-home-virtual", true);

  await switchTo(page, "Japan", "success");
  await waitDone(page);
  await shot(page, s.name, "11-result-success", true);

  await switchTo(page, "New Zealand", "fail");
  await waitDone(page);
  await shot(page, s.name, "12-result-rolled-back", true);

  await switchTo(page, "Hong Kong", "rollback_failed");
  await waitDone(page);
  await shot(page, s.name, "13-result-rollback-failed", true);

  await api(page, "/api/dev/scenario", { name: "idle" });
  await page.goto(`${base}/activity`);
  await page.waitForSelector(".entry");
  await shot(page, s.name, "14-activity", true);

  await page.goto(`${base}/settings`);
  await page.waitForSelector(".row-title");
  await page.waitForTimeout(800);
  await shot(page, s.name, "15-settings", true);

  // Back to Japan-ish healthy state for the next size
  await switchTo(page, "Singapore", "idle");
  await waitDone(page);
  await ctx.close();
  console.log(`done ${s.name}`);
}
await browser.close();
