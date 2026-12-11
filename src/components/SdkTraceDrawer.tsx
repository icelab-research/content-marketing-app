import { useEffect, useRef } from "react";
import { X } from "lucide-react";
import type { SdkTraceEntry } from "../shared/types";
import { formatTimestamp } from "../lib/format";
import { CopyButton } from "./CopyButton";

type SdkTraceDrawerProps = {
  open: boolean;
  onClose: () => void;
  traces: SdkTraceEntry[];
};

const FULL_SDK_EXAMPLE = `import { IceLabMedia } from "@ice-lab/media";

const client = new IceLabMedia({
  apiKey: process.env.ICELAB_API_KEY!,
});

// 1. Verify connected zero-copy AWS S3 bucket
const { connections } = await client.listStorageConnections();

// 2. Index raw creator footage in place (no bytes copied)
const { task_id } = await client.ingest({
  source: "s3",
  bucket_key: "ugc/2026-q4/couple-package-unboxing-reaction.mp4",
  storage_mode: "external_readonly",
  asset_id: "unboxing-reaction-01",
  index: "ugc-q4-launch",
  tags: ["ugc", "unboxing", "hook"],
});
await client.pollTask(task_id, { intervalMs: 2_000 });

// 3. Search campaign brief across visual + spoken moments
const { results } = await client.search(
  {
    query: "15s TikTok launch hook showing unboxing reaction and product close-up",
    index: "ugc-q4-launch",
    types: ["video", "transcript"],
    limit: 12,
  },
  { idempotencyKey: crypto.randomUUID() },
);

// 4. Cut standalone MP4 rough cut (free)
const top = results[0]!;
const clip = await client.createClip({
  asset_id: top.asset_id!,
  index: "ugc-q4-launch",
  start_ms: top.start_ms,
  end_ms: top.end_ms,
});

// 5. Watch incoming S3 shoots automatically
await client.createMonitor({
  text: "creator opens package with genuine surprise reaction",
  slug: "unboxing-reaction-hook",
  index: "ugc-q4-launch",
  threshold: 0.72,
});`;

export function SdkTraceDrawer({ open, onClose, traces }: SdkTraceDrawerProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  // Light-dismiss fallback for browsers without native <dialog closedby="any">
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    let pressedOutside = false;
    const isOutside = (e: PointerEvent) => {
      const r = dialog.getBoundingClientRect();
      return (
        e.clientX < r.left ||
        e.clientX > r.right ||
        e.clientY < r.top ||
        e.clientY > r.bottom
      );
    };

    const onDown = (e: PointerEvent) => {
      pressedOutside = isOutside(e);
    };
    const onUp = (e: PointerEvent) => {
      if (pressedOutside && isOutside(e)) {
        onClose();
      }
      pressedOutside = false;
    };

    dialog.addEventListener("pointerdown", onDown);
    dialog.addEventListener("pointerup", onUp);
    return () => {
      dialog.removeEventListener("pointerdown", onDown);
      dialog.removeEventListener("pointerup", onUp);
    };
  }, [onClose]);

  return (
    <dialog
      ref={dialogRef}
      {...({ closedby: "any" } as Record<string, string>)}
      aria-labelledby="sdk-drawer-title"
      onClose={onClose}
      className="sdk-drawer"
    >
      <div className="flex items-center justify-between border-b border-[var(--hairline)] px-5 py-4">
        <div>
          <h1
            id="sdk-drawer-title"
            className="text-base font-semibold tracking-[-0.02em] text-[var(--ink)]"
          >
            TypeScript SDK trace
          </h1>
          <p className="mt-0.5 text-xs text-[var(--muted-fg)]">
            Every action in this workspace maps 1:1 to{" "}
            <code className="font-mono text-[11px] text-[var(--ink)]">
              @ice-lab/media
            </code>{" "}
            calls.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <CopyButton
            text={FULL_SDK_EXAMPLE}
            label="Copy full flow"
            copiedLabel="Flow copied"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close SDK trace drawer"
            className="btn-base btn-ghost h-8 w-8 p-0"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      <div className="flex-1 divide-y divide-[var(--hairline)] overflow-y-auto">
        {traces.length === 0 ? (
          <div className="p-6 text-sm text-[var(--muted-fg)]">
            Interact with the S3 bucket, campaign brief, rough-cut export, or UGC
            scout to record live SDK calls here.
          </div>
        ) : (
          traces.map((entry) => (
            <section key={entry.id} className="space-y-3 p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="border border-[var(--hairline)] bg-[var(--quiet)] px-1.5 py-0.5 font-mono text-[11px] font-medium text-[var(--ink)]">
                    {entry.method}
                  </span>
                  <span className="text-sm font-medium text-[var(--ink)]">
                    {entry.label}
                  </span>
                </div>
                <div className="flex items-center gap-2 text-xs tabular-nums text-[var(--muted-fg)]">
                  <span>{entry.duration_ms} ms</span>
                  <span>·</span>
                  <span>{formatTimestamp(entry.timestamp)}</span>
                  <span
                    className={`px-1.5 py-0.5 text-[11px] font-medium ${
                      entry.mode === "live"
                        ? "bg-[var(--success-bg)] text-[var(--success)]"
                        : "bg-[var(--quiet)] text-[var(--muted-fg)]"
                    }`}
                  >
                    {entry.mode === "live" ? "Live" : "Demo"}
                  </span>
                </div>
              </div>

              <div className="font-mono text-[11px] text-[var(--muted-fg)]">
                {entry.endpoint}
              </div>

              <div className="relative bg-[#090a0a] p-3.5 text-[#e6e8e4]">
                <div className="mb-2 flex items-center justify-between border-b border-white/10 pb-2">
                  <span className="font-mono text-[11px] text-[#aeb2aa]">
                    TypeScript · @ice-lab/media
                  </span>
                  <CopyButton
                    text={entry.code_snippet}
                    label="Copy"
                    variant="ghost"
                    className="!h-7 !px-2 !text-[#e6e8e4] hover:!bg-white/10"
                  />
                </div>
                <pre className="overflow-x-auto font-mono text-[12px] leading-relaxed text-[#e6e8e4]">
                  <code>{entry.code_snippet}</code>
                </pre>
              </div>

              <details className="group">
                <summary className="cursor-pointer select-none text-xs font-medium text-[var(--muted-fg)] hover:text-[var(--ink)]">
                  Response payload preview
                </summary>
                <pre className="mt-2 overflow-x-auto border border-[var(--hairline)] bg-[var(--canvas)] p-3 font-mono text-[11px] leading-relaxed text-[var(--ink)]">
                  <code>{entry.response_preview}</code>
                </pre>
              </details>
            </section>
          ))
        )}
      </div>
    </dialog>
  );
}
