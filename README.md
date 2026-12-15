# Describe the shot. Get the clip.

An example app built with [Ice Lab](https://icelab.sh). Creators sign in, see their own videos, and type what they need to find the exact seconds. Each one only ever sees what's theirs. Their videos stay in your AWS S3 bucket, one folder each.

**[Try it live](https://content-marketing-example.icelab.sh)**

[![Maya is signed in: a search box, and below it her own videos](./docs/screenshots/02-search.png)](https://content-marketing-example.icelab.sh)

## Run it

You need Node 22.19.0 or newer and [pnpm](https://pnpm.io).

```sh
git clone https://github.com/icelab-research/content-marketing-app.git
cd content-marketing-app
pnpm install
```

Configure your Ice Lab key and bucket before starting the server. There’s no demo search: each query uses your account’s credits.

## Use your own videos

1. Put each user's videos in their own folder in your bucket, like `creators/maya/makeup-coral.mp4`, with a `.jpg` of the same name for the picture.
2. In the [Ice Lab console](https://console.icelab.sh), open **Organization Settings → Data connectors** and connect the bucket. Read-only access is enough. Ice Lab reads the originals from your bucket and stores thumbnails, transcripts and the search index. Check the connector guide for playback and clip retention.
3. If your account has path templates, turn on auto sync with the folder `creators/` and the path template `{user}/{filename}`. Ice Lab finds the videos and tags each with `user:<folder>`. Otherwise, use the ingest example in [step 2 of the tutorial](./docs/aws-s3-content-marketing.mdx#step-2-turn-folders-into-tags).
4. List your users and their videos in [`src/shared/library.ts`](./src/shared/library.ts). In a real app, these come from your database.
5. Copy the settings file and fill it in. `.env.example` says what each one is.

   ```sh
   cp .env.example .env
   ```

6. Run `pnpm dev`, open http://localhost:3000 and sign in as Maya, Claire or Tessa.

Searching and captions use credits from your Ice Lab account. The keys stay on the server and never reach the browser.

## Signing in

The sign-in is pretend: anyone can be anyone. Swap the three functions in [`src/server/login.ts`](./src/server/login.ts) for your real login. Everything else asks them who's signed in, and never trusts the browser to say whose videos it wants.

## How it works

Each button calls one function in [`src/server/workflow.ts`](./src/server/workflow.ts), which calls Ice Lab:

| In the app | Ice Lab API |
|---|---|
| Find clips | `POST /api/v1/search`, with the tag `user:<id>`, then `GET /api/v1/assets/{asset_id}` to check whose it is |
| Use this clip | `POST /api/v1/clips` |
| Write it for me | `POST /api/v1/ask` with one verified asset in `asset_ids` and the selected `start_ms` and `end_ms` |

## Build your own

The bottom of the [live page](https://content-marketing-example.icelab.sh) walks through it step by step: give every user a folder, turn folders into tags, search only that user's videos, and show whose video each result is. The same steps are in [`docs/aws-s3-content-marketing.mdx`](./docs/aws-s3-content-marketing.mdx).

[![The four steps, each with code to copy](./docs/screenshots/05-step-by-step.png)](https://content-marketing-example.icelab.sh)

The page itself is [`src/routes/index.tsx`](./src/routes/index.tsx). It's built with TanStack Start, React and Tailwind CSS.

## Put it online

The app runs on Cloudflare Workers. In [`wrangler.jsonc`](./wrangler.jsonc), change `routes` to your own domain, or delete it and set `workers_dev` to `true`. Then:

```sh
pnpm exec wrangler login
pnpm run deploy
```

Put your settings in as secrets, one at a time:

```sh
pnpm exec wrangler secret put ICELAB_API_KEY
```

Do the same for `S3_BUCKET`, `S3_ACCESS_KEY_ID` and `S3_SECRET_ACCESS_KEY`. For buckets outside `us-east-1`, set `S3_REGION` to the bucket's region as a Worker variable or secret. The app defaults to `us-east-1` when it is unset.

The pretend login means anyone who visits can spend your credits. [`wrangler.jsonc`](./wrangler.jsonc) sets approximate per-visitor limits for searches, clips and captions, plus a shared limit for each Cloudflare location. Put a real login in front of it before you rely on that.

## Credits

The videos are from [Wikimedia Commons](https://commons.wikimedia.org) under [CC BY 3.0](https://creativecommons.org/licenses/by/3.0), and each one names who made it. Solis, Maya, Claire and Tessa are made up, and the people in the videos have nothing to do with this app. The code is [MIT licensed](./LICENSE).
