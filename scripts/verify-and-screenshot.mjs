import { mkdirSync } from "node:fs";
import { resolve } from "node:path";
import { chromium } from "playwright";

const BASE_URL = process.env.APP_URL || "http://127.0.0.1:3415";
const OUT_DIR = resolve(process.cwd(), "docs/screenshots");
mkdirSync(OUT_DIR, { recursive: true });

function assert(cond, msg) {
  if (!cond) throw new Error(`Assertion failed: ${msg}`);
}

async function run() {
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    permissions: ["clipboard-read", "clipboard-write"],
  });
  const page = await context.newPage();

  const consoleErrors = [];
  const pageErrors = [];
  page.on("console", (msg) => {
    if (msg.type() === "error") consoleErrors.push(msg.text());
  });
  page.on("pageerror", (err) => pageErrors.push(err.message));

  // 1. Load Campaign Brief hero view
  await page.goto(BASE_URL, { waitUntil: "networkidle" });
  await page.waitForSelector('h1, [role="tablist"]');
  await page.waitForTimeout(800);

  // Check zero horizontal overflow at 1440px
  const desktopOverflow = await page.evaluate(
    () => document.documentElement.scrollWidth > window.innerWidth,
  );
  assert(!desktopOverflow, "Desktop horizontal overflow detected");

  // Check images loaded
  const brokenImages = await page.evaluate(() =>
    Array.from(document.querySelectorAll("img"))
      .filter((img) => !img.complete || img.naturalWidth === 0)
      .map((img) => img.src),
  );
  assert(
    brokenImages.length === 0,
    `Broken images on Campaign Brief: ${brokenImages.join(", ")}`,
  );

  // Wait for primary <video> metadata so duration/frame is loaded
  await page.waitForFunction(() => {
    const v = document.querySelector("video");
    return v && v.readyState >= 1;
  }, { timeout: 15000 });

  // Verify keyboard ArrowRight seeking on the timeline slider
  const slider = page.getByRole("slider", { name: "Video timeline" });
  const beforeMs = Number(await slider.getAttribute("aria-valuenow"));
  await slider.focus();
  await page.keyboard.press("ArrowRight");
  await page.waitForTimeout(150);
  const afterMs = Number(await slider.getAttribute("aria-valuenow"));
  assert(
    afterMs > beforeMs,
    `Expected timeline slider ArrowRight to advance time (${beforeMs} -> ${afterMs})`,
  );

  // Run Ask this shoot so the hero screenshot shows grounded copy synthesis too
  await page.getByRole("button", { name: /Draft copy/i }).click();
  await page.waitForSelector("text=Grounded cut recommendation");
  await page.waitForTimeout(300);

  await page.screenshot({
    path: resolve(OUT_DIR, "01-campaign-brief.png"),
    fullPage: false,
  });

  // Cut a second moment to Review Card
  const cutButtons = page.getByRole("button", { name: /Cut rough cut/i });
  if ((await cutButtons.count()) > 0) {
    await cutButtons.first().click();
    await page.waitForTimeout(400);
  }

  // Send Ask copy to Review Card
  await page.getByRole("button", { name: /Use in review card/i }).click();
  await page.waitForSelector("text=Sent to review card");

  // 2. S3 Bucket tab (connected status + zero-copy external_readonly ingest)
  await page.getByRole("tab", { name: /S3 bucket/i }).click();
  await page.waitForSelector("text=Connected AWS S3 bucket");
  await page.waitForFunction(() =>
    Array.from(document.querySelectorAll("img")).every(
      (img) => img.complete && img.naturalWidth > 0,
    ),
  );
  await page.waitForTimeout(200);

  await page.screenshot({
    path: resolve(OUT_DIR, "02-s3-bucket.png"),
    fullPage: false,
  });

  // Trigger zero-copy ingest on an unindexed raw shoot
  const indexBtn = page.getByRole("button", { name: /Index in place/i }).first();
  await indexBtn.click();
  await page.waitForSelector("text=Searchable in place");
  await page.waitForTimeout(300);

  // Verify custom S3 key ingest preserves the new row (regression check)
  await page.getByLabel("S3 bucket key").fill("ugc/2026-q4/demo-qa.mp4");
  await page.getByRole("button", { name: /Ingest S3 key/i }).click();
  await page.waitForSelector("text=ugc/2026-q4/demo-qa.mp4");
  await page.waitForTimeout(250);

  // 3. Review Card tab (exported rough cuts + Slack/WhatsApp card)
  await page.getByRole("tab", { name: /Review card/i }).click();
  await page.waitForSelector("text=Exported rough cuts");
  await page.waitForTimeout(500);

  await page.screenshot({
    path: resolve(OUT_DIR, "03-review-card.png"),
    fullPage: false,
  });

  // Exercise Copy Slack message confirmation
  await page.getByRole("button", { name: /Copy Slack message/i }).click();
  await page.waitForSelector("text=Copied to clipboard");

  // Exercise WhatsApp toggle
  await page.getByRole("button", { name: "WhatsApp", exact: true }).click();
  await page.waitForSelector("text=WhatsApp · Creator Ops Group");

  // 4. UGC Scout tab (Monitors + Simulate new S3 upload)
  await page.getByRole("tab", { name: /UGC scout/i }).click();
  await page.waitForSelector("text=Always-on UGC scouts");
  await page.waitForTimeout(300);

  await page.getByRole("button", { name: /Simulate new S3 upload/i }).click();
  await page.waitForSelector("text=Devon — 9:16 vertical studio review");
  await page.waitForTimeout(400);

  await page.screenshot({
    path: resolve(OUT_DIR, "04-ugc-scout.png"),
    fullPage: false,
  });

  // Create a custom monitor
  await page
    .getByLabel(/Watch for this visual or spoken beat/i)
    .fill("creator mentions winter dry skin barrier");
  await page.getByRole("button", { name: /Add monitor/i }).click();
  await page.waitForSelector("text=creator-mentions-winter-dry-skin");

  // 5. Open native <dialog> SDK Trace drawer & screenshot
  await page.getByRole("button", { name: /SDK trace/i }).click();
  await page.waitForSelector("#sdk-drawer-title");
  await page.waitForTimeout(300);

  await page.screenshot({
    path: resolve(OUT_DIR, "05-sdk-trace-drawer.png"),
    fullPage: false,
  });

  // Dismiss via Escape key
  await page.keyboard.press("Escape");
  await page.waitForTimeout(200);
  const drawerStillOpen = await page.evaluate(() => {
    const d = document.querySelector("dialog");
    return Boolean(d && d.open);
  });
  assert(!drawerStillOpen, "SDK trace drawer did not close on Escape");

  // 6. Mobile viewport check (390x844) across Campaign brief and UGC scout
  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByRole("tab", { name: /UGC scout/i }).click();
  await page.waitForTimeout(300);
  const mobileScoutOverflow = await page.evaluate(
    () => document.documentElement.scrollWidth > window.innerWidth,
  );
  assert(!mobileScoutOverflow, "Mobile (390px) UGC scout horizontal overflow detected");

  await page.getByRole("tab", { name: /Campaign brief/i }).click();
  await page.waitForTimeout(400);
  const mobileOverflow = await page.evaluate(
    () => document.documentElement.scrollWidth > window.innerWidth,
  );
  assert(!mobileOverflow, "Mobile (390px) horizontal overflow detected");
  await page.screenshot({
    path: resolve(OUT_DIR, "06-mobile-campaign-brief.png"),
    fullPage: false,
  });

  await browser.close();

  assert(
    consoleErrors.length === 0,
    `Console errors found:\n${consoleErrors.join("\n")}`,
  );
  assert(
    pageErrors.length === 0,
    `Uncaught page errors found:\n${pageErrors.join("\n")}`,
  );

  console.log("ALL E2E CHECKS PASSED & 6 SCREENSHOTS SAVED TO docs/screenshots/");
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
