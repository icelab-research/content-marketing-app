import { createServerFn } from "@tanstack/react-start";
import type {
  AskVideoResult,
  ExportedClip,
  MomentHit,
  RuntimeMode,
  S3ShootAsset,
  UgcMonitor,
  UgcMonitorEvent,
  WorkspaceBootstrap,
} from "../shared/types";
import {
  buildDemoAskResult,
  DEMO_ASSETS,
  DEMO_CONNECTION,
  DEMO_INDEX,
  INCOMING_DEMO_ASSET,
  INITIAL_DEMO_EVENTS,
  INITIAL_DEMO_MONITORS,
  searchDemoMoments,
} from "./demo-catalog";
import {
  askVideoAsset,
  createClipCut,
  createIceLabClient,
  ingestExternalS3Object,
  listStorageConnections,
  readLiveSdkConfig,
} from "./icelab-sdk";

export const getWorkspaceStateFn = createServerFn({ method: "GET" })
  .validator((data?: { mode?: RuntimeMode }) => data ?? {})
  .handler(async ({ data }): Promise<WorkspaceBootstrap> => {
    const liveConfig = readLiveSdkConfig();
    const effectiveMode: RuntimeMode =
      data.mode === "live" && liveConfig
        ? "live"
        : data.mode === "demo"
          ? "demo"
          : liveConfig
            ? "live"
            : "demo";

    if (effectiveMode === "demo" || !liveConfig) {
      return {
        live_configured: Boolean(liveConfig),
        default_mode: "demo",
        index_name: liveConfig?.indexName ?? DEMO_INDEX,
        base_url: liveConfig?.baseUrl ?? "https://api.icelab.sh",
        connection: DEMO_CONNECTION,
        assets: DEMO_ASSETS,
        monitors: INITIAL_DEMO_MONITORS,
        monitor_events: INITIAL_DEMO_EVENTS,
      };
    }

    const client = createIceLabClient(liveConfig);
    try {
      const [connResp, assetsResp, monitorsResp] = await Promise.all([
        listStorageConnections(liveConfig),
        client.listAssets({ page: 1, limit: 30 }),
        client.listMonitors(),
      ]);

      const connection = connResp.connections[0] ?? null;
      const assets: S3ShootAsset[] = assetsResp.items.map((item) => ({
        asset_id: item.asset_id,
        bucket_key: item.filename ?? item.asset_id,
        filename: item.filename ?? `${item.asset_id}.mp4`,
        title: item.filename ?? item.asset_id,
        creator: String(item.metadata?.creator ?? "Connected S3 shoot"),
        shoot_label: item.asset_class ?? liveConfig.indexName,
        duration_ms: item.duration_ms ?? 15_000,
        size_bytes: Number(item.metadata?.size_bytes ?? 0),
        aspect: "16:9",
        status: item.status,
        storage_mode: "external_readonly",
        tags: [],
        thumbnail_url: item.thumbnail_url ?? "",
        playback_url:
          (item as { playback_url?: string | null }).playback_url ?? "",
        indexed_at: item.updated_at,
      }));

      const monitors: UgcMonitor[] = monitorsResp.items.map((m) => ({
        id: m.id,
        slug: m.slug,
        text: m.text,
        index: m.asset_class ?? liveConfig.indexName,
        threshold: m.threshold,
        enabled: m.enabled,
        created_at: m.created_at,
        updated_at: m.updated_at,
      }));

      const eventPages = await Promise.all(
        monitors.slice(0, 5).map(async (m) => {
          const ev = await client.listMonitorEvents(m.id, {
            matched_only: true,
            limit: 10,
            offset: 0,
          });
          return ev.items.map<UgcMonitorEvent>((e) => {
            const detail = (e.match_detail ?? {}) as Record<string, unknown>;
            return {
              id: e.id,
              monitor_id: e.monitor_id,
              monitor_slug: m.slug,
              asset_id: e.asset_id ?? e.document_id,
              title: e.asset_id ?? e.document_id,
              creator: "S3 Auto-Ingest",
              bucket_key: e.asset_id ?? e.document_id,
              matched: e.matched,
              score: e.score ?? m.threshold,
              start_ms: Number(detail.start_ms ?? 0),
              end_ms: Number(detail.end_ms ?? 8000),
              match_type: detail.match_type === "transcript" ? "transcript" : "visual",
              thumbnail_url: "",
              playback_url: "",
              transcript_snippet: "",
              webhook_sent: e.webhook_sent,
              created_at: e.created_at,
            };
          });
        }),
      );

      return {
        live_configured: true,
        default_mode: "live",
        index_name: liveConfig.indexName,
        base_url: liveConfig.baseUrl,
        connection,
        assets,
        monitors,
        // pages come back one monitor at a time, the page shows the newest match overall
        monitor_events: eventPages.flat().sort((a, b) => b.created_at.localeCompare(a.created_at)),
        warning: connection
          ? undefined
          : "Connected to Ice Lab API, but no external S3 bucket is linked yet. Link one in Console → Organization Settings → Data connectors.",
      };
    } catch (error) {
      return {
        live_configured: true,
        default_mode: "demo",
        index_name: liveConfig.indexName,
        base_url: liveConfig.baseUrl,
        connection: DEMO_CONNECTION,
        assets: DEMO_ASSETS,
        monitors: INITIAL_DEMO_MONITORS,
        monitor_events: INITIAL_DEMO_EVENTS,
        warning: `Could not reach live Ice Lab API (${error instanceof Error ? error.message : "unknown error"}). Showing Demo Mode.`,
      };
    }
  });

