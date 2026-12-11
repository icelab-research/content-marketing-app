import { useState } from "react";
import {
  ArrowRight,
  CheckCircle2,
  Cloud,
  Loader2,
  Lock,
  Plus,
} from "lucide-react";
import type {
  RuntimeMode,
  S3ShootAsset,
  StorageConnectionView,
} from "../shared/types";
import { formatBytes, formatDuration } from "../lib/format";

type S3BucketPanelProps = {
  connection: StorageConnectionView | null;
  indexName: string;
  mode: RuntimeMode;
  assets: S3ShootAsset[];
  ingestingAssetId: string | null;
  onIngestAsset: (asset: S3ShootAsset) => void;
  onIngestCustomKey: (bucketKey: string, assetId: string) => void;
  onJumpToBrief: () => void;
  ingestError: string | null;
};

export function S3BucketPanel({
  connection,
  indexName,
  mode,
  assets,
  ingestingAssetId,
  onIngestAsset,
  onIngestCustomKey,
  onJumpToBrief,
  ingestError,
}: S3BucketPanelProps) {
  const [customKey, setCustomKey] = useState("");
  const [customAssetId, setCustomAssetId] = useState("");

  const readyCount = assets.filter((a) => a.status === "ready").length;
  const unindexedCount = assets.filter((a) => a.status === "unindexed").length;

  function handleCustomSubmit(e: React.FormEvent) {
    e.preventDefault();
    const key = customKey.trim();
    if (!key) return;
    const derivedId =
      customAssetId.trim() ||
      key
        .split("/")
        .pop()
        ?.replace(/\.[^.]+$/, "")
        .replace(/[^a-zA-Z0-9_-]+/g, "-") ||
      `s3-${Date.now().toString(36)}`;
    onIngestCustomKey(key, derivedId);
    setCustomKey("");
    setCustomAssetId("");
  }

  return (
    <div className="panel-enter mx-auto max-w-[1400px] space-y-6 px-4 py-6 sm:px-6">
      {/* Connected AWS S3 Bucket Summary Strip (GET /api/v1/storage/connections) */}
      <section className="border border-[var(--hairline)] bg-[var(--surface)]">
        <div className="flex flex-col gap-4 border-b border-[var(--hairline)] px-5 py-4 md:flex-row md:items-center md:justify-between">
          <div className="flex max-w-2xl items-start gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center bg-[var(--quiet)] text-[var(--ink)]">
              <Cloud className="h-4 w-4" aria-hidden="true" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-base font-semibold tracking-[-0.02em] text-[var(--ink)]">
                  Connected AWS S3 bucket
                </h1>
                {connection ? (
                  <span className="inline-flex items-center gap-1.5 bg-[var(--success-bg)] px-2 py-0.5 text-xs font-medium text-[var(--success)]">
                    <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                    <span>Connected · external_readonly</span>
                  </span>
                ) : (
                  <span className="bg-[var(--warn-bg)] px-2 py-0.5 text-xs font-medium text-[var(--warn)]">
                    Not connected
                  </span>
                )}
              </div>
              <p className="mt-1 text-xs text-[var(--muted-fg)]">
                Raw creator footage stays in your private AWS account. Ice Lab
                reads objects directly over read-only IAM credentials during
                indexing, playback signing, and clip cutting—zero source copies.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onJumpToBrief}
            className="btn-base btn-primary h-9 px-4 text-xs"
          >
            <span>Search indexed shoots</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>

        {/* Single summary metric strip */}
        <div className="grid grid-cols-2 divide-x divide-y divide-[var(--hairline)] sm:grid-cols-4 sm:divide-y-0">
          <div className="px-5 py-3.5">
            <div className="text-xs text-[var(--muted-fg)]">Bucket & prefix</div>
            <div className="mt-1 truncate font-mono text-xs font-medium text-[var(--ink)]">
              {connection
                ? `s3://${connection.bucket}${connection.prefix ? `/${connection.prefix}` : ""}`
                : "—"}
            </div>
          </div>
          <div className="px-5 py-3.5">
            <div className="text-xs text-[var(--muted-fg)]">Region & access</div>
            <div className="mt-1 flex items-center gap-1.5 text-xs font-medium text-[var(--ink)]">
              <Lock className="h-3 w-3 text-[var(--muted-fg)]" aria-hidden="true" />
              <span>{connection?.region ?? "us-east-1"} · Read-only IAM</span>
            </div>
          </div>
          <div className="px-5 py-3.5">
            <div className="text-xs text-[var(--muted-fg)]">Search index</div>
            <div className="mt-1 font-mono text-xs font-medium text-[var(--ink)]">
              {indexName}
            </div>
          </div>
          <div className="px-5 py-3.5">
            <div className="text-xs text-[var(--muted-fg)]">Indexed shoots</div>
            <div className="mt-1 text-xs font-medium tabular-nums text-[var(--ink)]">
              {readyCount} ready{" "}
              {unindexedCount > 0 && (
                <span className="text-[var(--muted-fg)]">
                  · {unindexedCount} waiting in S3
                </span>
              )}
            </div>
          </div>
        </div>
      </section>

      {ingestError && (
        <div
          role="alert"
          className="border-l-2 border-[var(--error)] bg-[var(--error-bg)] px-4 py-2.5 text-xs text-[var(--error)]"
        >
          {ingestError}
        </div>
      )}

      {/* Zero-copy S3 Object Table */}
      <section className="border border-[var(--hairline)] bg-[var(--surface)]">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--hairline)] px-5 py-3.5">
          <div>
            <h2 className="text-sm font-semibold text-[var(--ink)]">
              Raw shoots in S3
            </h2>
            <p className="text-xs text-[var(--muted-fg)]">
              Trigger zero-copy indexing with{" "}
              <code className="font-mono text-[11px] text-[var(--ink)]">
                POST /api/v1/ingest
              </code>{" "}
              and{" "}
              <code className="font-mono text-[11px] text-[var(--ink)]">
                storage_mode: "external_readonly"
              </code>
              .
            </p>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-[var(--hairline)] bg-[var(--canvas)] text-[var(--muted-fg)]">
                <th className="px-5 py-2.5 font-medium">Shoot & S3 key</th>
                <th className="px-4 py-2.5 font-medium">Creator</th>
                <th className="px-4 py-2.5 font-medium">Duration</th>
                <th className="px-4 py-2.5 font-medium">Size</th>
                <th className="px-4 py-2.5 font-medium">Index status</th>
                <th className="px-5 py-2.5 text-right font-medium">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--hairline)]">
              {assets.map((asset) => {
                const isBusy =
                  ingestingAssetId === asset.asset_id ||
                  asset.status === "pending" ||
                  asset.status === "indexing";

                return (
                  <tr
                    key={asset.asset_id}
                    className="transition-colors hover:bg-[var(--canvas)]"
                  >
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-3">
                        <div className="h-11 w-20 shrink-0 overflow-hidden bg-[#090a0a]">
                          {asset.thumbnail_url ? (
                            <img
                              src={asset.thumbnail_url}
                              alt=""
                              className="h-full w-full object-cover"
                            />
                          ) : null}
                        </div>
                        <div className="min-w-0">
                          <div className="font-medium text-[var(--ink)]">
                            {asset.title}
                          </div>
                          <div className="mt-0.5 truncate font-mono text-[11px] text-[var(--muted-fg)]">
                            {asset.bucket_key}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3.5 text-[var(--muted-fg)]">
                      <div>{asset.creator}</div>
                      <div className="text-[11px]">{asset.shoot_label}</div>
                    </td>
                    <td className="px-4 py-3.5 tabular-nums text-[var(--ink)]">
                      {formatDuration(asset.duration_ms)}
                    </td>
                    <td className="px-4 py-3.5 tabular-nums text-[var(--muted-fg)]">
                      {formatBytes(asset.size_bytes)}
                    </td>
                    <td className="px-4 py-3.5">
                      {asset.status === "ready" ? (
                        <span className="inline-flex items-center gap-1.5 bg-[var(--success-bg)] px-2 py-0.5 font-medium text-[var(--success)]">
                          Ready
                        </span>
                      ) : isBusy ? (
                        <span className="inline-flex items-center gap-1.5 bg-[var(--warn-bg)] px-2 py-0.5 font-medium text-[var(--warn)]">
                          <Loader2
                            className="h-3 w-3 animate-spin"
                            aria-hidden="true"
                          />
                          Indexing…
                        </span>
                      ) : asset.status === "failed" ? (
                        <span className="bg-[var(--error-bg)] px-2 py-0.5 font-medium text-[var(--error)]">
                          Failed
                        </span>
                      ) : (
                        <span className="bg-[var(--quiet)] px-2 py-0.5 font-medium text-[var(--muted-fg)]">
                          Unindexed in S3
                        </span>
                      )}
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      {asset.status === "ready" ? (
                        <span className="text-[11px] text-[var(--muted-fg)]">
                          Searchable in place
                        </span>
                      ) : (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => onIngestAsset(asset)}
                          className="btn-base btn-primary h-8 px-3 text-xs"
                        >
                          {isBusy ? (
                            <>
                              <Loader2
                                className="h-3.5 w-3.5 animate-spin"
                                aria-hidden="true"
                              />
                              <span>Indexing…</span>
                            </>
                          ) : (
                            <span>Index in place</span>
                          )}
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Custom S3 key ingest row (especially handy in Live SDK mode) */}
        <form
          onSubmit={handleCustomSubmit}
          className="flex flex-col gap-2 border-t border-[var(--hairline)] bg-[var(--canvas)] px-5 py-4 sm:flex-row sm:items-center"
        >
          <span className="shrink-0 text-xs font-medium text-[var(--ink)]">
            {mode === "live"
              ? "Ingest a key from your bucket:"
              : "Test custom S3 key:"}
          </span>
          <input
            type="text"
            value={customKey}
            onChange={(e) => setCustomKey(e.target.value)}
            placeholder="ugc/2026-q4/new-creator-take.mp4"
            aria-label="S3 bucket key"
            className="h-8 flex-1 border border-[var(--hairline-strong)] bg-[var(--surface)] px-2.5 font-mono text-xs text-[var(--ink)] placeholder:text-[var(--muted-fg)]"
          />
          <input
            type="text"
            value={customAssetId}
            onChange={(e) => setCustomAssetId(e.target.value)}
            placeholder="asset_id (optional)"
            aria-label="Asset ID"
            className="h-8 w-full border border-[var(--hairline-strong)] bg-[var(--surface)] px-2.5 font-mono text-xs text-[var(--ink)] placeholder:text-[var(--muted-fg)] sm:w-44"
          />
          <button
            type="submit"
            disabled={!customKey.trim() || ingestingAssetId !== null}
            className="btn-base btn-secondary h-8 px-3 text-xs"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Ingest S3 key</span>
          </button>
        </form>
      </section>
    </div>
  );
}
