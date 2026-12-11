// walks the whole demo in a real browser and saves the screenshots the readme
// and docs page use. needs the dev server: APP_URL=http://localhost:3000
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
import { resolve } from "node:path";
import { chromium } from "playwright";

const BASE_URL = process.env.APP_URL || "http://localhost:3000";
const OUT_DIR = resolve(process.cwd(), "docs/screenshots");
mkdirSync(OUT_DIR, { recursive: true });

const browser = await chromium.launch();
const context = await browser.newContext({
  viewport: { width: 1440, height: 900 },
  permissions: ["clipboard-read", "clipboard-write"],
});
const page = await context.newPage();
const problems = [];
// slow the server calls down a little so overlapping clicks really overlap
await page.route("**/_serverFn/**", async (route) => {
  await new Promise((done) => setTimeout(done, 300));
  await route.continue();
});
page.on("console", (msg) => msg.type() === "error" && problems.push(msg.text()));
page.on("pageerror", (error) => problems.push(error.message));

const button = (name) => page.getByRole("button", { name });
const section = (title) => page.locator("section", { has: page.getByRole("heading", { name: title, exact: true }) });
const shoot = async (target, name) => {
  await page.waitForTimeout(500);
  await target.screenshot({ path: resolve(OUT_DIR, name) });
};
const assertNoOverflow = async (label) =>
  assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${label} scrolls sideways`);

await page.goto(BASE_URL, { waitUntil: "networkidle" });
await assertNoOverflow("desktop");
await shoot(page, "01-campaign-brief.png");

// find: a real search, and one that should find nothing
const search = page.getByRole("searchbox");
await search.fill("purple elephant");
await button("Find clips").click();
await page.getByRole("heading", { name: "No luck this time" }).waitFor();
await button("Opening the box").click();
await page.getByRole("heading", { name: "Pick your favorites" }).waitFor();

// play stays inside the matched seconds
await button("Play The first open").click();
await page.waitForFunction(() => [...document.querySelectorAll("video")].some((v) => !v.paused && v.currentTime >= 1.5));
await button("Pause The first open").click();

// show more hands focus to the first new clip
await button("Show 2 more").press("Enter");
assert.match(await page.evaluate(() => document.activeElement.getAttribute("aria-label")), /^Play /);

// pick, write, copy
await button(/^Use this clip: The first open/).click();
await button(/^Use this clip: The whole kit/).click();
const send = section("Send it to the team");
await send.getByText("2 clips").waitFor();
await button("Write it for me").click();
await page.waitForFunction(() => document.querySelector("#caption").value.length > 20);
await shoot(send, "03-review-card.png");
await button("Copy message").click();
const copied = await page.evaluate(() => navigator.clipboard.readText());
assert.match(copied, /1\. The first open \(0:01 to 0:08\)\nhttps:/);
await button(/^Remove The whole kit/).click();
await send.getByText("1 clip", { exact: true }).waitFor();

// a written caption leaves with its clip
await button(/^Remove The first open/).click();
await button(/^Use this clip: The whole kit/).click();
await send.getByText("1 clip", { exact: true }).waitFor();
assert.equal(await page.getByLabel("Caption").inputValue(), "");

// add two videos at once, then find one
const bucket = section("Your bucket");
await shoot(bucket, "02-s3-bucket.png");
await button("Add Mirror check").click();
await button("Add Brushes, up close").click();
await page.waitForFunction(() => document.body.innerText.match(/\bReady\b/g)?.length === 6);
await search.fill("mirror");
await button("Find clips").click();
await page.getByRole("heading", { name: "Mirror check", level: 3 }).waitFor();

// lookout: add one, pause one, spot a new upload
const lookout = section("On the lookout");
await lookout.getByRole("textbox").fill("Someone laughing");
await lookout.getByRole("button", { name: "Add", exact: true }).click();
await page.getByRole("switch", { name: "Someone laughing" }).click();
await page.getByRole("switch", { name: "Someone laughing", checked: false }).waitFor();
// the built-in lookout is off, so only the one you wrote can spot it
await page.getByRole("switch", { name: "A creator recommending us" }).click();
await lookout.getByRole("textbox").fill("creator review");
await lookout.getByRole("button", { name: "Add", exact: true }).click();
await page.getByRole("switch", { name: "creator review" }).waitFor();
await button("Pretend a new video just landed").click();
await button(/^Use: Three weeks in/).waitFor();
await shoot(lookout, "04-ugc-scout.png");

// code drawer
await page.evaluate(() => scrollTo(0, 0));
await button("See the code").click();
await page.getByRole("heading", { name: "The code behind it" }).waitFor();
await shoot(page, "05-sdk-trace-drawer.png");
await page.keyboard.press("Escape");
await page.getByRole("dialog").waitFor({ state: "hidden" });

for (const width of [1024, 768, 390, 320]) {
  await page.setViewportSize({ width, height: 844 });
  await assertNoOverflow(`${width}px`);
}
await page.setViewportSize({ width: 390, height: 844 });
await page.goto(BASE_URL, { waitUntil: "networkidle" });
await shoot(page, "06-mobile-campaign-brief.png");

await browser.close();
assert.deepEqual(problems, [], "the browser reported errors");
console.log("All checks passed. 6 screenshots saved to docs/screenshots/");