export const ingestS3ObjectFn = createServerFn({ method: "POST" })
  .validator(
    (data: {
      mode: RuntimeMode;
      bucket_key: string;
      asset_id: string;
      index: string;
      tags?: string[];
    }) => data,
  )
  .handler(async ({ data }): Promise<{ task_id: string; status: "ready" | "indexing" | "pending" }> => {
    const liveConfig = readLiveSdkConfig();
    if (data.mode === "live" && liveConfig) {
      const ingest = await ingestExternalS3Object(liveConfig, {
        bucket_key: data.bucket_key,
        asset_id: data.asset_id,
        index: data.index,
        tags: data.tags,
      });
      return {
        task_id: ingest.task_id,
        status: ingest.status === "ready" ? "ready" : "indexing",
      };
    }

    const taskId = `task_${Math.random().toString(36).slice(2, 10)}`;
    return {
      task_id: taskId,
      status: "ready",
    };
  });

export const searchBriefFn = createServerFn({ method: "POST" })
  .validator(
    (data: {
      mode: RuntimeMode;
      query: string;
      index: string;
      modalities: Array<"video" | "transcript">;
      threshold: number;
      indexedAssetIds: string[];
      demoAssets: S3ShootAsset[];
    }) => data,
  )
  .handler(
    async ({ data }): Promise<{ results: MomentHit[]; took_ms: number }> => {
      const t0 = Date.now();
      const liveConfig = readLiveSdkConfig();
      if (data.mode === "live" && liveConfig) {
        const client = createIceLabClient(liveConfig);
        const res = await client.search({
          query: data.query,
          asset_class: data.index,
          types: data.modalities,
          threshold: data.threshold,
          limit: 12,
        });
        const hits: MomentHit[] = res.results.map((r) => ({
          clip_id: r.clip_id ?? `${r.document_id}:${r.start_ms}:${r.end_ms}`,
          asset_id: r.asset_id ?? r.document_id,
          title: r.asset_id ?? r.document_id,
          creator: "Connected S3 shoot",
          bucket_key: r.asset_id ?? r.document_id,
          start_ms: r.start_ms,
          end_ms: r.end_ms,
          asset_duration_ms: Math.max(r.end_ms + 2000, 15_000),
          score: r.score,
          match_type:
            r.match_type === "transcript" || r.match_type === "conversation"
              ? "transcript"
              : r.match_type === "text_in_video"
                ? "text_in_video"
                : "visual",
          provenance:
            r.provenance?.map((p) =>
              p.source === "speech"
                ? { source: "speech" as const, snippet: p.snippet }
                : p.source === "screen_text"
                  ? { source: "screen_text" as const, snippet: p.snippet }
                  : { source: "visual" as const },
            ) ?? [{ source: "visual" }],
          transcript_snippet: r.text ?? "",
          visual_note: "Matched via Ice Lab multimodal search",
          thumbnail_url: r.thumbnail_url ?? "",
          playback_url: r.playback_url ?? r.clip_url ?? "",
          tags: [],
        }));
        return {
          results: hits,
          took_ms: res.took_ms ?? Date.now() - t0,
        };
      }

      const results = searchDemoMoments({
        query: data.query,
        indexedAssetIds: data.indexedAssetIds,
        modalities: data.modalities,
        threshold: data.threshold,
        assets: data.demoAssets,
      });
      const tookMs = Math.max(38, Date.now() - t0 + 34);
      return {
        results,
        took_ms: tookMs,
      };
    },
  );

