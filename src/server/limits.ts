import { env } from "cloudflare:workers";
import { getRequestHeader } from "@tanstack/react-start/server";

// every search, clip and caption is a real ice lab call on our credits, and the
// login is pretend. so each visitor, and the whole site, gets a few a minute.
// the numbers live in wrangler.jsonc.

type Limiter = { limit(options: { key: string }): Promise<{ success: boolean }> };
type Action = "search" | "clip" | "caption";

const LIMITERS: Record<Action, string> = {
  search: "SEARCH_LIMIT",
  clip: "CLIP_LIMIT",
  caption: "CAPTION_LIMIT",
};

export async function checkLimit(action: Action) {
  const limiter = (env as Record<string, Limiter | undefined>)[LIMITERS[action]];
  if (!limiter) return; // no limiter configured, like a local run without wrangler
  const visitor = getRequestHeader("cf-connecting-ip") ?? "unknown";
  const [mine, everyone] = await Promise.all([
    limiter.limit({ key: `${action}:${visitor}` }),
    (env as Record<string, Limiter | undefined>).SITE_LIMIT?.limit({ key: "site" }) ?? { success: true },
  ]);
  if (!mine.success) throw new Error("That's a lot at once. Wait a minute and try again.");
  if (!everyone.success) throw new Error("Lots of people are trying this right now. Try again in a minute.");
}
