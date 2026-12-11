import { useRef, useState } from "react";
import {
  ArrowLeft,
  Download,
  ExternalLink,
  MessageSquare,
  Pause,
  Play,
  Trash2,
} from "lucide-react";
import type { ExportedClip } from "../shared/types";
import { formatBytes, formatDuration, formatTimecode } from "../lib/format";
import { CopyButton } from "./CopyButton";

type ReviewCardPanelProps = {
  clips: ExportedClip[];
  onRemoveClip: (id: string) => void;
  onBackToBrief: () => void;
  hookCopy: string;
  onHookCopyChange: (val: string) => void;
  captionCopy: string;
  onCaptionCopyChange: (val: string) => void;
  ctaCopy: string;
  onCtaCopyChange: (val: string) => void;
  campaignTitle: string;
};

function ClipPreviewPlayer({ clip }: { clip: ExportedClip }) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);

  function togglePlay() {
    const el = videoRef.current;
    if (!el) return;
    if (el.paused) {
      if (
        el.currentTime * 1000 < clip.start_ms ||
        el.currentTime * 1000 >= clip.end_ms
      ) {
        el.currentTime = clip.start_ms / 1000;
      }
      el.play().then(() => setPlaying(true)).catch(() => setPlaying(false));
    } else {
      el.pause();
      setPlaying(false);
    }
  }

  function handleTimeUpdate() {
    const el = videoRef.current;
    if (!el) return;
    if (el.currentTime * 1000 >= clip.end_ms) {
      el.currentTime = clip.start_ms / 1000;
    }
  }

  return (
    <div className="group relative aspect-video bg-[#090a0a] sm:aspect-auto sm:h-full">
      <video
        ref={videoRef}
        src={clip.source_playback_url}
        poster={clip.thumbnail_url}
        muted
        playsInline
        preload="none"
        onClick={togglePlay}
        onTimeUpdate={handleTimeUpdate}
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        className="h-full w-full cursor-pointer object-cover"
      />
      <button
        type="button"
        onClick={togglePlay}
        aria-label={playing ? `Pause ${clip.title}` : `Play ${clip.title}`}
        className="absolute bottom-2 left-2 inline-flex h-7 items-center gap-1.5 bg-[#090a0a]/85 px-2 text-[11px] font-medium text-white transition-colors hover:bg-[#090a0a]"
      >
        {playing ? (
          <>
            <Pause className="h-3 w-3" aria-hidden="true" />
            <span>Pause</span>
          </>
        ) : (
          <>
            <Play className="h-3 w-3" aria-hidden="true" />
            <span className="tabular-nums">
              {formatTimecode(clip.start_ms)}–{formatTimecode(clip.end_ms)}
            </span>
          </>
        )}
      </button>
    </div>
  );
}

