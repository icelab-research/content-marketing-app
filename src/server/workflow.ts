import { createServerFn } from "@tanstack/react-start";
import { firstVideoOf, LIBRARY, USERS, userTag, type Video } from "../shared/library";
import type { ClipLink, Moment, Studio } from "../shared/types";
import { videoLinks } from "./bucket";
import { askAsset, createClip, iceLab } from "./icelab";
import { checkLimit } from "./limits";
import { currentUser, signIn, signOut } from "./login";

// every function works out who's asking from the login, never from what the browser sends.

function requireUser() {
  const user = currentUser();
  if (!user) throw new Error("Sign in first.");
  return user;
}

const videosOf = (userId: string) => LIBRARY.filter((video) => video.user_id === userId);

/**
 * which of the user's videos an ice lab asset is. ice lab saved the folder it
 * found the video in as `user`, and the file name as `original_filename`. null
 * when it's somebody else's: the second lock, after the search's own tag.
 */
async function ownVideo(assetId: string, userId: string): Promise<Video | null> {
  const { metadata } = await iceLab().client.getAsset(assetId);
  if (metadata?.user !== userId) return null;
  return videosOf(userId).find(({ filename }) => filename === metadata.original_filename) ?? null;
}

async function requireOwnVideo(assetId: string, action: "clip" | "caption") {
  const user = requireUser();
  await checkLimit(action);
  const video = await ownVideo(assetId, user.id);
  if (!video) throw new Error("That video isn't in your library.");
}

export const signInFn = createServerFn({ method: "POST" })
  .validator((userId: string) => String(userId))
  .handler(async ({ data }) => signIn(data));

export const signOutFn = createServerFn({ method: "POST" }).handler(async () => signOut());

export const getStudioFn = createServerFn({ method: "GET" }).handler(async (): Promise<Studio> => {
  const user = currentUser();
  const [videos, pictures] = await Promise.all([
    Promise.all(
      (user ? videosOf(user.id) : []).map(async (video) => {
        const { title, filename, added_on, duration_ms, author, page } = video;
        return { title, filename, added_on, duration_ms, author, page, ...(await videoLinks(video)) };
      }),
    ),
    Promise.all(USERS.flatMap(({ id }) => {
      const video = firstVideoOf(id);
      return video ? [videoLinks(video).then(({ thumbnail_url }) => [id, thumbnail_url] as const)] : [];
    })),
  ]);
  return { user, videos, pictures: Object.fromEntries(pictures) };
});

export const searchFn = createServerFn({ method: "POST" })
  .validator((query: string) => String(query))
  .handler(async ({ data: query }): Promise<Moment[]> => {
    const user = requireUser();
    await checkLimit("search");
    const request = { query, tags: [userTag(user.id)], types: ["video" as const, "transcript" as const], limit: 12 };
    const { results } = await iceLab().client.search(request);

    // look each video up once, however many of its moments matched
    const owners = new Map<string, Promise<Video | null>>();
    for (const { asset_id } of results) {
      if (asset_id && !owners.has(asset_id)) owners.set(asset_id, ownVideo(asset_id, user.id));
    }
    const moments = await Promise.all(
      results.map(async (hit): Promise<Moment | null> => {
        const video = hit.asset_id ? await owners.get(hit.asset_id) : null;
        if (!video || !hit.asset_id) return null;
        const links = await videoLinks(video);
        return {
          id: hit.clip_id ?? `${hit.document_id}:${hit.start_ms}:${hit.end_ms}`,
          asset_id: hit.asset_id,
          heading: video.title,
          detail: hit.text ? `“${hit.text}”` : video.filename,
          start_ms: hit.start_ms,
          end_ms: hit.end_ms,
          playback_url: links.playback_url,
          thumbnail_url: hit.thumbnail_url ?? links.thumbnail_url,
        };
      }),
    );
    return moments.filter((moment) => moment !== null);
  });

export const cutClipFn = createServerFn({ method: "POST" })
  .validator(({ asset_id, start_ms, end_ms }: Pick<Moment, "asset_id" | "start_ms" | "end_ms">) => ({
    asset_id: String(asset_id),
    start_ms: Number(start_ms),
    end_ms: Number(end_ms),
  }))
  .handler(async ({ data }): Promise<ClipLink> => {
    await requireOwnVideo(data.asset_id, "clip");
    return createClip(iceLab(), data);
  });

export const writeCaptionFn = createServerFn({ method: "POST" })
  .validator((assetId: string) => String(assetId))
  .handler(async ({ data: assetId }): Promise<string> => {
    await requireOwnVideo(assetId, "caption");
    const text = await askAsset(iceLab(), assetId, "Write a short, friendly social caption for this video. Two sentences at most.");
    // drop the [1] style citations, they mean nothing in a post
    return text.replace(/\s*\[\d+\]/g, "");
  });