export const askAssetFn = createServerFn({ method: "POST" })
  .validator(
    (data: {
      mode: RuntimeMode;
      asset_id: string;
      question: string;
      index: string;
    }) => data,
  )
  .handler(async ({ data }): Promise<{ result: AskVideoResult }> => {
    const idempotencyKey = crypto.randomUUID();
    const liveConfig = readLiveSdkConfig();
    if (data.mode === "live" && liveConfig) {
      const asked = await askVideoAsset(liveConfig, {
        asset_id: data.asset_id,
        question: data.question,
        index: data.index,
        idempotencyKey,
      });
      const result: AskVideoResult = {
        asset_id: data.asset_id,
        question: data.question,
        summary_status: asked.summary_status,
        answer_text:
          asked.text ||
          "Cited moments returned by Ice Lab (enable a reasoning model on your API host for written summaries).",
        moments: asked.moments,
        suggested_caption: asked.text || (asked.moments[0]?.quote?.text ?? ""),
      };
      return {
        result,
      };
    }

    const asset = [...DEMO_ASSETS, INCOMING_DEMO_ASSET].find((item) => item.asset_id === data.asset_id);
    if (!asset) throw new Error("That video isn't in the demo bucket.");
    const result = buildDemoAskResult(asset, data.question);
    return {
      result,
    };
  });

export const exportClipFn = createServerFn({ method: "POST" })
  .validator(
    (data: {
      mode: RuntimeMode;
      index: string;
      hit: MomentHit;
    }) => data,
  )
  .handler(async ({ data }): Promise<{ clip: ExportedClip }> => {
    const liveConfig = readLiveSdkConfig();
    if (data.mode === "live" && liveConfig) {
      const cut = await createClipCut(liveConfig, {
        asset_id: data.hit.asset_id,
        index: data.index,
        start_ms: data.hit.start_ms,
        end_ms: data.hit.end_ms,
      });
      const clip: ExportedClip = {
        id: `clip_${cut.asset_id}_${cut.start_ms}_${cut.end_ms}`,
        asset_id: cut.asset_id,
        title: data.hit.title,
        creator: data.hit.creator,
        start_ms: cut.start_ms,
        end_ms: cut.end_ms,
        clip_url: cut.clip_url,
        source_playback_url: data.hit.playback_url,
        expires_at: cut.expires_at,
        size_bytes: cut.size_bytes,
        content_type: cut.content_type,
        thumbnail_url: data.hit.thumbnail_url,
        transcript_snippet: data.hit.transcript_snippet,
      };
      return {
        clip,
      };
    }

    const durationSec = Math.max(1, (data.hit.end_ms - data.hit.start_ms) / 1000);
    const estimatedBytes = Math.round(durationSec * 312_000);
    const expiresAt = new Date(Date.now() + 60 * 60 * 1000).toISOString();
    const startSec = (data.hit.start_ms / 1000).toFixed(1);
    const endSec = (data.hit.end_ms / 1000).toFixed(1);
    const clip: ExportedClip = {
      id: `clip_${data.hit.asset_id}_${data.hit.start_ms}_${data.hit.end_ms}`,
      asset_id: data.hit.asset_id,
      title: data.hit.title,
      creator: data.hit.creator,
      start_ms: data.hit.start_ms,
      end_ms: data.hit.end_ms,
      clip_url: `${data.hit.playback_url}#t=${startSec},${endSec}`,
      source_playback_url: data.hit.playback_url,
      expires_at: expiresAt,
      size_bytes: estimatedBytes,
      content_type: "video/mp4",
      thumbnail_url: data.hit.thumbnail_url,
      transcript_snippet: data.hit.transcript_snippet,
      is_demo_cut: true,
    };
    return {
      clip,
    };
  });