export function ReviewCardPanel({
  clips,
  onRemoveClip,
  onBackToBrief,
  hookCopy,
  onHookCopyChange,
  captionCopy,
  onCaptionCopyChange,
  ctaCopy,
  onCtaCopyChange,
  campaignTitle,
}: ReviewCardPanelProps) {
  const [channel, setChannel] = useState<"slack" | "whatsapp">("slack");

  const totalDurationMs = clips.reduce(
    (sum, c) => sum + Math.max(0, c.end_ms - c.start_ms),
    0,
  );

  const shotLines = clips.map(
    (c, idx) =>
      `${idx + 1}. ${c.title} (${formatTimecode(c.start_ms)}–${formatTimecode(c.end_ms)} · ${formatDuration(c.end_ms - c.start_ms)}) — ${c.clip_url}`,
  );

  const formattedMessage =
    channel === "slack"
      ? [
          `*Creative review ready · ${campaignTitle}*`,
          `_${clips.length} rough-cut ${clips.length === 1 ? "clip" : "clips"} (${formatDuration(totalDurationMs)} total) cut from S3 via Ice Lab_`,
          "",
          `*Hook:* ${hookCopy}`,
          `*Caption:* ${captionCopy}`,
          `*CTA:* ${ctaCopy}`,
          "",
          "*Rough cuts (1h signed MP4 links):*",
          ...shotLines.map((l) => `• ${l}`),
        ].join("\n")
      : [
          `Creative review ready — ${campaignTitle}`,
          `${clips.length} clips (${formatDuration(totalDurationMs)}) cut straight from our S3 bucket:`,
          "",
          `Hook: ${hookCopy}`,
          `Caption: ${captionCopy}`,
          `CTA: ${ctaCopy}`,
          "",
          ...shotLines,
        ].join("\n");

  return (
    <div className="panel-enter mx-auto max-w-[1400px] px-4 py-6 sm:px-6">
      {clips.length === 0 ? (
        <div className="border border-[var(--hairline)] bg-[var(--surface)] p-10 text-center">
          <h1 className="text-base font-semibold text-[var(--ink)]">
            No rough cuts exported yet
          </h1>
          <p className="mx-auto mt-1.5 max-w-md text-xs text-[var(--muted-fg)]">
            Search your campaign brief and cut one or more matched moments via{" "}
            <code className="font-mono text-[11px] text-[var(--ink)]">
              POST /api/v1/clips
            </code>{" "}
            to assemble a Slack or WhatsApp review card.
          </p>
          <button
            type="button"
            onClick={onBackToBrief}
            className="btn-base btn-primary mt-5 h-9 px-4 text-xs"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Back to campaign brief</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)]">
          {/* Left Column: Exported MP4 Rough Cuts */}
          <section className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h1 className="text-base font-semibold tracking-[-0.02em] text-[var(--ink)]">
                  Exported rough cuts
                </h1>
                <p className="text-xs text-[var(--muted-fg)] tabular-nums">
                  {clips.length} {clips.length === 1 ? "clip" : "clips"} ·{" "}
                  {formatDuration(totalDurationMs)} total runtime · free via{" "}
                  <code className="font-mono text-[11px] text-[var(--ink)]">
                    POST /api/v1/clips
                  </code>
                </p>
              </div>
              <button
                type="button"
                onClick={onBackToBrief}
                className="btn-base btn-secondary h-8 px-3 text-xs"
              >
                + Add moment
              </button>
            </div>

            <div className="space-y-3">
              {clips.map((clip, idx) => (
                <article
                  key={clip.id}
                  className="border border-[var(--hairline)] bg-[var(--surface)]"
                >
                  <div className="grid grid-cols-1 sm:grid-cols-[208px_minmax(0,1fr)]">
                    <ClipPreviewPlayer clip={clip} />
                    <div className="flex flex-col justify-between p-4">
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <div className="text-xs font-medium text-[var(--muted-fg)] tabular-nums">
                              Shot {idx + 1} · {formatTimecode(clip.start_ms)}–
                              {formatTimecode(clip.end_ms)}
                            </div>
                            <h2 className="mt-0.5 text-sm font-semibold text-[var(--ink)]">
                              {clip.title}
                            </h2>
                          </div>
                          <button
                            type="button"
                            onClick={() => onRemoveClip(clip.id)}
                            aria-label={`Remove ${clip.title}`}
                            className="btn-base btn-ghost h-7 w-7 p-0 text-[var(--muted-fg)] hover:text-[var(--error)]"
                          >
                            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                        </div>

                        {clip.transcript_snippet && (
                          <p className="mt-2 text-xs text-[var(--muted-fg)]">
                            “{clip.transcript_snippet}”
                          </p>
                        )}
                      </div>

                      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--hairline)] pt-2.5 text-[11px] text-[var(--muted-fg)]">
                        <span className="tabular-nums">
                          {formatDuration(clip.end_ms - clip.start_ms)} ·{" "}
                          {formatBytes(clip.size_bytes)} · H.264/AAC MP4
                        </span>
                        <a
                          href={clip.clip_url}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 font-medium text-[var(--blue)] hover:underline"
                        >
                          <Download className="h-3 w-3" aria-hidden="true" />
                          <span>MP4 link</span>
                          <ExternalLink className="h-2.5 w-2.5" aria-hidden="true" />
                        </a>
                      </div>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </section>

          {/* Right Column: Slack / WhatsApp Review Card + Editable Copy */}
          <section className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <MessageSquare
                  className="h-4 w-4 text-[var(--ink)]"
                  aria-hidden="true"
                />
                <h2 className="text-base font-semibold tracking-[-0.02em] text-[var(--ink)]">
                  Creative review card
                </h2>
              </div>

              <div
                className="inline-flex border border-[var(--hairline)] bg-[var(--surface)] p-0.5"
                role="group"
                aria-label="Review channel format"
              >
                <button
                  type="button"
                  aria-pressed={channel === "slack"}
                  onClick={() => setChannel("slack")}
                  className={`px-2.5 py-1 text-xs font-medium transition-colors ${
                    channel === "slack"
                      ? "bg-[var(--ink)] text-white"
                      : "text-[var(--muted-fg)] hover:text-[var(--ink)]"
                  }`}
                >
                  Slack
                </button>
                <button
                  type="button"
                  aria-pressed={channel === "whatsapp"}
                  onClick={() => setChannel("whatsapp")}
                  className={`px-2.5 py-1 text-xs font-medium transition-colors ${
                    channel === "whatsapp"
                      ? "bg-[var(--ink)] text-white"
                      : "text-[var(--muted-fg)] hover:text-[var(--ink)]"
                  }`}
                >
                  WhatsApp
                </button>
              </div>
            </div>

            {/* Editable Social Copy */}
            <div className="space-y-3 border border-[var(--hairline)] bg-[var(--surface)] p-5">
              <div>
                <label
                  htmlFor="review-hook"
                  className="block text-xs font-medium text-[var(--muted-fg)]"
                >
                  Opening hook (0–3s)
                </label>
                <input
                  id="review-hook"
                  type="text"
                  value={hookCopy}
                  onChange={(e) => onHookCopyChange(e.target.value)}
                  className="mt-1 h-9 w-full border border-[var(--hairline-strong)] bg-[var(--surface)] px-3 text-sm text-[var(--ink)]"
                />
              </div>

              <div>
                <label
                  htmlFor="review-caption"
                  className="block text-xs font-medium text-[var(--muted-fg)]"
                >
                  Social caption
                </label>
                <textarea
                  id="review-caption"
                  rows={3}
                  value={captionCopy}
                  onChange={(e) => onCaptionCopyChange(e.target.value)}
                  className="mt-1 w-full resize-y border border-[var(--hairline-strong)] bg-[var(--surface)] px-3 py-2 text-sm text-[var(--ink)]"
                />
              </div>

              <div>
                <label
                  htmlFor="review-cta"
                  className="block text-xs font-medium text-[var(--muted-fg)]"
                >
                  Call to action
                </label>
                <input
                  id="review-cta"
                  type="text"
                  value={ctaCopy}
                  onChange={(e) => onCtaCopyChange(e.target.value)}
                  className="mt-1 h-9 w-full border border-[var(--hairline-strong)] bg-[var(--surface)] px-3 text-sm text-[var(--ink)]"
                />
              </div>
            </div>

            {/* Live Slack / WhatsApp Preview Card */}
            <div className="border border-[var(--hairline)] bg-[var(--surface)]">
              <div className="flex items-center justify-between border-b border-[var(--hairline)] bg-[var(--canvas)] px-5 py-3">
                <div className="text-xs font-medium text-[var(--ink)]">
                  {channel === "slack"
                    ? "#growth-creative · Solis Studio Bot"
                    : "WhatsApp · Creator Ops Group"}
                </div>
                <span className="text-[11px] text-[var(--muted-fg)]">
                  Ready to paste
                </span>
              </div>

              <div className="p-5">
                <div
                  className={`border-l-2 pl-4 text-xs leading-relaxed ${
                    channel === "slack"
                      ? "border-[var(--ink)]"
                      : "border-[var(--success)]"
                  }`}
                >
                  <div className="font-semibold text-[var(--ink)]">
                    Creative review ready · {campaignTitle}
                  </div>
                  <div className="mt-0.5 text-[var(--muted-fg)] tabular-nums">
                    {clips.length} rough-cut{" "}
                    {clips.length === 1 ? "clip" : "clips"} (
                    {formatDuration(totalDurationMs)}) · zero-copy AWS S3 source
                  </div>

                  <div className="mt-3 space-y-1.5 text-[var(--ink)]">
                    <div>
                      <span className="font-medium">Hook:</span> {hookCopy}
                    </div>
                    <div>
                      <span className="font-medium">Caption:</span> {captionCopy}
                    </div>
                    <div>
                      <span className="font-medium">CTA:</span> {ctaCopy}
                    </div>
                  </div>

                  <ul className="mt-3 space-y-1.5 border-t border-[var(--hairline)] pt-3">
                    {clips.map((c, idx) => (
                      <li
                        key={c.id}
                        className="flex items-center justify-between gap-2 text-xs"
                      >
                        <span className="truncate text-[var(--ink)]">
                          {idx + 1}. {c.title}
                        </span>
                        <span className="shrink-0 tabular-nums text-[var(--muted-fg)]">
                          {formatTimecode(c.start_ms)}–{formatTimecode(c.end_ms)}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-[var(--hairline)] pt-4">
                  <CopyButton
                    text={formattedMessage}
                    label={
                      channel === "slack"
                        ? "Copy Slack message"
                        : "Copy WhatsApp brief"
                    }
                    copiedLabel="Copied to clipboard"
                    variant="primary"
                    size="md"
                  />
                  <CopyButton
                    text={JSON.stringify(
                      {
                        campaign: campaignTitle,
                        hook: hookCopy,
                        caption: captionCopy,
                        cta: ctaCopy,
                        clips: clips.map((c) => ({
                          asset_id: c.asset_id,
                          start_ms: c.start_ms,
                          end_ms: c.end_ms,
                          clip_url: c.clip_url,
                        })),
                      },
                      null,
                      2,
                    )}
                    label="Copy webhook JSON"
                    copiedLabel="JSON copied"
                    variant="secondary"
                    size="md"
                  />
                </div>
              </div>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
