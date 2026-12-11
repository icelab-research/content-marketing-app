import { useState } from "react";
import {
  Bell,
  Loader2,
  Plus,
  Scissors,
  UploadCloud,
} from "lucide-react";
import type {
  RuntimeMode,
  UgcMonitor,
  UgcMonitorEvent,
} from "../shared/types";
import { formatScore, formatTimecode, formatTimestamp } from "../lib/format";

type UgcScoutPanelProps = {
  mode: RuntimeMode;
  indexName: string;
  monitors: UgcMonitor[];
  events: UgcMonitorEvent[];
  creatingMonitor: boolean;
  simulatingUpload: boolean;
  togglingMonitorId: string | null;
  onCreateMonitor: (input: {
    text: string;
    slug: string;
    threshold: number;
  }) => void;
  onToggleMonitor: (monitorId: string, enabled: boolean) => void;
  onSimulateIncomingUpload: () => void;
  onCutFromEvent: (evt: UgcMonitorEvent) => void;
  scoutError: string | null;
};

export function UgcScoutPanel({
  mode,
  indexName,
  monitors,
  events,
  creatingMonitor,
  simulatingUpload,
  togglingMonitorId,
  onCreateMonitor,
  onToggleMonitor,
  onSimulateIncomingUpload,
  onCutFromEvent,
  scoutError,
}: UgcScoutPanelProps) {
  const [queryText, setQueryText] = useState("");
  const [slug, setSlug] = useState("");
  const [threshold, setThreshold] = useState(0.72);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!queryText.trim()) return;
    const derivedSlug =
      slug.trim() ||
      queryText
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .slice(0, 32);
    onCreateMonitor({
      text: queryText.trim(),
      slug: derivedSlug,
      threshold,
    });
    setQueryText("");
    setSlug("");
  }

  return (
    <div className="panel-enter mx-auto max-w-[1400px] px-4 py-6 sm:px-6">
      {scoutError && (
        <div
          role="alert"
          className="mb-4 border-l-2 border-[var(--error)] bg-[var(--error-bg)] px-4 py-2.5 text-xs text-[var(--error)]"
        >
          {scoutError}
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)]">
        {/* Left Column: Always-on Monitors (POST / PATCH /api/v1/monitors) */}
        <section className="space-y-4">
          <div>
            <h1 className="text-base font-semibold tracking-[-0.02em] text-[var(--ink)]">
              Always-on UGC scouts
            </h1>
            <p className="text-xs text-[var(--muted-fg)]">
              Monitors automatically evaluate every newly indexed S3 shoot
              against your saved creative briefs via{" "}
              <code className="font-mono text-[11px] text-[var(--ink)]">
                POST /api/v1/monitors
              </code>
              .
            </p>
          </div>

          {/* New Monitor Form */}
          <form
            onSubmit={handleSubmit}
            className="space-y-3 border border-[var(--hairline)] bg-[var(--surface)] p-4"
          >
            <div>
              <label
                htmlFor="monitor-query"
                className="block text-xs font-medium text-[var(--muted-fg)]"
              >
                Watch for this visual or spoken beat
              </label>
              <input
                id="monitor-query"
                type="text"
                value={queryText}
                onChange={(e) => setQueryText(e.target.value)}
                placeholder="e.g. creator shows SPF texture swatch with zero white cast"
                className="mt-1 h-9 w-full border border-[var(--hairline-strong)] bg-[var(--surface)] px-3 text-sm text-[var(--ink)] placeholder:text-[var(--muted-fg)]"
              />
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="monitor-slug"
                  className="block text-xs font-medium text-[var(--muted-fg)]"
                >
                  Slug (unique ID)
                </label>
                <input
                  id="monitor-slug"
                  type="text"
                  value={slug}
                  onChange={(e) => setSlug(e.target.value)}
                  placeholder="spf-zero-white-cast"
                  className="mt-1 h-8 w-full border border-[var(--hairline-strong)] bg-[var(--surface)] px-2.5 font-mono text-xs text-[var(--ink)] placeholder:text-[var(--muted-fg)]"
                />
              </div>

              <div>
                <label
                  htmlFor="monitor-threshold"
                  className="flex items-center justify-between text-xs font-medium text-[var(--muted-fg)]"
                >
                  <span>Match threshold</span>
                  <span className="tabular-nums text-[var(--ink)]">
                    {formatScore(threshold)}
                  </span>
                </label>
                <input
                  id="monitor-threshold"
                  type="range"
                  min={0.5}
                  max={0.95}
                  step={0.01}
                  value={threshold}
                  onChange={(e) => setThreshold(Number(e.target.value))}
                  className="mt-2.5 w-full accent-[#090a0a]"
                />
              </div>
            </div>

            <div className="flex items-center justify-between pt-1">
              <span className="font-mono text-[11px] text-[var(--muted-fg)]">
                index: {indexName}
              </span>
              <button
                type="submit"
                disabled={creatingMonitor || !queryText.trim()}
                className="btn-base btn-primary h-8 px-3.5 text-xs"
              >
                {creatingMonitor ? (
                  <>
                    <Loader2
                      className="h-3.5 w-3.5 animate-spin"
                      aria-hidden="true"
                    />
                    <span>Creating…</span>
                  </>
                ) : (
                  <>
                    <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Add monitor</span>
                  </>
                )}
              </button>
            </div>
          </form>

          {/* Active Monitors List */}
          <div className="divide-y divide-[var(--hairline)] border border-[var(--hairline)] bg-[var(--surface)]">
            {monitors.map((monitor) => {
              const isToggling = togglingMonitorId === monitor.id;
              return (
                <div
                  key={monitor.id}
                  className="flex items-start justify-between gap-4 p-4"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-medium text-[var(--ink)]">
                        {monitor.slug}
                      </span>
                      <span className="text-[11px] tabular-nums text-[var(--muted-fg)]">
                        ≥ {formatScore(monitor.threshold)}
                      </span>
                      <span
                        className={`px-1.5 py-0.5 text-[11px] font-medium ${
                          monitor.enabled
                            ? "bg-[var(--success-bg)] text-[var(--success)]"
                            : "bg-[var(--quiet)] text-[var(--muted-fg)]"
                        }`}
                      >
                        {monitor.enabled ? "Watching" : "Paused"}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-[var(--muted-fg)]">
                      “{monitor.text}”
                    </p>
                  </div>

                  <button
                    type="button"
                    role="switch"
                    aria-checked={monitor.enabled}
                    aria-label={`${monitor.enabled ? "Pause" : "Resume"} monitor ${monitor.slug}`}
                    disabled={isToggling}
                    onClick={() => onToggleMonitor(monitor.id, !monitor.enabled)}
                    className={`btn-base h-7 shrink-0 px-2.5 text-xs ${
                      monitor.enabled ? "btn-secondary" : "btn-primary"
                    }`}
                  >
                    {isToggling
                      ? "Saving…"
                      : monitor.enabled
                        ? "Pause"
                        : "Resume"}
                  </button>
                </div>
              );
            })}
          </div>
        </section>

        {/* Right Column: Matched Events Feed (GET /api/v1/monitors/:id/events) */}
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold tracking-[-0.02em] text-[var(--ink)]">
                Matched UGC feed
              </h2>
              <p className="text-xs text-[var(--muted-fg)]">
                Polled via{" "}
                <code className="font-mono text-[11px] text-[var(--ink)]">
                  GET /api/v1/monitors/{"{id}"}/events
                </code>
              </p>
            </div>

            {mode === "demo" && (
              <button
                type="button"
                disabled={simulatingUpload}
                onClick={onSimulateIncomingUpload}
                className="btn-base btn-secondary h-8 px-3 text-xs"
              >
                {simulatingUpload ? (
                  <>
                    <Loader2
                      className="h-3.5 w-3.5 animate-spin"
                      aria-hidden="true"
                    />
                    <span>Simulating S3 drop…</span>
                  </>
                ) : (
                  <>
                    <UploadCloud className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Simulate new S3 upload</span>
                  </>
                )}
              </button>
            )}
          </div>

          {events.length === 0 ? (
            <div className="border border-[var(--hairline)] bg-[var(--surface)] p-8 text-center text-xs text-[var(--muted-fg)]">
              No monitor matches recorded yet. New shoots uploaded to your
              connected S3 bucket will appear here automatically.
            </div>
          ) : (
            <div className="divide-y divide-[var(--hairline)] border border-[var(--hairline)] bg-[var(--surface)]">
              {events.map((evt) => (
                <article key={evt.id} className="p-4">
                  <div className="flex flex-col items-start gap-3 sm:flex-row sm:gap-3.5">
                    <div className="relative h-36 w-full shrink-0 overflow-hidden bg-[#090a0a] sm:h-16 sm:w-28">
                      {evt.thumbnail_url ? (
                        <img
                          src={evt.thumbnail_url}
                          alt=""
                          loading="lazy"
                          className="h-full w-full object-cover"
                        />
                      ) : null}
                      <span className="absolute bottom-1 left-1 bg-[#090a0a]/85 px-1.5 py-0.5 text-[10px] font-medium tabular-nums text-white">
                        {formatTimecode(evt.start_ms)}–{formatTimecode(evt.end_ms)}
                      </span>
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5">
                          <Bell
                            className="h-3.5 w-3.5 text-[var(--ink)]"
                            aria-hidden="true"
                          />
                          <span className="font-mono text-xs font-medium text-[var(--ink)]">
                            {evt.monitor_slug}
                          </span>
                        </div>
                        <div className="flex items-center gap-2 text-[11px] tabular-nums">
                          <span className="bg-[var(--signal-wash)] px-1.5 py-0.5 font-semibold text-[var(--ink)]">
                            {formatScore(evt.score)}
                          </span>
                          <span className="text-[var(--muted-fg)]">
                            {formatTimestamp(evt.created_at)}
                          </span>
                        </div>
                      </div>

                      <div className="mt-1 text-sm font-medium text-[var(--ink)]">
                        {evt.title}
                      </div>
                      <div className="text-xs text-[var(--muted-fg)]">
                        {evt.creator} ·{" "}
                        <span className="font-mono text-[11px]">
                          {evt.bucket_key}
                        </span>
                      </div>

                      {evt.transcript_snippet && (
                        <p className="mt-1.5 text-xs text-[var(--ink)]/85">
                          “{evt.transcript_snippet}”
                        </p>
                      )}

                      <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                        <span className="text-[11px] text-[var(--muted-fg)]">
                          {evt.webhook_sent
                            ? "Slack webhook dispatched"
                            : "Ready for triage"}
                        </span>
                        <button
                          type="button"
                          onClick={() => onCutFromEvent(evt)}
                          className="btn-base btn-secondary h-7 px-2.5 text-xs"
                        >
                          <Scissors className="h-3 w-3" aria-hidden="true" />
                          <span>Cut clip to review card</span>
                        </button>
                      </div>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
