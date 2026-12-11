# Solis Studio

Describe the shot, get the clip. An example app built on [Ice Lab](https://icelab.sh) that searches the videos in your own AWS S3 bucket, cuts the moments you pick, and gets them ready to send to your team.

Built with TanStack Start, React 19, TypeScript and [`@ice-lab/media`](https://www.npmjs.com/package/@ice-lab/media). It runs without an API key on a few royalty-free demo videos.

**[Try the demo](https://content-marketing-app.lois-z.workers.dev)**

![The home page: a search box and a friendly bucket](./docs/screenshots/01-campaign-brief.png)

## What it does

| On the page | Ice Lab API |
|---|---|
| **Describe the shot** and get the exact seconds that match | `POST /api/v1/search` |
| **Use this clip** cuts an MP4 of just those seconds | `POST /api/v1/clips` |
| **Write it for me** drafts a caption from what's in the video | `POST /api/v1/assets/{asset_id}/ask` |
| **Your bucket** reads videos where they are, without copying them | `GET /api/v1/storage/connections`, `POST /api/v1/ingest` with `storage_mode: "external_readonly"` |
| **On the lookout** checks every new video for the things you list | `/api/v1/monitors` |

Each of these is one server function in [`src/server/workflow.ts`](./src/server/workflow.ts).

| Send it to the team | On the lookout |
|---|---|
| ![Two picked clips with a caption](./docs/screenshots/03-review-card.png) | ![Things to look out for, and a video that matched](./docs/screenshots/04-ugc-scout.png) |

## Quickstart

### 1. Run the demo (no API key)

```sh
git clone https://github.com/icelab-research/content-marketing-app.git
cd content-marketing-app
pnpm install
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000).

### 2. Use your own bucket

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
  routes/index.tsx         # the page, and all of its state
  components/
    Hero.tsx               # search box and ideas to try
    ClipCard.tsx           # one match, plays only the matched seconds
    SendCard.tsx           # picked clips, caption, copy message
    BucketCard.tsx         # videos in the bucket
    LookoutCard.tsx        # monitors and the latest match
    BucketBuddy.tsx        # the mascot
  server/
    icelab-sdk.ts          # @ice-lab/media client (server only)
    workflow.ts            # server functions the page calls
    demo-catalog.ts        # demo videos and demo search
  styles.css               # colors, type and shadows
```

## Deploy to Cloudflare

```sh
pnpm exec wrangler login
pnpm run deploy
```

Without an API key the site runs on the demo videos. If you add one with `wrangler secret put ICELAB_API_KEY`, put a login in front first: anyone who can open the site can spend your credits.

## Verification

```sh
pnpm typecheck
pnpm build
pnpm dev &
node scripts/verify-and-screenshot.mjs
```

## Media attribution

Demo mode uses royalty-free lifestyle, skincare, unboxing, and creator studio clips served from [Mixkit](https://mixkit.co/license/#videoFree) under the Mixkit Free Video License.

## License

MIT
