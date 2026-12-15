import { useRef, useState } from "react";
import { Check, Pause, Play, Plus } from "lucide-react";
import { ActionButton } from "./ActionButton";
import { formatRange } from "../lib/format";
import type { Moment } from "../shared/types";
import { cardStyles, quietButtonStyles } from "./styles";

/** plays only the matched seconds, on a loop. */
function ClipVideo({ hit }: { hit: Moment }) {
  const video = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);
  const start = hit.start_ms / 1000;
  const end = hit.end_ms / 1000;

  function toggle() {
    const el = video.current;
    if (!el) return;
    if (!el.paused) return el.pause();
    // one clip at a time, so the page stays calm
    document.querySelectorAll("video").forEach((other) => other !== el && other.pause());
    if (el.currentTime < start || el.currentTime >= end) el.currentTime = start;
    void el.play().catch(() => setPlaying(false));
  }

  return (
    <ActionButton
      onClick={toggle}
      aria-label={`${playing ? "Pause" : "Play"} ${hit.heading}`}
      className="group relative block aspect-video w-full overflow-hidden rounded-t-[12px] border-b-2 border-ink bg-canvas-deep"
    >
      <video
        ref={video}
        src={hit.playback_url}
        poster={hit.thumbnail_url}
        playsInline
        preload="none"
        className="size-full object-cover"
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onTimeUpdate={(event) => {
          if (event.currentTarget.currentTime >= end) event.currentTarget.currentTime = start;
        }}
      />
      <span
        className={`absolute inset-0 m-auto grid size-14 place-items-center rounded-full border-2 border-ink bg-mint text-ink transition-[scale,opacity] duration-150 ease-out group-hover:scale-110 ${playing ? "opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100" : ""}`}
      >
        {playing ? (
          <Pause size={22} fill="currentColor" aria-hidden="true" />
        ) : (
          <Play size={22} fill="currentColor" className="translate-x-0.5" aria-hidden="true" />
        )}
      </span>
      <span className="absolute bottom-3 left-3 rounded-full border-2 border-ink bg-surface px-2.5 text-[14px] font-semibold tabular-nums">
        {formatRange(hit)}
      </span>
    </ActionButton>
  );
}

type ClipCardProps = {
  hit: Moment;
  picked: boolean;
  cutting: boolean;
  onToggle: (hit: Moment) => void;
};

export function ClipCard({ hit, picked, cutting, onToggle }: ClipCardProps) {
  const label = cutting ? "Cutting" : picked ? "Added" : "Use this clip";
  return (
    <li className={`${cardStyles} flex animate-rise flex-col`}>
      <ClipVideo hit={hit} />
      <div className="flex flex-1 flex-col p-5">
        <h3>{hit.heading}</h3>
        <p className="mb-5 mt-2 flex-1 text-[16px] text-muted">
          {hit.detail}
        </p>
        <ActionButton
          aria-pressed={picked}
          aria-label={`${label}: ${hit.heading}, ${formatRange(hit)}`}
          disabled={cutting}
          onClick={() => onToggle(hit)}
          className={`${quietButtonStyles} aria-pressed:bg-mint!`}
        >
          {picked ? (
            <Check size={18} strokeWidth={3} aria-hidden="true" />
          ) : (
            <Plus size={18} strokeWidth={3} aria-hidden="true" />
          )}
          {label}
        </ActionButton>
      </div>
    </li>
  );
}
