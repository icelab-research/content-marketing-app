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

// signed out: no videos, only the way in
await page.goto(BASE_URL, { waitUntil: "networkidle" });
assert.equal(await page.locator("video").count(), 0);
await assertNoOverflow("signed out");
await shoot(page, "01-sign-in.png");

// maya sees her three videos and nobody else's
await button(/^I'm Maya/).click();
const library = section("Your videos");
await library.getByRole("heading", { name: "Everyday coral makeup" }).waitFor();
assert.equal(await library.locator("video").count(), 3);
// the player knows each video's length before anyone presses play
await page.waitForFunction(() => [...document.querySelectorAll("video[controls]")].every((v) => v.duration > 60));
await shoot(page, "02-search.png");
await shoot(library, "03-library.png");

// find: something that isn't there, then something that is
const search = page.getByRole("searchbox");
await search.fill("grumpy elephant");
await button("Find clips").click();
await page.getByRole("heading", { name: "No luck this time" }).waitFor();
await search.fill("opening the parcel");
await button("Find clips").click();
await page.getByRole("heading", { name: "No luck this time" }).waitFor(); // that one is claire's
await page.locator('[aria-label="Ideas to try"] button[aria-disabled="false"]').first().waitFor();
await button("the finished hair").focus();
await page.keyboard.press("Enter");
// the idea keeps keyboard focus while the search runs
assert.equal(await page.evaluate(() => document.activeElement.textContent), "the finished hair");
const clips = section("Pick your favorites");
await clips.getByRole("heading", { name: "The finished hair" }).waitFor();

// play stays inside the matched seconds
await button("Play The finished hair").click();
await page.waitForFunction(() => [...document.querySelectorAll("video")].some((v) => !v.paused && v.currentTime >= 504), null, {
  timeout: 60_000,
});
await button("Pause The finished hair").click();

// a tag narrows the clips and the library, show more hands focus to the first new clip
await search.fill("close-up");
await button("Find clips").click();
await button(/^Show \d+ more$/).press("Enter");
assert.match(await page.evaluate(() => document.activeElement.getAttribute("aria-label")), /^Play /);
await page.getByLabel("Which videos").selectOption("hair");
await page.waitForFunction(() => document.querySelectorAll("video[controls]").length === 1);
await clips.getByText("Everyday coral makeup").first().waitFor({ state: "detached" });
await page.getByLabel("Which videos").selectOption("month:2026-11");
await library.getByRole("heading", { name: "The lavender farm" }).waitFor();
await page.getByLabel("Which videos").selectOption("");

// pick, write, copy
await search.fill("applying makeup");
await button("Find clips").click();
await button(/^Use this clip: Putting on eyeshadow/).click();
await button(/^Use this clip: Dabbing on lip tint/).click();
const send = section("Send it to the team");
await send.getByText("2 clips").waitFor();
await button("Write it for me").click();
await page.waitForFunction(() => document.querySelector("#caption").value.length > 20);
await shoot(send, "04-send.png");
await button("Copy message").click();
const copied = await page.evaluate(() => navigator.clipboard.readText());
assert.match(copied, /1\. Putting on eyeshadow \(3:16 to 3:26\)\nhttps:/);

// a written caption leaves with its clip
await button(/^Remove Putting on eyeshadow/).click();
await send.getByText("1 clip", { exact: true }).waitFor();
assert.equal(await page.getByLabel("Caption").inputValue(), "");

// claire can't cut maya's video, even by asking the server directly with maya's request
let cutRequest;
page.on("request", (request) => {
  if (request.method() === "POST" && request.postData()?.includes("start_ms")) cutRequest = request;
});
await button(/^Use this clip: Putting on eyeshadow/).click();
await send.getByText("2 clips").waitFor();
await button("Sign out").click();
await button(/^I'm Claire/).click();
await library.getByRole("heading", { name: "Yarn unboxing" }).waitFor();
assert.equal(await page.getByText("Everyday coral makeup").count(), 0);
const { "content-length": _length, cookie: _cookie, ...headers } = await cutRequest.allHeaders();
const asClaire = await context.request.post(cutRequest.url(), { headers, data: cutRequest.postData() });
const refusal = await asClaire.text();
assert.match(refusal, /isn't in your library/);
assert.doesNotMatch(refusal, /makeup-coral|commons/);

// the tutorial starts on whoever is signed in. switching changes the code and who can be found
const tutorial = section("Example: Build a content marketing app with us step by step");
await tutorial.getByText("Claire can find it").waitFor();
assert.equal(await tutorial.getByText("Hidden from Claire").count(), 2);
await button("Copy step 2").click();
const step = await page.evaluate(() => navigator.clipboard.readText());
assert.match(step, /tags: \["user:claire", "month:2026-12", "unboxing"\]/);
assert.doesNotMatch(step, /maya/i);
// "Copied" goes away when the code changes
await tutorial.getByRole("radio", { name: "Tessa" }).check({ force: true });
await button("Copy step 2").waitFor({ timeout: 1000 });
await shoot(tutorial, "05-step-by-step.png");

assert.match(await page.getByRole("link", { name: "See the code" }).getAttribute("href"), /^https:\/\/github\.com\//);

for (const width of [1024, 768, 390, 320]) {
  await page.setViewportSize({ width, height: 844 });
  await assertNoOverflow(`${width}px`);
}
await page.setViewportSize({ width: 390, height: 844 });
await page.goto(BASE_URL, { waitUntil: "networkidle" });
await shoot(page, "06-mobile.png");

await browser.close();
assert.deepEqual(problems, [], "the browser reported errors");
console.log("All checks passed. 6 screenshots saved to docs/screenshots/");
