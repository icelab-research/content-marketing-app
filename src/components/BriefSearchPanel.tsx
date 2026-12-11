import { useEffect, useRef, useState } from "react";
import {
  ArrowRight,
  Check,
  Loader2,
  Pause,
  Play,
  RotateCcw,
  Scissors,
  Search,
  Sparkles,
  Volume2,
  VolumeX,
} from "lucide-react";
import { CAMPAIGN_BRIEF_PRESETS } from "../server/demo-catalog";
import type {
  AskVideoResult,
  ExportedClip,
  MomentHit,
  S3ShootAsset,
} from "../shared/types";
import { formatDuration, formatScore, formatTimecode } from "../lib/format";

type BriefSearchPanelProps = {
  brief: string;
  onBriefChange: (value: string) => void;
  modalities: Array<"video" | "transcript">;
  onToggleModality: (mod: "video" | "transcript") => void;
  onRunSearch: (queryOverride?: string) => void;
  searching: boolean;
  tookMs: number | null;
  indexName: string;
  hits: MomentHit[];
  selectedHit: MomentHit | null;
  onSelectHit: (hit: MomentHit) => void;
  exportedClips: ExportedClip[];
  cuttingClipId: string | null;
  onCutClip: (hit: MomentHit) => void;
  onOpenReviewCard: () => void;
  assets: S3ShootAsset[];
  askResult: AskVideoResult | null;
  asking: boolean;
  onAskVideo: (asset: S3ShootAsset, question: string) => void;
  onApplyAskCopy: (hook: string, caption: string) => void;
  searchError: string | null;
};

