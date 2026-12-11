import { createServerFn } from "@tanstack/react-start";
import { LIBRARY, tagsFor } from "../shared/library";
import type { Moment, Studio } from "../shared/types";
import { videoLinks } from "./bucket";
import { demoCaption, searchDemo } from "./demo";
import { askAsset, createClip, iceLab } from "./icelab";
import { currentUser, signIn, signOut } from "./login";

// every function works out who's asking from the login, never from what the browser sends.

function requireUser() {
  const user = currentUser();
  if (!user) throw new Error("Sign in first.");
  return user;
}

const videosOf = (userId: string) => LIBRARY.filter((video) => video.user_id === userId);

/** the video, but only if it belongs to whoever is signed in. */
function ownVideo(assetId: string) {
  const video = videosOf(requireUser().id).find(({ asset_id }) => asset_id === assetId);
  if (!video) throw new Error("That video isn't in your library.");
  return video;
}

export const signInFn = createServerFn({ method: "POST" })
  .validator((userId: string) => String(userId))
  .handler(async ({ data }) => signIn(data));

export const signOutFn = createServerFn({ method: "POST" }).handler(async () => signOut());

export const getStudioFn = createServerFn({ method: "GET" }).handler(async (): Promise<Studio> => {
  const user = currentUser();
  const videos = user ? videosOf(user.id) : [];
  return {
    demo: !iceLab(),
    user,
    videos: await Promise.all(
      videos.map(async (video) => {
        const { asset_id, title, filename, added_on, duration_ms, author, page } = video;
        const tags = tagsFor(video).filter((tag) => !tag.startsWith("user:"));
        return { asset_id, title, filename, added_on, duration_ms, author, page, tags, ...(await videoLinks(video)) };
      }),
    ),
  };
});

export const searchFn = createServerFn({ method: "POST" })
  .validator(({ query, tag }: { query: string; tag: string }) => ({ query: String(query), tag: String(tag) }))
  .handler(async ({ data }): Promise<Moment[]> => {
    const user = requireUser();
    // a video has to match every tag, so the extra one can only narrow things down
    const tags = [`user:${user.id}`, ...(data.tag ? [data.tag] : [])];
    const videos = videosOf(user.id);

    const lab = iceLab();
    if (!lab) {
      return Promise.all(
        searchDemo(videos, tags, data.query).map(async ({ video, start_ms, end_ms, what, frame }) => ({
          id: `${video.asset_id}:${start_ms}:${end_ms}`,
          asset_id: video.asset_id,
          heading: what,
          detail: video.title,
          start_ms,
          end_ms,
          playback_url: (await videoLinks(video)).playback_url,
          thumbnail_url: frame,
        })),
      );
    }

    // a variable, because the 0.5 sdk sends `tags` but doesn't have it in its types yet
    const request = {
      query: data.query,
      asset_class: lab.index,
      project_id: lab.projectId,
      tags,
      types: ["video" as const, "transcript" as const],
      limit: 12,
    };
    const { results } = await lab.client.search(request);
    const moments = await Promise.all(
      results.map(async (hit): Promise<Moment | null> => {
        const video = videos.find(({ asset_id }) => asset_id === hit.asset_id);
        if (!video) return null;
        const links = await videoLinks(video);
        return {
          id: hit.clip_id ?? `${hit.document_id}:${hit.start_ms}:${hit.end_ms}`,
          asset_id: video.asset_id,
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
  .handler(async ({ data }): Promise<string> => {
    const video = ownVideo(data.asset_id);
    const lab = iceLab();
    if (lab) return (await createClip(lab, data)).clip_url;
    // the demo doesn't cut anything: the link opens the whole video at the right second
    return `${(await videoLinks(video)).playback_url}#t=${data.start_ms / 1000},${data.end_ms / 1000}`;
  });

export const writeCaptionFn = createServerFn({ method: "POST" })
  .validator((assetId: string) => String(assetId))
  .handler(async ({ data }): Promise<string> => {
    const video = ownVideo(data);
    const lab = iceLab();
    if (!lab) return demoCaption(video);
    const text = await askAsset(
      lab,
      video.asset_id,
      "Write a short, friendly social caption for this video. Two sentences at most.",
    );
    // drop the [1] style citations, they mean nothing in a post
    return text.replace(/\s*\[\d+\]/g, "");
  });
