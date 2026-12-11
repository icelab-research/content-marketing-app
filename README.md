# Solis Studio — AI Content Marketing Workflow (Ice Lab + AWS S3)

A public reference app built with **TanStack Start, React 19, TypeScript, and `@ice-lab/media`** demonstrating an AI content-marketing video workflow powered by Ice Lab's zero-copy **AWS S3 data connector (`external_readonly`)**.

Clone and run it immediately in **Demo Mode** (backed by 7 curated royalty-free creator & studio clips with real video playback), or drop in your `ICELAB_API_KEY` to connect directly to your own private AWS S3 bucket.

![Campaign brief search and video preview stage](./docs/screenshots/01-campaign-brief.png)

## What this example demonstrates

A DTC brand keeps raw creator UGC and studio shoots in a private AWS S3 bucket (`s3://solis-raw-shoots/ugc/2026-q4/`). Marketers enter a campaign brief and move from raw footage to a Slack/WhatsApp-ready creative review card without uploading or copying a single source video file:

1. **Connected S3 bucket status** (`GET /api/v1/storage/connections`) — verify bucket, prefix, region, and `external_readonly` zero-copy status without exposing AWS credentials.
2. **Zero-copy S3 ingest** (`POST /api/v1/ingest` with `storage_mode: "external_readonly"`) — index raw takes directly from S3 in place (`pending → indexing → ready`).
3. **Brief → Visual + spoken moment search** (`POST /api/v1/search`) — find exact timestamped moments matching visual actions, spoken lines, and on-screen text, with safe `Idempotency-Key` retries.
4. **Grounded hook & caption drafting** (`POST /api/v1/assets/{asset_id}/ask`) — stream cited moments and social copy grounded directly in a shoot's frames and transcript.
5. **Instant MP4 rough-cut export & review card** (`POST /api/v1/clips`) — cut free standalone H.264/AAC MP4 rough cuts (1-hour pre-signed URLs) and assemble a Slack or WhatsApp creative review brief.
6. **Always-on UGC scout** (`POST / PATCH / GET /api/v1/monitors`) — watch newly indexed S3 uploads automatically and turn matched events into rough cuts in one click.

Every action in the UI records the exact copyable `@ice-lab/media` TypeScript call in the built-in **SDK trace** slide-over drawer.

## Screenshots

| S3 bucket (`external_readonly`) | Review card (Slack / WhatsApp + MP4 cuts) |
|---|---|
| ![Connected AWS S3 bucket](./docs/screenshots/02-s3-bucket.png) | ![Exported rough cuts and Slack review card](./docs/screenshots/03-review-card.png) |

| Always-on UGC scout (Monitors) | Live TypeScript SDK trace drawer |
|---|---|
| ![Always-on UGC monitors and matched feed](./docs/screenshots/04-ugc-scout.png) | ![Copyable @ice-lab/media SDK trace drawer](./docs/screenshots/05-sdk-trace-drawer.png) |

## Quickstart

### 1. Run immediately in Demo Mode (no API key required)

```sh
git clone https://github.com/icelab-research/content-marketing-app.git
cd content-marketing-app
pnpm install
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000).

### 2. Connect to your own Ice Lab organization & AWS S3 bucket (Live SDK Mode)

1. Connect your private AWS S3 bucket in **Ice Lab Console → Organization Settings → Data connectors** (read-only IAM user with `s3:GetObject`, `s3:ListBucket`, and `s3:GetBucketLocation`).
2. Copy `.env.example` to `.env` and add your API key:

```sh
cp .env.example .env
```

```env
ICELAB_API_KEY=sk_live_...
ICELAB_BASE_URL=https://api.icelab.sh
ICELAB_INDEX=ugc-q4-launch
```

3. Restart `pnpm dev`. All Ice Lab API calls execute inside TanStack Start server functions (`src/server/workflow.ts`), so `ICELAB_API_KEY` never reaches the browser.

## End-to-end TypeScript SDK flow

```ts
import { IceLabMedia } from "@ice-lab/media";

const client = new IceLabMedia({
  apiKey: process.env.ICELAB_API_KEY!,
});

// 1. Confirm connected zero-copy AWS S3 bucket
const { connections } = await client.listStorageConnections();

// 2. Index raw creator footage in place without copying bytes
const { task_id } = await client.ingest({
  source: "s3",
  bucket_key: "ugc/2026-q4/couple-package-unboxing-reaction.mp4",
  storage_mode: "external_readonly",
  asset_id: "unboxing-reaction-01",
  index: "ugc-q4-launch",
  tags: ["ugc", "unboxing", "hook"],
});
const task = await client.pollTask(task_id, { intervalMs: 2_000 });
if (task.status === "failed") throw new Error(task.error);

// 3. Search a campaign brief across visual + spoken moments
const { results } = await client.search(
  {
    query: "15s TikTok launch hook showing unboxing reaction and product close-up",
    index: "ugc-q4-launch",
    types: ["video", "transcript"],
    threshold: 0.65,
    limit: 12,
  },
  { idempotencyKey: crypto.randomUUID() },
);

// 4. Draft grounded hook & caption from the top shoot (SSE)
for await (const evt of client.askAsset(results[0]!.asset_id!, {
  question: "Draft a 15-second TikTok hook grounded in what happens on camera.",
  index: "ugc-q4-launch",
})) {
  if (evt.event === "text") process.stdout.write(evt.data.text);
}

// 5. Cut a standalone MP4 rough cut (free)
const clip = await client.createClip({
  asset_id: results[0]!.asset_id!,
  index: "ugc-q4-launch",
  start_ms: results[0]!.start_ms,
  end_ms: results[0]!.end_ms,
});

// 6. Keep scouting newly uploaded S3 takes automatically
await client.createMonitor({
  text: "creator opens package with genuine surprise reaction",
  slug: "unboxing-reaction-hook",
  index: "ugc-q4-launch",
  threshold: 0.72,
});
```

## Project structure

```text
src/
  routes/
    __root.tsx           # TanStack Start document shell & typography
    index.tsx            # 4-stage content-marketing workbench
  server/
    icelab-sdk.ts        # @ice-lab/media client wrapper (server-only)
    workflow.ts          # TanStack Start createServerFn handlers
    demo-catalog.ts      # Curated royalty-free Mixkit clips & brief scorer
  components/
    TopBar.tsx           # Navigation tabs, S3 bucket pill, Demo/Live switch
    BriefSearchPanel.tsx # Campaign brief composer, ranked hits, video stage, Ask Video
    S3BucketPanel.tsx    # Connected bucket summary & zero-copy external_readonly ingest
    ReviewCardPanel.tsx  # Exported MP4 rough cuts + Slack / WhatsApp review card
    UgcScoutPanel.tsx    # Always-on monitors + matched S3 upload feed
    SdkTraceDrawer.tsx   # Native <dialog> slide-over trace of live SDK snippets
docs/
  screenshots/           # Verified desktop & mobile screenshots
  aws-s3-content-marketing.mdx  # Ready-to-drop docs.icelab.sh sub-page draft
scripts/
  verify-and-screenshot.mjs     # Headless Playwright E2E + screenshot capture
```

## Verification

```sh
pnpm typecheck
pnpm build
pnpm dev &
APP_URL=http://127.0.0.1:3000 node scripts/verify-and-screenshot.mjs
```

## Media attribution

Demo mode uses royalty-free lifestyle, skincare, unboxing, and creator studio clips served from [Mixkit](https://mixkit.co/license/#videoFree) under the Mixkit Free Video License.

## License

MIT
