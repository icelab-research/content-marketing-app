import { useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { BriefSearchPanel } from "../components/BriefSearchPanel";
import { ReviewCardPanel } from "../components/ReviewCardPanel";
import { S3BucketPanel } from "../components/S3BucketPanel";
import { SdkTraceDrawer } from "../components/SdkTraceDrawer";
import { TopBar } from "../components/TopBar";
import { UgcScoutPanel } from "../components/UgcScoutPanel";
import {
  CAMPAIGN_BRIEF_PRESETS,
  searchDemoMoments,
} from "../server/demo-catalog";
import {
  askAssetFn,
  createMonitorFn,
  exportClipFn,
  getWorkspaceStateFn,
  ingestS3ObjectFn,
  searchBriefFn,
  simulateIncomingS3UploadFn,
  toggleMonitorFn,
} from "../server/workflow";
import type {
  AskVideoResult,
  ExportedClip,
  MomentHit,
  RuntimeMode,
  S3ShootAsset,
  SdkTraceEntry,
  UgcMonitor,
  UgcMonitorEvent,
  WorkflowTab,
} from "../shared/types";

const DEFAULT_BRIEF = CAMPAIGN_BRIEF_PRESETS[0].query;

export const Route = createFileRoute("/")({
  loader: async () => {
    const workspace = await getWorkspaceStateFn({ data: {} });
    const readyIds = workspace.assets
      .filter((a) => a.status === "ready")
      .map((a) => a.asset_id);

    const initialHits =
      workspace.default_mode === "demo"
        ? searchDemoMoments({
            query: DEFAULT_BRIEF,
            indexedAssetIds: readyIds,
            modalities: ["video", "transcript"],
            threshold: 0.55,
            assets: workspace.assets,
          })
        : [];

    return {
      workspace,
      initialHits,
    };
  },
  component: ContentStudioPage,
});

function buildInitialClip(hit: MomentHit | undefined): ExportedClip[] {
  if (!hit) return [];
  const startSec = (hit.start_ms / 1000).toFixed(1);
  const endSec = (hit.end_ms / 1000).toFixed(1);
  return [
    {
      id: `clip_${hit.asset_id}_${hit.start_ms}_${hit.end_ms}`,
      asset_id: hit.asset_id,
      title: hit.title,
      creator: hit.creator,
      start_ms: hit.start_ms,
      end_ms: hit.end_ms,
      clip_url: `${hit.playback_url}#t=${startSec},${endSec}`,
      source_playback_url: hit.playback_url,
      expires_at: "2026-12-11T05:00:00.000Z",
      size_bytes: Math.round(((hit.end_ms - hit.start_ms) / 1000) * 312_000),
      content_type: "video/mp4",
      thumbnail_url: hit.thumbnail_url,
      transcript_snippet: hit.transcript_snippet,
      is_demo_cut: true,
    },
  ];
}

function ContentStudioPage() {
  const { workspace, initialHits } = Route.useLoaderData();

  const [mode, setMode] = useState<RuntimeMode>(workspace.default_mode);
  const [activeTab, setActiveTab] = useState<WorkflowTab>("brief");
  const [drawerOpen, setDrawerOpen] = useState(false);

  const [connection, setConnection] = useState(workspace.connection);
  const [assets, setAssets] = useState<S3ShootAsset[]>(workspace.assets);
  const [monitors, setMonitors] = useState<UgcMonitor[]>(workspace.monitors);
  const [monitorEvents, setMonitorEvents] = useState<UgcMonitorEvent[]>(
    workspace.monitor_events,
  );
  const [traces, setTraces] = useState<SdkTraceEntry[]>(workspace.traces);
  const [warning, setWarning] = useState<string | undefined>(workspace.warning);

  // Brief Search & Ask state
  const [brief, setBrief] = useState<string>(DEFAULT_BRIEF);
  const [modalities, setModalities] = useState<Array<"video" | "transcript">>([
    "video",
    "transcript",
  ]);
  const [hits, setHits] = useState<MomentHit[]>(initialHits);
  const [selectedHit, setSelectedHit] = useState<MomentHit | null>(
    initialHits[0] ?? null,
  );
  const [tookMs, setTookMs] = useState<number | null>(
    workspace.default_mode === "demo" ? 41 : null,
  );
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);

  const [askResult, setAskResult] = useState<AskVideoResult | null>(null);
  const [asking, setAsking] = useState(false);

  // Ingest state
  const [ingestingAssetId, setIngestingAssetId] = useState<string | null>(null);
  const [ingestError, setIngestError] = useState<string | null>(null);

  // Review Card / Clips state
  const [exportedClips, setExportedClips] = useState<ExportedClip[]>(() =>
    buildInitialClip(initialHits[0]),
  );
  const [cuttingClipId, setCuttingClipId] = useState<string | null>(null);
  const [hookCopy, setHookCopy] = useState(
    "“Wait—I did not expect a skincare drop to feel this weighty.”",
  );
  const [captionCopy, setCaptionCopy] = useState(
    "Unfiltered first-open reaction + overhead Q4 Barrier Kit close-up. Cut straight from our private AWS S3 shoot folder in seconds via Ice Lab.",
  );
  const [ctaCopy, setCtaCopy] = useState(
    "Shop the Q4 Barrier Kit — solisgoods.co/kit",
  );

  // UGC Scout state
  const [creatingMonitor, setCreatingMonitor] = useState(false);
  const [togglingMonitorId, setTogglingMonitorId] = useState<string | null>(
    null,
  );
  const [simulatingUpload, setSimulatingUpload] = useState(false);
  const [scoutError, setScoutError] = useState<string | null>(null);

  // Subtle status banner for cross-tab confirmations
  const [statusNotice, setStatusNotice] = useState<string | null>(null);
  useEffect(() => {
    if (!statusNotice) return;
    const t = setTimeout(() => setStatusNotice(null), 4000);
    return () => clearTimeout(t);
  }, [statusNotice]);

  function pushTrace(entry: SdkTraceEntry) {
    setTraces((prev) => [entry, ...prev].slice(0, 30));
  }

  async function handleToggleMode(next: RuntimeMode) {
    if (next === mode) return;
    setMode(next);
    const fresh = await getWorkspaceStateFn({ data: { mode: next } });
    setConnection(fresh.connection);
    setAssets(fresh.assets);
    setMonitors(fresh.monitors);
    setMonitorEvents(fresh.monitor_events);
    setTraces(fresh.traces);
    setWarning(fresh.warning);
    if (next === "demo") {
      const demoHits = searchDemoMoments({
        query: brief,
        indexedAssetIds: fresh.assets
          .filter((a) => a.status === "ready")
          .map((a) => a.asset_id),
        modalities,
        threshold: 0.55,
        assets: fresh.assets,
      });
      setHits(demoHits);
      setSelectedHit(demoHits[0] ?? null);
    } else {
      setHits([]);
      setSelectedHit(null);
    }
  }

  async function handleRunSearch(queryOverride?: string) {
    const query = (queryOverride ?? brief).trim();
    if (!query) return;
    setSearching(true);
    setSearchError(null);
    try {
      const readyIds = assets
        .filter((a) => a.status === "ready")
        .map((a) => a.asset_id);
      const res = await searchBriefFn({
        data: {
          mode,
          query,
          index: workspace.index_name,
          modalities,
          threshold: 0.55,
          indexedAssetIds: readyIds,
          demoAssets: assets,
        },
      });
      setHits(res.results);
      setSelectedHit(res.results[0] ?? null);
      setTookMs(res.took_ms);
      pushTrace(res.trace);
    } catch (err) {
      setSearchError(
        err instanceof Error
          ? err.message
          : "Search failed. Check your Ice Lab API key and index.",
      );
    } finally {
      setSearching(false);
    }
  }

  function handleToggleModality(mod: "video" | "transcript") {
    setModalities((prev) => {
      if (prev.includes(mod)) {
        // Keep at least one modality active
        if (prev.length === 1) return prev;
        return prev.filter((m) => m !== mod);
      }
      return [...prev, mod];
    });
  }

  async function handleIngestAsset(
    asset: S3ShootAsset,
    sourceAssets?: S3ShootAsset[],
  ) {
    setIngestingAssetId(asset.asset_id);
    setIngestError(null);
    setAssets((prev) =>
      prev.map((a) =>
        a.asset_id === asset.asset_id ? { ...a, status: "indexing" } : a,
      ),
    );
    try {
      const res = await ingestS3ObjectFn({
        data: {
          mode,
          bucket_key: asset.bucket_key,
          asset_id: asset.asset_id,
          index: workspace.index_name,
          tags: asset.tags,
        },
      });
      pushTrace(res.trace);
      const indexedAt = new Date().toISOString();
      const base = sourceAssets ?? assets;
      const nextAssets = base.map((a) =>
        a.asset_id === asset.asset_id
          ? {
              ...a,
              status: res.status,
              task_id: res.task_id,
              indexed_at: indexedAt,
            }
          : a,
      );
      setAssets((prev) =>
        prev.map((a) =>
          a.asset_id === asset.asset_id
            ? {
                ...a,
                status: res.status,
                task_id: res.task_id,
                indexed_at: indexedAt,
              }
            : a,
        ),
      );
      setStatusNotice(
        `Indexed ${asset.filename} in place via external_readonly — ready for brief search.`,
      );
      if (mode === "demo") {
        const refreshedHits = searchDemoMoments({
          query: brief,
          indexedAssetIds: nextAssets
            .filter((a) => a.status === "ready")
            .map((a) => a.asset_id),
          modalities,
          threshold: 0.55,
          assets: nextAssets,
        });
        setHits(refreshedHits);
        if (!selectedHit && refreshedHits[0]) setSelectedHit(refreshedHits[0]);
      }
    } catch (err) {
      setAssets((prev) =>
        prev.map((a) =>
          a.asset_id === asset.asset_id ? { ...a, status: "failed" } : a,
        ),
      );
      setIngestError(
        err instanceof Error
          ? err.message
          : "Could not ingest S3 object. Verify bucket permissions and prefix.",
      );
    } finally {
      setIngestingAssetId(null);
    }
  }

  async function handleIngestCustomKey(bucketKey: string, assetId: string) {
    const newAsset: S3ShootAsset = {
      asset_id: assetId,
      bucket_key: bucketKey,
      filename: bucketKey.split("/").pop() ?? bucketKey,
      title: assetId,
      creator: mode === "live" ? "Connected S3 shoot" : "Custom S3 take",
      shoot_label: workspace.index_name,
      duration_ms: 14_000,
      size_bytes: 4_200_000,
      aspect: "16:9",
      status: "unindexed",
      storage_mode: "external_readonly",
      tags: ["ugc", "s3-custom"],
      thumbnail_url: "https://assets.mixkit.co/videos/40549/40549-thumb-720-0.jpg",
      playback_url: "https://assets.mixkit.co/videos/40549/40549-720.mp4",
    };
    const nextList = [newAsset, ...assets];
    setAssets(nextList);
    await handleIngestAsset(newAsset, nextList);
  }

  async function handleAskVideo(asset: S3ShootAsset, question: string) {
    setAsking(true);
    setSearchError(null);
    try {
      const res = await askAssetFn({
        data: {
          mode,
          asset,
          question,
          index: workspace.index_name,
        },
      });
      setAskResult(res.result);
      pushTrace(res.trace);
    } catch (err) {
      setSearchError(
        err instanceof Error ? err.message : "Could not run Ask Video.",
      );
    } finally {
      setAsking(false);
    }
  }

  async function handleCutClip(hit: MomentHit) {
    setCuttingClipId(hit.clip_id);
    setSearchError(null);
    try {
      const res = await exportClipFn({
        data: {
          mode,
          index: workspace.index_name,
          hit,
        },
      });
      setExportedClips((prev) => {
        if (prev.some((c) => c.id === res.clip.id)) return prev;
        return [...prev, res.clip];
      });
      pushTrace(res.trace);
      setStatusNotice(`Exported MP4 rough cut from ${hit.title} to Review Card.`);
    } catch (err) {
      setSearchError(
        err instanceof Error ? err.message : "Clip cut failed.",
      );
    } finally {
      setCuttingClipId(null);
    }
  }

  async function handleCreateMonitor(input: {
    text: string;
    slug: string;
    threshold: number;
  }) {
    setCreatingMonitor(true);
    setScoutError(null);
    try {
      const res = await createMonitorFn({
        data: {
          mode,
          text: input.text,
          slug: input.slug,
          index: workspace.index_name,
          threshold: input.threshold,
        },
      });
      setMonitors((prev) => [res.monitor, ...prev]);
      pushTrace(res.trace);
      setStatusNotice(`Created UGC monitor "${res.monitor.slug}".`);
    } catch (err) {
      setScoutError(
        err instanceof Error ? err.message : "Could not create monitor.",
      );
    } finally {
      setCreatingMonitor(false);
    }
  }

  async function handleToggleMonitor(monitorId: string, enabled: boolean) {
    setTogglingMonitorId(monitorId);
    setScoutError(null);
    try {
      const res = await toggleMonitorFn({
        data: { mode, monitor_id: monitorId, enabled },
      });
      setMonitors((prev) =>
        prev.map((m) =>
          m.id === monitorId ? { ...m, enabled: res.enabled } : m,
        ),
      );
      pushTrace(res.trace);
    } catch (err) {
      setScoutError(
        err instanceof Error ? err.message : "Could not update monitor.",
      );
    } finally {
      setTogglingMonitorId(null);
    }
  }

  async function handleSimulateIncomingUpload() {
    setSimulatingUpload(true);
    setScoutError(null);
    try {
      const res = await simulateIncomingS3UploadFn({
        data: {
          index: workspace.index_name,
          activeMonitors: monitors,
        },
      });
      setAssets((prev) =>
        prev.some((a) => a.asset_id === res.asset.asset_id)
          ? prev
          : [res.asset, ...prev],
      );
      setMonitorEvents((prev) => [res.event, ...prev]);
      pushTrace(res.trace);
      setStatusNotice(
        `New S3 upload ${res.asset.filename} matched monitor "${res.event.monitor_slug}".`,
      );
    } catch (err) {
      setScoutError(
        err instanceof Error ? err.message : "Could not simulate S3 drop.",
      );
    } finally {
      setSimulatingUpload(false);
    }
  }

  async function handleCutFromEvent(evt: UgcMonitorEvent) {
    const asset = assets.find((a) => a.asset_id === evt.asset_id);
    const hit: MomentHit = {
      clip_id: `${evt.asset_id}:${evt.start_ms}:${evt.end_ms}`,
      asset_id: evt.asset_id,
      title: evt.title,
      creator: evt.creator,
      bucket_key: evt.bucket_key,
      start_ms: evt.start_ms,
      end_ms: evt.end_ms,
      asset_duration_ms: asset?.duration_ms ?? Math.max(evt.end_ms + 2000, 15_000),
      score: evt.score,
      match_type: evt.match_type,
      provenance: [
        { source: "visual" },
        ...(evt.transcript_snippet
          ? [{ source: "speech" as const, snippet: evt.transcript_snippet }]
          : []),
      ],
      transcript_snippet: evt.transcript_snippet,
      visual_note: `Matched by always-on monitor ${evt.monitor_slug}`,
      thumbnail_url: evt.thumbnail_url,
      playback_url: evt.playback_url,
      tags: ["monitor-match"],
    };
    await handleCutClip(hit);
    setActiveTab("review");
  }

  const unindexedCount = assets.filter((a) => a.status === "unindexed").length;

  return (
    <div className="min-h-screen bg-[var(--canvas)] text-[var(--ink)]">
      <TopBar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        connection={connection}
        mode={mode}
        liveConfigured={workspace.live_configured}
        onToggleMode={handleToggleMode}
        unindexedCount={unindexedCount}
        clipCount={exportedClips.length}
        eventCount={monitorEvents.length}
        traceCount={traces.length}
        onOpenTraceDrawer={() => setDrawerOpen(true)}
      />

      {warning && (
        <div className="border-b border-[var(--hairline)] bg-[var(--warn-bg)] px-4 py-2 text-xs text-[var(--warn)] sm:px-6">
          <div className="mx-auto max-w-[1400px]">{warning}</div>
        </div>
      )}

      {statusNotice && (
        <div
          role="status"
          aria-live="polite"
          className="border-b border-[var(--hairline)] bg-[var(--signal-wash)] px-4 py-2 text-xs font-medium text-[var(--ink)] sm:px-6"
        >
          <div className="mx-auto flex max-w-[1400px] items-center justify-between gap-2">
            <span>{statusNotice}</span>
            <button
              type="button"
              onClick={() => setStatusNotice(null)}
              className="text-xs underline"
            >
              Dismiss
            </button>
          </div>
        </div>
      )}

      <main>
        <div
          role="tabpanel"
          aria-labelledby="tab-brief"
          hidden={activeTab !== "brief"}
        >
          {activeTab === "brief" && (
            <BriefSearchPanel
              brief={brief}
              onBriefChange={setBrief}
              modalities={modalities}
              onToggleModality={handleToggleModality}
              onRunSearch={handleRunSearch}
              searching={searching}
              tookMs={tookMs}
              indexName={workspace.index_name}
              hits={hits}
              selectedHit={selectedHit}
              onSelectHit={setSelectedHit}
              exportedClips={exportedClips}
              cuttingClipId={cuttingClipId}
              onCutClip={handleCutClip}
              onOpenReviewCard={() => setActiveTab("review")}
              assets={assets}
              askResult={askResult}
              asking={asking}
              onAskVideo={handleAskVideo}
              onApplyAskCopy={(hook, caption) => {
                setHookCopy(hook);
                setCaptionCopy(caption);
                setStatusNotice("Updated Review Card hook and caption from Ask Video.");
              }}
              searchError={searchError}
            />
          )}
        </div>

        <div
          role="tabpanel"
          aria-labelledby="tab-bucket"
          hidden={activeTab !== "bucket"}
        >
          {activeTab === "bucket" && (
            <S3BucketPanel
              connection={connection}
              indexName={workspace.index_name}
              mode={mode}
              assets={assets}
              ingestingAssetId={ingestingAssetId}
              onIngestAsset={handleIngestAsset}
              onIngestCustomKey={handleIngestCustomKey}
              onJumpToBrief={() => setActiveTab("brief")}
              ingestError={ingestError}
            />
          )}
        </div>

        <div
          role="tabpanel"
          aria-labelledby="tab-review"
          hidden={activeTab !== "review"}
        >
          {activeTab === "review" && (
            <ReviewCardPanel
              clips={exportedClips}
              onRemoveClip={(id) =>
                setExportedClips((prev) => prev.filter((c) => c.id !== id))
              }
              onBackToBrief={() => setActiveTab("brief")}
              hookCopy={hookCopy}
              onHookCopyChange={setHookCopy}
              captionCopy={captionCopy}
              onCaptionCopyChange={setCaptionCopy}
              ctaCopy={ctaCopy}
              onCtaCopyChange={setCtaCopy}
              campaignTitle={
                brief.length > 56 ? `${brief.slice(0, 56)}…` : brief
              }
            />
          )}
        </div>

        <div
          role="tabpanel"
          aria-labelledby="tab-scout"
          hidden={activeTab !== "scout"}
        >
          {activeTab === "scout" && (
            <UgcScoutPanel
              mode={mode}
              indexName={workspace.index_name}
              monitors={monitors}
              events={monitorEvents}
              creatingMonitor={creatingMonitor}
              simulatingUpload={simulatingUpload}
              togglingMonitorId={togglingMonitorId}
              onCreateMonitor={handleCreateMonitor}
              onToggleMonitor={handleToggleMonitor}
              onSimulateIncomingUpload={handleSimulateIncomingUpload}
              onCutFromEvent={handleCutFromEvent}
              scoutError={scoutError}
            />
          )}
        </div>
      </main>

      <SdkTraceDrawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        traces={traces}
      />
    </div>
  );
}
