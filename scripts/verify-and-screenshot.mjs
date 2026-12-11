// walks the whole app in a real browser and saves the screenshots the readme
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

// every search goes to ice lab, so this needs the videos indexed and tagged user:<folder>.
// the search lives in the url: a link opens it, and the back button goes back to it
await page.goto(`${BASE_URL}/?q=${encodeURIComponent("the finished hair")}`, { waitUntil: "networkidle" });
const search = page.getByRole("searchbox");
assert.equal(await search.inputValue(), "the finished hair");
const clips = section("Pick your favorites");
await button(/^Use this clip:/).first().waitFor({ timeout: 60_000 });
await search.fill("applying makeup");
await button("Find clips").click();
await page.waitForURL(/q=applying\+makeup|q=applying%20makeup/);
await page.goBack();
await page.waitForURL(/q=the\+finished\+hair|q=the%20finished%20hair/);
await page.waitForFunction(() => document.querySelector('input[type="search"]').value === "the finished hair");

// the ideas keep keyboard focus while the search runs
await page.locator('[aria-label="Ideas to try"] button[aria-disabled="false"]').first().waitFor();
await button("putting on eyeshadow").focus();
await page.keyboard.press("Enter");
assert.equal(await page.evaluate(() => document.activeElement.textContent), "putting on eyeshadow");
await page.waitForURL(/q=putting/);
await button(/^Use this clip:/).nth(1).waitFor({ timeout: 60_000 });
// maya only ever gets her own videos back
const mine = ["Everyday coral makeup", "Installing a wig", "The lavender farm"];
for (const heading of await clips.locator("h3").allTextContents()) assert(mine.includes(heading), `${heading} isn't maya's`);

// pick two, write, copy. each clip is a real cut from ice lab
let cutRequest;
page.on("request", (request) => {
  if (request.method() === "POST" && request.postData()?.includes("start_ms")) cutRequest ??= request;
});
await button(/^Use this clip:/).first().click();
await button(/^Added:/).first().waitFor({ timeout: 60_000 });
await button(/^Use this clip:/).first().click();
const send = section("Send it to the team");
await send.getByText("2 clips").waitFor({ timeout: 60_000 });
await button("Write it for me").click();
await page.waitForFunction(() => document.querySelector("#caption").value.length > 20, null, { timeout: 60_000 });
await shoot(send, "04-send.png");
await button("Copy message").click();
assert.match(await page.evaluate(() => navigator.clipboard.readText()), /1\. .+ \(\d+:\d\d to \d+:\d\d\)\nhttps:/);

// a written caption leaves with its clip
await send.getByRole("button", { name: /^Remove / }).first().click();
await send.getByText("1 clip", { exact: true }).waitFor();
assert.equal(await page.getByLabel("Caption").inputValue(), "");

// claire can't cut maya's video, even by asking the server directly with maya's request
await button("Sign out").click();
await button(/^I'm Claire/).click();
await library.getByRole("heading", { name: "Yarn unboxing" }).waitFor();
assert.equal(await page.getByText("Everyday coral makeup").count(), 0);
assert.equal(new URL(page.url()).search, "", "the last person's search went with them");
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
assert.match(step, /tags: +\["user:claire"\]/);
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
