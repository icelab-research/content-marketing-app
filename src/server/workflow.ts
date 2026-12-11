import { createServerFn } from "@tanstack/react-start";
import type {
  AskVideoResult,
  ExportedClip,
  MomentHit,
  RuntimeMode,
  S3ShootAsset,
  SdkTraceEntry,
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

function makeTrace(
  input: Omit<SdkTraceEntry, "id" | "timestamp">,
): SdkTraceEntry {
  return {
    ...input,
    id: `tr_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
    timestamp: new Date().toISOString(),
  };
}

function previewJson(value: unknown): string {
  const text = JSON.stringify(value, null, 2);
  return text.length > 900 ? `${text.slice(0, 900)}\n  // ...` : text;
}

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

    const t0 = Date.now();
    if (effectiveMode === "demo" || !liveConfig) {
      const trace = makeTrace({
        step: "connections",
        label: "Check the bucket",
        method: "GET",
        endpoint: "/api/v1/storage/connections",
        duration_ms: Math.max(18, Date.now() - t0),
        mode: "demo",
        code_snippet: `const { connections } = await client.listStorageConnections();
// → s3://solis-raw-shoots/ugc/2026-q4 (external_readonly)`,
        response_preview: previewJson({ connections: [DEMO_CONNECTION] }),
      });
      return {
        live_configured: Boolean(liveConfig),
        default_mode: "demo",
        index_name: liveConfig?.indexName ?? DEMO_INDEX,
        base_url: liveConfig?.baseUrl ?? "https://api.icelab.sh",
        connection: DEMO_CONNECTION,
        assets: DEMO_ASSETS,
        monitors: INITIAL_DEMO_MONITORS,
        monitor_events: INITIAL_DEMO_EVENTS,
        traces: [trace],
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

      const trace = makeTrace({
        step: "connections",
        label: "Check the bucket",
        method: "GET",
        endpoint: "/api/v1/storage/connections",
        duration_ms: Date.now() - t0,
        mode: "live",
        code_snippet: `const { connections } = await client.listStorageConnections();`,
        response_preview: previewJson(connResp),
      });

      return {
        live_configured: true,
        default_mode: "live",
        index_name: liveConfig.indexName,
        base_url: liveConfig.baseUrl,
        connection,
        assets,
        monitors,
        monitor_events: eventPages.flat(),
        traces: [trace],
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
        traces: [],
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
  .handler(async ({ data }): Promise<{ task_id: string; status: "ready" | "indexing" | "pending"; trace: SdkTraceEntry }> => {
    const t0 = Date.now();
    const codeSnippet = `const { task_id } = await client.ingest({
  source: "s3",
  bucket_key: ${JSON.stringify(data.bucket_key)},
  storage_mode: "external_readonly",
  asset_id: ${JSON.stringify(data.asset_id)},
  index: ${JSON.stringify(data.index)},${data.tags?.length ? `\n  tags: ${JSON.stringify(data.tags)},` : ""}
});
const task = await client.pollTask(task_id, { intervalMs: 2_000 });`;

    const liveConfig = readLiveSdkConfig();
    if (data.mode === "live" && liveConfig) {
      const ingest = await ingestExternalS3Object(liveConfig, {
        bucket_key: data.bucket_key,
        asset_id: data.asset_id,
        index: data.index,
        tags: data.tags,
      });
      const trace = makeTrace({
        step: "ingest",
        label: "Add a video",
        method: "POST",
        endpoint: "/api/v1/ingest",
        duration_ms: Date.now() - t0,
        mode: "live",
        code_snippet: codeSnippet,
        response_preview: previewJson(ingest),
      });
      return {
        task_id: ingest.task_id,
        status: ingest.status === "ready" ? "ready" : "indexing",
        trace,
      };
    }

    // Demo mode: simulate crisp zero-copy ingest response
    const taskId = `task_${Math.random().toString(36).slice(2, 10)}`;
    const response = {
      asset_id: data.asset_id,
      task_id: taskId,
      status: "ready" as const,
      storage_mode: "external_readonly",
    };
    return {
      task_id: taskId,
      status: "ready",
      trace: makeTrace({
        step: "ingest",
        label: "Add a video",
        method: "POST",
        endpoint: "/api/v1/ingest",
        duration_ms: Math.max(42, Date.now() - t0),
        mode: "demo",
        code_snippet: codeSnippet,
        response_preview: previewJson(response),
      }),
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
    async ({ data }): Promise<{ results: MomentHit[]; took_ms: number; trace: SdkTraceEntry }> => {
      const t0 = Date.now();
      const idempotencyKey = crypto.randomUUID();
      const codeSnippet = `const { results, took_ms } = await client.search(
  {
    query: ${JSON.stringify(data.query)},
    index: ${JSON.stringify(data.index)},
    types: ${JSON.stringify(data.modalities)},
    threshold: ${data.threshold},
    limit: 12,
  },
  { idempotencyKey: ${JSON.stringify(idempotencyKey)} },
);`;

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
          trace: makeTrace({
            step: "search",
            label: "Find clips",
            method: "POST",
            endpoint: "/api/v1/search",
            duration_ms: Date.now() - t0,
            mode: "live",
            code_snippet: codeSnippet,
            response_preview: previewJson({
              search_query_id: res.search_query_id,
              took_ms: res.took_ms,
              result_count: hits.length,
              top_hit: hits[0] ?? null,
            }),
          }),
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
        trace: makeTrace({
          step: "search",
          label: "Find clips",
          method: "POST",
          endpoint: "/api/v1/search",
          duration_ms: tookMs,
          mode: "demo",
          code_snippet: codeSnippet,
          response_preview: previewJson({
            search_query_id: `sq_${idempotencyKey.slice(0, 8)}`,
            took_ms: tookMs,
            result_count: results.length,
            top_hit: results[0]
              ? {
                  asset_id: results[0].asset_id,
                  score: results[0].score,
                  start_ms: results[0].start_ms,
                  end_ms: results[0].end_ms,
                  match_type: results[0].match_type,
                }
              : null,
          }),
        }),
      };
    },
  );

export const askAssetFn = createServerFn({ method: "POST" })
  .validator(
    (data: {
      mode: RuntimeMode;
      asset: S3ShootAsset;
      question: string;
      index: string;
    }) => data,
  )
  .handler(async ({ data }): Promise<{ result: AskVideoResult; trace: SdkTraceEntry }> => {
    const t0 = Date.now();
    const idempotencyKey = crypto.randomUUID();
    const codeSnippet = `for await (const evt of client.askAsset(
  ${JSON.stringify(data.asset.asset_id)},
  {
    question: ${JSON.stringify(data.question)},
    index: ${JSON.stringify(data.index)},
  },
  { idempotencyKey: ${JSON.stringify(idempotencyKey)} },
)) {
  if (evt.event === "moments") renderCitations(evt.data.moments);
  if (evt.event === "text") appendCopy(evt.data.text);
}`;

    const liveConfig = readLiveSdkConfig();
    if (data.mode === "live" && liveConfig) {
      const asked = await askVideoAsset(liveConfig, {
        asset_id: data.asset.asset_id,
        question: data.question,
        index: data.index,
        idempotencyKey,
      });
      const result: AskVideoResult = {
        asset_id: data.asset.asset_id,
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
        trace: makeTrace({
          step: "ask",
          label: "Write a caption",
          method: "POST",
          endpoint: `/api/v1/assets/${data.asset.asset_id}/ask`,
          duration_ms: Date.now() - t0,
          mode: "live",
          code_snippet: codeSnippet,
          response_preview: previewJson({
            summary: asked.summary_status,
            citations: asked.moments.length,
            text: result.answer_text,
          }),
        }),
      };
    }

    const result = buildDemoAskResult(data.asset, data.question);
    return {
      result,
      trace: makeTrace({
        step: "ask",
        label: "Write a caption",
        method: "POST",
        endpoint: `/api/v1/assets/${data.asset.asset_id}/ask`,
        duration_ms: Math.max(92, Date.now() - t0),
        mode: "demo",
        code_snippet: codeSnippet,
        response_preview: previewJson({
          summary: result.summary_status,
          citations: result.moments.length,
          text: result.answer_text,
        }),
      }),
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
  .handler(async ({ data }): Promise<{ clip: ExportedClip; trace: SdkTraceEntry }> => {
    const t0 = Date.now();
    const codeSnippet = `const clip = await client.createClip({
  asset_id: ${JSON.stringify(data.hit.asset_id)},
  index: ${JSON.stringify(data.index)},
  start_ms: ${data.hit.start_ms},
  end_ms: ${data.hit.end_ms},
});
// Free standalone MP4, pre-signed for 1 hour`;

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
        trace: makeTrace({
          step: "clip",
          label: "Cut a clip",
          method: "POST",
          endpoint: "/api/v1/clips",
          duration_ms: Date.now() - t0,
          mode: "live",
          code_snippet: codeSnippet,
          response_preview: previewJson(cut),
        }),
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
      trace: makeTrace({
        step: "clip",
        label: "Cut a clip",
        method: "POST",
        endpoint: "/api/v1/clips",
        duration_ms: Math.max(64, Date.now() - t0),
        mode: "demo",
        code_snippet: codeSnippet,
        response_preview: previewJson({
          clip_url: clip.clip_url,
          expires_at: clip.expires_at,
          start_ms: clip.start_ms,
          end_ms: clip.end_ms,
          asset_id: clip.asset_id,
          content_type: clip.content_type,
          size_bytes: clip.size_bytes,
        }),
      }),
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
  .handler(async ({ data }): Promise<{ monitor: UgcMonitor; trace: SdkTraceEntry }> => {
    const t0 = Date.now();
    const cleanSlug = data.slug
      .toLowerCase()
      .replace(/[^a-z0-9-]+/g, "-")
      .replace(/^-|-$/g, "")
      .slice(0, 48) || `scout-${Date.now().toString(36)}`;

    const codeSnippet = `const monitor = await client.createMonitor({
  text: ${JSON.stringify(data.text)},
  slug: ${JSON.stringify(cleanSlug)},
  index: ${JSON.stringify(data.index)},
  threshold: ${data.threshold},
});`;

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
        trace: makeTrace({
          step: "monitor",
          label: "Start a lookout",
          method: "POST",
          endpoint: "/api/v1/monitors",
          duration_ms: Date.now() - t0,
          mode: "live",
          code_snippet: codeSnippet,
          response_preview: previewJson(created),
        }),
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
      trace: makeTrace({
        step: "monitor",
        label: "Start a lookout",
        method: "POST",
        endpoint: "/api/v1/monitors",
        duration_ms: Math.max(28, Date.now() - t0),
        mode: "demo",
        code_snippet: codeSnippet,
        response_preview: previewJson(monitor),
      }),
    };
  });

export const toggleMonitorFn = createServerFn({ method: "POST" })
  .validator(
    (data: { mode: RuntimeMode; monitor_id: string; enabled: boolean }) => data,
  )
  .handler(async ({ data }): Promise<{ enabled: boolean; trace: SdkTraceEntry }> => {
    const t0 = Date.now();
    const codeSnippet = `await client.updateMonitor(${JSON.stringify(data.monitor_id)}, {
  enabled: ${data.enabled},
});`;

    const liveConfig = readLiveSdkConfig();
    if (data.mode === "live" && liveConfig) {
      const client = createIceLabClient(liveConfig);
      const updated = await client.updateMonitor(data.monitor_id, {
        enabled: data.enabled,
      });
      return {
        enabled: updated.enabled,
        trace: makeTrace({
          step: "monitor",
          label: data.enabled ? "Resume a lookout" : "Pause a lookout",
          method: "PATCH",
          endpoint: `/api/v1/monitors/${data.monitor_id}`,
          duration_ms: Date.now() - t0,
          mode: "live",
          code_snippet: codeSnippet,
          response_preview: previewJson(updated),
        }),
      };
    }

    return {
      enabled: data.enabled,
      trace: makeTrace({
        step: "monitor",
        label: data.enabled ? "Resume a lookout" : "Pause a lookout",
        method: "PATCH",
        endpoint: `/api/v1/monitors/${data.monitor_id}`,
        duration_ms: Math.max(20, Date.now() - t0),
        mode: "demo",
        code_snippet: codeSnippet,
        response_preview: previewJson({
          id: data.monitor_id,
          enabled: data.enabled,
          updated_at: new Date().toISOString(),
        }),
      }),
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
      trace: SdkTraceEntry;
    }> => {
      const t0 = Date.now();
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
      const trace = makeTrace({
        step: "monitor",
        label: "See what was spotted",
        method: "GET",
        endpoint: `/api/v1/monitors/${targetMonitor.id}/events?matched_only=true`,
        duration_ms: Math.max(32, Date.now() - t0),
        mode: "demo",
        code_snippet: `const { items } = await client.listMonitorEvents(${JSON.stringify(targetMonitor.id)}, {
  matched_only: true,
  limit: 20,
});`,
        response_preview: previewJson({ items: event ? [event] : [], total: event ? 1 : 0 }),
      });
      return { asset, event, trace };
    },
  );