export function BriefSearchPanel({
  brief,
  onBriefChange,
  modalities,
  onToggleModality,
  onRunSearch,
  searching,
  tookMs,
  indexName,
  hits,
  selectedHit,
  onSelectHit,
  exportedClips,
  cuttingClipId,
  onCutClip,
  onOpenReviewCard,
  assets,
  askResult,
  asking,
  onAskVideo,
  onApplyAskCopy,
  searchError,
}: BriefSearchPanelProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const videoStageRef = useRef<HTMLDivElement>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(true);
  const [currentMs, setCurrentMs] = useState(0);
  const [askQuestion, setAskQuestion] = useState(
    "Draft a 15-second TikTok launch hook & caption grounded in what happens on camera.",
  );
  const [appliedAsk, setAppliedAsk] = useState(false);

  const selectedAsset = selectedHit
    ? assets.find((a) => a.asset_id === selectedHit.asset_id) ?? null
    : null;

  const isSelectedClipped = selectedHit
    ? exportedClips.some(
        (c) =>
          c.asset_id === selectedHit.asset_id &&
          c.start_ms === selectedHit.start_ms &&
          c.end_ms === selectedHit.end_ms,
      )
    : false;

  // Seek video to the matched start_ms whenever selectedHit changes
  useEffect(() => {
    const el = videoRef.current;
    if (!el || !selectedHit) return;
    setCurrentMs(selectedHit.start_ms);
    setAppliedAsk(false);

    const seekToStart = () => {
      try {
        el.currentTime = selectedHit.start_ms / 1000;
      } catch {
        // metadata not ready yet
      }
    };

    if (el.readyState >= 1) {
      seekToStart();
    } else {
      el.addEventListener("loadedmetadata", seekToStart, { once: true });
    }
    setIsPlaying(false);
    el.pause();
  }, [selectedHit?.clip_id]);

  function handleTimeUpdate() {
    const el = videoRef.current;
    if (!el || !selectedHit) return;
    const ms = Math.round(el.currentTime * 1000);
    setCurrentMs(ms);
    // Loop cleanly inside the matched moment range
    if (ms >= selectedHit.end_ms) {
      el.currentTime = selectedHit.start_ms / 1000;
    }
  }

  function togglePlay() {
    const el = videoRef.current;
    if (!el || !selectedHit) return;
    if (el.paused) {
      if (
        el.currentTime * 1000 < selectedHit.start_ms ||
        el.currentTime * 1000 >= selectedHit.end_ms
      ) {
        el.currentTime = selectedHit.start_ms / 1000;
      }
      el.play().then(() => setIsPlaying(true)).catch(() => setIsPlaying(false));
    } else {
      el.pause();
      setIsPlaying(false);
    }
  }

  function restartMoment() {
    const el = videoRef.current;
    if (!el || !selectedHit) return;
    el.currentTime = selectedHit.start_ms / 1000;
    setCurrentMs(selectedHit.start_ms);
    el.play().then(() => setIsPlaying(true)).catch(() => {});
  }

  function handlePickHit(hit: MomentHit) {
    onSelectHit(hit);
    if (typeof window !== "undefined" && window.innerWidth < 1024) {
      requestAnimationFrame(() => {
        videoStageRef.current?.scrollIntoView({
          behavior: "smooth",
          block: "start",
        });
      });
    }
  }

  function seekToMs(targetMs: number) {
    const el = videoRef.current;
    if (!el || !selectedHit) return;
    const clamped = Math.max(
      0,
      Math.min(selectedHit.asset_duration_ms, targetMs),
    );
    el.currentTime = clamped / 1000;
    setCurrentMs(clamped);
  }

  function seekOnTimeline(e: React.MouseEvent<HTMLDivElement>) {
    if (!selectedHit) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    seekToMs(Math.round(ratio * selectedHit.asset_duration_ms));
  }

  function handleTimelineKeyDown(e: React.KeyboardEvent<HTMLDivElement>) {
    if (!selectedHit) return;
    const step = e.shiftKey ? 5000 : 1000;
    if (e.key === "ArrowRight") {
      e.preventDefault();
      seekToMs(currentMs + step);
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      seekToMs(currentMs - step);
    } else if (e.key === "Home") {
      e.preventDefault();
      seekToMs(0);
    } else if (e.key === "End") {
      e.preventDefault();
      seekToMs(selectedHit.asset_duration_ms);
    }
  }

  const totalDur = selectedHit ? Math.max(1, selectedHit.asset_duration_ms) : 1;
  const rangeLeftPct = selectedHit ? (selectedHit.start_ms / totalDur) * 100 : 0;
  const rangeWidthPct = selectedHit
    ? Math.max(4, ((selectedHit.end_ms - selectedHit.start_ms) / totalDur) * 100)
    : 0;
  const playheadPct = selectedHit
    ? Math.max(0, Math.min(100, (currentMs / totalDur) * 100))
    : 0;

  return (
    <div className="panel-enter">
      {/* Campaign Brief Composer */}
      <section className="border-b border-[var(--hairline)] bg-[var(--surface)]">
        <div className="mx-auto max-w-[1400px] px-4 py-5 sm:px-6">
          <div className="flex flex-col gap-3">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                onRunSearch();
              }}
              className="flex flex-col gap-2 sm:flex-row sm:items-stretch"
            >
              <label htmlFor="campaign-brief-input" className="sr-only">
                Campaign brief
              </label>
              <div className="relative flex-1">
                <Search
                  className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--muted-fg)]"
                  aria-hidden="true"
                />
                <input
                  id="campaign-brief-input"
                  type="text"
                  value={brief}
                  onChange={(e) => onBriefChange(e.target.value)}
                  placeholder="Describe the ad hook, visual moment, or spoken line you need from S3..."
                  className="h-11 w-full border border-[var(--hairline-strong)] bg-[var(--surface)] pl-10 pr-4 text-sm text-[var(--ink)] placeholder:text-[var(--muted-fg)]"
                />
              </div>
              <button
                type="submit"
                disabled={searching || !brief.trim()}
                className="btn-base btn-primary h-11 px-5 text-sm"
              >
                {searching ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    <span>Searching S3 index…</span>
                  </>
                ) : (
                  <>
                    <span>Find moments</span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </>
                )}
              </button>
            </form>

            {/* Preset briefs + modality filter */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="mr-1 text-xs font-medium text-[var(--muted-fg)]">
                  Briefs:
                </span>
                {CAMPAIGN_BRIEF_PRESETS.map((preset) => {
                  const active = brief.trim() === preset.query;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => {
                        onBriefChange(preset.query);
                        onRunSearch(preset.query);
                      }}
                      className={`border px-2.5 py-1 text-left text-xs transition-colors ${
                        active
                          ? "border-[var(--hairline)] border-l-2 border-l-[var(--ink)] bg-[var(--quiet)] font-medium text-[var(--ink)]"
                          : "border-[var(--hairline)] bg-[var(--canvas)] text-[var(--muted-fg)] hover:bg-[var(--quiet)] hover:text-[var(--ink)]"
                      }`}
                    >
                      {preset.label}
                    </button>
                  );
                })}
              </div>

              <div
                className="flex items-center gap-1.5"
                role="group"
                aria-label="Search modalities"
              >
                <span className="text-xs text-[var(--muted-fg)]">Match:</span>
                {(["video", "transcript"] as const).map((mod) => {
                  const active = modalities.includes(mod);
                  return (
                    <button
                      key={mod}
                      type="button"
                      aria-pressed={active}
                      onClick={() => onToggleModality(mod)}
                      className={`border px-2.5 py-1 text-xs font-medium transition-colors ${
                        active
                          ? "border-[var(--hairline)] border-l-2 border-l-[var(--ink)] bg-[var(--quiet)] text-[var(--ink)]"
                          : "border-[var(--hairline)] bg-[var(--surface)] text-[var(--muted-fg)] hover:bg-[var(--quiet)]"
                      }`}
                    >
                      {mod === "video" ? "Visual" : "Spoken"}
                    </button>
                  );
                })}
              </div>
            </div>

            {searchError && (
              <div
                role="alert"
                className="border-l-2 border-[var(--error)] bg-[var(--error-bg)] px-3 py-2 text-xs text-[var(--error)]"
              >
                {searchError}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Main 2-Zone Workbench: Ranked Hits + Sticky Video Stage */}
      <div className="mx-auto grid max-w-[1400px] grid-cols-1 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
        {/* Left Zone: Ranked Moment Hits */}
        <div className="border-b border-[var(--hairline)] bg-[var(--surface)] lg:border-b-0 lg:border-r">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--hairline)] px-4 py-3 sm:px-6">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[var(--muted-fg)]">
              <span className="whitespace-nowrap font-medium text-[var(--ink)] tabular-nums">
                {hits.length} matched {hits.length === 1 ? "moment" : "moments"}
              </span>
              {tookMs !== null && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="whitespace-nowrap tabular-nums">{tookMs} ms</span>
                </>
              )}
              <span aria-hidden="true">·</span>
              <span className="whitespace-nowrap font-mono text-[11px]">{indexName}</span>
            </div>
            <span className="hidden text-xs text-[var(--muted-fg)] sm:inline">
              Ranked by visual + speech relevance
            </span>
          </div>

          {hits.length === 0 ? (
            <div className="p-8 text-center">
              <p className="text-sm font-medium text-[var(--ink)]">
                No moments matched this brief in the indexed shoots.
              </p>
              <p className="mt-1 text-xs text-[var(--muted-fg)]">
                Enable both Visual and Spoken matching, or index additional raw
                takes from the S3 Bucket tab.
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-[var(--hairline)]" role="list">
              {hits.map((hit) => {
                const isSelected = selectedHit?.clip_id === hit.clip_id;
                const isClipped = exportedClips.some(
                  (c) =>
                    c.asset_id === hit.asset_id &&
                    c.start_ms === hit.start_ms &&
                    c.end_ms === hit.end_ms,
                );
                const isCutting = cuttingClipId === hit.clip_id;

                return (
                  <li
                    key={hit.clip_id}
                    data-active={isSelected}
                    className="row-selectable p-4 sm:px-6"
                  >
                    <div className="flex items-start gap-4">
                      {/* Clickable thumbnail */}
                      <button
                        type="button"
                        onClick={() => handlePickHit(hit)}
                        className="group relative h-20 w-32 shrink-0 overflow-hidden bg-[#090a0a] text-left"
                        aria-label={`Preview ${hit.title} from ${formatTimecode(hit.start_ms)} to ${formatTimecode(hit.end_ms)}`}
                      >
                        {hit.thumbnail_url ? (
                          <img
                            src={hit.thumbnail_url}
                            alt=""
                            loading="lazy"
                            className="h-full w-full object-cover opacity-95 transition-transform duration-150 group-hover:scale-[1.03]"
                          />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center text-xs text-white/60">
                            No frame
                          </div>
                        )}
                        <span className="absolute bottom-1 left-1 bg-[#090a0a]/85 px-1.5 py-0.5 text-[11px] font-medium tabular-nums text-white">
                          {formatTimecode(hit.start_ms)}–{formatTimecode(hit.end_ms)}
                        </span>
                      </button>

                      {/* Moment metadata */}
                      <div className="min-w-0 flex-1">
                        <div className="flex items-start justify-between gap-2">
                          <button
                            type="button"
                            onClick={() => handlePickHit(hit)}
                            className="text-left"
                          >
                            <div className="text-sm font-medium text-[var(--ink)]">
                              {hit.title}
                            </div>
                            <div className="mt-0.5 text-xs text-[var(--muted-fg)]">
                              {hit.creator}
                            </div>
                          </button>

                          <span
                            className="shrink-0 bg-[var(--signal-wash)] px-1.5 py-0.5 text-xs font-semibold tabular-nums text-[var(--ink)]"
                            title="Multimodal match score"
                          >
                            {formatScore(hit.score)}
                          </span>
                        </div>

                        {/* Typed match provenance pills */}
                        <div className="mt-2 flex flex-wrap items-center gap-1.5">
                          <span className="bg-[var(--tag-visual-bg)] px-1.5 py-0.5 text-[11px] font-medium text-[var(--tag-visual-fg)]">
                            Visual
                          </span>
                          {hit.transcript_snippet && (
                            <span className="bg-[var(--tag-speech-bg)] px-1.5 py-0.5 text-[11px] font-medium text-[var(--tag-speech-fg)]">
                              Speech
                            </span>
                          )}
                          {hit.provenance.some((p) => p.source === "screen_text") && (
                            <span className="bg-[var(--tag-text-bg)] px-1.5 py-0.5 text-[11px] font-medium text-[var(--tag-text-fg)]">
                              On-screen text
                            </span>
                          )}
                          <span className="text-[11px] tabular-nums text-[var(--muted-fg)]">
                            · {formatDuration(hit.end_ms - hit.start_ms)} cut
                          </span>
                        </div>

                        {hit.transcript_snippet && (
                          <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-[var(--ink)]/85">
                            “{hit.transcript_snippet}”
                          </p>
                        )}

                        <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                          <span className="truncate font-mono text-[11px] text-[var(--muted-fg)]">
                            {hit.bucket_key}
                          </span>
                          <div className="flex items-center gap-1.5">
                            {isClipped ? (
                              <button
                                type="button"
                                onClick={onOpenReviewCard}
                                className="btn-base btn-secondary h-7 px-2.5 text-xs"
                              >
                                <Check
                                  className="h-3.5 w-3.5 text-[var(--success)]"
                                  aria-hidden="true"
                                />
                                <span>In review card</span>
                              </button>
                            ) : (
                              <button
                                type="button"
                                disabled={isCutting}
                                onClick={() => onCutClip(hit)}
                                className="btn-base btn-secondary h-7 px-2.5 text-xs"
                              >
                                {isCutting ? (
                                  <>
                                    <Loader2
                                      className="h-3.5 w-3.5 animate-spin"
                                      aria-hidden="true"
                                    />
                                    <span>Cutting MP4…</span>
                                  </>
                                ) : (
                                  <>
                                    <Scissors className="h-3.5 w-3.5" aria-hidden="true" />
                                    <span>Cut rough cut</span>
                                  </>
                                )}
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {/* Right Zone (Sticky): Dark Video Stage + Grounded Ask */}
        <div
          ref={videoStageRef}
          className="scroll-mt-28 bg-[var(--canvas)] p-4 sm:p-6"
        >
          <div className="lg:sticky lg:top-[76px] space-y-5">
            {selectedHit ? (
              <>
                {/* Video Stage */}
                <div className="border border-[var(--hairline)] bg-[var(--surface)]">
                  <div className="relative aspect-video w-full bg-[#090a0a]">
                    <video
                      ref={videoRef}
                      key={selectedHit.playback_url}
                      src={selectedHit.playback_url}
                      poster={selectedHit.thumbnail_url}
                      muted={isMuted}
                      playsInline
                      preload="metadata"
                      onClick={togglePlay}
                      onTimeUpdate={handleTimeUpdate}
                      onPlay={() => setIsPlaying(true)}
                      onPause={() => setIsPlaying(false)}
                      className="h-full w-full cursor-pointer object-contain"
                    />
                    <div className="pointer-events-none absolute left-3 top-3 flex items-center gap-1.5 bg-[#090a0a]/80 px-2 py-1 text-[11px] font-medium tabular-nums text-white">
                      <span className="h-1.5 w-1.5 bg-[var(--signal)]" aria-hidden="true" />
                      <span>
                        Matched window {formatTimecode(selectedHit.start_ms)}–
                        {formatTimecode(selectedHit.end_ms)}
                      </span>
                    </div>
                  </div>

                  {/* Interactive timeline bar with Electric Signal matched window */}
                  <div className="border-t border-[var(--hairline)] px-4 py-3">
                    <div
                      role="slider"
                      tabIndex={0}
                      aria-label="Video timeline"
                      aria-valuemin={0}
                      aria-valuemax={selectedHit.asset_duration_ms}
                      aria-valuenow={currentMs}
                      onClick={seekOnTimeline}
                      onKeyDown={handleTimelineKeyDown}
                      className="relative h-3 w-full cursor-pointer bg-[var(--quiet)]"
                    >
                      {/* Matched window in Electric Signal */}
                      <div
                        className="absolute inset-y-0 bg-[var(--signal)]"
                        style={{
                          left: `${rangeLeftPct}%`,
                          width: `${rangeWidthPct}%`,
                        }}
                      />
                      {/* Live playhead */}
                      <div
                        className="absolute inset-y-[-2px] w-0.5 bg-[var(--ink)]"
                        style={{ left: `${playheadPct}%` }}
                      />
                    </div>

                    <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={togglePlay}
                          className="btn-base btn-secondary h-8 px-3 text-xs"
                        >
                          {isPlaying ? (
                            <>
                              <Pause className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>Pause</span>
                            </>
                          ) : (
                            <>
                              <Play className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>Play moment</span>
                            </>
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={restartMoment}
                          aria-label="Replay matched window"
                          className="btn-base btn-ghost h-8 w-8 p-0"
                        >
                          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setIsMuted((m) => !m)}
                          aria-label={isMuted ? "Unmute preview" : "Mute preview"}
                          className="btn-base btn-ghost h-8 w-8 p-0"
                        >
                          {isMuted ? (
                            <VolumeX className="h-3.5 w-3.5" aria-hidden="true" />
                          ) : (
                            <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
                          )}
                        </button>
                        <span className="ml-1 text-xs tabular-nums text-[var(--muted-fg)]">
                          {formatTimecode(currentMs)} /{" "}
                          {formatTimecode(selectedHit.asset_duration_ms)}
                        </span>
                      </div>

                      {isSelectedClipped ? (
                        <button
                          type="button"
                          onClick={onOpenReviewCard}
                          className="btn-base btn-secondary h-8 px-3.5 text-xs"
                        >
                          <span>Open review card</span>
                          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      ) : (
                        <button
                          type="button"
                          disabled={cuttingClipId === selectedHit.clip_id}
                          onClick={() => onCutClip(selectedHit)}
                          className="btn-base btn-secondary h-8 px-3.5 text-xs"
                        >
                          {cuttingClipId === selectedHit.clip_id ? (
                            <>
                              <Loader2
                                className="h-3.5 w-3.5 animate-spin"
                                aria-hidden="true"
                              />
                              <span>Cutting MP4…</span>
                            </>
                          ) : (
                            <>
                              <Scissors className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>Export MP4 rough cut</span>
                            </>
                          )}
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Moment evidence details */}
                  <div className="space-y-2 border-t border-[var(--hairline)] bg-[var(--canvas)] px-4 py-3.5 text-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-medium text-[var(--ink)]">
                        {selectedHit.title}
                      </span>
                      <span className="font-mono text-[11px] text-[var(--muted-fg)]">
                        s3://solis-raw-shoots/{selectedHit.bucket_key}
                      </span>
                    </div>
                    <p className="text-[var(--muted-fg)]">
                      {selectedHit.visual_note}
                    </p>
                    {selectedHit.transcript_snippet && (
                      <p className="border-l-2 border-[var(--ink)] pl-2.5 text-[var(--ink)]">
                        “{selectedHit.transcript_snippet}”
                      </p>
                    )}
                  </div>
                </div>

                {/* Ask this video (POST /api/v1/assets/:asset_id/ask) */}
                {selectedAsset && (
                  <section className="border border-[var(--hairline)] bg-[var(--surface)] p-4">
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <h2 className="text-sm font-semibold text-[var(--ink)]">
                          Ask this shoot
                        </h2>
                        <p className="text-xs text-[var(--muted-fg)]">
                          Grounded hook & caption drafting via{" "}
                          <code className="font-mono text-[11px] text-[var(--ink)]">
                            POST /api/v1/assets/{selectedAsset.asset_id}/ask
                          </code>
                        </p>
                      </div>
                    </div>

                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        if (askQuestion.trim()) {
                          onAskVideo(selectedAsset, askQuestion.trim());
                        }
                      }}
                      className="mt-3 flex gap-2"
                    >
                      <label htmlFor="ask-video-input" className="sr-only">
                        Ask a question about this shoot
                      </label>
                      <input
                        id="ask-video-input"
                        type="text"
                        value={askQuestion}
                        onChange={(e) => setAskQuestion(e.target.value)}
                        className="h-9 flex-1 border border-[var(--hairline-strong)] bg-[var(--surface)] px-3 text-xs text-[var(--ink)]"
                      />
                      <button
                        type="submit"
                        disabled={asking || !askQuestion.trim()}
                        className="btn-base btn-secondary h-9 px-3 text-xs"
                      >
                        {asking ? (
                          <>
                            <Loader2
                              className="h-3.5 w-3.5 animate-spin"
                              aria-hidden="true"
                            />
                            <span>Drafting…</span>
                          </>
                        ) : (
                          <>
                            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Draft copy</span>
                          </>
                        )}
                      </button>
                    </form>

                    {askResult && askResult.asset_id === selectedAsset.asset_id && (
                      <div className="mt-3 space-y-2.5 border-t border-[var(--hairline)] pt-3 text-xs">
                        <p className="leading-relaxed text-[var(--ink)]">
                          {askResult.answer_text}
                        </p>
                        <div className="flex flex-wrap items-center justify-between gap-2 bg-[var(--canvas)] p-2.5">
                          <div className="min-w-0 flex-1">
                            <div className="font-medium text-[var(--ink)]">
                              Hook: {askResult.suggested_hook}
                            </div>
                            <div className="mt-0.5 text-[var(--muted-fg)]">
                              {askResult.suggested_caption}
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              onApplyAskCopy(
                                askResult.suggested_hook,
                                askResult.suggested_caption,
                              );
                              setAppliedAsk(true);
                            }}
                            className="btn-base btn-secondary h-7 shrink-0 px-2.5 text-xs"
                          >
                            {appliedAsk ? (
                              <>
                                <Check
                                  className="h-3.5 w-3.5 text-[var(--success)]"
                                  aria-hidden="true"
                                />
                                <span>Sent to review card</span>
                              </>
                            ) : (
                              <span>Use in review card</span>
                            )}
                          </button>
                        </div>
                      </div>
                    )}
                  </section>
                )}
              </>
            ) : (
              <div className="border border-[var(--hairline)] bg-[var(--surface)] p-8 text-center text-sm text-[var(--muted-fg)]">
                Select any matched moment on the left to inspect its exact
                timestamp window.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
