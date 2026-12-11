# Describe the shot. Get the clip.

An example app built with [Ice Lab](https://icelab.sh). Creators sign in, see their own videos, and type what they need to find the exact seconds. Each one only ever sees what's theirs. Their videos stay in your AWS S3 bucket, one folder each.

**[Try it live](https://content-marketing-example.icelab.sh)**

[![Maya is signed in: a search box, and below it her own videos](./docs/screenshots/02-search.png)](https://content-marketing-example.icelab.sh)

## Run it

You need Node 22 or newer and [pnpm](https://pnpm.io).

```sh
git clone https://github.com/icelab-research/content-marketing-app.git
cd content-marketing-app
pnpm install
pnpm dev
```

Open http://localhost:3000 and sign in as Maya, Claire or Tessa. You don't need an account: without one it runs on demo videos, and search only knows the moments we wrote down by hand in [`src/server/demo.ts`](./src/server/demo.ts).

## Use your own videos

1. Put each user's videos in their own folder in your bucket, like `creators/maya/makeup-coral.mp4`, with a `.jpg` of the same name for the picture.
2. In the [Ice Lab console](https://console.icelab.sh), open **Organization Settings → Data connectors** and connect the bucket. Read-only access is enough. Ice Lab keeps thumbnails, transcripts and the search index, never a copy of the video.
3. Add each video to Ice Lab with its user's tags, as in [step 2 of the tutorial](./docs/aws-s3-content-marketing.mdx#step-2-say-whose-video-it-is).
4. List your users and their videos in [`src/shared/library.ts`](./src/shared/library.ts). In a real app, these come from your database.
5. Copy the settings file and fill it in. `.env.example` says what each one is.

   ```sh
   cp .env.example .env
   ```

6. Restart `pnpm dev`.

Searching and captions use credits from your Ice Lab account. The keys stay on the server and never reach the browser.

## Signing in

The sign-in is pretend: anyone can be anyone. Swap the three functions in [`src/server/login.ts`](./src/server/login.ts) for your real login. Everything else asks them who's signed in, and never trusts the browser to say whose videos it wants.

## How it works

Each button calls one function in [`src/server/workflow.ts`](./src/server/workflow.ts), which calls Ice Lab:

| In the app | Ice Lab API |
|---|---|
| Find clips | `POST /api/v1/search`, with the tag `user:<id>` |
| Use this clip | `POST /api/v1/clips` |
| Write it for me | `POST /api/v1/assets/{asset_id}/ask` |

The demo has no Ice Lab key, so its clips are links that open the whole video at the right second. With a key, each clip is a separate MP4.

## Build your own

The bottom of the [live page](https://content-marketing-example.icelab.sh) walks through it step by step: make a project and an index, tag each video with its owner, search only that user's videos, and show the name, file and date. The same steps are in [`docs/aws-s3-content-marketing.mdx`](./docs/aws-s3-content-marketing.mdx).

[![The four steps, each with code to copy](./docs/screenshots/05-step-by-step.png)](https://content-marketing-example.icelab.sh)

The snippets need `@ice-lab/media` 0.6, which isn't on npm yet. The app itself runs on 0.5.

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

Without an Ice Lab key, the site runs on the demo videos. Before you add one to a public site, put a real login in front of it. Otherwise anyone who visits can spend your credits.

## Credits

The videos are from [Wikimedia Commons](https://commons.wikimedia.org) under [CC BY 3.0](https://creativecommons.org/licenses/by/3.0), and each one names who made it. Solis, Maya, Claire and Tessa are made up, and the people in the videos have nothing to do with this app. The code is [MIT licensed](./LICENSE).
