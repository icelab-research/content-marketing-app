import { useState } from "react";
import type { UgcMonitor, UgcMonitorEvent } from "../shared/types";
import { Thumb } from "./SendCard";
import { cardStyles, quietButtonStyles } from "./styles";

type LookoutCardProps = {
  monitors: UgcMonitor[];
  events: UgcMonitorEvent[];
  pickedIds: Set<string>;
  adding: boolean;
  isCutting: (clipId: string) => boolean;
  landing: boolean;
  onAdd: (text: string) => void;
  onToggle: (monitor: UgcMonitor) => void;
  onUse: (event: UgcMonitorEvent) => void;
  /** demo only: drops a new video in the bucket. undefined once it has landed. */
  onPretendUpload?: () => void;
};

export function LookoutCard({
  monitors,
  events,
  pickedIds,
  adding,
  isCutting,
  landing,
  onAdd,
  onToggle,
  onUse,
  onPretendUpload,
}: LookoutCardProps) {
  const [text, setText] = useState("");
  const latest = events[0];
  const latestId = latest && `${latest.asset_id}:${latest.start_ms}:${latest.end_ms}`;
  const latestPicked = !!latestId && pickedIds.has(latestId);

  return (
    <section className={`${cardStyles} p-[clamp(20px,3vw,32px)]`} aria-labelledby="lookout-title">
      <h2 id="lookout-title" className="text-[28px]!">
        On the lookout
      </h2>
      <p className="mb-6 mt-3 text-muted">We check every new video for these, so you don't have to.</p>

      <ul className="grid grid-cols-1 gap-2">
        {monitors.map((monitor) => (
          <li key={monitor.id}>
            <button
              type="button"
              role="switch"
              aria-checked={monitor.enabled}
              onClick={() => onToggle(monitor)}
              className="group flex min-h-11 w-full items-center gap-4 py-1 text-left"
            >
              <span className="flex h-7 w-12 shrink-0 items-center rounded-full border-2 border-ink bg-canvas-deep px-0.5 transition-colors duration-150 group-aria-checked:bg-mint">
                <span className="size-4.5 rounded-full border-2 border-ink bg-surface transition-transform duration-150 ease-out group-aria-checked:translate-x-5" />
              </span>
              {monitor.text}
            </button>
          </li>
        ))}
      </ul>

      <form
        className="mt-5 flex gap-3"
        onSubmit={(event) => {
          event.preventDefault();
          onAdd(text.trim());
          setText("");
        }}
      >
        <input
          aria-label="Something new to look out for"
          placeholder="Someone laughing"
          value={text}
          onChange={(event) => setText(event.target.value)}
        />
        <button type="submit" disabled={adding || !text.trim()} className={quietButtonStyles}>
          Add
        </button>
      </form>

      {latest && (
        <div key={latest.id} className="mt-6 flex animate-rise items-center gap-3 rounded-field bg-canvas p-3 sm:gap-4 sm:p-4">
          <Thumb src={latest.thumbnail_url} />
          <p className="min-w-0 flex-1">
            <span className="block text-[16px] text-muted">Just spotted</span>
            <span className="block break-words font-semibold">{latest.title}</span>
          </p>
          <button
            type="button"
            aria-label={`${latestPicked ? "Added" : "Use"}: ${latest.title}, just spotted`}
            disabled={latestPicked || (!!latestId && isCutting(latestId))}
            onClick={() => onUse(latest)}
            className={quietButtonStyles}
          >
            {latestPicked ? "Added" : "Use"}
          </button>
        </div>
      )}

      {onPretendUpload && (
        <button
          type="button"
          onClick={onPretendUpload}
          disabled={landing}
          className="mt-4 min-h-11 text-left font-semibold underline decoration-rule decoration-2 underline-offset-4 hover:decoration-violet"
        >
          Pretend a new video just landed
        </button>
      )}
    </section>
  );
}
