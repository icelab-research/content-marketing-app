# Describe the shot. Get the clip.

An example app built with [Ice Lab](https://icelab.sh). Type what you need, and it finds the exact seconds in the videos you already have in AWS S3. Pick your favorites, add a caption and send them to your team.

**[Try it live](https://content-marketing-example.icelab.sh)**

[![The home page, with a search box and a smiling bucket](./docs/screenshots/01-campaign-brief.png)](https://content-marketing-example.icelab.sh)

## Run it

You need Node 22 or newer and [pnpm](https://pnpm.io).

```sh
git clone https://github.com/icelab-research/content-marketing-app.git
cd content-marketing-app
pnpm install
pnpm dev
```

Open http://localhost:3000. It starts with demo videos, so you don't need an account.

## Use your own videos

1. In the [Ice Lab console](https://console.icelab.sh), open **Organization Settings → Data connectors** and connect your S3 bucket. Read-only access is enough. Your videos stay where they are.
2. Copy the settings file:

   ```sh
   cp .env.example .env
   ```

3. In `.env`, set `ICELAB_API_KEY` to your key and `ICELAB_INDEX` to an index that already has videos in it. [Build your own](#build-your-own) shows how to add some.
4. Restart `pnpm dev`.

Searching and captions use credits from your Ice Lab account. The key stays on the server and never reaches the browser.

## How it works

Each button calls one function in [`src/server/workflow.ts`](./src/server/workflow.ts), which calls Ice Lab:

| In the app | Ice Lab API |
|---|---|
| Find clips | `POST /api/v1/search` |
| Use this clip | `POST /api/v1/clips` |
| Write it for me | `POST /api/v1/assets/{asset_id}/ask` |

The demo has no server-side videos to cut, so its clips are links that open the original video at the right second. With your own bucket, each clip is a separate MP4.

## Build your own

The bottom of the [live page](https://content-marketing-example.icelab.sh) walks through it step by step: make a project and an index, tag each video with its owner, search only that user's videos, and show the name, file and date. The same steps are in [`docs/aws-s3-content-marketing.mdx`](./docs/aws-s3-content-marketing.mdx).

[![The four steps, each with code to copy](./docs/screenshots/04-step-by-step.png)](https://content-marketing-example.icelab.sh)

The snippets need `@ice-lab/media` 0.6, which isn't on npm yet. The app itself runs on 0.5.

The page itself is [`src/routes/index.tsx`](./src/routes/index.tsx). It's built with TanStack Start, React and Tailwind CSS.

## Put it online

The app runs on Cloudflare Workers. In [`wrangler.jsonc`](./wrangler.jsonc), change `routes` to your own domain, or delete it and set `workers_dev` to `true`. Then:

```sh
pnpm exec wrangler login
pnpm run deploy
```

Without an API key, the site shows the demo videos. Before you add a key to a public site, put a login in front of it. Otherwise anyone who visits can spend your credits.

## Credits

The demo videos are from [Mixkit](https://mixkit.co/license/#videoFree). Solis is a made-up brand, and so are the names and quotes. The code is [MIT licensed](./LICENSE).
