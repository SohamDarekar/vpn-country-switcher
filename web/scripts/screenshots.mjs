// Playwright screenshots of the UI against tools/dev_server.py (fake stack, fake addresses).
//   node scripts/screenshots.mjs [baseUrl]      (CHROMIUM=/path/to/chrome uses an installed browser)
// Saves docs/screenshots/<size>-<theme>-<name>.png. Restart the dev server first, so the history is fresh.
// Only the visible screen is captured. The run fails if the tab bar covers any content.
import { chromium } from "playwright";
import { mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const base = process.argv[2] || "http://127.0.0.1:8765";
const out = join(dirname(fileURLToPath(import.meta.url)), "../../docs/screenshots");
mkdirSync(out, { recursive: true });

const SIZES = {
  iphone: { viewport: { width: 430, height: 932 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true },
  laptop: { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 },
};

const browser = await chromium.launch(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {});

async function open(size, theme) {
  const ctx = await browser.newContext({ ...SIZES[size], colorScheme: theme, timezoneId: "UTC", reducedMotion: "reduce" });
  const page = await ctx.newPage();
  // Answer like the production app, which has no scenario route, so the dev button stays hidden.
  await page.route("**/api/dev/scenario", (r) => (r.request().method() === "GET" ? r.fulfill({ status: 404, json: {} }) : r.continue()));
  await page.goto(base);
  await page.fill("#password", "devpassword");
  await page.click("button[type=submit]");
  await page.waitForSelector(".hero-country");
  await page.waitForSelector(".fact .small");

  async function shot(name) {
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(300);
    const problems = await page.evaluate(() => {
      if (document.querySelector(".dev-fab")) return ["dev button is visible"];
      const bar = document.querySelector(".tabbar").getBoundingClientRect();
      if (!bar.height || document.querySelector(".sheet")) return []; // laptop, or a dialog above the tab bar
      const covered = (r) => r.height > 0 && r.bottom > bar.top && r.top < innerHeight;
      const found = [];
      const walker = document.createTreeWalker(document.querySelector(".main"), NodeFilter.SHOW_TEXT);
      while (walker.nextNode()) {
        const text = walker.currentNode;
        if (!text.data.trim() || !text.parentElement.checkVisibility()) continue;
        const range = document.createRange();
        range.selectNodeContents(text);
        if (covered(range.getBoundingClientRect())) found.push(`tab bar covers "${text.data}"`);
      }
      for (const e of document.querySelectorAll(".main :is(svg, img, .btn, .card, .group)")) {
        if (e.checkVisibility() && covered(e.getBoundingClientRect())) found.push(`tab bar covers ${e.className?.baseVal ?? e.className}`);
      }
      return found;
    });
    if (problems.length) throw new Error(`${size}-${theme}-${name}: ${problems.join("; ")}`);
    await page.screenshot({ path: join(out, `${size}-${theme}-${name}.png`) });
    console.log(`${size}-${theme}-${name}`);
  }

  async function confirm(country) {
    await page.goto(`${base}/locations`);
    await page.fill("#country-search", country);
    await page.locator(".row", { hasText: country }).first().click();
    await page.waitForSelector(".sheet");
  }

  async function switchTo(country, scenario) {
    await page.evaluate((name) => fetch("/api/dev/scenario", {
      method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name }),
    }), scenario);
    await confirm(country);
    await page.locator(".sheet .btn-primary").click();
    await page.waitForURL(/\/switch/);
  }

  return { page, shot, confirm, switchTo };
}

try {
  const [phone, dark, laptop] = await Promise.all([open("iphone", "light"), open("iphone", "dark"), open("laptop", "light")]);
  await Promise.all([phone.shot("home"), dark.shot("home"), laptop.shot("home")]);
  await laptop.page.goto(`${base}/activity`);
  await laptop.page.waitForSelector(".entry");
  await laptop.shot("activity"); // longer than a phone screen

  const { page, shot, confirm, switchTo } = phone;
  await page.goto(`${base}/locations`);
  await page.waitForSelector(".letter-group");
  await page.fill("#country-search", "an");
  await shot("search");
  await confirm("India");
  await shot("confirm-virtual");

  await switchTo("New Zealand", "fail");
  await page.waitForSelector(".stage.active");
  await page.waitForSelector(".result", { timeout: 90000 });
  await page.waitForSelector(".tabbar .spin", { state: "detached" });
  // Taller than the screen: scroll to the end, less a few pixels if that avoids cutting an item at the top.
  await page.evaluate(() => {
    const items = [...document.querySelectorAll(".progress-head, .stage-icon, .stage-title, .stage-sub")];
    const max = document.documentElement.scrollHeight - innerHeight;
    for (let y = max; y >= max - 20; y--) {
      scrollTo(0, y);
      if (!items.some((e) => { const r = e.getBoundingClientRect(); return r.top < 2 && r.bottom > 0; })) return;
    }
    scrollTo(0, max);
  });
  await shot("rolled-back");

  await switchTo("India", "slow");
  await page.waitForFunction(() => document.querySelector(".stage.active .stage-title")?.textContent?.startsWith("Checking"), null, { timeout: 60000 });
  await page.waitForTimeout(2500);
  await shot("progress");
} finally {
  await browser.close();
}
