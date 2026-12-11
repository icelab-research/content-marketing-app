import { formatDay, formatTag, timecode } from "../lib/format";
import type { StudioVideo } from "../shared/types";
import { cardStyles } from "./styles";

/** the signed-in user's own videos, played straight from the bucket. */
export function Library({ videos }: { videos: StudioVideo[] }) {
  return (
    <ul className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
      {videos.map((video) => (
        <li key={video.asset_id} className={`${cardStyles} flex flex-col`}>
          <video
            src={video.playback_url}
            poster={video.thumbnail_url}
            aria-label={video.title}
            controls
            playsInline
            // just the header, so the player can show how long it is. the bucket's mp4s keep it at the front
            preload="metadata"
            className="aspect-video w-full rounded-t-[12px] border-b-2 border-ink bg-ink object-cover"
          />
          <div className="flex flex-1 flex-col p-5">
            <h3>{video.title}</h3>
            <p className="mt-2 text-[16px] text-muted">
              <span className="break-all">{video.filename}</span>
              <br />
              <span className="tabular-nums">
                {timecode(video.duration_ms)} long, added {formatDay(video.added_on)}
              </span>
            </p>
            <ul className="mb-5 mt-4 flex flex-1 flex-wrap content-start gap-2" aria-label="Tags">
              {video.tags.map((tag) => (
                <li key={tag} className="rounded-full bg-canvas-deep px-3 py-0.5 text-[16px]">
                  {formatTag(tag)}
                </li>
              ))}
            </ul>
            <p className="text-[14px] text-muted">
              Video by{" "}
              <a href={video.page} className="underline underline-offset-4">
                {video.author}
              </a>
              ,{" "}
              <a href="https://creativecommons.org/licenses/by/3.0" className="whitespace-nowrap underline underline-offset-4">
                CC BY 3.0
              </a>
            </p>
          </div>
        </li>
      ))}
    </ul>
  );
}