export const createMonitorFn = createServerFn({ method: "POST" })
  .validator(
    (data: {
      mode: RuntimeMode;
      text: string;
      slug: string;
      index: string;
      threshold: number;
    }) => data,
  )
  .handler(async ({ data }): Promise<{ monitor: UgcMonitor }> => {
    const cleanSlug = data.slug
      .toLowerCase()
      .replace(/[^a-z0-9-]+/g, "-")
      .replace(/^-|-$/g, "")
      .slice(0, 48) || `scout-${Date.now().toString(36)}`;

    const liveConfig = readLiveSdkConfig();
    if (data.mode === "live" && liveConfig) {
      const client = createIceLabClient(liveConfig);
      const created = await client.createMonitor({
        text: data.text,
        slug: cleanSlug,
        asset_class: data.index,
        threshold: data.threshold,
      });
      const monitor: UgcMonitor = {
        id: created.id,
        slug: created.slug,
        text: created.text,
        index: created.asset_class ?? data.index,
        threshold: created.threshold,
        enabled: created.enabled,
        created_at: created.created_at,
        updated_at: created.updated_at,
      };
      return {
        monitor,
      };
    }

    const now = new Date().toISOString();
    const monitor: UgcMonitor = {
      id: `mon_${Math.random().toString(36).slice(2, 9)}`,
      slug: cleanSlug,
      text: data.text,
      index: data.index,
      threshold: data.threshold,
      enabled: true,
      created_at: now,
      updated_at: now,
    };
    return {
      monitor,
    };
  });

export const toggleMonitorFn = createServerFn({ method: "POST" })
  .validator(
    (data: { mode: RuntimeMode; monitor_id: string; enabled: boolean }) => data,
  )
  .handler(async ({ data }): Promise<{ enabled: boolean }> => {
    const liveConfig = readLiveSdkConfig();
    if (data.mode === "live" && liveConfig) {
      const client = createIceLabClient(liveConfig);
      const updated = await client.updateMonitor(data.monitor_id, {
        enabled: data.enabled,
      });
      return {
        enabled: updated.enabled,
      };
    }

    return {
      enabled: data.enabled,
    };
  });

export const simulateIncomingS3UploadFn = createServerFn({ method: "POST" })
  .validator(
    (data: { index: string; activeMonitors: UgcMonitor[] }) => data,
  )
  .handler(
    async ({
      data,
    }): Promise<{
      asset: S3ShootAsset;
      event: UgcMonitorEvent | null;
    }> => {
      // the new video is checked against each lookout with the same demo search
      const matched = data.activeMonitors.find(
        (m) =>
          m.enabled &&
          searchDemoMoments({
            query: m.text,
            indexedAssetIds: [INCOMING_DEMO_ASSET.asset_id],
            modalities: ["video", "transcript"],
            threshold: m.threshold,
            assets: [INCOMING_DEMO_ASSET],
          }).length > 0,
      );
      const targetMonitor = matched ?? data.activeMonitors[0] ?? INITIAL_DEMO_MONITORS[0]!;
      const now = new Date().toISOString();
      const asset: S3ShootAsset = {
        ...INCOMING_DEMO_ASSET,
        indexed_at: now,
      };
      const match: UgcMonitorEvent = {
        id: `evt_${Math.random().toString(36).slice(2, 9)}`,
        monitor_id: targetMonitor.id,
        monitor_slug: targetMonitor.slug,
        asset_id: asset.asset_id,
        title: asset.title,
        creator: asset.creator,
        bucket_key: asset.bucket_key,
        matched: true,
        score: 0.91,
        start_ms: 2000,
        end_ms: 11500,
        match_type: "transcript",
        thumbnail_url: asset.thumbnail_url,
        playback_url: asset.playback_url,
        transcript_snippet:
          "Three weeks in and this is the only bottle still sitting on my sink, link is in the pin.",
        webhook_sent: true,
        created_at: now,
      };
      const event = matched ? match : null;
      return { asset, event };
    },
  );
